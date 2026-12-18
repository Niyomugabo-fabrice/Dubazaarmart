import { customerApiFetch } from '../store/customerAuthStore'
import { CustomerSavedAddress, CustomerNotificationPreferences } from '../store/customerAuthStore'

export interface CustomerDashboardSummary {
  activeOrders: number
  quotationsWaiting: number
  paymentsWaiting: number
  deliveredOrders: number
}

export interface CustomerAttentionItem {
  id: string
  orderId: string
  orderNumber: string
  title: string
  description: string
  actionType: 'QUOTATION' | 'PAYMENT' | 'MESSAGE'
  link: string
  createdAt: string
}

export interface CustomerOrderSummary {
  id: string
  orderNumber: string
  orderType: 'shopping' | 'wholesale' | 'sourcing' | 'shipping'
  status: string
  statusLabel: string
  paymentStatus: string
  paymentMethod: string
  mtnTransactionId: string | null
  subtotal: number
  deliveryFee: number
  totalAmount: number
  freightType: 'Sea' | 'Air' | null
  batchId: string | null
  batchStatus: string | null
  itemsCount: number
  itemsSummary: string
  latestQuotationAmount: number | null
  latestQuotationVersion: number | null
  createdAt: string
}

export interface CustomerOrderDetail {
  id: string
  orderNumber: string
  orderType: 'shopping' | 'wholesale' | 'sourcing' | 'shipping'
  status: string
  statusLabel: string
  paymentStatus: string
  paymentMethod: string
  mtnTransactionId: string | null
  paymentApprovedAt: string | null
  paymentRejectionReason: string | null
  customerName: string
  phone: string
  email: string
  deliveryAddress: Record<string, unknown>
  subtotal: number
  deliveryFee: number
  totalAmount: number
  freightType: 'Sea' | 'Air' | null
  requestDetails: Record<string, unknown>
  batch: {
    id: string
    batchId: string
    freightType: string
    status: string
    estimatedArrivalAt: string | null
    openedAt: string
    closedAt: string | null
    completedAt: string | null
  } | null
  items: Array<{
    id: string
    productId: string | null
    productName: string
    quantity: number
    unitPrice: number
    totalPrice: number
  }>
  quotations: Array<{
    id: string
    version: number
    productCost: number
    sourcingFee: number
    shippingCost: number
    totalAmount: number
    notes: string | null
    status: string
    createdAt: string
  }>
  messages: Array<{
    id: string
    senderType: 'customer' | 'staff' | 'system'
    senderName: string
    message: string
    attachments: string[]
    createdAt: string
  }>
  createdAt: string
}

export interface CustomerQuotationItem {
  id: string
  orderId: string
  orderNumber: string
  orderType: string
  customerName: string
  version: number
  productCost: number
  sourcingFee: number
  shippingCost: number
  totalAmount: number
  notes: string | null
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'SUPERSEDED'
  createdAt: string
  orderStatus: string
  paymentStatus: string
  mtnTransactionId: string | null
}

export interface CustomerPaymentItem {
  id: string
  orderId: string
  orderNumber: string
  orderType: string
  totalAmount: number
  mtnTransactionId: string
  paymentStatus: string
  paymentApprovedAt: string | null
  paymentApprovedBy: string | null
  paymentRejectionReason: string | null
  createdAt: string
}

export interface CustomerShipmentItem {
  orderId: string
  orderNumber: string
  orderType: string
  orderStatus: string
  statusLabel: string
  freightType: 'Sea' | 'Air'
  batchId: string | null
  batchStatus: 'OPEN' | 'CLOSED' | 'IN_TRANSIT' | 'ARRIVED' | 'COMPLETED'
  estimatedArrivalAt: string | null
  openedAt: string | null
  closedAt: string | null
  completedAt: string | null
  customerName: string
  phone: string
  itemsCount: number
  totalAmount: number
  createdAt: string
}

export interface CustomerNotificationItem {
  id: string
  title: string
  message: string
  type: 'ORDER' | 'QUOTATION' | 'PAYMENT' | 'SHIPMENT' | 'MESSAGE'
  link: string | null
  read: boolean
  createdAt: string
}

export async function fetchCustomerDashboard() {
  const res = await customerApiFetch('/customer/account/dashboard')
  if (!res.ok) throw new Error('Failed to load dashboard')
  return (await res.json()) as {
    success: boolean
    summary: CustomerDashboardSummary
    needsAttention: CustomerAttentionItem[]
    recentOrders: CustomerOrderSummary[]
  }
}

export async function fetchCustomerOrders(params: {
  tab?: string
  status?: string
  freightType?: string
  search?: string
  page?: number
}) {
  const q = new URLSearchParams()
  if (params.tab) q.set('tab', params.tab)
  if (params.status) q.set('status', params.status)
  if (params.freightType) q.set('freightType', params.freightType)
  if (params.search) q.set('search', params.search)
  if (params.page) q.set('page', String(params.page))

  const res = await customerApiFetch(`/customer/account/orders?${q.toString()}`)
  if (!res.ok) throw new Error('Failed to load orders')
  return (await res.json()) as {
    success: boolean
    orders: CustomerOrderSummary[]
    total: number
    page: number
    pageSize: number
    totalPages: number
  }
}

export async function fetchCustomerOrderDetail(orderId: string) {
  const res = await customerApiFetch(`/customer/account/orders/${orderId}`)
  if (!res.ok) throw new Error('Failed to load order details')
  const data = await res.json()
  return data.order as CustomerOrderDetail
}

export async function fetchCustomerQuotations() {
  const res = await customerApiFetch('/customer/account/quotations')
  if (!res.ok) throw new Error('Failed to load quotations')
  const data = await res.json()
  return (data.quotations || []) as CustomerQuotationItem[]
}

export async function acceptCustomerQuotation(orderId: string, mtnTransactionId: string) {
  const res = await customerApiFetch(`/customer/account/orders/${orderId}/accept-quotation`, {
    method: 'POST',
    body: JSON.stringify({ mtnTransactionId }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message || 'Failed to accept quotation')
  return data
}

export async function askCustomerQuotationChanges(orderId: string, feedback: string) {
  const res = await customerApiFetch(`/customer/account/orders/${orderId}/ask-quotation-changes`, {
    method: 'POST',
    body: JSON.stringify({ feedback }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message || 'Failed to submit feedback')
  return data
}

export async function declineCustomerQuotation(orderId: string, reason?: string) {
  const res = await customerApiFetch(`/customer/account/orders/${orderId}/decline-quotation`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message || 'Failed to decline quotation')
  return data
}

export async function fetchCustomerPayments() {
  const res = await customerApiFetch('/customer/account/payments')
  if (!res.ok) throw new Error('Failed to load payments')
  const data = await res.json()
  return (data.payments || []) as CustomerPaymentItem[]
}

export async function retryCustomerPayment(orderId: string, mtnTransactionId: string) {
  const res = await customerApiFetch(`/customer/account/orders/${orderId}/retry-payment`, {
    method: 'POST',
    body: JSON.stringify({ mtnTransactionId }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message || 'Failed to retry payment')
  return data
}

export async function fetchCustomerMessages(orderId: string) {
  const res = await customerApiFetch(`/customer/account/orders/${orderId}/messages`)
  if (!res.ok) throw new Error('Failed to load conversation')
  return (await res.json()) as {
    success: boolean
    order: { id: string; orderNumber: string; orderType: string; status: string }
    messages: Array<{
      id: string
      orderId: string
      senderType: 'customer' | 'staff' | 'system'
      senderName: string
      message: string
      attachments: string[]
      deliveredAt?: string | null
      readAt?: string | null
      createdAt: string
    }>
  }
}

export async function sendCustomerMessage(orderId: string, message: string, attachments?: string[]) {
  const res = await customerApiFetch(`/customer/account/orders/${orderId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ message, attachments }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message || 'Failed to send message')
  return data
}

export async function fetchCustomerShipments() {
  const res = await customerApiFetch('/customer/account/track-shipment')
  if (!res.ok) throw new Error('Failed to load shipment tracking')
  const data = await res.json()
  return (data.shipments || []) as CustomerShipmentItem[]
}

export async function fetchCustomerNotifications() {
  const res = await customerApiFetch('/customer/account/notifications')
  if (!res.ok) throw new Error('Failed to load notifications')
  const data = await res.json()
  return data as {
    notifications: CustomerNotificationItem[]
    unreadCount: number
  }
}

export async function markCustomerNotificationRead(notificationId: string) {
  const res = await customerApiFetch(`/customer/account/notifications/${notificationId}/read`, {
    method: 'PATCH',
  })
  return res.ok
}

export async function markAllCustomerNotificationsRead() {
  const res = await customerApiFetch('/customer/account/notifications/mark-all-read', {
    method: 'POST',
  })
  return res.ok
}

export async function updateCustomerProfile(data: {
  name?: string
  phone?: string
  branchId?: string | null
  savedAddresses?: CustomerSavedAddress[]
  notificationPreferences?: CustomerNotificationPreferences
}) {
  const res = await customerApiFetch('/customer/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
  const resData = await res.json()
  if (!res.ok) throw new Error(resData.message || 'Failed to update profile')
  return resData
}

export async function changeCustomerPassword(data: {
  currentPassword: string
  newPassword: string
}) {
  const res = await customerApiFetch('/customer/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(data),
  })
  const resData = await res.json()
  if (!res.ok) throw new Error(resData.message || 'Failed to change password')
  return resData
}
