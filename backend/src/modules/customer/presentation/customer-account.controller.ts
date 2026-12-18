import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { CustomerAccountService } from '../application/customer-account.service'
import { CustomerNotificationService } from '../application/customer-notification.service'
import { CustomerSession } from '../application/customer-auth.service'
import { CurrentCustomer, CustomerJwtGuard } from './guards/customer-jwt.guard'

@ApiTags('customer-account')
@ApiBearerAuth()
@UseGuards(CustomerJwtGuard)
@Controller('customer/account')
export class CustomerAccountController {
  constructor(
    private readonly account: CustomerAccountService,
    private readonly notifications: CustomerNotificationService,
  ) {}

  @Get('dashboard')
  getDashboard(@CurrentCustomer() customer: CustomerSession) {
    return this.account.getDashboard(customer)
  }

  @Get('orders')
  getOrders(
    @CurrentCustomer() customer: CustomerSession,
    @Query('tab') tab?: string,
    @Query('status') status?: string,
    @Query('freightType') freightType?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.account.getOrders(customer, {
      tab,
      status,
      freightType,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    })
  }

  @Get('orders/:id')
  getOrderById(@CurrentCustomer() customer: CustomerSession, @Param('id') id: string) {
    return this.account.getOrderById(customer, id)
  }

  @Get('quotations')
  getQuotations(@CurrentCustomer() customer: CustomerSession) {
    return this.account.getQuotations(customer)
  }

  @Post('orders/:id/accept-quotation')
  acceptQuotation(
    @CurrentCustomer() customer: CustomerSession,
    @Param('id') id: string,
    @Body() body: { mtnTransactionId: string },
  ) {
    return this.account.acceptQuotation(customer, id, body)
  }

  @Post('orders/:id/ask-quotation-changes')
  askQuotationChanges(
    @CurrentCustomer() customer: CustomerSession,
    @Param('id') id: string,
    @Body() body: { feedback: string },
  ) {
    return this.account.askQuotationChanges(customer, id, body)
  }

  @Post('orders/:id/decline-quotation')
  declineQuotation(
    @CurrentCustomer() customer: CustomerSession,
    @Param('id') id: string,
    @Body() body: { reason?: string },
  ) {
    return this.account.declineQuotation(customer, id, body)
  }

  @Get('payments')
  getPayments(@CurrentCustomer() customer: CustomerSession) {
    return this.account.getPayments(customer)
  }

  @Post('orders/:id/retry-payment')
  retryPayment(
    @CurrentCustomer() customer: CustomerSession,
    @Param('id') id: string,
    @Body() body: { mtnTransactionId: string },
  ) {
    return this.account.retryPayment(customer, id, body)
  }

  @Get('orders/:id/messages')
  getMessages(@CurrentCustomer() customer: CustomerSession, @Param('id') id: string) {
    return this.account.getMessages(customer, id)
  }

  @Post('orders/:id/messages')
  sendMessage(
    @CurrentCustomer() customer: CustomerSession,
    @Param('id') id: string,
    @Body() body: { message: string; attachments?: string[] },
  ) {
    return this.account.sendMessage(customer, id, body)
  }

  @Get('track-shipment')
  getShipmentTracking(@CurrentCustomer() customer: CustomerSession) {
    return this.account.getShipmentTracking(customer)
  }

  @Get('notifications')
  getNotifications(@CurrentCustomer() customer: CustomerSession) {
    return this.notifications.list(customer.id)
  }

  @Patch('notifications/:id/read')
  markNotificationRead(@CurrentCustomer() customer: CustomerSession, @Param('id') id: string) {
    return this.notifications.markRead(customer.id, id)
  }

  @Post('notifications/mark-all-read')
  markAllNotificationsRead(@CurrentCustomer() customer: CustomerSession) {
    return this.notifications.markAllRead(customer.id)
  }
}
