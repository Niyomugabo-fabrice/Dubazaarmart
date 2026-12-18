import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'
import { OrderEntity } from '../../../../orders/infrastructure/persistence/typeorm/order.entity'

export type FreightType = 'Sea' | 'Air'
export type FreightBatchStatus = 'OPEN' | 'CLOSED' | 'IN_TRANSIT' | 'ARRIVED' | 'COMPLETED'

@Entity('freight_batches')
@Index(['freightType', 'status'])
export class FreightBatchEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ name: 'batch_id', type: 'text', unique: true })
  batchId!: string

  @Column({ name: 'freight_type', type: 'text' })
  freightType!: FreightType

  @Column({ type: 'text', default: 'OPEN' })
  status!: FreightBatchStatus

  @Column({ name: 'opened_at', type: 'timestamptz', default: () => 'now()' })
  openedAt!: Date

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt!: Date | null

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null

  @Column({ name: 'estimated_arrival_at', type: 'timestamptz', nullable: true })
  estimatedArrivalAt!: Date | null

  @Column({ type: 'text', default: '' })
  notes!: string

  @OneToMany(() => OrderEntity, (order) => order.batch)
  orders!: OrderEntity[]

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date
}
