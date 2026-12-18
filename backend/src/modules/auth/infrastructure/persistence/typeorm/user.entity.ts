import { Column, CreateDateColumn, DeleteDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'
import type { StaffPermission, UserRole, UserStatus } from '../../../domain/user-account'
import { BranchEntity } from '../../../../branches/infrastructure/persistence/typeorm/branch.entity'

@Entity({ name: 'users' })
@Index('users_role_status_idx', ['role', 'status'])
@Index('users_worker_role_idx', ['workerRole'])
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ name: 'first_name', type: 'text' })
  firstName!: string

  @Column({ name: 'last_name', type: 'text', default: '' })
  lastName!: string

  @Column({ type: 'text' })
  email!: string

  @Column({ name: 'phone_number', type: 'text', nullable: true })
  phoneNumber!: string | null

  @Column({ name: 'password_hash', type: 'text', select: false })
  passwordHash!: string

  @Column({ type: 'text' })
  role!: UserRole

  @Column({ name: 'worker_role', type: 'text', nullable: true, default: 'STAFF' })
  workerRole!: string | null

  @Column({ type: 'text', default: 'PENDING' })
  status!: UserStatus

  @Column({ name: 'email_verified', type: 'boolean', default: false })
  emailVerified!: boolean

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  permissions!: StaffPermission[]

  @Column({ name: 'branch_id', type: 'uuid', nullable: true })
  branchId!: string | null

  @ManyToOne(() => BranchEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'branch_id' })
  branch!: BranchEntity | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date

  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt!: Date | null

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null
}
