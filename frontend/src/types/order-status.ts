export const ORDER_TYPES = ['shipping', 'sourcing', 'wholesale', 'shopping'] as const
export type OrderType = (typeof ORDER_TYPES)[number]

/**
 * Standard Order Statuses across the entire Dubazaarmart system:
 *
 * UNPAID:
 * - RECEIVED: Initial request received (sourcing/shipping quote or unpaid retail order)
 * - UNDER_NEGOTIATION: Discussion underway between staff and customer
 * - QUOTATION_SENT: Staff sent quotation with breakdown
 * - WAITING_APPROVAL: Customer submitted payment/MoMo reference, waiting for staff approval
 *
 * PAID:
 * - PENDING: Approved & paid, currently being sourced/shipped/prepared
 * - DELIVERED: Successfully fulfilled and handed over to customer
 *
 * OTHER:
 * - CANCELLED: Order cancelled by staff or customer
 */
export const ORDER_STATUS = {
  // Unpaid
  RECEIVED: 'RECEIVED',
  UNDER_NEGOTIATION: 'UNDER_NEGOTIATION',
  QUOTATION_SENT: 'QUOTATION_SENT',
  WAITING_APPROVAL: 'WAITING_APPROVAL',

  // Paid
  PENDING: 'PENDING',
  DELIVERED: 'DELIVERED',

  // Other
  CANCELLED: 'CANCELLED',
} as const

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS]

export const ORDER_STATUS_GROUPS = {
  UNPAID: [
    ORDER_STATUS.RECEIVED,
    ORDER_STATUS.UNDER_NEGOTIATION,
    ORDER_STATUS.QUOTATION_SENT,
    ORDER_STATUS.WAITING_APPROVAL,
  ],
  PAID: [
    ORDER_STATUS.PENDING,
    ORDER_STATUS.DELIVERED,
  ],
  OTHER: [
    ORDER_STATUS.CANCELLED,
  ],
} as const

export const ORDER_PAYMENT_STATUS = {
  UNPAID: 'UNPAID',
  WAITING_APPROVAL: 'WAITING_APPROVAL',
  PENDING: 'PENDING',
  PAID: 'PAID',
  REJECTED: 'REJECTED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
} as const

export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUS)[keyof typeof ORDER_PAYMENT_STATUS]

/**
 * Order status display metadata (labels, group, color styling)
 */
export const ORDER_STATUS_META: Record<
  string,
  { label: string; group: 'unpaid' | 'paid' | 'other'; color: string; description: string }
> = {
  [ORDER_STATUS.RECEIVED]: {
    label: 'Received',
    group: 'unpaid',
    color: '#0284C7',
    description: 'Order or quote request received',
  },
  [ORDER_STATUS.UNDER_NEGOTIATION]: {
    label: 'Under negotiation',
    group: 'unpaid',
    color: '#8B5CF6',
    description: 'Discussion in progress',
  },
  [ORDER_STATUS.QUOTATION_SENT]: {
    label: 'Quotation sent',
    group: 'unpaid',
    color: '#D97706',
    description: 'Quotation sent to customer',
  },
  [ORDER_STATUS.WAITING_APPROVAL]: {
    label: 'Waiting for payment approval',
    group: 'unpaid',
    color: '#F59E0B',
    description: 'MoMo transaction submitted, awaiting verification',
  },
  [ORDER_STATUS.PENDING]: {
    label: 'Pending (being sourced/shipped)',
    group: 'paid',
    color: '#2563EB',
    description: 'Paid and in fulfillment/procurement',
  },
  [ORDER_STATUS.DELIVERED]: {
    label: 'Delivered',
    group: 'paid',
    color: '#059669',
    description: 'Completed and delivered to customer',
  },
  [ORDER_STATUS.CANCELLED]: {
    label: 'Cancelled',
    group: 'other',
    color: '#DC2626',
    description: 'Order cancelled',
  },
}
