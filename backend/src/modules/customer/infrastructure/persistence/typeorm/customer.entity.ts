import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'
import { OrderEntity } from '../../../../orders/infrastructure/persistence/typeorm/order.entity'
import { NotificationEntity } from './notification.entity'
import { BranchEntity } from '../../../../branches/infrastructure/persistence/typeorm/branch.entity'

export interface CustomerSavedAddress {
  id: string
  label: string
  fullName: string
  phoneNumber: string
  addressLine1: string
  district?: string
  city?: string
  isDefault?: boolean
}

export interface CustomerNotificationPreferences {
  orderUpdates: boolean
  quotations: boolean
  promotions: boolean
}

@Entity({ name: 'customers' })
export class CustomerEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ type: 'text' })
  name!: string

  @Column({ type: 'text', unique: true })
  email!: string

  @Column({ type: 'text', default: '' })
  phone!: string

  @Column({ name: 'password_hash', type: 'text' })
  passwordHash!: string

  @Column({ name: 'branch_id', type: 'uuid', nullable: true })
  branchId!: string | null

  @ManyToOne(() => BranchEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'branch_id' })
  branch!: BranchEntity | null

  @Column({ name: 'saved_addresses', type: 'jsonb', default: () => "'[]'::jsonb" })
  savedAddresses!: CustomerSavedAddress[]

  @Column({
    name: 'notification_preferences',
    type: 'jsonb',
    default: () => '\'{"orderUpdates":true,"quotations":true,"promotions":false}\'::jsonb',
  })
  notificationPreferences!: CustomerNotificationPreferences

  @OneToMany(() => OrderEntity, (order) => order.customer)
  orders!: OrderEntity[]

  @OneToMany(() => NotificationEntity, (notification) => notification.customer)
  notifications!: NotificationEntity[]

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null
}
