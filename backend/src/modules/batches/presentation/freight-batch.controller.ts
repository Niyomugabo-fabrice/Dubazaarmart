import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import type { Request } from 'express'
import { FreightBatchService } from '../application/freight-batch.service'
import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard'
import { AccessControlGuard } from '../../auth/presentation/guards/access-control.guard'
import { CurrentUser, Permissions, Roles } from '../../auth/presentation/auth.decorators'
import type { UserIdentity } from '../../auth/domain/user-account'
import type { FreightBatchStatus, FreightType } from '../infrastructure/persistence/typeorm/freight-batch.entity'

@ApiTags('freight-batches')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AccessControlGuard)
@Roles('MANAGER', 'STAFF')
@Controller('admin/batches')
export class FreightBatchController {
  constructor(private readonly batchService: FreightBatchService) {}

  @Get()
  @Permissions('batches.view')
  async listBatches(
    @Query('freightType') freightType?: string,
    @Query('status') status?: string,
  ) {
    return this.batchService.listBatches({ freightType, status })
  }

  @Get(':id')
  @Permissions('batches.view')
  async getBatchDetail(@Param('id') id: string) {
    return this.batchService.getBatchDetail(id)
  }

  @Post()
  @Permissions('batches.manage')
  async createBatch(
    @Body() body: { freightType: FreightType; notes?: string },
    @CurrentUser() user: UserIdentity | undefined,
    @Req() request: Request & { auditLogged?: boolean },
  ) {
    request.auditLogged = true
    return this.batchService.createManualBatch(body.freightType, body.notes, user)
  }

  @Patch(':id/status')
  @Permissions('batches.manage')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: FreightBatchStatus; notes?: string },
    @CurrentUser() user: UserIdentity | undefined,
    @Req() request: Request & { auditLogged?: boolean },
  ) {
    request.auditLogged = true
    return this.batchService.updateBatchStatus(id, body.status, body.notes, user)
  }
}
