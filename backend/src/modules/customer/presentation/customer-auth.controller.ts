import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { CustomerAuthService, CustomerSession } from '../application/customer-auth.service'
import { CurrentCustomer, CustomerJwtGuard } from './guards/customer-jwt.guard'

@ApiTags('customer-auth')
@Controller('customer/auth')
export class CustomerAuthController {
  constructor(private readonly auth: CustomerAuthService) {}

  @Post('register')
  register(@Body() body: { name?: string; email?: string; phone?: string; password?: string }) {
    return this.auth.register(body)
  }

  @Post('login')
  login(@Body() body: { email?: string; password?: string }) {
    return this.auth.login(body)
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(CustomerJwtGuard)
  me(@CurrentCustomer() customer: CustomerSession) {
    return { success: true, customer }
  }

  @Patch('profile')
  @ApiBearerAuth()
  @UseGuards(CustomerJwtGuard)
  updateProfile(@CurrentCustomer() customer: CustomerSession, @Body() body: any) {
    return this.auth.updateProfile(customer.id, body)
  }

  @Post('change-password')
  @ApiBearerAuth()
  @UseGuards(CustomerJwtGuard)
  changePassword(@CurrentCustomer() customer: CustomerSession, @Body() body: any) {
    return this.auth.changePassword(customer.id, body)
  }
}
