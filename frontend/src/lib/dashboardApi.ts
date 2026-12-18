import { apiFetch, apiUrl, getStoredAdminSession, mediaUrl } from "../services/api-client"

function getAdminAuthHeaders(): Record<string, string> {
  const token = getStoredAdminSession().token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type DashboardStat = {
  label: string

  value: string

  change: string

  icon: string

  up: boolean
}

export type DashboardOrder = {
  id: string

  customer: string

  amount: number

  status: string

  date: string

  items: number
}

export type DashboardProduct = {
  id: string

  name: string

  brand: string

  category: string
  sku: string

  price: number

  quantity: number

  active: boolean

  image?: string
}

export type DashboardCustomer = {
  name: string

  email: string

  orders: number

  total: number

  joined: string
}

export type DashboardInventoryItem = {
  id: string

  name: string

  sku: string

  quantity: number
}

export type RevenueRange = "7d" | "30d" | "12m"

export type RevenuePoint = {
  date: string

  amount: number
}

export type DashboardBreakdown = {
  label: string
  value: number
  amount?: number
}

export type DashboardData = {
  stats: DashboardStat[]

  recentOrders: DashboardOrder[]

  products: DashboardProduct[]

  customers: DashboardCustomer[]

  inventory: DashboardInventoryItem[]

  revenueTrend: RevenuePoint[]

  orderPipeline: DashboardBreakdown[]
  paymentBreakdown: DashboardBreakdown[]
  categorySales: DashboardBreakdown[]
  topProducts: DashboardBreakdown[]
  inventoryHealth: DashboardBreakdown[]
  ordersByType: Array<{ orderType: string; total: number }>
  ordersByTypeAndStatus: Array<{ orderType: string; status: string; total: number }>
  branchStats?: Array<{
    branchId: string
    branchName: string
    district: string
    status: 'ACTIVE' | 'INACTIVE'
    isDefault: boolean
    totalOrders: number
    unpaidOrders: number
    paidOrders: number
    deliveredOrders: number
    cancelledOrders: number
    totalPaidRevenue: number
  }>
}

export type OrderLineSnapshot = {
  productName: string

  category: string

  quantity: number

  unitPrice: number | null

  lineTotal: number | null
}

export type AdminOrder = {
  id: string
  customerName: string
  phone?: string | null
  email?: string | null
  deliveryAddress?: Record<string, unknown> | null
  adminNotes?: string | null
  branchId?: string | null
  branchName?: string | null
  batchId?: string | null
  batchCode?: string | null
  status: string
  paymentStatus: string
  paymentMethod: string
  orderType?: "wholesale" | "shopping" | "sourcing" | "shipping"
  mtnTransactionId?: string | null
  paymentApprovedAt?: string | null
  paymentApprovedBy?: string | null
  paymentRejectionReason?: string | null
  subtotal: number | null
  deliveryFee: number | null
  total: number
  createdAt: string
  requestedDeliveryTime?: string | null
  channel?: "web" | "whatsapp"
  cancelReason?: string | null
  customerInstructions?: string | null
  requestDetails?: Record<string, unknown>
  items: OrderLineSnapshot[]
}

export type UpdateAdminOrderPayload = {
  status: string
  paymentStatus: string
  deliveryAddress: Record<string, string>
  adminNotes: string
}

export type CompanyOrderItem = {
  id: string
  productId: string | null
  productName: string
  category: string
  unitPrice: number
  quantityOrdered: number
  quantityReceived: number
  totalPrice: number
  addedToStock: boolean
}

export type CompanyOrder = {
  id: string
  poNumber: string
  supplierName: string
  supplierContact: string
  shippingCompany: string
  orderDate: string
  expectedArrival: string
  currency: "USD"
  shippingCost: number
  otherCharges: number
  totalAmount: number
  status: "ORDERED" | "SHIPPED" | "PARTIALLY_RECEIVED" | "RECEIVED" | "CANCELLED"
  paymentStatus: "PAID" | "PENDING" | "PARTIAL"
  notes: string
  items: CompanyOrderItem[]
  createdAt: string
  updatedAt: string
}

export type UpdateCompanyOrderPayload = {
  supplierName: string
  supplierContact: string
  shippingCompany: string
  expectedArrival: string
  shippingCost: number
  otherCharges: number
  status: CompanyOrder["status"]
  paymentStatus: CompanyOrder["paymentStatus"]
  notes: string
  items: Array<{
    id?: string
    productId: string
    unitPrice: number
    quantityOrdered: number
  }>
}

export type StockItemSummary = {
  id: string
  name: string
  sku: string
  brand: string
  category: string
  quantity: number
  targetStock: number
  minStock: number
  unitCost: number
  sellingPrice: number
  totalValue: number
  statusColor: "RED" | "YELLOW" | "GREEN"
  active: boolean
  image?: string
  lastUpdated?: string
}

export type StockOverview = {
  items: StockItemSummary[]
  totalProducts: number
  totalStockUnits: number
  totalInventoryValue: number
  lowStockCount: number
  averageStockCount: number
  fullStockCount: number
}

export type StockMovement = {
  id: string
  productId: string
  productName: string
  sku: string
  quantity: number
  movementType: "SALE" | "MANUAL_REMOVAL" | "PURCHASE_RECEIPT" | "ADJUSTMENT"
  reason: string
  referenceId?: string
  createdAt: string
}

export type WebsiteSettings = {
  shopName: string
  companyEmail: string
  supportEmail: string
  phoneNumber: string
  whatsappNumber: string
  momoNumber: string
  businessAddress: string
  currency: string
  standardDeliveryFee: number
  expressDeliveryFee: number
  freeDeliveryThreshold: number
  allowStaffRegistration: boolean
  updatedAt?: string
}

export type StaffUserRecord = {
  id: string
  firstName: string
  lastName: string
  name: string
  email: string
  phoneNumber: string | null
  role: "MANAGER" | "STAFF"
  workerRole?: string | null
  branchId?: string | null
  branchName?: string | null
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED" | "PENDING"
  emailVerified: boolean
  permissions: string[]
  createdAt: string
  lastLoginAt: string | null
}

export type AuditLogRecord = {
  id: number
  actorUserId: string | null
  actorName: string | null
  action: string
  targetResource: string
  targetId: string | null
  recordNumber?: string | null
  oldValues?: Record<string, unknown> | null
  newValues?: Record<string, unknown> | null
  metadata: Record<string, unknown>
  createdAt: string
}

export type SiteAnnouncement = {
  id: string
  title: string
  message: string
  link: string | null
  isActive: boolean
  startDate: string | null
  endDate: string | null
  createdAt: string
  updatedAt: string
}

export type AdminOrdersPage = {
  orders: AdminOrder[]
  page: number
  pageSize: number
  totalOrders: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type AdminOrdersQuery = {
  page: number
  pageSize: number
  search: string
  status: string
  paymentStatus: string
  channel?: string
  orderType?: string
  branchId?: string
}

export type NewCustomerOrder = {
  customerName: string
  phone: string
  email: string
  branchId?: string | null
  deliveryAddress: {
    province: string
    district: string
    sector: string
    cell: string
    street: string
    instructions: string
  }
  paymentMethod: "mtn" | "airtel"
  orderType?: "wholesale" | "shopping" | "sourcing" | "shipping"
  mtnTransactionId?: string
  requestedDeliveryTime?: string | null
  customerInstructions?: string
  channel?: "web" | "whatsapp"
  items: Array<{ sku: string; quantity: number }>
}

export type CustomerOrderReceipt = {
  orderId: string
  status: string
  paymentStatus: string
  orderType?: string
  mtnTransactionId?: string | null
  paymentRejectionReason?: string | null
  subtotal: number
  deliveryFee: number
  total: number
  requestedDeliveryTime?: string | null
  channel?: string
  createdAt: string
}

const emptyDashboardData: DashboardData = {
  stats: [],

  recentOrders: [],

  products: [],

  customers: [],

  inventory: [],

  revenueTrend: [],

  orderPipeline: [],
  paymentBreakdown: [],
  categorySales: [],
  topProducts: [],
  inventoryHealth: [],
  ordersByType: [],
  ordersByTypeAndStatus: [],
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function getApiErrorMessage(value: unknown, fallback: string): string {
  if (!isRecord(value)) return fallback
  if (typeof value.error === "string") return value.error
  if (typeof value.message === "string") return value.message
  return fallback
}

async function readJsonResponse(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? ""
  const body = await response.text()

  if (!contentType.toLowerCase().includes("application/json")) {
    throw new Error(
      response.ok
        ? "The dashboard service returned a non-JSON response."
        : `Dashboard service unavailable (${response.status}).`,
    )
  }

  try {
    return body ? JSON.parse(body) : null
  } catch {
    throw new Error("The dashboard service returned invalid JSON.")
  }
}

function normalizeDashboardData(payload: unknown): DashboardData {
  if (!isRecord(payload)) return emptyDashboardData

  const revenueTrend = Array.isArray(payload.revenueTrend)
    ? payload.revenueTrend.flatMap((point): RevenuePoint[] => {
        if (
          !isRecord(point) ||
          typeof point.date !== "string" ||
          typeof point.amount !== "number"
        ) {
          return []
        }

        return [{ date: point.date, amount: point.amount }]
      })
    : []

  const normalizeBreakdown = (value: unknown): DashboardBreakdown[] =>
    Array.isArray(value)
      ? value.flatMap((item): DashboardBreakdown[] => {
          if (
            !isRecord(item) ||
            typeof item.label !== "string" ||
            typeof item.value !== "number"
          ) {
            return []
          }
          return [
            {
              label: item.label,
              value: item.value,
              ...(typeof item.amount === "number"
                ? { amount: item.amount }
                : {}),
            },
          ]
        })
      : []

  return {
    stats: Array.isArray(payload.stats) ? payload.stats as DashboardStat[] : [],

    recentOrders: Array.isArray(payload.recentOrders)
      ? payload.recentOrders as DashboardOrder[]
      : Array.isArray(payload.orders)
        ? payload.orders as DashboardOrder[]
        : [],

    products: Array.isArray(payload.products)
      ? (payload.products as DashboardProduct[]).map((product) => ({
          ...product,
          ...(product.image ? { image: mediaUrl(product.image) } : {}),
        }))
      : [],

    customers: Array.isArray(payload.customers)
      ? payload.customers as DashboardCustomer[]
      : [],

    inventory: Array.isArray(payload.inventory)
      ? payload.inventory as DashboardInventoryItem[]
      : Array.isArray(payload.stock)
        ? payload.stock as DashboardInventoryItem[]
        : [],

    revenueTrend,

    orderPipeline: normalizeBreakdown(payload.orderPipeline),
    paymentBreakdown: normalizeBreakdown(payload.paymentBreakdown),
    categorySales: normalizeBreakdown(payload.categorySales),
    topProducts: normalizeBreakdown(payload.topProducts),
    inventoryHealth: normalizeBreakdown(payload.inventoryHealth),
    ordersByType: Array.isArray(payload.ordersByType)
      ? payload.ordersByType.map((r: any) => ({ orderType: String(r.orderType || ''), total: Number(r.total || 0) }))
      : [],
    ordersByTypeAndStatus: Array.isArray(payload.ordersByTypeAndStatus)
      ? payload.ordersByTypeAndStatus.map((r: any) => ({
          orderType: String(r.orderType || ''),
          status: String(r.status || ''),
          total: Number(r.total || 0),
        }))
      : [],
    branchStats: Array.isArray(payload.branchStats)
      ? payload.branchStats.map((b: any) => ({
          branchId: String(b.branchId),
          branchName: String(b.branchName),
          district: String(b.district || ''),
          status: b.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
          isDefault: Boolean(b.isDefault),
          totalOrders: Number(b.totalOrders || 0),
          unpaidOrders: Number(b.unpaidOrders || 0),
          paidOrders: Number(b.paidOrders || 0),
          deliveredOrders: Number(b.deliveredOrders || 0),
          cancelledOrders: Number(b.cancelledOrders || 0),
          totalPaidRevenue: Number(b.totalPaidRevenue || 0),
        }))
      : [],
  }
}

export async function fetchDashboardData(
  range: RevenueRange,
  branchId?: string,
): Promise<{ data: DashboardData; isFallback: boolean; error?: string }> {
  try {
    const branchQuery = branchId && branchId !== 'ALL' ? `&branchId=${branchId}` : ''
    const response = await apiFetch(
      apiUrl(`/api/admin/dashboard?range=${range}${branchQuery}`),
      {
        headers: { Accept: "application/json", ...getAdminAuthHeaders() },
      },
    )
    const payload = await readJsonResponse(response)

    if (!response.ok) {
      const message =
        isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : `Dashboard request failed (${response.status}).`
      throw new Error(message)
    }
    if (!isRecord(payload)) {
      throw new Error("The dashboard API returned an invalid response.")
    }

    return { data: normalizeDashboardData(payload), isFallback: false }
  } catch (error) {
    const lastError =
      error instanceof Error ? error : new Error("Unknown fetch error")
    console.warn(
      "Dashboard backend unavailable; no database data is being shown.",
      lastError,
    )
    return {
      data: emptyDashboardData,
      isFallback: true,
      error: lastError.message,
    }
  }
}

export async function createCustomerOrder(
  order: NewCustomerOrder,
): Promise<CustomerOrderReceipt> {
  const response = await apiFetch(apiUrl("/api/orders"), {
    method: "POST",

    headers: {
      Accept: "application/json",

      "Content-Type": "application/json",
    },

    body: JSON.stringify(order),
  })

  if (!response.ok) {
    const payload = await readJsonResponse(response)

    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "The order could not be submitted."

    throw new Error(message)
  }

  return response.json() as Promise<CustomerOrderReceipt>
}

export async function fetchAdminOrders(
  query: AdminOrdersQuery,
): Promise<AdminOrdersPage> {
  const params = new URLSearchParams({
    page: String(query.page),

    pageSize: String(query.pageSize),
  })

  if (query.search) params.set("search", query.search)

  if (query.status) params.set("status", query.status)

  if (query.paymentStatus) params.set("paymentStatus", query.paymentStatus)

  if (query.channel) params.set("channel", query.channel)

  if (query.orderType) params.set("orderType", query.orderType)

  if (query.branchId && query.branchId !== 'ALL') params.set("branchId", query.branchId)

  const response = await apiFetch(apiUrl(`/api/admin/orders?${params}`), {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })

  if (!response.ok) {
    const payload = await readJsonResponse(response)

    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Customer orders could not be loaded."

    throw new Error(message)
  }

  return readJsonResponse(response) as Promise<AdminOrdersPage>
}

export async function updateAdminOrder(
  orderId: string,
  payload: UpdateAdminOrderPayload,
): Promise<AdminOrder> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}`), {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...getAdminAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(
      isRecord(data) && typeof data.message === "string"
        ? data.message
        : isRecord(data) && typeof data.error === "string"
          ? data.error
          : "Failed to update order",
    )
  }

  const result = await readJsonResponse(response)
  if (!isRecord(result) || !isRecord(result.order)) {
    throw new Error("The updated order response was invalid.")
  }
  return result.order as AdminOrder
}

export function getAdminOrderEventsUrl() {
  return apiUrl("/api/admin/orders/events")
}

export async function streamAdminOrderEvents(
  signal: AbortSignal,
  onOrderCreated: () => void,
  onConnected: () => void,
): Promise<void> {
  const response = await apiFetch(getAdminOrderEventsUrl(), {
    headers: { Accept: "text/event-stream", ...getAdminAuthHeaders() },
    signal,
  })
  if (!response.ok || !response.body) {
    throw new Error(`Live order updates could not be connected (${response.status}).`)
  }

  onConnected()
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  while (!signal.aborted) {
    let result: ReadableStreamReadResult<Uint8Array>
    try {
      result = await reader.read()
    } catch (error) {
      if (signal.aborted) return
      throw error
    }
    const { done, value } = result
    if (done) return
    buffer = `${buffer}${decoder.decode(value, { stream: true })}`.replace(/\r\n/g, "\n")
    let boundary = buffer.indexOf("\n\n")
    while (boundary >= 0) {
      const event = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      if (event.split(/\r?\n/).some((line) => line === "event: order-created")) {
        onOrderCreated()
      }
      boundary = buffer.indexOf("\n\n")
    }
  }
}

// WhatsApp Order
export async function createWhatsAppOrder(payload: {
  customerName: string
  phone?: string
  email?: string
  deliveryAddress?: Record<string, string>
  items: Array<{ sku: string; quantity: number }>
}): Promise<{ success: boolean; orderId: string; whatsappUrl: string; messageText: string }> {
  const response = await apiFetch(apiUrl("/api/orders/whatsapp"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to initiate WhatsApp order")
  }
  return response.json()
}

// Cancel Order
export async function markOrderDelivered(orderId: string): Promise<AdminOrder> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}/deliver`), {
    method: "POST",
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to mark order as delivered."))
  }
  const result = (await readJsonResponse(response)) as { success: boolean; order: AdminOrder }
  return result.order
}

export async function cancelAdminOrder(orderId: string, reason: string): Promise<AdminOrder> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}/cancel`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify({ reason }),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to cancel order")
  }
  const result = await response.json()
  return result.order
}

// Record Manual Payment
export async function recordAdminOrderPayment(orderId: string, note?: string): Promise<AdminOrder> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}/payment`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify({ note }),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to record payment")
  }
  const result = await response.json()
  return result.order
}

// Delete Customer Order
export async function deleteAdminOrder(orderId: string): Promise<boolean> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}`), {
    method: "DELETE",
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to delete order")
  }
  return response.ok
}

// Company Orders APIs
export async function fetchCompanyOrders(search?: string, status?: string): Promise<CompanyOrder[]> {
  const params = new URLSearchParams()
  if (search) params.set("search", search)
  if (status && status !== "ALL") params.set("status", status)
  const response = await apiFetch(apiUrl(`/api/admin/company-orders?${params}`), {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) throw new Error("Failed to fetch company purchase orders")
  const data = await response.json()
  return data.companyOrders || []
}

export async function createCompanyOrder(payload: {
  supplierName: string
  supplierContact?: string
  shippingCompany: string
  expectedArrival: string
  shippingCost?: number
  otherCharges?: number
  notes?: string
  items: Array<{
    productId: string
    unitPrice: number
    quantityOrdered: number
  }>
}): Promise<CompanyOrder> {
  const response = await apiFetch(apiUrl("/api/admin/company-orders"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to create company order")
  }
  const result = await response.json()
  return result.companyOrder
}

export async function updateCompanyOrder(
  poId: string,
  payload: UpdateCompanyOrderPayload,
): Promise<CompanyOrder> {
  const response = await apiFetch(apiUrl(`/api/admin/company-orders/${poId}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.message === "string"
      ? data.message
      : isRecord(data) && typeof data.error === "string"
        ? data.error
        : "Failed to update purchase order")
  }
  const result = await response.json()
  return result.companyOrder
}

export async function receiveCompanyOrder(
  poId: string,
): Promise<{ success: boolean; po: CompanyOrder; addedCount: number; message: string }> {
  const response = await apiFetch(apiUrl(`/api/admin/company-orders/${poId}/receive`), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify({}),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to receive company order items"))
  }
  return response.json()
}

export async function deleteCompanyOrder(poId: string): Promise<boolean> {
  const response = await apiFetch(apiUrl(`/api/admin/company-orders/${poId}`), {
    method: "DELETE",
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to delete company order")
  }
  return response.ok
}

// Stock APIs
export async function fetchStockSummary(): Promise<StockOverview> {
  const response = await apiFetch(apiUrl("/api/admin/stock"), {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) throw new Error("Failed to load inventory summary")
  const overview = await response.json() as StockOverview
  return {
    ...overview,
    items: overview.items.map((item) => ({
      ...item,
      ...(item.image ? { image: mediaUrl(item.image) } : {}),
    })),
  }
}

export async function removeStockManual(productId: string, quantity: number, reason: string) {
  const response = await apiFetch(apiUrl("/api/admin/stock/remove"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify({ productId, quantity, reason }),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to remove stock")
  }
  return response.json()
}

export async function updateStockTarget(
  productId: string,
  updates: { expectedFullStock?: number; unitCost?: number; minStock?: number; quantity?: number },
) {
  const response = await apiFetch(apiUrl(`/api/admin/stock/${productId}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify(updates),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to update stock target")
  }
  return response.json()
}

export async function fetchStockMovements(productId?: string): Promise<StockMovement[]> {
  const params = new URLSearchParams()
  if (productId) params.set("productId", productId)
  const response = await apiFetch(apiUrl(`/api/admin/stock/movements?${params}`), {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) throw new Error("Failed to load stock movements")
  const data = await response.json()
  return data.movements || []
}

// Settings APIs
export async function fetchWebsiteSettings(): Promise<WebsiteSettings> {
  const response = await apiFetch(apiUrl("/api/settings"))
  if (!response.ok) throw new Error("Failed to load website settings")
  const data = await response.json()
  return data.settings
}

export async function updateWebsiteSettings(settings: Partial<WebsiteSettings>): Promise<WebsiteSettings> {
  const response = await apiFetch(apiUrl("/api/admin/settings"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify(settings),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : "Failed to save settings")
  }
  const result = await response.json()
  return result.settings
}

// Announcements APIs
export async function fetchActiveAnnouncements(): Promise<SiteAnnouncement[]> {
  const response = await apiFetch(apiUrl("/api/announcements/active"))
  if (!response.ok) return []
  const data = await response.json()
  return Array.isArray(data.announcements) ? data.announcements : []
}

export async function fetchAdminAnnouncements(): Promise<SiteAnnouncement[]> {
  const response = await apiFetch(apiUrl("/api/admin/announcements"), {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) throw new Error("Failed to load announcements")
  const data = await response.json()
  return Array.isArray(data.announcements) ? data.announcements : []
}

export type AnnouncementInput = {
  title?: string
  message?: string
  link?: string | null
  startDate?: string | null
  endDate?: string | null
  isActive?: boolean
}

export async function createAdminAnnouncement(payload: AnnouncementInput): Promise<SiteAnnouncement> {
  const response = await apiFetch(apiUrl("/api/admin/announcements"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to create announcement."))
  }
  const result = await response.json()
  return result.announcement
}

export async function updateAdminAnnouncement(id: string, payload: AnnouncementInput): Promise<SiteAnnouncement> {
  const response = await apiFetch(apiUrl(`/api/admin/announcements/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to update announcement."))
  }
  const result = await response.json()
  return result.announcement
}

export async function deleteAdminAnnouncement(id: string): Promise<boolean> {
  const response = await apiFetch(apiUrl(`/api/admin/announcements/${id}`), {
    method: "DELETE",
    headers: { ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to delete announcement."))
  }
  return true
}

// Manager-only staff and audit APIs
export async function fetchStaffUsers(options: {
  search?: string
  status?: string
  page?: number
  pageSize?: number
} = {}) {
  const params = new URLSearchParams({
    page: String(options.page ?? 1),
    pageSize: String(options.pageSize ?? 20),
  })
  if (options.search) params.set("search", options.search)
  if (options.status) params.set("status", options.status)
  const response = await apiFetch(apiUrl(`/api/admin/users?${params}`), {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to load user accounts."))
  }
  return readJsonResponse(response) as Promise<{ items: StaffUserRecord[]; total: number; page: number; pageSize: number }>
}

export async function createStaffUser(payload: {
  firstName: string
  lastName: string
  email: string
  phoneNumber?: string
  password: string
  workerRole?: string
  branchId?: string
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING'
  permissions?: string[]
}): Promise<StaffUserRecord> {
  const response = await apiFetch(apiUrl("/api/admin/users"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to create user account."))
  }
  return response.json()
}

export async function updateStaffUser(
  id: string,
  payload: {
    firstName?: string
    lastName?: string
    email?: string
    phoneNumber?: string | null
    workerRole?: string
    branchId?: string | null
    permissions?: string[]
    status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING'
  },
): Promise<StaffUserRecord> {
  const response = await apiFetch(apiUrl(`/api/admin/users/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to update user account."))
  }
  return response.json()
}

export async function updateStaffStatus(id: string, action: "activate" | "deactivate" | "suspend") {
  const response = await apiFetch(apiUrl(`/api/admin/users/${id}/${action}`), {
    method: "PATCH",
    headers: { ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to update user status."))
  }
}

export async function verifyStaffUser(id: string): Promise<StaffUserRecord> {
  const response = await apiFetch(apiUrl(`/api/admin/users/${id}/verify`), {
    method: "PATCH",
    headers: { ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to verify user account."))
  }
  return response.json()
}

export async function promoteStaffUserToManager(id: string): Promise<StaffUserRecord> {
  const response = await apiFetch(apiUrl(`/api/admin/users/${id}/promote-to-manager`), {
    method: "PATCH",
    headers: { ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to promote user account."))
  }
  return response.json()
}

export async function deleteStaffUser(id: string) {
  const response = await apiFetch(apiUrl(`/api/admin/users/${id}`), {
    method: "DELETE",
    headers: { ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to delete user account."))
  }
}

export async function fetchAuditLogs(options: {
  page?: number
  pageSize?: number
  action?: string
  targetResource?: string
  worker?: string
  recordNumber?: string
  startDate?: string
  endDate?: string
} = {}): Promise<{ items: AuditLogRecord[]; total: number; page: number; pageSize: number }> {
  const params = new URLSearchParams({
    page: String(options.page ?? 1),
    pageSize: String(options.pageSize ?? 25),
  })
  if (options.action) params.set("action", options.action)
  if (options.targetResource) params.set("targetResource", options.targetResource)
  if (options.worker) params.set("worker", options.worker)
  if (options.recordNumber) params.set("recordNumber", options.recordNumber)
  if (options.startDate) params.set("startDate", options.startDate)
  if (options.endDate) params.set("endDate", options.endDate)
  const response = await apiFetch(apiUrl(`/api/admin/audit-logs?${params}`), {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to load audit logs."))
  }
  const result = await readJsonResponse(response)
  if (!isRecord(result) || !Array.isArray(result.items)) {
    throw new Error("The audit log service returned an invalid response.")
  }
  return {
    items: result.items as AuditLogRecord[],
    total: typeof result.total === "number" ? result.total : 0,
    page: typeof result.page === "number" ? result.page : options.page ?? 1,
    pageSize: typeof result.pageSize === "number" ? result.pageSize : options.pageSize ?? 25,
  }
}

// ==================== MTN Payment Approvals & Quotations ====================

export async function fetchPaymentApprovals(): Promise<{ count: number; approvals: AdminOrder[] }> {
  const response = await apiFetch(apiUrl("/api/admin/orders/approvals"), {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to load payment approvals."))
  }
  const result = await readJsonResponse(response)
  if (!isRecord(result) || !Array.isArray(result.approvals)) {
    throw new Error("Invalid response from payment approvals API.")
  }
  return {
    count: typeof result.count === "number" ? result.count : result.approvals.length,
    approvals: result.approvals as AdminOrder[],
  }
}

export async function approvePayment(orderId: string): Promise<{ success: boolean; order: AdminOrder }> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}/approve-payment`), {
    method: "POST",
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to approve payment."))
  }
  return readJsonResponse(response) as Promise<{ success: boolean; order: AdminOrder }>
}

export async function rejectPayment(orderId: string, reason?: string): Promise<{ success: boolean; order: AdminOrder }> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}/reject-payment`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAdminAuthHeaders(),
    },
    body: JSON.stringify({ reason }),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to reject payment."))
  }
  return readJsonResponse(response) as Promise<{ success: boolean; order: AdminOrder }>
}

export async function submitOrderPayment(
  orderId: string,
  mtnTransactionId: string,
): Promise<{ success: boolean; order: any }> {
  const response = await apiFetch(apiUrl(`/api/orders/${orderId}/submit-payment`), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ mtnTransactionId }),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to submit payment."))
  }
  return readJsonResponse(response) as Promise<{ success: boolean; order: any }>
}

export async function acceptQuotationOrder(payload: {
  customerName: string
  phone: string
  email: string
  deliveryAddress?: Record<string, string>
  quotationRef: string
  orderType: "sourcing" | "shipping"
  amount: number
  mtnTransactionId: string
  description?: string
}): Promise<{ success: boolean; orderId: string; order: any }> {
  const response = await apiFetch(apiUrl("/api/orders/accept-quotation"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to accept quotation."))
  }
  return readJsonResponse(response) as Promise<{ success: boolean; orderId: string; order: any }>
}

// ==================== Sourcing & Shipping Requests & Negotiation Threads ====================

export type OrderMessage = {
  id: string
  orderId: string
  senderType: "customer" | "staff" | "system"
  senderName: string
  senderId?: string | null
  message: string
  attachments?: string[]
  deliveredAt?: string | null
  readAt?: string | null
  createdAt: string
}

export type OrderQuotation = {
  id: string
  orderId: string
  version: number
  productCost: number
  sourcingFee: number
  shippingCost: number
  totalAmount: number
  notes?: string | null
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "SUPERSEDED"
  createdBy: string
  createdAt: string
}

export type OrderThreadResponse = {
  order: AdminOrder
  messages: OrderMessage[]
  quotations: OrderQuotation[]
}

export type CreateSourcingRequestPayload = {
  productName: string
  photoOrLink?: string
  specifications?: string
  quantity: number
  targetBudget?: number
  freightType: "Sea" | "Air"
  branchId?: string | null
  customerName?: string
  fullName?: string
  phone: string
  email?: string
  deliveryAddress: Record<string, string> | string
}

export type CreateShippingRequestPayload = {
  cargoDescription: string
  weightOrSize?: string
  pickupAddress: string
  deliveryAddress: Record<string, string> | string
  freightType: "Sea" | "Air"
  branchId?: string | null
  customerName?: string
  fullName?: string
  phone: string
  email?: string
}

export async function createSourcingRequest(payload: CreateSourcingRequestPayload): Promise<{
  success: boolean
  orderId: string
  order: AdminOrder
  message: string
}> {
  const response = await apiFetch(apiUrl("/api/orders/sourcing"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to submit sourcing request."))
  }
  return (await readJsonResponse(response)) as {
    success: boolean
    orderId: string
    order: AdminOrder
    message: string
  }
}

export async function createShippingRequest(payload: CreateShippingRequestPayload): Promise<{
  success: boolean
  orderId: string
  order: AdminOrder
  message: string
}> {
  const response = await apiFetch(apiUrl("/api/orders/shipping"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to submit shipping request."))
  }
  return (await readJsonResponse(response)) as {
    success: boolean
    orderId: string
    order: AdminOrder
    message: string
  }
}

export interface AdminMessageThread {
  orderId: string
  orderNumber: string
  customerName: string
  phone: string
  email: string
  orderType: string
  status: string
  paymentStatus: string
  total: number
  branchId?: string | null
  branchName?: string | null
  itemsSummary: string
  messageCount: number
  lastMessage: string | null
  lastSenderType: "customer" | "staff" | "system" | null
  lastSenderName: string | null
  lastMessageAt: string | null
  lastMessageDeliveredAt?: string | null
  lastMessageReadAt?: string | null
  awaitingReply: boolean
  createdAt: string
}

export async function fetchAdminMessageThreads(query?: {
  search?: string
  filter?: "ALL" | "awaiting_reply" | "with_messages"
  branchId?: string
}): Promise<{ threads: AdminMessageThread[]; awaitingReplyCount: number }> {
  const params = new URLSearchParams()
  if (query?.search) params.set("search", query.search)
  if (query?.filter && query.filter !== "ALL") params.set("filter", query.filter)
  if (query?.branchId && query.branchId !== "ALL") params.set("branchId", query.branchId)

  const url = apiUrl(`/api/admin/orders/messages/threads${params.toString() ? `?${params.toString()}` : ""}`)
  const response = await apiFetch(url, {
    headers: { Accept: "application/json", ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to load client message threads."))
  }
  return (await readJsonResponse(response)) as {
    threads: AdminMessageThread[]
    awaitingReplyCount: number
  }
}

export async function fetchOrderThread(orderId: string, isStaffMode = false): Promise<OrderThreadResponse> {
  const url = isStaffMode
    ? apiUrl(`/api/admin/orders/${orderId}/thread`)
    : apiUrl(`/api/orders/${orderId}/thread?viewer=customer`)
  const response = await apiFetch(url, {
    headers: {
      Accept: "application/json",
      ...(isStaffMode ? getAdminAuthHeaders() : {}),
    },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to load order thread."))
  }
  return (await readJsonResponse(response)) as OrderThreadResponse
}

export async function sendOrderMessage(
  orderId: string,
  message: string,
  senderName?: string,
  senderType: "customer" | "staff" = "customer",
  attachments?: string[],
): Promise<{ success: boolean; message: OrderMessage }> {
  const isAdmin = senderType === "staff"
  const url = isAdmin
    ? apiUrl(`/api/admin/orders/${orderId}/messages`)
    : apiUrl(`/api/orders/${orderId}/messages`)

  const response = await apiFetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(isAdmin ? getAdminAuthHeaders() : {}),
    },
    body: JSON.stringify({ message, senderName, senderType, attachments }),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to send message."))
  }
  return (await readJsonResponse(response)) as { success: boolean; message: OrderMessage }
}

export async function createOrderQuotation(
  orderId: string,
  payload: { productCost: number; sourcingFee: number; shippingCost: number; notes?: string },
): Promise<{ success: boolean; quotation: OrderQuotation }> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}/quotations`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAdminAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to create quotation."))
  }
  return (await readJsonResponse(response)) as { success: boolean; quotation: OrderQuotation }
}

export async function acceptOrderQuotationWithMtn(
  orderId: string,
  mtnTransactionId: string,
): Promise<{ success: boolean; order: AdminOrder; quotation: OrderQuotation; message: string }> {
  const response = await apiFetch(apiUrl(`/api/orders/${orderId}/accept-and-pay`), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ mtnTransactionId }),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, "Failed to accept quotation."))
  }
  return (await readJsonResponse(response)) as {
    success: boolean
    order: AdminOrder
    quotation: OrderQuotation
    message: string
  }
}

export type FreightType = 'Sea' | 'Air'
export type FreightBatchStatus = 'OPEN' | 'CLOSED' | 'IN_TRANSIT' | 'ARRIVED' | 'COMPLETED'

export interface BatchTotals {
  sourcingTotal: number
  shippingTotal: number
  batchTotal: number
  orderCount: number
  totalUnits: number
}

export interface FreightBatchListItem {
  id: string
  batchId: string
  freightType: FreightType
  status: FreightBatchStatus
  openedAt: string
  closedAt: string | null
  completedAt: string | null
  notes: string
  totals: BatchTotals
  createdAt: string
  updatedAt: string
}

export interface FreightBatchOrder {
  id: string
  orderType: string
  branchId?: string | null
  branchName?: string | null
  customerName: string
  phone: string
  email: string
  deliveryAddress: Record<string, unknown>
  requestDetails: Record<string, unknown>
  amountPaid: number
  status: string
  paymentStatus: string
  items: Array<{
    productName: string
    category: string
    quantity: number
    unitPrice: number
    lineTotal: number
  }>
  weightOrVolume?: string
  freightType?: string
  createdAt: string
}

export interface FreightBatchDetail extends FreightBatchListItem {
  orders: FreightBatchOrder[]
}

export async function fetchFreightBatches(query?: {
  freightType?: string
  status?: string
}): Promise<FreightBatchListItem[]> {
  const params = new URLSearchParams()
  if (query?.freightType && query.freightType !== 'ALL') params.set('freightType', query.freightType)
  if (query?.status && query.status !== 'ALL') params.set('status', query.status)

  const url = apiUrl(`/api/admin/batches${params.toString() ? `?${params.toString()}` : ''}`)
  const response = await apiFetch(url, {
    headers: { Accept: 'application/json', ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, 'Failed to load freight batches.'))
  }
  return (await readJsonResponse(response)) as FreightBatchListItem[]
}

export async function fetchFreightBatchDetail(id: string): Promise<FreightBatchDetail> {
  const response = await apiFetch(apiUrl(`/api/admin/batches/${id}`), {
    headers: { Accept: 'application/json', ...getAdminAuthHeaders() },
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, 'Failed to load batch details.'))
  }
  return (await readJsonResponse(response)) as FreightBatchDetail
}

export async function createFreightBatch(payload: {
  freightType: FreightType
  notes?: string
}): Promise<FreightBatchDetail> {
  const response = await apiFetch(apiUrl('/api/admin/batches'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAdminAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, 'Failed to create freight batch.'))
  }
  return (await readJsonResponse(response)) as FreightBatchDetail
}

export async function updateFreightBatchStatus(
  id: string,
  payload: { status: FreightBatchStatus; notes?: string },
): Promise<FreightBatchDetail> {
  const response = await apiFetch(apiUrl(`/api/admin/batches/${id}/status`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAdminAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, 'Failed to update batch status.'))
  }
  return (await readJsonResponse(response)) as FreightBatchDetail
}

export async function assignOrderToBatch(
  orderId: string,
  batchId: string,
): Promise<{
  success: boolean
  order: AdminOrder
  batch: { id: string; batchId: string; freightType: FreightType; status: FreightBatchStatus }
}> {
  const response = await apiFetch(apiUrl(`/api/admin/orders/${orderId}/assign-batch`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAdminAuthHeaders(),
    },
    body: JSON.stringify({ batchId }),
  })
  if (!response.ok) {
    const data = await readJsonResponse(response)
    throw new Error(getApiErrorMessage(data, 'Failed to add order to batch.'))
  }
  return (await readJsonResponse(response)) as {
    success: boolean
    order: AdminOrder
    batch: { id: string; batchId: string; freightType: FreightType; status: FreightBatchStatus }
  }
}
