import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { BranchEntity, type BranchStatus } from '../infrastructure/persistence/typeorm/branch.entity'
import { AuditService } from '../../audit/application/audit.service'
import type { UserIdentity } from '../../auth/domain/user-account'

export interface CreateBranchDto {
  name: string
  district: string
  address: string
  phone: string
  status?: BranchStatus
}

export interface UpdateBranchDto {
  name?: string
  district?: string
  address?: string
  phone?: string
  status?: BranchStatus
}

@Injectable()
export class BranchesService {
  constructor(
    @InjectRepository(BranchEntity)
    private readonly branchRepo: Repository<BranchEntity>,
    private readonly audit: AuditService,
  ) {}

  /**
   * Public list of active branches for registration and checkout
   */
  async listActiveBranches(): Promise<BranchEntity[]> {
    return this.branchRepo.find({
      where: { status: 'ACTIVE' },
      order: { isDefault: 'DESC', name: 'ASC' },
    })
  }

  /**
   * Admin list of all branches
   */
  async listAllBranches(): Promise<BranchEntity[]> {
    return this.branchRepo.find({
      order: { isDefault: 'DESC', createdAt: 'ASC' },
    })
  }

  async findById(id: string): Promise<BranchEntity | null> {
    return this.branchRepo.findOneBy({ id })
  }

  async createBranch(actor: UserIdentity, dto: CreateBranchDto): Promise<BranchEntity> {
    const name = dto.name?.trim()
    if (!name) throw new BadRequestException('Branch name is required.')

    const existing = await this.branchRepo.findOne({
      where: { name },
    })
    if (existing) {
      throw new ConflictException(`Branch with name "${name}" already exists.`)
    }

    const branch = this.branchRepo.create({
      name,
      district: dto.district?.trim() || '',
      address: dto.address?.trim() || '',
      phone: dto.phone?.trim() || '',
      status: dto.status || 'ACTIVE',
      isDefault: false,
    })

    const saved = await this.branchRepo.save(branch)

    await this.audit.record({
      actorUserId: actor.id,
      actorName: actor.name,
      action: 'branch.created',
      targetResource: 'branch',
      targetId: saved.id,
      recordNumber: saved.name,
      newValues: {
        name: saved.name,
        district: saved.district,
        address: saved.address,
        phone: saved.phone,
        status: saved.status,
      },
    })

    return saved
  }

  async updateBranch(actor: UserIdentity, id: string, dto: UpdateBranchDto): Promise<BranchEntity> {
    const branch = await this.findById(id)
    if (!branch) throw new NotFoundException('Branch not found.')

    const oldValues: Record<string, unknown> = {
      name: branch.name,
      district: branch.district,
      address: branch.address,
      phone: branch.phone,
      status: branch.status,
    }

    if (dto.name !== undefined) {
      const name = dto.name.trim()
      if (!name) throw new BadRequestException('Branch name cannot be empty.')
      if (name.toLowerCase() !== branch.name.toLowerCase()) {
        const existing = await this.branchRepo.findOne({ where: { name } })
        if (existing && existing.id !== id) {
          throw new ConflictException(`Branch with name "${name}" already exists.`)
        }
      }
      branch.name = name
    }

    if (dto.district !== undefined) branch.district = dto.district.trim()
    if (dto.address !== undefined) branch.address = dto.address.trim()
    if (dto.phone !== undefined) branch.phone = dto.phone.trim()
    if (dto.status !== undefined) branch.status = dto.status

    const saved = await this.branchRepo.save(branch)

    await this.audit.record({
      actorUserId: actor.id,
      actorName: actor.name,
      action: 'branch.updated',
      targetResource: 'branch',
      targetId: saved.id,
      recordNumber: saved.name,
      oldValues,
      newValues: {
        name: saved.name,
        district: saved.district,
        address: saved.address,
        phone: saved.phone,
        status: saved.status,
      },
    })

    return saved
  }

  async toggleStatus(actor: UserIdentity, id: string): Promise<BranchEntity> {
    const branch = await this.findById(id)
    if (!branch) throw new NotFoundException('Branch not found.')
    if (branch.isDefault) {
      throw new BadRequestException('The default Head Office branch cannot be deactivated.')
    }

    const nextStatus: BranchStatus = branch.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    branch.status = nextStatus
    const saved = await this.branchRepo.save(branch)

    await this.audit.record({
      actorUserId: actor.id,
      actorName: actor.name,
      action: nextStatus === 'ACTIVE' ? 'branch.activated' : 'branch.deactivated',
      targetResource: 'branch',
      targetId: saved.id,
      recordNumber: saved.name,
      newValues: { status: nextStatus },
    })

    return saved
  }
}
