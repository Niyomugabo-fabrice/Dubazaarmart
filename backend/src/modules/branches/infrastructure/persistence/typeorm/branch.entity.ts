import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

export type BranchStatus = 'ACTIVE' | 'INACTIVE'

@Entity({ name: 'branches' })
export class BranchEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ type: 'text' })
  name!: string

  @Column({ type: 'text', default: '' })
  district!: string

  @Column({ type: 'text', default: '' })
  address!: string

  @Column({ type: 'text', default: '' })
  phone!: string

  @Column({ type: 'text', default: 'ACTIVE' })
  status!: BranchStatus

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault!: boolean

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date
}
