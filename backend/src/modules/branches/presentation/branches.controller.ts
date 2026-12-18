import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { BranchesService, type CreateBranchDto, type UpdateBranchDto } from '../application/branches.service'
import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard'
import { AccessControlGuard } from '../../auth/presentation/guards/access-control.guard'
import { CurrentUser, Roles } from '../../auth/presentation/auth.decorators'
import type { UserIdentity } from '../../auth/domain/user-account'

@ApiTags('branches')
@Controller('branches')
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  /**
   * Public endpoint for customer registration, checkout, order forms
   */
  @Get()
  listActive() {
    return this.branchesService.listActiveBranches()
  }
}

@ApiTags('branches')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AccessControlGuard)
@Roles('MANAGER')
@Controller('admin/branches')
export class AdminBranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Get()
  listAll() {
    return this.branchesService.listAllBranches()
  }

  @Post()
  create(
    @CurrentUser() actor: UserIdentity,
    @Body() dto: CreateBranchDto,
  ) {
    return this.branchesService.createBranch(actor, dto)
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() actor: UserIdentity,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.branchesService.updateBranch(actor, id, dto)
  }

  @Patch(':id/toggle-status')
  toggleStatus(
    @Param('id') id: string,
    @CurrentUser() actor: UserIdentity,
  ) {
    return this.branchesService.toggleStatus(actor, id)
  }
}
