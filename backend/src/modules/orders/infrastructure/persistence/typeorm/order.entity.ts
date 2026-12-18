import { Check, Column, CreateDateColumn, DeleteDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { OrderItemEntity } from './order-item.entity'
import { OrderMessageEntity } from './order-message.entity'
import { OrderQuotationEntity } from './order-quotation.entity'
import { FreightBatchEntity } from '../../../../batches/infrastructure/persistence/typeorm/freight-batch.entity'
import { CustomerEntity } from '../../../../customer/infrastructure/persistence/typeorm/customer.entity'
import { BranchEntity } from '../../../../branches/infrastructure/persistence/typeorm/branch.entity'

@Entity({ name: 'orders' })
@Index('orders_created_at_idx', ['createdAt'])
@Index('orders_status_idx', ['status'])
@Index('orders_payment_status_idx', ['paymentStatus'])
@Index('orders_order_type_idx', ['orderType'])
@Index('orders_mtn_transaction_id_idx', ['mtnTransactionId'])
@Index('orders_customer_id_idx', ['customerId'])
@Check('orders_subtotal_check', 'subtotal >= 0')
@Check('orders_delivery_fee_check', 'delivery_fee >= 0')
@Check('orders_total_amount_check', 'total_amount >= 0')
export class OrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ name: 'customer_id', type: 'uuid', nullable: true })
  customerId!: string | null

  @ManyToOne(() => CustomerEntity, (cust) => cust.orders, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'customer_id' })
  customer!: CustomerEntity | null

  @Column({ name: 'customer_name', type: 'text' })
  customerName!: string

  @Column({ type: 'text' })
  phone!: string

  @Column({ type: 'text' })
  email!: string

  @Column({ name: 'delivery_address', type: 'jsonb', default: () => "'{}'::jsonb" })
  deliveryAddress!: Record<string, unknown>

  @Column({ type: 'text', default: 'PENDING_PAYMENT' })
  status!: string

  @Column({ name: 'payment_status', type: 'text', default: 'PENDING' })
  paymentStatus!: string

  @Column({ name: 'payment_method', type: 'text', default: 'unknown' })
  paymentMethod!: string

  @Column({ name: 'order_type', type: 'text', default: 'shopping' })
  orderType!: string

  @Column({ name: 'mtn_transaction_id', type: 'text', nullable: true })
  mtnTransactionId!: string | null

  @Column({ name: 'payment_approved_at', type: 'timestamptz', nullable: true })
  paymentApprovedAt!: Date | null

  @Column({ name: 'payment_approved_by', type: 'text', nullable: true })
  paymentApprovedBy!: string | null

  @Column({ name: 'payment_rejection_reason', type: 'text', nullable: true })
  paymentRejectionReason!: string | null

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  subtotal!: string

  @Column({ name: 'delivery_fee', type: 'numeric', precision: 14, scale: 2, default: 0 })
  deliveryFee!: string

  @Column({ name: 'total_amount', type: 'numeric', precision: 14, scale: 2 })
  totalAmount!: string

  @Column({ name: 'requested_delivery_time', type: 'timestamptz', nullable: true })
  requestedDeliveryTime!: Date | null

  @Column({ type: 'text', default: 'web' })
  channel!: string

  @Column({ name: 'cancel_reason', type: 'text', nullable: true })
  cancelReason!: string | null

  @Column({ name: 'customer_instructions', type: 'text', nullable: true })
  customerInstructions!: string | null

  @Column({ name: 'admin_notes', type: 'text', default: '' })
  adminNotes!: string

  @Column({ name: 'request_details', type: 'jsonb', default: () => "'{}'::jsonb" })
  requestDetails!: Record<string, unknown>

  @Column({ name: 'batch_id', type: 'uuid', nullable: true })
  batchId!: string | null

  @ManyToOne(() => FreightBatchEntity, (batch) => batch.orders, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'batch_id' })
  batch!: FreightBatchEntity | null

  @Column({ name: 'branch_id', type: 'uuid', nullable: true })
  branchId!: string | null

  @ManyToOne(() => BranchEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'branch_id' })
  branch!: BranchEntity | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null

  @OneToMany(() => OrderItemEntity, (item) => item.order, { cascade: ['insert'] })
  items!: OrderItemEntity[]

  @OneToMany(() => OrderMessageEntity, (msg) => msg.order)
  messages!: OrderMessageEntity[]

  @OneToMany(() => OrderQuotationEntity, (quo) => quo.order)
  quotations!: OrderQuotationEntity[]
}
