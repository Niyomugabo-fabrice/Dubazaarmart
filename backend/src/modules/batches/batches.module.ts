import { forwardRef, Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { FreightBatchEntity } from './infrastructure/persistence/typeorm/freight-batch.entity'
import { OrderEntity } from '../orders/infrastructure/persistence/typeorm/order.entity'
import { FREIGHT_BATCH_REPOSITORY } from './domain/freight-batch.repository'
import { TypeOrmFreightBatchRepository } from './infrastructure/persistence/typeorm/typeorm-freight-batch.repository'
import { FreightBatchService } from './application/freight-batch.service'
import { FreightBatchController } from './presentation/freight-batch.controller'
import { AuditModule } from '../audit/audit.module'
import { AuthModule } from '../auth/auth.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([FreightBatchEntity, OrderEntity]),
    AuditModule,
    forwardRef(() => AuthModule),
  ],
  controllers: [FreightBatchController],
  providers: [
    {
      provide: FREIGHT_BATCH_REPOSITORY,
      useClass: TypeOrmFreightBatchRepository,
    },
    FreightBatchService,
  ],
  exports: [FreightBatchService, FREIGHT_BATCH_REPOSITORY],
})
export class FreightBatchesModule {}
