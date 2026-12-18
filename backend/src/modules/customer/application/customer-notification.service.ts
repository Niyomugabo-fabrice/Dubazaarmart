import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { NotificationEntity, NotificationType } from '../infrastructure/persistence/typeorm/notification.entity'
import { CustomerEntity } from '../infrastructure/persistence/typeorm/customer.entity'

export interface CreateNotificationDto {
  customerId?: string
  customerEmail?: string
  title: string
  message: string
  type?: NotificationType
  link?: string
}

@Injectable()
export class CustomerNotificationService {
  constructor(
    @InjectRepository(NotificationEntity)
    private readonly notifications: Repository<NotificationEntity>,
    @InjectRepository(CustomerEntity)
    private readonly customers: Repository<CustomerEntity>,
  ) {}

  async create(dto: CreateNotificationDto): Promise<NotificationEntity | null> {
    let customerId = dto.customerId
    if (!customerId && dto.customerEmail) {
      const cust = await this.customers.findOne({
        where: { email: dto.customerEmail.trim().toLowerCase() },
      })
      if (cust) customerId = cust.id
    }

    if (!customerId) return null

    const notification = this.notifications.create({
      customerId,
      title: dto.title,
      message: dto.message,
      type: dto.type || 'ORDER',
      link: dto.link || null,
      read: false,
    })

    return this.notifications.save(notification)
  }

  async list(customerId: string): Promise<{ notifications: NotificationEntity[]; unreadCount: number }> {
    const [notifications, unreadCount] = await Promise.all([
      this.notifications.find({
        where: { customerId },
        order: { createdAt: 'DESC' },
        take: 50,
      }),
      this.notifications.count({
        where: { customerId, read: false },
      }),
    ])

    return { notifications, unreadCount }
  }

  async markRead(customerId: string, notificationId: string): Promise<boolean> {
    const res = await this.notifications.update({ id: notificationId, customerId }, { read: true })
    return (res.affected ?? 0) > 0
  }

  async markAllRead(customerId: string): Promise<void> {
    await this.notifications.update({ customerId, read: false }, { read: true })
  }
}
