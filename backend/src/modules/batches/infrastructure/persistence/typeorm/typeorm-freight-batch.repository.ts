import { Injectable } from '@nestjs/common'
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm'
import { DataSource, Repository } from 'typeorm'
import { FreightBatchEntity, type FreightBatchStatus, type FreightType } from './freight-batch.entity'
import type { BatchCalculatedTotals, FreightBatchRepository } from '../../../../batches/domain/freight-batch.repository'
import { OrderEntity } from '../../../../orders/infrastructure/persistence/typeorm/order.entity'

@Injectable()
export class TypeOrmFreightBatchRepository implements FreightBatchRepository {
  constructor(
    @InjectRepository(FreightBatchEntity)
    private readonly batchRepo: Repository<FreightBatchEntity>,
    @InjectRepository(OrderEntity)
    private readonly orderRepo: Repository<OrderEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async findOpenBatch(freightType: FreightType): Promise<FreightBatchEntity | null> {
    return this.batchRepo.findOne({
      where: { freightType, status: 'OPEN' },
      order: { openedAt: 'DESC' },
    })
  }

  async createBatch(freightType: FreightType, notes = ''): Promise<FreightBatchEntity> {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const prefix = `${freightType.toUpperCase()}-${year}-${month}-`

    // Count existing batches for this freight type and month to compute letter (A, B, C...)
    const count = await this.batchRepo
      .createQueryBuilder('b')
      .where('b.batch_id LIKE :prefix', { prefix: `${prefix}%` })
      .getCount()

    const letter = String.fromCharCode(65 + count) // 0 -> A, 1 -> B, etc.
    const batchId = `${prefix}${letter}`

    const batch = this.batchRepo.create({
      batchId,
      freightType,
      status: 'OPEN',
      notes,
    })

    return this.batchRepo.save(batch)
  }

  async findOrCreateOpenBatch(freightType: FreightType): Promise<FreightBatchEntity> {
    const existing = await this.findOpenBatch(freightType)
    if (existing) return existing
    return this.createBatch(freightType)
  }

  async listBatches(query?: { freightType?: string; status?: string }): Promise<FreightBatchEntity[]> {
    const qb = this.batchRepo.createQueryBuilder('b')
      .leftJoinAndSelect('b.orders', 'order', 'order.deletedAt IS NULL')
      .orderBy('b.createdAt', 'DESC')

    if (query?.freightType && query.freightType !== 'ALL') {
      qb.andWhere('b.freight_type = :type', { type: query.freightType })
    }

    if (query?.status && query.status !== 'ALL') {
      qb.andWhere('b.status = :status', { status: query.status })
    }

    return qb.getMany()
  }

  async findById(id: string): Promise<FreightBatchEntity | null> {
    return this.batchRepo.findOne({
      where: { id },
      relations: {
        orders: {
          items: true,
          quotations: true,
          branch: true,
        },
      },
    })
  }

  async findByBatchId(batchId: string): Promise<FreightBatchEntity | null> {
    return this.batchRepo.findOne({
      where: { batchId },
      relations: {
        orders: {
          items: true,
          quotations: true,
          branch: true,
        },
      },
    })
  }

  async updateStatus(id: string, status: FreightBatchStatus, notes?: string): Promise<FreightBatchEntity | null> {
    const batch = await this.batchRepo.findOne({ where: { id } })
    if (!batch) return null

    batch.status = status
    if (status === 'CLOSED' && !batch.closedAt) {
      batch.closedAt = new Date()
    }
    if (status === 'COMPLETED') {
      batch.completedAt = new Date()
    }
    if (typeof notes === 'string') {
      batch.notes = notes
    }

    return this.batchRepo.save(batch)
  }

  async assignOrderToBatch(orderId: string, batchId: string): Promise<void> {
    await this.orderRepo.update(orderId, { batchId })
  }

  async calculateBatchTotals(batchId: string): Promise<BatchCalculatedTotals> {
    const rows = await this.dataSource.query(`
      SELECT
        COALESCE(SUM(total_amount) FILTER (WHERE LOWER(order_type) = 'sourcing' AND status <> 'CANCELLED'), 0) AS sourcing_total,
        COALESCE(SUM(total_amount) FILTER (WHERE LOWER(order_type) = 'shipping' AND status <> 'CANCELLED'), 0) AS shipping_total,
        COALESCE(SUM(total_amount) FILTER (WHERE status <> 'CANCELLED'), 0) AS batch_total,
        COUNT(*) FILTER (WHERE status <> 'CANCELLED')::int AS order_count
      FROM orders
      WHERE batch_id = $1 AND deleted_at IS NULL
    `, [batchId])

    const summary = rows[0] || {}

    // Calculate total quantity/units
    const unitRows = await this.dataSource.query(`
      SELECT COALESCE(SUM(oi.quantity), 0)::int AS total_units
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.batch_id = $1 AND o.deleted_at IS NULL AND o.status <> 'CANCELLED'
    `, [batchId])

    return {
      sourcingTotal: Number(summary.sourcing_total || 0),
      shippingTotal: Number(summary.shipping_total || 0),
      batchTotal: Number(summary.batch_total || 0),
      orderCount: Number(summary.order_count || 0),
      totalUnits: Number(unitRows[0]?.total_units || 0),
    }
  }
}
