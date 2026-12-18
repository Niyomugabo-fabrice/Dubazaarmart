import { Module, forwardRef } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { CustomerEntity } from './infrastructure/persistence/typeorm/customer.entity'
import { NotificationEntity } from './infrastructure/persistence/typeorm/notification.entity'
import { OrderEntity } from '../orders/infrastructure/persistence/typeorm/order.entity'
import { OrderQuotationEntity } from '../orders/infrastructure/persistence/typeorm/order-quotation.entity'
import { OrderMessageEntity } from '../orders/infrastructure/persistence/typeorm/order-message.entity'
import { CustomerAuthService } from './application/customer-auth.service'
import { CustomerNotificationService } from './application/customer-notification.service'
import { CustomerAccountService } from './application/customer-account.service'
import { CustomerAuthController } from './presentation/customer-auth.controller'
import { CustomerAccountController } from './presentation/customer-account.controller'
import { CustomerJwtGuard } from './presentation/guards/customer-jwt.guard'
import { OrdersModule } from '../orders/orders.module'
import { AuditModule } from '../audit/audit.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CustomerEntity,
      NotificationEntity,
      OrderEntity,
      OrderQuotationEntity,
      OrderMessageEntity,
    ]),
    forwardRef(() => OrdersModule),
    AuditModule,
  ],
  controllers: [CustomerAuthController, CustomerAccountController],
  providers: [
    CustomerAuthService,
    CustomerNotificationService,
    CustomerAccountService,
    CustomerJwtGuard,
  ],
  exports: [CustomerAuthService, CustomerNotificationService, CustomerAccountService],
})
export class CustomerModule {}
