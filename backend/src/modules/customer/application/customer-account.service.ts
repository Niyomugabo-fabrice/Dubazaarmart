import {
  BadRequestException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Brackets, In, Repository } from 'typeorm'
import { OrderEntity } from '../../orders/infrastructure/persistence/typeorm/order.entity'
import { OrderQuotationEntity } from '../../orders/infrastructure/persistence/typeorm/order-quotation.entity'
import { OrderMessageEntity } from '../../orders/infrastructure/persistence/typeorm/order-message.entity'
import { OrderService } from '../../orders/application/order.service'
import { OrderEventsService } from '../../orders/application/order-events.service'
import { AuditService } from '../../audit/application/audit.service'
import { CustomerNotificationService } from './customer-notification.service'
import { CustomerSession } from './customer-auth.service'

export const CUSTOMER_STATUS_LABELS: Record<string, string> = {
  RECEIVED: 'Received',
  UNDER_NEGOTIATION: 'Under negotiation',
  QUOTATION_SENT: 'Quotation ready',
  WAITING_APPROVAL: 'Payment awaiting approval',
  PENDING: 'Being processed',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

@Injectable()
export class CustomerAccountService {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly orders: Repository<OrderEntity>,
    @InjectRepository(OrderQuotationEntity)
    private readonly quotations: Repository<OrderQuotationEntity>,
    @InjectRepository(OrderMessageEntity)
    private readonly messages: Repository<OrderMessageEntity>,
    private readonly orderService: OrderService,
    private readonly audit: AuditService,
    private readonly notifications: CustomerNotificationService,
    @Optional()
    @Inject(forwardRef(() => OrderEventsService))
    private readonly orderEvents?: OrderEventsService,
  ) {}

  private getCustomerOrderQuery(customer: CustomerSession) {
    const email = customer.email.trim().toLowerCase()
    return this.orders
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('order.batch', 'batch')
      .leftJoinAndSelect('order.branch', 'branch')
      .leftJoinAndSelect('order.quotations', 'quotations')
      .where(
        new Brackets((qb) => {
          qb.where('order.customerId = :customerId', { customerId: customer.id }).orWhere(
            'LOWER(order.email) = :email',
            { email },
          )
        }),
      )
  }

  async getDashboard(customer: CustomerSession) {
    const allCustomerOrders = await this.getCustomerOrderQuery(customer)
      .orderBy('order.createdAt', 'DESC')
      .getMany()

    // Counts
    const activeOrders = allCustomerOrders.filter((o) =>
      ['RECEIVED', 'UNDER_NEGOTIATION', 'QUOTATION_SENT', 'WAITING_APPROVAL', 'PENDING'].includes(o.status),
    ).length
    const quotationsWaiting = allCustomerOrders.filter((o) => o.status === 'QUOTATION_SENT').length
    const paymentsWaiting = allCustomerOrders.filter((o) => o.status === 'WAITING_APPROVAL').length
    const deliveredOrders = allCustomerOrders.filter((o) => o.status === 'DELIVERED').length

    // Needs attention list
    const needsAttention: Array<{
      id: string
      orderId: string
      orderNumber: string
      title: string
      description: string
      actionType: 'QUOTATION' | 'PAYMENT' | 'MESSAGE'
      link: string
      createdAt: Date
    }> = []

    for (const order of allCustomerOrders) {
      const orderNum = order.id.slice(0, 8).toUpperCase()

      // Quotations waiting customer response
      if (order.status === 'QUOTATION_SENT') {
        const pendingQuotation = (order.quotations || []).find((q) => q.status === 'PENDING')
        needsAttention.push({
          id: `quo-${order.id}`,
          orderId: order.id,
          orderNumber: orderNum,
          title: `Quotation received for Order #${orderNum}`,
          description: `Total amount RWF ${Number(order.totalAmount || 0).toLocaleString()}. Please review and approve or request changes.`,
          actionType: 'QUOTATION',
          link: `/account?tab=quotations&orderId=${order.id}`,
          createdAt: pendingQuotation ? pendingQuotation.createdAt : order.createdAt,
        })
      }

      // Payment rejected or needs attention
      if (order.paymentStatus === 'REJECTED') {
        needsAttention.push({
          id: `pay-${order.id}`,
          orderId: order.id,
          orderNumber: orderNum,
          title: `Payment rejected for Order #${orderNum}`,
          description: order.paymentRejectionReason
            ? `Reason: ${order.paymentRejectionReason}. Click to retry payment.`
            : 'Your payment approval was rejected. Please submit a valid MTN transaction ID.',
          actionType: 'PAYMENT',
          link: `/account?tab=payments&orderId=${order.id}`,
          createdAt: order.createdAt,
        })
      }
    }

    const recentOrders = allCustomerOrders.slice(0, 5).map((o) => this.serializeCustomerOrder(o))

    return {
      success: true,
      summary: {
        activeOrders,
        quotationsWaiting,
        paymentsWaiting,
        deliveredOrders,
      },
      needsAttention,
      recentOrders,
    }
  }

  async getOrders(
    customer: CustomerSession,
    query: {
      tab?: string
      status?: string
      freightType?: string
      search?: string
      page?: number
      pageSize?: number
    },
  ) {
    const qb = this.getCustomerOrderQuery(customer)

    // Tab filter
    if (query.tab && query.tab.toLowerCase() !== 'all') {
      const tabVal = query.tab.toLowerCase()
      qb.andWhere('LOWER(order.orderType) = :orderType', { orderType: tabVal })
    }

    // Status filter
    if (query.status && query.status !== 'all') {
      qb.andWhere('order.status = :status', { status: query.status })
    }

    // Freight type filter (Sea / Air)
    if (query.freightType && query.freightType !== 'all') {
      const ft = query.freightType.toLowerCase()
      qb.andWhere("(LOWER(order.requestDetails->>'freightType') = :ft OR LOWER(batch.freightType) = :ft)", { ft })
    }

    // Search by order id or product name
    if (query.search && query.search.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`
      qb.andWhere(
        new Brackets((sqb) => {
          sqb
            .where('CAST(order.id AS text) ILIKE :term', { term })
            .orWhere('LOWER(order.customerName) ILIKE :term', { term })
            .orWhere('LOWER(items.productName) ILIKE :term', { term })
        }),
      )
    }

    qb.orderBy('order.createdAt', 'DESC')

    const page = Math.max(1, Number(query.page || 1))
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)))

    const [orders, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount()

    return {
      success: true,
      orders: orders.map((o) => this.serializeCustomerOrder(o)),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    }
  }

  async getOrderById(customer: CustomerSession, orderId: string) {
    const order = await this.orders.findOne({
      where: { id: orderId },
      relations: {
        items: true,
        batch: true,
        quotations: true,
        messages: true,
      },
    })

    if (!order) {
      throw new NotFoundException('Order not found.')
    }

    this.assertOwnership(customer, order)

    return {
      success: true,
      order: this.serializeCustomerOrderDetail(order),
    }
  }

  async getQuotations(customer: CustomerSession) {
    const orders = await this.getCustomerOrderQuery(customer).getMany()
    const orderIds = orders.map((o) => o.id)

    if (orderIds.length === 0) {
      return { success: true, quotations: [] }
    }

    const quotations = await this.quotations.find({
      where: { orderId: In(orderIds) },
      relations: { order: true },
      order: { createdAt: 'DESC' },
    })

    return {
      success: true,
      quotations: quotations.map((q) => ({
        id: q.id,
        orderId: q.orderId,
        orderNumber: q.orderId.slice(0, 8).toUpperCase(),
        orderType: q.order?.orderType || 'sourcing',
        customerName: q.order?.customerName || customer.name,
        version: q.version,
        productCost: Number(q.productCost || 0),
        sourcingFee: Number(q.sourcingFee || 0),
        shippingCost: Number(q.shippingCost || 0),
        totalAmount: Number(q.totalAmount || 0),
        notes: q.notes,
        status: q.status,
        createdAt: q.createdAt,
        orderStatus: q.order?.status,
        paymentStatus: q.order?.paymentStatus,
        mtnTransactionId: q.order?.mtnTransactionId,
      })),
    }
  }

  async acceptQuotation(
    customer: CustomerSession,
    orderId: string,
    body: { mtnTransactionId: string },
  ) {
    const order = await this.orders.findOne({ where: { id: orderId } })
    if (!order) throw new NotFoundException('Order not found.')
    this.assertOwnership(customer, order)

    const mtnId = String(body.mtnTransactionId || '').trim()
    if (!mtnId) throw new BadRequestException('MTN transaction ID is required.')

    const result = await this.orderService.acceptOrderQuotation(orderId, { mtnTransactionId: mtnId })

    await this.audit.record({
      action: 'customer.quotation_accepted',
      targetResource: 'orders',
      targetId: orderId,
      recordNumber: `v${result.quotation.version}`,
      metadata: { notes: `Quotation accepted by customer ${customer.name} with MTN ID ${mtnId}` },
      newValues: { mtnTransactionId: mtnId },
    })

    await this.notifications.create({
      customerId: customer.id,
      title: 'Payment Submitted for Approval',
      message: `Your MTN payment (${mtnId}) for order #${orderId.slice(0, 8).toUpperCase()} was submitted and is waiting for staff approval.`,
      type: 'PAYMENT',
      link: `/account?tab=payments&orderId=${orderId}`,
    })

    return { success: true, message: 'Quotation accepted and payment submitted.', order: result.order }
  }

  async askQuotationChanges(
    customer: CustomerSession,
    orderId: string,
    body: { feedback: string },
  ) {
    const order = await this.orders.findOne({ where: { id: orderId } })
    if (!order) throw new NotFoundException('Order not found.')
    this.assertOwnership(customer, order)

    const feedback = String(body.feedback || '').trim()
    if (!feedback) throw new BadRequestException('Feedback message is required.')

    // Add message
    await this.orderService.addOrderMessage(orderId, {
      message: `[Quotation Change Request]: ${feedback}`,
      senderType: 'customer',
      senderName: customer.name,
    })

    // Set status to UNDER_NEGOTIATION
    await this.orders.update(orderId, { status: 'UNDER_NEGOTIATION' })

    await this.audit.record({
      action: 'customer.quotation_change_requested',
      targetResource: 'orders',
      targetId: orderId,
      metadata: { notes: `Customer ${customer.name} requested changes on quotation: ${feedback}` },
    })

    this.orderEvents?.emitCreated()

    return { success: true, message: 'Change request submitted to staff.' }
  }

  async declineQuotation(
    customer: CustomerSession,
    orderId: string,
    body: { reason?: string },
  ) {
    const order = await this.orders.findOne({ where: { id: orderId } })
    if (!order) throw new NotFoundException('Order not found.')
    this.assertOwnership(customer, order)

    const reason = String(body.reason || 'Customer declined quotation').trim()

    await this.orderService.addOrderMessage(orderId, {
      message: `[Quotation Declined]: ${reason}`,
      senderType: 'customer',
      senderName: customer.name,
    })

    await this.quotations.update(
      { orderId, status: 'PENDING' },
      { status: 'REJECTED' },
    )

    await this.orders.update(orderId, { status: 'UNDER_NEGOTIATION' })

    await this.audit.record({
      action: 'customer.quotation_declined',
      targetResource: 'orders',
      targetId: orderId,
      metadata: { notes: `Customer ${customer.name} declined quotation. Reason: ${reason}` },
    })

    return { success: true, message: 'Quotation declined.' }
  }

  async getPayments(customer: CustomerSession) {
    const orders = await this.getCustomerOrderQuery(customer)
      .andWhere("order.mtnTransactionId IS NOT NULL AND order.mtnTransactionId != ''")
      .orderBy('order.createdAt', 'DESC')
      .getMany()

    return {
      success: true,
      payments: orders.map((o) => ({
        id: o.id,
        orderId: o.id,
        orderNumber: o.id.slice(0, 8).toUpperCase(),
        orderType: o.orderType,
        totalAmount: Number(o.totalAmount || 0),
        mtnTransactionId: o.mtnTransactionId,
        paymentStatus: o.paymentStatus,
        paymentApprovedAt: o.paymentApprovedAt,
        paymentApprovedBy: o.paymentApprovedBy,
        paymentRejectionReason: o.paymentRejectionReason,
        createdAt: o.createdAt,
      })),
    }
  }

  async retryPayment(
    customer: CustomerSession,
    orderId: string,
    body: { mtnTransactionId: string },
  ) {
    const order = await this.orders.findOne({ where: { id: orderId } })
    if (!order) throw new NotFoundException('Order not found.')
    this.assertOwnership(customer, order)

    const mtnId = String(body.mtnTransactionId || '').trim()
    if (!mtnId) throw new BadRequestException('MTN transaction ID is required.')

    await this.orders.update(orderId, {
      mtnTransactionId: mtnId,
      paymentStatus: 'PENDING',
      status: 'WAITING_APPROVAL',
      paymentRejectionReason: null,
    })

    await this.orderService.addOrderMessage(orderId, {
      message: `[Payment Resubmitted]: Customer resubmitted MTN transaction ID: ${mtnId}`,
      senderType: 'customer',
      senderName: customer.name,
    })

    await this.audit.record({
      action: 'customer.payment_resubmitted',
      targetResource: 'orders',
      targetId: orderId,
      recordNumber: mtnId,
      metadata: { notes: `Customer ${customer.name} resubmitted payment with MTN ID: ${mtnId}` },
    })

    await this.notifications.create({
      customerId: customer.id,
      title: 'Payment Re-submitted',
      message: `Your payment (${mtnId}) for order #${orderId.slice(0, 8).toUpperCase()} was resubmitted for approval.`,
      type: 'PAYMENT',
      link: `/account?tab=payments&orderId=${orderId}`,
    })

    return { success: true, message: 'Payment resubmitted successfully.' }
  }

  async getMessages(customer: CustomerSession, orderId: string) {
    const order = await this.orders.findOne({ where: { id: orderId } })
    if (!order) throw new NotFoundException('Order not found.')
    this.assertOwnership(customer, order)

    const markResult = await this.messages
      .createQueryBuilder()
      .update(OrderMessageEntity)
      .set({
        readAt: () => 'now()',
        deliveredAt: () => 'COALESCE(delivered_at, now())',
      })
      .where('order_id = :orderId', { orderId })
      .andWhere("sender_type = 'staff'")
      .andWhere('read_at IS NULL')
      .execute()
    if ((markResult.affected ?? 0) > 0) {
      this.orderEvents?.emitCreated()
    }

    const msgs = await this.messages.find({
      where: { orderId },
      order: { createdAt: 'ASC' },
    })

    return {
      success: true,
      order: {
        id: order.id,
        orderNumber: order.id.slice(0, 8).toUpperCase(),
        orderType: order.orderType,
        status: order.status,
      },
      messages: msgs.map((m) => ({
        id: m.id,
        orderId: m.orderId,
        senderType: m.senderType,
        senderName: m.senderName,
        message: m.message,
        attachments: Array.isArray(m.attachments) ? m.attachments : [],
        deliveredAt: m.deliveredAt || m.createdAt,
        readAt: m.readAt || null,
        createdAt: m.createdAt,
      })),
    }
  }

  async sendMessage(
    customer: CustomerSession,
    orderId: string,
    body: { message: string; attachments?: string[] },
  ) {
    const order = await this.orders.findOne({ where: { id: orderId } })
    if (!order) throw new NotFoundException('Order not found.')
    this.assertOwnership(customer, order)

    const text = String(body.message || '').trim()
    if (!text) throw new BadRequestException('Message cannot be empty.')

    const saved = await this.messages.save(
      this.messages.create({
        orderId,
        senderType: 'customer',
        senderName: customer.name,
        senderId: customer.id,
        message: text,
        attachments: Array.isArray(body.attachments) ? body.attachments : [],
        deliveredAt: new Date(),
      }),
    )

    await this.audit.record({
      action: 'customer.message_sent',
      targetResource: 'orders',
      targetId: orderId,
      metadata: { notes: `Customer message sent on order #${orderId.slice(0, 8).toUpperCase()}` },
    })

    this.orderEvents?.emitCreated()

    return { success: true, message: saved }
  }

  async getShipmentTracking(customer: CustomerSession) {
    const orders = await this.getCustomerOrderQuery(customer)
      .andWhere("order.orderType IN ('sourcing', 'shipping')")
      .orderBy('order.createdAt', 'DESC')
      .getMany()

    return {
      success: true,
      shipments: orders.map((o) => {
        const batch = o.batch
        const reqDetails = (o.requestDetails || {}) as Record<string, any>
        const freightType = batch?.freightType || reqDetails.freightType || 'Sea'
        const batchStatus = batch?.status || 'OPEN'

        return {
          orderId: o.id,
          orderNumber: o.id.slice(0, 8).toUpperCase(),
          orderType: o.orderType,
          orderStatus: o.status,
          statusLabel: CUSTOMER_STATUS_LABELS[o.status] || o.status,
          freightType,
          batchId: batch?.batchId || null,
          batchStatus,
          estimatedArrivalAt: batch?.estimatedArrivalAt || null,
          openedAt: batch?.openedAt || null,
          closedAt: batch?.closedAt || null,
          completedAt: batch?.completedAt || null,
          customerName: o.customerName,
          phone: o.phone,
          itemsCount: (o.items || []).length,
          totalAmount: Number(o.totalAmount || 0),
          createdAt: o.createdAt,
        }
      }),
    }
  }

  private assertOwnership(customer: CustomerSession, order: OrderEntity) {
    const isOwner =
      order.customerId === customer.id ||
      order.email.trim().toLowerCase() === customer.email.trim().toLowerCase()

    if (!isOwner) {
      throw new ForbiddenException('Access denied. You do not own this order.')
    }
  }

  private serializeCustomerOrder(order: OrderEntity) {
    const reqDetails = (order.requestDetails || {}) as Record<string, any>
    const freightType = order.batch?.freightType || reqDetails.freightType || null
    const latestQuotation = (order.quotations || [])[0]

    return {
      id: order.id,
      orderNumber: order.id.slice(0, 8).toUpperCase(),
      orderType: order.orderType,
      status: order.status,
      statusLabel: CUSTOMER_STATUS_LABELS[order.status] || order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      mtnTransactionId: order.mtnTransactionId,
      subtotal: Number(order.subtotal || 0),
      deliveryFee: Number(order.deliveryFee || 0),
      totalAmount: Number(order.totalAmount || 0),
      branchId: order.branchId || null,
      branchName: order.branch ? order.branch.name : null,
      freightType,
      batchId: order.batch?.batchId || null,
      batchStatus: order.batch?.status || null,
      itemsCount: (order.items || []).length,
      itemsSummary: (order.items || []).map((i) => `${i.productName} (x${i.quantity})`).join(', '),
      latestQuotationAmount: latestQuotation ? Number(latestQuotation.totalAmount || 0) : null,
      latestQuotationVersion: latestQuotation ? latestQuotation.version : null,
      createdAt: order.createdAt,
    }
  }

  private serializeCustomerOrderDetail(order: OrderEntity) {
    const reqDetails = (order.requestDetails || {}) as Record<string, any>
    const freightType = order.batch?.freightType || reqDetails.freightType || null

    return {
      id: order.id,
      orderNumber: order.id.slice(0, 8).toUpperCase(),
      orderType: order.orderType,
      status: order.status,
      statusLabel: CUSTOMER_STATUS_LABELS[order.status] || order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      mtnTransactionId: order.mtnTransactionId,
      paymentApprovedAt: order.paymentApprovedAt,
      paymentRejectionReason: order.paymentRejectionReason,
      customerName: order.customerName,
      phone: order.phone,
      email: order.email,
      deliveryAddress: order.deliveryAddress,
      branchId: order.branchId || null,
      branchName: order.branch ? order.branch.name : null,
      subtotal: Number(order.subtotal || 0),
      deliveryFee: Number(order.deliveryFee || 0),
      totalAmount: Number(order.totalAmount || 0),
      freightType,
      requestDetails: order.requestDetails,
      batch: order.batch
        ? {
            id: order.batch.id,
            batchId: order.batch.batchId,
            freightType: order.batch.freightType,
            status: order.batch.status,
            estimatedArrivalAt: order.batch.estimatedArrivalAt,
            openedAt: order.batch.openedAt,
            closedAt: order.batch.closedAt,
            completedAt: order.batch.completedAt,
          }
        : null,
      items: (order.items || []).map((i) => ({
        id: i.id,
        productId: i.productId,
        productName: i.productName,
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice || 0),
        totalPrice: Number(i.lineTotal || 0),
      })),
      quotations: (order.quotations || [])
        .sort((a, b) => b.version - a.version)
        .map((q) => ({
          id: q.id,
          version: q.version,
          productCost: Number(q.productCost || 0),
          sourcingFee: Number(q.sourcingFee || 0),
          shippingCost: Number(q.shippingCost || 0),
          totalAmount: Number(q.totalAmount || 0),
          notes: q.notes,
          status: q.status,
          createdAt: q.createdAt,
        })),
      messages: (order.messages || [])
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map((m) => ({
          id: m.id,
          senderType: m.senderType,
          senderName: m.senderName,
          message: m.message,
          attachments: Array.isArray(m.attachments) ? m.attachments : [],
          createdAt: m.createdAt,
        })),
      createdAt: order.createdAt,
    }
  }
}
