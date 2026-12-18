import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common'
import type { Request } from 'express'
import { CustomerAuthService, CustomerSession } from '../../application/customer-auth.service'

export interface AuthenticatedCustomerRequest extends Request {
  customer?: CustomerSession
}

@Injectable()
export class CustomerJwtGuard implements CanActivate {
  constructor(private readonly auth: CustomerAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedCustomerRequest>()
    const header = request.headers.authorization
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Customer authorization required.')
    }

    const token = header.slice(7).trim()
    const claims = this.auth.verifyToken(token)
    if (!claims) {
      throw new UnauthorizedException('Invalid or expired customer token.')
    }

    const profile = await this.auth.getProfile(claims.sub)
    if (!profile) {
      throw new UnauthorizedException('Customer account not found.')
    }

    request.customer = profile
    return true
  }
}

export const CurrentCustomer = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CustomerSession => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedCustomerRequest>()
    if (!request.customer) {
      throw new UnauthorizedException('Customer not authenticated.')
    }
    return request.customer
  },
)
