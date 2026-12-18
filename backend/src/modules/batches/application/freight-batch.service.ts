import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import type { UserIdentity } from '../../auth/domain/user-account'
import { AuditService } from '../../audit/application/audit.service'
import type { FreightBatchEntity, FreightBatchStatus, FreightType } from '../infrastructure/persistence/typeorm/freight-batch.entity'
import {
  FREIGHT_BATCH_REPOSITORY,
  type FreightBatchRepository,
  type BatchCalculatedTotals,
} from '../domain/freight-batch.repository'

export interface SerializedBatchOrder {
  id: string
  orderType: string
  branchId?: string | null
  branchName?: string | null
  customerName: string
  phone: string
  email: string
  deliveryAddress: Record<string, unknown>
  requestDetails: Record<string, unknown>
  amountPaid: number
  status: string
  paymentStatus: string
  items: Array<{
    productName: string
    category: string
    quantity: number
    unitPrice: number
    lineTotal: number
  }>
  weightOrVolume?: string
  freightType?: string
  createdAt: string
}

export interface SerializedBatchDetail {
  id: string
  batchId: string
  freightType: FreightType
  status: FreightBatchStatus
  openedAt: string
  closedAt: string | null
  completedAt: string | null
  notes: string
  totals: BatchCalculatedTotals
  orders: SerializedBatchOrder[]
  createdAt: string
  updatedAt: string
}

@Injectable()
export class FreightBatchService {
  constructor(
    @Inject(FREIGHT_BATCH_REPOSITORY)
    private readonly batchRepo: FreightBatchRepository,
    private readonly audit: AuditService,
  ) {}

  async listBatches(query?: { freightType?: string; status?: string }) {
    const batches = await this.batchRepo.listBatches(query)

    // Compute live exact totals for each batch
    const results = await Promise.all(
      batches.map(async (batch) => {
        const totals = await this.batchRepo.calculateBatchTotals(batch.id)
        return {
          id: batch.id,
          batchId: batch.batchId,
          freightType: batch.freightType,
          status: batch.status,
          openedAt: batch.openedAt.toISOString(),
          closedAt: batch.closedAt ? batch.closedAt.toISOString() : null,
          completedAt: batch.completedAt ? batch.completedAt.toISOString() : null,
          notes: batch.notes,
          totals,
          createdAt: batch.createdAt.toISOString(),
          updatedAt: batch.updatedAt.toISOString(),
        }
      }),
    )

    return results
  }

  async getBatchDetail(idOrBatchId: string): Promise<SerializedBatchDetail> {
    let batch: FreightBatchEntity | null = null
    if (idOrBatchId.includes('-')) {
      batch = await this.batchRepo.findByBatchId(idOrBatchId)
    }
    if (!batch) {
      batch = await this.batchRepo.findById(idOrBatchId)
    }
    if (!batch) throw new NotFoundException('Freight batch not found')

    const totals = await this.batchRepo.calculateBatchTotals(batch.id)

    const orders: SerializedBatchOrder[] = (batch.orders || []).map((order) => {
      const details = order.requestDetails || {}
      const weightOrVolume = (details.weightOrSize as string) || (details.weightOrVolume as string) || (details.specifications as string) || ''
      const freightType = (details.freightType as string) || batch.freightType

      return {
        id: String(order.id),
        orderType: String(order.orderType || 'shopping'),
        branchId: order.branchId || null,
        branchName: order.branch ? order.branch.name : null,
        customerName: order.customerName,
        phone: order.phone,
        email: order.email,
        deliveryAddress: order.deliveryAddress || {},
        requestDetails: details,
        amountPaid: Number(order.totalAmount || 0),
        status: order.status,
        paymentStatus: order.paymentStatus,
        items: (order.items || []).map((item) => ({
          productName: item.productName,
          category: item.category,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice || 0),
          lineTotal: Number(item.lineTotal || 0),
        })),
        weightOrVolume,
        freightType,
        createdAt: order.createdAt.toISOString(),
      }
    })

    return {
      id: batch.id,
      batchId: batch.batchId,
      freightType: batch.freightType,
      status: batch.status,
      openedAt: batch.openedAt.toISOString(),
      closedAt: batch.closedAt ? batch.closedAt.toISOString() : null,
      completedAt: batch.completedAt ? batch.completedAt.toISOString() : null,
      notes: batch.notes,
      totals,
      orders,
      createdAt: batch.createdAt.toISOString(),
      updatedAt: batch.updatedAt.toISOString(),
    }
  }

  async createManualBatch(freightType: FreightType, notes?: string, actor?: UserIdentity) {
    if (freightType !== 'Sea' && freightType !== 'Air') {
      throw new BadRequestException('Freight type must be Sea or Air.')
    }

    const batch = await this.batchRepo.createBatch(freightType, notes)

    await this.audit.record({
      actorUserId: actor?.id ?? null,
      actorName: actor?.name ?? 'Staff',
      action: 'batches.created',
      targetResource: 'freight_batches',
      targetId: String(batch.id),
      recordNumber: batch.batchId,
      newValues: {
        batchId: batch.batchId,
        freightType: batch.freightType,
        status: batch.status,
        notes: batch.notes,
      },
      metadata: { freightType: batch.freightType },
    })

    return this.getBatchDetail(batch.id)
  }

  async updateBatchStatus(
    id: string,
    status: FreightBatchStatus,
    notes?: string,
    actor?: UserIdentity,
  ) {
    const validStatuses: FreightBatchStatus[] = ['OPEN', 'CLOSED', 'IN_TRANSIT', 'ARRIVED', 'COMPLETED']
    if (!validStatuses.includes(status)) {
      throw new BadRequestException('Invalid batch status.')
    }

    const current = await this.batchRepo.findById(id)
    if (!current) throw new NotFoundException('Freight batch not found')

    const updated = await this.batchRepo.updateStatus(id, status, notes)
    if (!updated) throw new NotFoundException('Freight batch not found')

    const action = status === 'CLOSED' ? 'batches.closed' : 'batches.status_changed'

    await this.audit.record({
      actorUserId: actor?.id ?? null,
      actorName: actor?.name ?? 'Staff',
      action,
      targetResource: 'freight_batches',
      targetId: String(updated.id),
      recordNumber: updated.batchId,
      oldValues: { status: current.status, notes: current.notes },
      newValues: { status: updated.status, notes: updated.notes },
      metadata: { previousStatus: current.status, newStatus: status, batchId: updated.batchId },
    })

    return this.getBatchDetail(updated.id)
  }

  /**
   * Helper called by order service when an order becomes paid.
   * If Sourcing or Shipping, assign to open batch of its freight type.
   */
  async assignPaidOrderToOpenBatch(order: { id: string; orderType: string; requestDetails?: Record<string, unknown> }, actor?: UserIdentity) {
    const type = String(order.orderType || '').toLowerCase()
    if (type !== 'sourcing' && type !== 'shipping') {
      return null // retail wholesale and shopping orders don't go to freight batches
    }

    const details = order.requestDetails || {}
    const rawFreight = String(details.freightType || '').trim().toLowerCase()
    const freightType: FreightType = rawFreight === 'sea' ? 'Sea' : 'Air'

    const openBatch = await this.batchRepo.findOrCreateOpenBatch(freightType)
    await this.batchRepo.assignOrderToBatch(order.id, openBatch.id)

    await this.audit.record({
      actorUserId: actor?.id ?? null,
      actorName: actor?.name ?? 'System',
      action: 'batches.order_assigned',
      targetResource: 'freight_batches',
      targetId: String(openBatch.id),
      recordNumber: openBatch.batchId,
      newValues: { orderId: order.id, batchId: openBatch.batchId, freightType },
      metadata: { orderId: order.id, orderType: type, batchId: openBatch.batchId },
    })

    return openBatch
  }

  async assignOrderToBatchById(orderId: string, batchIdOrCode: string, actor?: UserIdentity) {
    let batch: FreightBatchEntity | null = null
    if (batchIdOrCode.includes('-')) {
      batch = await this.batchRepo.findByBatchId(batchIdOrCode)
    }
    if (!batch && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(batchIdOrCode)) {
      batch = await this.batchRepo.findById(batchIdOrCode)
    }
    if (!batch) {
      throw new NotFoundException('Freight batch not found.')
    }

    await this.batchRepo.assignOrderToBatch(orderId, batch.id)

    await this.audit.record({
      actorUserId: actor?.id ?? null,
      actorName: actor?.name ?? 'Staff',
      action: 'batches.order_assigned',
      targetResource: 'freight_batches',
      targetId: String(batch.id),
      recordNumber: batch.batchId,
      newValues: { orderId, batchId: batch.batchId, freightType: batch.freightType },
      metadata: { orderId, batchId: batch.batchId, manualAssignment: true },
    })

    return {
      id: batch.id,
      batchId: batch.batchId,
      freightType: batch.freightType,
      status: batch.status,
    }
  }
}
