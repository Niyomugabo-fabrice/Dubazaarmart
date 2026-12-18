import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { CustomerEntity } from './customer.entity'

export type NotificationType = 'ORDER' | 'QUOTATION' | 'PAYMENT' | 'SHIPMENT' | 'MESSAGE'

@Entity({ name: 'notifications' })
@Index('notifications_customer_id_created_idx', ['customerId', 'createdAt'])
export class NotificationEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ name: 'customer_id', type: 'uuid' })
  customerId!: string

  @Column({ type: 'text' })
  title!: string

  @Column({ type: 'text' })
  message!: string

  @Column({ type: 'text', default: 'ORDER' })
  type!: NotificationType

  @Column({ type: 'text', nullable: true })
  link!: string | null

  @Column({ type: 'boolean', default: false })
  read!: boolean

  @ManyToOne(() => CustomerEntity, (customer) => customer.notifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customer_id' })
  customer!: CustomerEntity

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date
}
