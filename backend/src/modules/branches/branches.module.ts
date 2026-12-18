import { forwardRef, Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { BranchEntity } from './infrastructure/persistence/typeorm/branch.entity'
import { BranchesService } from './application/branches.service'
import { AdminBranchesController, BranchesController } from './presentation/branches.controller'
import { AuditModule } from '../audit/audit.module'
import { AuthModule } from '../auth/auth.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([BranchEntity]),
    AuditModule,
    forwardRef(() => AuthModule),
  ],
  controllers: [BranchesController, AdminBranchesController],
  providers: [BranchesService],
  exports: [BranchesService, TypeOrmModule],
})
export class BranchesModule {}
