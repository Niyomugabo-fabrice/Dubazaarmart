import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import bcrypt from 'bcryptjs'
import jwt, { type JwtPayload } from 'jsonwebtoken'
import { CustomerEntity, CustomerNotificationPreferences, CustomerSavedAddress } from '../infrastructure/persistence/typeorm/customer.entity'
import { OrderEntity } from '../../orders/infrastructure/persistence/typeorm/order.entity'
import { AuditService } from '../../audit/application/audit.service'

export interface CustomerSession {
  id: string
  name: string
  email: string
  phone: string
  branchId?: string | null
  branchName?: string | null
  savedAddresses: CustomerSavedAddress[]
  notificationPreferences: CustomerNotificationPreferences
}

interface CustomerTokenClaims extends JwtPayload {
  sub: string
  email: string
  role: 'CUSTOMER'
}

@Injectable()
export class CustomerAuthService {
  private readonly jwtSecret: string

  constructor(
    @InjectRepository(CustomerEntity)
    private readonly customers: Repository<CustomerEntity>,
    @InjectRepository(OrderEntity)
    private readonly orders: Repository<OrderEntity>,
    private readonly audit: AuditService,
    config: ConfigService,
  ) {
    this.jwtSecret = config.getOrThrow<string>('JWT_SECRET')
  }

  async register(body: { name?: string; email?: string; phone?: string; password?: string; branchId?: string }) {
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const phone = String(body.phone || '').trim()
    const password = String(body.password || '')
    const branchId = typeof body.branchId === 'string' && body.branchId.trim() ? body.branchId.trim() : null

    if (!name) throw new BadRequestException('Full name is required.')
    if (!email || !email.includes('@')) throw new BadRequestException('Valid email address is required.')
    if (password.length < 8) throw new BadRequestException('Password must be at least 8 characters long.')

    const existing = await this.customers.findOne({ where: { email } })
    if (existing) {
      throw new ConflictException('An account with this email already exists.')
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const customer = this.customers.create({
      name,
      email,
      phone,
      branchId,
      passwordHash,
      savedAddresses: [],
      notificationPreferences: {
        orderUpdates: true,
        quotations: true,
        promotions: false,
      },
    })

    const saved = await this.customers.save(customer)

    // Auto-link previous orders placed with this email or phone
    try {
      await this.orders
        .createQueryBuilder()
        .update(OrderEntity)
        .set({ customerId: saved.id })
        .where('customer_id IS NULL AND (LOWER(email) = :email OR phone = :phone)', {
          email,
          phone: phone || '___none___',
        })
        .execute()
    } catch {
      // Best effort linking
    }

    const token = this.generateToken(saved)
    return {
      success: true,
      token,
      customer: this.serializeCustomer(saved),
    }
  }

  async login(body: { email?: string; password?: string }) {
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')

    if (!email || !password) {
      throw new BadRequestException('Email and password are required.')
    }

    const customer = await this.customers.findOne({ where: { email } })
    if (!customer || customer.deletedAt) {
      throw new UnauthorizedException('Invalid email or password.')
    }

    const valid = await bcrypt.compare(password, customer.passwordHash)
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password.')
    }

    // Auto-link any previous unlinked orders
    try {
      await this.orders
        .createQueryBuilder()
        .update(OrderEntity)
        .set({ customerId: customer.id })
        .where('customer_id IS NULL AND (LOWER(email) = :email OR (phone != \'\' AND phone = :phone))', {
          email,
          phone: customer.phone,
        })
        .execute()
    } catch {
      // Best effort linking
    }

    const token = this.generateToken(customer)
    return {
      success: true,
      token,
      customer: this.serializeCustomer(customer),
    }
  }

  async getProfile(customerId: string): Promise<CustomerSession> {
    const customer = await this.customers.findOne({
      where: { id: customerId },
      relations: { branch: true },
    })
    if (!customer || customer.deletedAt) {
      throw new NotFoundException('Customer account not found.')
    }
    return this.serializeCustomer(customer)
  }

  async updateProfile(
    customerId: string,
    body: {
      name?: string
      phone?: string
      branchId?: string | null
      savedAddresses?: CustomerSavedAddress[]
      notificationPreferences?: CustomerNotificationPreferences
    },
  ): Promise<CustomerSession> {
    const customer = await this.customers.findOne({
      where: { id: customerId },
      relations: { branch: true },
    })
    if (!customer || customer.deletedAt) {
      throw new NotFoundException('Customer account not found.')
    }

    const oldBranchId = customer.branchId

    if (body.name !== undefined) customer.name = String(body.name).trim() || customer.name
    if (body.phone !== undefined) customer.phone = String(body.phone).trim()
    if (body.branchId !== undefined) {
      customer.branchId = body.branchId ? String(body.branchId).trim() : null
    }
    if (Array.isArray(body.savedAddresses)) customer.savedAddresses = body.savedAddresses
    if (body.notificationPreferences && typeof body.notificationPreferences === 'object') {
      customer.notificationPreferences = {
        orderUpdates: Boolean(body.notificationPreferences.orderUpdates),
        quotations: Boolean(body.notificationPreferences.quotations),
        promotions: Boolean(body.notificationPreferences.promotions),
      }
    }

    const updated = await this.customers.save(customer)

    if (oldBranchId !== customer.branchId) {
      await this.audit.record({
        action: 'customer.branch_changed',
        targetResource: 'customer',
        targetId: customer.id,
        recordNumber: customer.email,
        oldValues: { branchId: oldBranchId },
        newValues: { branchId: customer.branchId },
        metadata: { name: customer.name },
      })
    }

    const fresh = await this.customers.findOne({
      where: { id: customerId },
      relations: { branch: true },
    })

    return this.serializeCustomer(fresh || updated)
  }

  async changePassword(customerId: string, body: { currentPassword?: string; newPassword?: string }) {
    const currentPassword = String(body.currentPassword || '')
    const newPassword = String(body.newPassword || '')

    if (!currentPassword || !newPassword) {
      throw new BadRequestException('Current password and new password are required.')
    }
    if (newPassword.length < 8) {
      throw new BadRequestException('New password must be at least 8 characters long.')
    }

    const customer = await this.customers.findOne({ where: { id: customerId } })
    if (!customer || customer.deletedAt) {
      throw new NotFoundException('Customer account not found.')
    }

    const valid = await bcrypt.compare(currentPassword, customer.passwordHash)
    if (!valid) {
      throw new BadRequestException('Current password is incorrect.')
    }

    customer.passwordHash = await bcrypt.hash(newPassword, 12)
    await this.customers.save(customer)

    return { success: true, message: 'Password changed successfully.' }
  }

  verifyToken(token: string): CustomerTokenClaims | null {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as CustomerTokenClaims
      if (decoded && decoded.role === 'CUSTOMER' && decoded.sub) {
        return decoded
      }
      return null
    } catch {
      return null
    }
  }

  private generateToken(customer: CustomerEntity): string {
    return jwt.sign(
      {
        sub: customer.id,
        email: customer.email,
        role: 'CUSTOMER',
      },
      this.jwtSecret,
      { expiresIn: '30d' },
    )
  }

  serializeCustomer(customer: CustomerEntity): CustomerSession {
    return {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      branchId: customer.branchId || null,
      branchName: customer.branch ? customer.branch.name : null,
      savedAddresses: Array.isArray(customer.savedAddresses) ? customer.savedAddresses : [],
      notificationPreferences: customer.notificationPreferences || {
        orderUpdates: true,
        quotations: true,
        promotions: false,
      },
    }
  }
}
