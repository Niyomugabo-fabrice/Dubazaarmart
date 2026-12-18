"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  fetchAdminOrders,
  fetchDashboardData,
  streamAdminOrderEvents,
  fetchCompanyOrders,
  fetchStockSummary,
  fetchStockMovements,
  fetchWebsiteSettings,
  updateWebsiteSettings,
  cancelAdminOrder,
  recordAdminOrderPayment,
  markOrderDelivered,
  deleteAdminOrder,
  deleteCompanyOrder,
  fetchPaymentApprovals,
  approvePayment,
  fetchAdminMessageThreads,
  type AdminOrdersPage,
  type DashboardData,
  type RevenueRange,
  type AdminOrder,
  type CompanyOrder,
  type StockOverview,
  type StockItemSummary,
  type StockMovement,
  type WebsiteSettings,
} from "../lib/dashboardApi"
import SiteLogo from "../components/SiteLogo"
import LiveCountdown from "../components/LiveCountdown"
import { useAdminAuth } from "../store/adminAuthStore"
import { useProducts, fetchProductsFromBackend } from "../store/productsStore"
import AdminLoginView from "../components/AdminLoginView"
import type { StoredProduct } from "../types/product"
import { useAppNavigation } from "../lib/navigation"
import { useToast } from "../components/ui/Toast"
import {
  ORDER_STATUS_GROUPS,
  ORDER_STATUS_META,
} from "../types/order-status"
import { type Branch, listAdminBranches } from "../lib/branchesApi"
import { getStoredAdminSession } from "../services/api-client"

const AddProductModal = dynamic(() => import("../components/AddProductModal"))
const CreateOrderModal = dynamic(() => import("../components/CreateOrderModal"))
const EditAdminOrderModal = dynamic(() => import("../components/EditAdminOrderModal"))
const CancelOrderModal = dynamic(() => import("../components/CancelOrderModal"))
const CreateCompanyOrderModal = dynamic(() => import("../components/CreateCompanyOrderModal"))
const EditCompanyOrderModal = dynamic(() => import("../components/EditCompanyOrderModal"))
const ReceiveCompanyOrderModal = dynamic(() => import("../components/ReceiveCompanyOrderModal"))
const RemoveStockModal = dynamic(() => import("../components/RemoveStockModal"))
const EditStockItemModal = dynamic(() => import("../components/EditStockItemModal"))
const EditProductModal = dynamic(() => import("../components/EditProductModal"))
const ConfirmModal = dynamic(() => import("../components/ConfirmModal"))
const StaffManagementPanel = dynamic(() => import("./admin/StaffManagementPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading user management…</div>,
})
const AuditLogPanel = dynamic(() => import("./admin/AuditLogPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading audit logs…</div>,
})
const AnnouncementsPanel = dynamic(() => import("./admin/AnnouncementsPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading announcements…</div>,
})
const TestimonialsPanel = dynamic(() => import("./admin/TestimonialsPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading testimonials…</div>,
})
const CategoryImagesPanel = dynamic(() => import("./admin/CategoryImagesPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading categories…</div>,
})
const HeroSlidesPanel = dynamic(() => import("./admin/HeroSlidesPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading hero slides…</div>,
})
const PaymentApprovalsPanel = dynamic(() => import("./admin/PaymentApprovalsPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading payment approvals…</div>,
})
const BatchesPanel = dynamic(() => import("./admin/BatchesPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading freight batches…</div>,
})
const ClientMessagesPanel = dynamic(() => import("./admin/ClientMessagesPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading client messages…</div>,
})
const BranchesManagementPanel = dynamic(() => import("./admin/BranchesManagementPanel"), {
  loading: () => <div role="status" aria-live="polite" className="p-6 text-sm text-slate-500">Loading branches…</div>,
})
const OrderThreadModal = dynamic(() => import("../components/OrderThreadModal"))
const AddToBatchModal = dynamic(() => import("../components/AddToBatchModal"))

function NavOutlineIcon({ id, className = "h-[22px] w-[22px]" }: { id: string; className?: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }
  switch (id) {
    case "overview":
    case "revenue":
    case "expected":
    case "trend":
    case "paid":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M4 19V9m5 10V5m5 14v-7m5 7V3" />
        </svg>
      )
    case "batches":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M3 6h11v9H3V6Zm11 3h4l3 3v3h-7V9Zm-8 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" />
        </svg>
      )
    case "paymentApprovals":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 3h18M7 15h4" />
        </svg>
      )
    case "orders":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="m4 7 8-4 8 4-8 4-8-4Zm0 0v10l8 4 8-4V7m-8 4v10" />
        </svg>
      )
    case "messages":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z" />
        </svg>
      )
    case "companyOrders":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M4 18h16M5 14l2-7h10l2 7M9 7V4h6v3" />
        </svg>
      )
    case "products":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L3 13V4h9l8.59 8.59a2 2 0 0 1 0 2.82ZM7.5 8.5h.01" />
        </svg>
      )
    case "inventory":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 7h6m-6 4h4" />
        </svg>
      )
    case "announcements":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9Zm-4.27 13a2 2 0 0 1-3.46 0" />
        </svg>
      )
    case "testimonials":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9L12 3Z" />
        </svg>
      )
    case "categories":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" />
        </svg>
      )
    case "heroSlides":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Zm0 10 4-4 4 4 4-5 4 5" />
        </svg>
      )
    case "branches":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 10h.01M15 10h.01" />
        </svg>
      )
    case "settings":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-2.1a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V19a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H5a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V5a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H19a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1Z" />
        </svg>
      )
    case "staff":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm14 10v-2a4 4 0 0 0-3-3.87m-3-12a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case "audit":
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path {...common} d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6M8 13h8M8 17h5" />
        </svg>
      )
  }
}

function getSemanticColor(label: string, index: number): string {
  const normalized = label.toUpperCase()
  if (normalized.includes("PAID") || normalized.includes("DELIVERED") || normalized.includes("HEALTHY") || normalized.includes("IN_STOCK")) {
    return "#22c55e"
  }
  if (normalized.includes("PENDING") || normalized.includes("LOW")) {
    return "#ff8a00"
  }
  if (normalized.includes("PROCESSING") || normalized.includes("SHIPPED")) {
    return "#1565e0"
  }
  if (normalized.includes("CANCEL") || normalized.includes("OUT_OF_STOCK") || normalized.includes("OUT OF STOCK") || normalized.includes("FAIL")) {
    return "#e02424"
  }
  if (normalized.includes("PACKED")) {
    return "#0f2a5c"
  }
  if (normalized.includes("INACTIVE") || normalized.includes("RETURN")) {
    return "#a9c8fb"
  }
  const fallback = ["#1565e0", "#a9c8fb", "#ff8a00", "#22c55e", "#0f2a5c"]
  return fallback[index % fallback.length]
}

function HorizontalBreakdown({
  data,
  valueLabel,
  color,
}: {
  data: Array<{ label: string; value: number; amount?: number }>
  valueLabel: (item: { label: string; value: number; amount?: number }) => string
  color?: string
}) {
  const max = Math.max(0, ...data.map((item) => item.amount ?? item.value))
  const total = data.reduce((sum, item) => sum + (item.amount ?? item.value), 0)

  if (data.length === 0 || total === 0) {
    return (
      <div className="flex h-32 flex-col items-center justify-center text-xs text-[#5b6b86] border border-dashed border-[#dfe6f1] rounded-2xl bg-[#f4f7fc]">
        <span>No sales recorded in this category yet</span>
      </div>
    )
  }

  return (
    <div className="space-y-3.5">
      {data.map((item, idx) => {
        const measure = item.amount ?? item.value
        const width = max > 0 ? Math.max(6, (measure / max) * 100) : 6
        const pct = total > 0 ? Math.round((measure / total) * 100) : 0
        const barFill = color || (idx === 0 ? "linear-gradient(90deg, #1565e0, #3b82f6)" : getSemanticColor(item.label, idx))

        return (
          <div key={item.label} className="p-3.5 rounded-2xl border border-[#eef2f8] bg-[#f8faff] hover:bg-white transition-colors">
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="font-bold text-[#0f1b33] truncate">
                {item.label.replace(/_/g, " ")}
              </span>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="font-bold text-[#0f1b33]">
                  {valueLabel(item)}
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#e6efff] text-[#1565e0]">
                  {pct}%
                </span>
              </div>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#e8eef8]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${width}%`, background: barFill }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DonutBreakdown({
  data,
  centerLabel,
}: {
  data: Array<{ label: string; value: number }>
  centerLabel: string
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const palette = ["#1565e0", "#a9c8fb", "#ff8a00", "#22c55e", "#0f2a5c"]
  let cursor = 0
  const stops = data.map((item, index) => {
    const start = cursor
    cursor += total > 0 ? (item.value / total) * 100 : 0
    const color = palette[index % palette.length]
    return `${color} ${start}% ${cursor}%`
  })
  const background = total > 0 ? `conic-gradient(${stops.join(", ")})` : "#e8eef8"

  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="relative mx-auto h-36 w-36 rounded-full"
        style={{ background }}
      >
        <div className="absolute inset-[20px] flex flex-col items-center justify-center rounded-full bg-white shadow-inner border border-[#eef2f8]">
          <div className="text-2xl font-extrabold tracking-[-0.01em] text-[#0f1b33]">
            {total.toLocaleString()}
          </div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5b6b86]">
            {centerLabel}
          </div>
        </div>
      </div>
      <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {data.map((item, index) => {
          const color = palette[index % palette.length]
          return (
            <div
              key={item.label}
              className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-xl border border-[#eef2f8] bg-[#f8faff] transition-colors hover:bg-white"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-[3px]"
                  style={{ background: color }}
                />
                <span className="truncate font-semibold text-[#0f1b33]">
                  {item.label.replace(/_/g, " ")}
                </span>
              </div>
              <span className="flex-shrink-0 font-bold text-[#0f1b33]">
                {item.value.toLocaleString()}
              </span>
            </div>
          )
        })}
        {data.length === 0 && (
          <div className="col-span-full text-xs text-[#5b6b86] p-4 text-center rounded-xl border border-dashed border-[#dfe6f1] bg-[#f4f7fc]">
            No records in this period
          </div>
        )}
      </div>
    </div>
  )
}

const STATUS_COLORS: Record<string, string> = {
  RECEIVED: "#1565e0",
  UNDER_NEGOTIATION: "#0f2a5c",
  QUOTATION_SENT: "#ff8a00",
  PENDING: "#ff8a00",
  PENDING_PAYMENT: "#ff8a00",
  WAITING_APPROVAL: "#ff8a00",
  PAID: "#15924d",
  PROCESSING: "#1565e0",
  PACKED: "#0f2a5c",
  SHIPPED: "#1565e0",
  OUT_FOR_DELIVERY: "#ff8a00",
  DELIVERED: "#15924d",
  CANCELLED: "#e02424",
  PAYMENT_REJECTED: "#e02424",
  RETURNED: "#5b6b86",
}

const ORDERS_PAGE_SIZE = 10

type AdminSection = "overview" | "branches" | "batches" | "paymentApprovals" | "orders" | "messages" | "companyOrders" | "products" | "inventory" | "announcements" | "testimonials" | "categories" | "heroSlides" | "settings" | "staff" | "audit"

export default function AdminPage() {
  const { navigate } = useAppNavigation()
  const toast = useToast()
  const { isAuthenticated, admin, login, logout } = useAdminAuth()
  const isManager = admin?.role === "MANAGER"
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const profileInitials = (admin?.name || "User")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
  const hasPermission = useCallback(
    (permission: string) => {
      if (isManager) return true
      const userPermissions = admin?.permissions || []
      if (userPermissions.includes(permission)) return true
      if (permission.startsWith("products.") && userPermissions.includes("products.manage")) return true
      if (permission.startsWith("batches.") && userPermissions.includes("batches.manage")) return true
      if (permission === "orders.status" && (userPermissions.includes("orders.update") || userPermissions.includes("orders.status"))) return true
      if (permission === "payments.approve" && (userPermissions.includes("payments.approve") || userPermissions.includes("orders.update"))) return true
      if (permission === "orders.contact" && (userPermissions.includes("orders.contact") || userPermissions.includes("orders.view") || userPermissions.includes("orders.update"))) return true
      if (permission === "procurement.view" && userPermissions.includes("procurement.manage")) return true
      return false
    },
    [admin, isManager],
  )
  const { products: storeProducts, deleteProduct } = useProducts()
  const [isAddProductOpen, setIsAddProductOpen] = useState(false)
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  const [section, setSectionState] = useState<AdminSection>(() => {
    if (typeof window === "undefined") return "overview"
    const stored = sessionStorage.getItem("dubazaar_admin_section") as AdminSection
    if (stored && ["overview", "branches", "batches", "paymentApprovals", "orders", "messages", "companyOrders", "products", "inventory", "announcements", "testimonials", "categories", "heroSlides", "settings", "staff", "audit"].includes(stored)) {
      return stored
    }
    return "overview"
  })

  function setSection(s: AdminSection) {
    setSectionState(s)
    if (typeof window !== "undefined") {
      sessionStorage.setItem("dubazaar_admin_section", s)
    }
  }

  useEffect(() => {
    if (!profileMenuOpen) return
    function closeProfileMenu(event: PointerEvent) {
      if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) {
        setProfileMenuOpen(false)
      }
    }
    function handleProfileMenuKey(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileMenuOpen(false)
    }
    document.addEventListener("pointerdown", closeProfileMenu)
    document.addEventListener("keydown", handleProfileMenuKey)
    return () => {
      document.removeEventListener("pointerdown", closeProfileMenu)
      document.removeEventListener("keydown", handleProfileMenuKey)
    }
  }, [profileMenuOpen])

  useEffect(() => {
    const requiredPermissions: Partial<Record<AdminSection, string>> = {
      overview: "reports.view",
      paymentApprovals: "payments.approve",
      orders: "orders.view",
      messages: "orders.contact",
      companyOrders: "procurement.view",
      products: "products.view",
      inventory: "inventory.view",
      announcements: "announcements.view",
      testimonials: "testimonials.view",
      categories: "categories.view",
      heroSlides: "heroSlides.view",
    }
    if (isManager || (section !== "settings" && section !== "staff" && section !== "audit" &&
      (!requiredPermissions[section] || hasPermission(requiredPermissions[section] as string)))) return
    const fallback: AdminSection = isManager
      ? "overview"
      : (["overview", "paymentApprovals", "orders", "messages", "products", "inventory", "companyOrders", "announcements", "testimonials", "categories", "heroSlides"] as AdminSection[])
        .find((candidate) => {
          const permission = requiredPermissions[candidate]
          return permission !== undefined && hasPermission(permission)
        }) ?? "overview"
    setSectionState(fallback)
    if (typeof window !== "undefined") sessionStorage.setItem("dubazaar_admin_section", fallback)
  }, [admin, hasPermission, isManager, section])
  const [productSearch, setProductSearch] = useState("")
  const [orderSearch, setOrderSearch] = useState("")
  const [orderFilter, setOrderFilter] = useState("ALL")
  const [paymentFilter, setPaymentFilter] = useState("ALL")
  const [channelFilter, setChannelFilter] = useState("ALL")
  const [orderTypeFilter, setOrderTypeFilter] = useState("ALL")
  const [selectedBranchId, setSelectedBranchId] = useState<string>("ALL")
  const [branchesList, setBranchesList] = useState<Branch[]>([])
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState<number>(0)
  const [awaitingMessagesCount, setAwaitingMessagesCount] = useState<number>(0)
  const [messageThreadOrderId, setMessageThreadOrderId] = useState<string | null>(null)
  const [ordersPage, setOrdersPage] = useState(1)
  const [ordersData, setOrdersData] = useState<AdminOrdersPage | null>(null)
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState<string | null>(null)
  const [liveUpdatesConnected, setLiveUpdatesConnected] = useState(false)
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUsingFallback, setIsUsingFallback] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [revenueRange, setRevenueRange] = useState<RevenueRange>("7d")
  const [refreshToken, setRefreshToken] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Modals & New Features State
  const [orderForEdit, setOrderForEdit] = useState<AdminOrder | null>(null)
  const [orderForThread, setOrderForThread] = useState<AdminOrder | null>(null)
  const [orderForBatch, setOrderForBatch] = useState<AdminOrder | null>(null)
  const [expandedOrderIds, setExpandedOrderIds] = useState<string[]>([])
  const [orderIdToCancel, setOrderIdToCancel] = useState<string | null>(null)
  const [productToEdit, setProductToEdit] = useState<StoredProduct | null>(null)

  // Company Purchase Orders State
  const [companyOrders, setCompanyOrders] = useState<CompanyOrder[]>([])
  const [companyOrderSearch, setCompanyOrderSearch] = useState("")
  const [companyOrderStatusFilter, setCompanyOrderStatusFilter] = useState("ALL")
  const [companyOrdersLoading, setCompanyOrdersLoading] = useState(false)
  const [isCreateCompanyOrderOpen, setIsCreateCompanyOrderOpen] = useState(false)
  const [poForEdit, setPoForEdit] = useState<CompanyOrder | null>(null)
  const [poForReceive, setPoForReceive] = useState<CompanyOrder | null>(null)
  const [visibleCompanyOrderCount, setVisibleCompanyOrderCount] = useState(5)
  const [expandedCompanyOrderIds, setExpandedCompanyOrderIds] = useState<string[]>([])

  // Inventory & Stock State
  const [stockOverview, setStockOverview] = useState<StockOverview | null>(null)
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([])
  const [stockTab, setStockTab] = useState<"items" | "movements">("items")
  const [stockSearch, setStockSearch] = useState("")
  const [isRemoveStockOpen, setIsRemoveStockOpen] = useState(false)
  const [preselectedStockItem, setPreselectedStockItem] = useState<StockItemSummary | null>(null)
  const [stockItemToEdit, setStockItemToEdit] = useState<StockItemSummary | null>(null)

  // Settings State
  const [settingsData, setSettingsData] = useState<WebsiteSettings | null>(null)
  const [settingsSaving, setSettingsSaving] = useState(false)

  // Confirmation Modals State
  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState<string | null>(null)
  const [confirmDeletePo, setConfirmDeletePo] = useState<{ id: string; poNumber: string } | null>(null)
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState<{ id: string; name: string } | null>(null)

  async function handleCancelOrder(orderId: string, reason: string) {
    await cancelAdminOrder(orderId, reason)
    setActionSuccess(`Order #${orderId.slice(0, 8)} cancelled. Restocked products into inventory.`)
    setTimeout(() => setActionSuccess(null), 3500)
    setOrdersPage(1)
    setRefreshToken((v) => v + 1)
  }

  async function handleRecordPayment(orderId: string) {
    try {
      await recordAdminOrderPayment(orderId, "Authorized by admin via MoMo/Airtel")
      setActionSuccess(`Payment for Order #${orderId.slice(0, 8)} marked as PAID!`)
      setTimeout(() => setActionSuccess(null), 3500)
      setOrdersPage(1)
      setRefreshToken((v) => v + 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to record payment", "Payment Failed")
    }
  }

  async function handleApproveMoMoPayment(orderId: string) {
    try {
      await approvePayment(orderId)
      setActionSuccess(`Payment for Order #${orderId.slice(0, 8)} approved! Order status is now Paid → Pending.`)
      setTimeout(() => setActionSuccess(null), 3500)
      setOrdersPage(1)
      setRefreshToken((v) => v + 1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to approve payment", "Approval Failed")
    }
  }

  function handleDeleteOrder(orderId: string) {
    setConfirmDeleteOrder(orderId)
  }

  async function executeDeleteOrder(orderId: string) {
    try {
      await deleteAdminOrder(orderId)
      setActionSuccess(`Order #${orderId.slice(0, 8)} archived and retained for records.`)
      setTimeout(() => setActionSuccess(null), 3500)
      setOrdersPage(1)
      setRefreshToken((v) => v + 1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete order", "Delete Failed")
    } finally {
      setConfirmDeleteOrder(null)
    }
  }

  async function handleMarkDelivered(orderId: string) {
    try {
      await markOrderDelivered(orderId)
      toast.success(`Order #${orderId.slice(0, 8)} marked as Delivered.`)
      setRefreshToken((v) => v + 1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark order as delivered.")
    }
  }

  function handleFilterByOverview(orderType?: string, status?: string) {
    if (orderType) setOrderTypeFilter(orderType)
    if (status) setOrderFilter(status)
    setSection("orders")
    setOrdersPage(1)
  }

  function handleDeleteCompanyOrder(poId: string, poNumber: string) {
    setConfirmDeletePo({ id: poId, poNumber })
  }

  async function executeDeleteCompanyOrder(poId: string, poNumber: string) {
    try {
      await deleteCompanyOrder(poId)
      setActionSuccess(`Purchase Order #${poNumber} archived and retained for records.`)
      setTimeout(() => setActionSuccess(null), 3500)
      setRefreshToken((v) => v + 1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete company order", "Delete Failed")
    } finally {
      setConfirmDeletePo(null)
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault()
    if (!settingsData) return
    try {
      setSettingsSaving(true)
      const updated = await updateWebsiteSettings(settingsData)
      setSettingsData(updated)
      setActionSuccess("Website settings & contact information saved and synced across store!")
      setTimeout(() => setActionSuccess(null), 3500)
    } catch (err) {
      console.error("Failed to save settings", err)
    } finally {
      setSettingsSaving(false)
    }
  }

  useEffect(() => {
    const token = getStoredAdminSession().token
    if (token) {
      listAdminBranches(token).then((data) => {
        setBranchesList(data)
      }).catch(() => {})
    }
  }, [refreshToken])

  useEffect(() => {
    if (!isAuthenticated) {
      setIsLoading(false)
      return
    }
    let isMounted = true

    async function loadDashboardData() {
      try {
        setIsLoading(true)
        setLoadError(null)
        const result = await fetchDashboardData(revenueRange, selectedBranchId)
        if (!isMounted) return
        setDashboardData(result.data)
        setIsUsingFallback(result.isFallback)
        setLoadError(result.error ?? null)
        setLastUpdated(new Date())
      } catch (error) {
        if (!isMounted) return
        setDashboardData(null)
        setIsUsingFallback(true)
        setLoadError(
          error instanceof Error
            ? error.message
            : "Dashboard data could not be loaded.",
        )
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadDashboardData()

    return () => {
      isMounted = false
    }
  }, [isAuthenticated, revenueRange, refreshToken, selectedBranchId])

  useEffect(() => {
    if (!isAuthenticated || !hasPermission("orders.view")) {
      setLiveUpdatesConnected(false)
      return
    }
    const controller = new AbortController()
    void streamAdminOrderEvents(controller.signal, () => {
      setOrdersPage(1)
      setRefreshToken((value) => value + 1)
    }, () => setLiveUpdatesConnected(true))
      .catch(() => {
        if (!controller.signal.aborted) setLiveUpdatesConnected(false)
      })

    return () => {
      controller.abort()
      setLiveUpdatesConnected(false)
    }
  }, [isAuthenticated, hasPermission])

  useEffect(() => {
    if (!isAuthenticated || !hasPermission("payments.approve")) return
    let isMounted = true
    fetchPaymentApprovals()
      .then((res) => {
        if (isMounted) setPendingApprovalsCount(res.count)
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [isAuthenticated, hasPermission, refreshToken])

  useEffect(() => {
    if (!isAuthenticated || !hasPermission("orders.contact")) return
    let isMounted = true
    fetchAdminMessageThreads({
      filter: "awaiting_reply",
      branchId: selectedBranchId === "ALL" ? undefined : selectedBranchId,
    })
      .then((res) => {
        if (isMounted) setAwaitingMessagesCount(res.awaitingReplyCount)
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [isAuthenticated, hasPermission, selectedBranchId, refreshToken])

  useEffect(() => {
    if (!isAuthenticated || section !== "orders") return

    let isMounted = true
    setOrdersLoading(true)
    setOrdersError(null)
    const timeout = setTimeout(() => {
      fetchAdminOrders({
        page: ordersPage,
        pageSize: ORDERS_PAGE_SIZE,
        search: orderSearch.trim(),
        status: orderFilter === "ALL" ? "" : orderFilter,
        paymentStatus: paymentFilter === "ALL" ? "" : paymentFilter,
        channel: channelFilter === "ALL" ? "" : channelFilter,
        orderType: orderTypeFilter === "ALL" ? "" : orderTypeFilter,
        branchId: selectedBranchId === "ALL" ? undefined : selectedBranchId,
      })
        .then((result) => {
          if (!isMounted) return
          setOrdersData((current) => {
            if (ordersPage === 1 || !current) return result
            const loadedIds = new Set(current.orders.map((order) => order.id))
            return {
              ...result,
              orders: [
                ...current.orders,
                ...result.orders.filter((order) => !loadedIds.has(order.id)),
              ],
            }
          })
        })
        .catch((error) => {
          if (isMounted) {
            if (ordersPage === 1) setOrdersData(null)
            setOrdersError(
              error instanceof Error
                ? error.message
                : "Customer orders could not be loaded.",
            )
          }
        })
        .finally(() => {
          if (isMounted) setOrdersLoading(false)
        })
    }, 200)

    return () => {
      isMounted = false
      clearTimeout(timeout)
    }
  }, [
    isAuthenticated,
    section,
    ordersPage,
    orderSearch,
    orderFilter,
    paymentFilter,
    channelFilter,
    orderTypeFilter,
    selectedBranchId,
    refreshToken,
  ])

  useEffect(() => {
    if (!isAuthenticated || section !== "companyOrders") return
    let isMounted = true
    setCompanyOrdersLoading(true)
    fetchCompanyOrders(companyOrderSearch.trim(), companyOrderStatusFilter)
      .then((data) => {
        if (isMounted) setCompanyOrders(data)
      })
      .catch((err) => console.error("Error loading company orders", err))
      .finally(() => {
        if (isMounted) setCompanyOrdersLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [isAuthenticated, section, companyOrderSearch, companyOrderStatusFilter, refreshToken])

  useEffect(() => {
    setVisibleCompanyOrderCount(5)
  }, [companyOrderSearch, companyOrderStatusFilter])

  useEffect(() => {
    if (section === "companyOrders") setVisibleCompanyOrderCount(5)
  }, [section])

  useEffect(() => {
    if (!isAuthenticated || section !== "inventory") return
    let isMounted = true
    Promise.all([fetchStockSummary(), fetchStockMovements()])
      .then(([summary, movements]) => {
        if (isMounted) {
          setStockOverview(summary)
          setStockMovements(movements)
        }
      })
      .catch((err) => console.error("Error loading stock summary", err))
    return () => {
      isMounted = false
    }
  }, [isAuthenticated, section, refreshToken])

  useEffect(() => {
    if (!isAuthenticated || section !== "settings" || !isManager) return
    let isMounted = true
    fetchWebsiteSettings()
      .then((st) => {
        if (isMounted) setSettingsData(st)
      })
      .catch((err) => console.error("Error loading website settings", err))
    return () => {
      isMounted = false
    }
  }, [isAuthenticated, isManager, section, refreshToken])

  // Always keep products in sync with the backend store
  useEffect(() => {
    if (!isAuthenticated) return
    fetchProductsFromBackend()
  }, [isAuthenticated, refreshToken])

  const stats = dashboardData?.stats ?? []
  const recentOrders = dashboardData?.recentOrders ?? []
  const products = storeProducts
  const revenueTrend = dashboardData?.revenueTrend ?? []
  const orderPipeline = dashboardData?.orderPipeline ?? []
  const paymentBreakdown = dashboardData?.paymentBreakdown ?? []
  const categorySales = dashboardData?.categorySales ?? []
  const topProducts = dashboardData?.topProducts ?? []
  const inventoryHealth = dashboardData?.inventoryHealth ?? []
  const totalRangeRevenue = revenueTrend.reduce(
    (total, point) => total + point.amount,
    0,
  )
  const maxRevenue = Math.max(0, ...revenueTrend.map((point) => point.amount))
  function formatPrice(n: number) {
    return `RWF ${n.toLocaleString()}`
  }

  function formatChartDate(date: string) {
    const parsedDate = new Date(`${date}T00:00:00`)
    return new Intl.DateTimeFormat("en-RW", {
      month: revenueRange === "12m" ? "short" : undefined,
      day: revenueRange === "12m" ? undefined : "numeric",
    }).format(parsedDate)
  }

  function formatCurrentDate() {
    return new Intl.DateTimeFormat("en-RW", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date())
  }

  const navItems: { id: AdminSection; label: string; permission?: string }[] = [
    { id: "overview", label: "Overview", permission: "reports.view" },
    { id: "batches", label: "Freight Batches", permission: "batches.view" },
    { id: "paymentApprovals", label: "Payment Approvals", permission: "payments.approve" },
    { id: "orders", label: "Customer Orders", permission: "orders.view" },
    { id: "messages", label: "Client Messages", permission: "orders.contact" },
    { id: "companyOrders", label: "Company Orders", permission: "procurement.view" },
    { id: "products", label: "Products", permission: "products.view" },
    { id: "inventory", label: "Inventory & Stock", permission: "inventory.view" },
    { id: "announcements", label: "Announcements", permission: "announcements.view" },
    { id: "testimonials", label: "Testimonials", permission: "testimonials.view" },
    { id: "categories", label: "Categories", permission: "categories.view" },
    { id: "heroSlides", label: "Hero Section", permission: "heroSlides.view" },
  ]
  if (isManager) {
    navItems.push(
      { id: "branches", label: "Branches" },
      { id: "settings", label: "Settings & Content" },
      { id: "staff", label: "User Management" },
      { id: "audit", label: "Audit Log" },
    )
  }
  const visibleNavItems = navItems.filter((item) => !item.permission || hasPermission(item.permission))

  useEffect(() => {
    if (visibleNavItems.length > 0 && !visibleNavItems.some((item) => item.id === section)) {
      setSection(visibleNavItems[0].id)
    }
  }, [section, visibleNavItems])

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.brand.toLowerCase().includes(productSearch.toLowerCase()),
  )

  if (!isAuthenticated) {
    return (
      <AdminLoginView
        onLogin={login}
        onBack={() => navigate("home")}
      />
    )
  }

  return (
    <div className="admin-navy-theme relative min-h-screen p-3 sm:p-4 text-[#0f1b33]">
      <div className="relative z-10 flex min-h-[calc(100vh-1.5rem)] sm:min-h-[calc(100vh-2rem)] gap-4">
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-[#0a1f44]/65 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside
        className={`admin-sidebar fixed inset-y-3 left-3 z-50 flex w-[260px] flex-shrink-0 flex-col overflow-y-auto transition-transform duration-200 lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-[120%]"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-white p-1.5 shadow-sm">
              <SiteLogo className="h-9 w-9" showName={false} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-base font-bold tracking-tight text-white">
                DUBAZAAR<span className="text-[#ff8a00]">MART</span>
              </div>
              <div className="mt-0.5 truncate text-xs text-white/65">
                Admin workspace
              </div>
            </div>
          </div>
          <button
            type="button"
            className="rounded-xl p-1.5 text-white/75 hover:bg-white/[0.08] hover:text-white lg:hidden"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="px-4 pt-6">
          <div className="mb-3 px-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-white/55">
            WORKSPACE
          </div>
          <nav className="space-y-1.5" aria-label="Admin navigation">
            {visibleNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "messages") {
                    setMessageThreadOrderId(null)
                  }
                  setSection(item.id)
                  setMobileMenuOpen(false)
                }}
                aria-current={section === item.id ? "page" : undefined}
                className={`w-full flex items-center text-left ${
                  section === item.id ? "admin-sidebar-item-active" : "admin-sidebar-item"
                }`}
              >
                <NavOutlineIcon id={item.id} className="h-[22px] w-[22px] shrink-0 text-white" />
                <span className="flex-1 truncate">{item.label}</span>
                {item.id === "paymentApprovals" && pendingApprovalsCount > 0 && (
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white">
                    {pendingApprovalsCount}
                  </span>
                )}
                {item.id === "messages" && awaitingMessagesCount > 0 && (
                  <span className="rounded-full bg-[#ff8a00] px-2.5 py-0.5 text-xs font-bold text-white">
                    {awaitingMessagesCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="mt-auto border-t border-white/[0.08] p-4 space-y-3">
          <div className="rounded-[20px] border border-white/[0.08] bg-[#16387a]/70 p-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1565e0] text-xs font-bold text-white">
                {profileInitials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      background:
                        isLoading || isUsingFallback ? "#ff8a00" : "#22c55e",
                    }}
                  />
                  <span className="truncate">
                    {isLoading
                      ? "Connecting to database"
                      : isUsingFallback
                        ? "Local Store (Active)"
                        : "Dashboard connected"}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-white/65">
                  {lastUpdated
                    ? `Updated ${lastUpdated.toLocaleTimeString()}`
                    : "Waiting for first sync"}
                </div>
              </div>
              <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-white/65" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="m7.5 5 5 5-5 5" />
              </svg>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("home")}
            className="admin-sidebar-item w-full flex items-center text-left"
          >
            <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] shrink-0 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m0 0 6 6m-6-6 6-6" />
            </svg>
            <span>Back to Store</span>
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 flex flex-col gap-4">
        <header className="admin-topbar relative z-30 flex items-center justify-between gap-4 px-5 py-3 sm:px-7">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              className="admin-topbar-btn flex h-11 w-11 flex-shrink-0 items-center justify-center lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <div className="truncate text-[20px] sm:text-[22px] font-bold text-white leading-tight">
                Store operations
              </div>
              <div className="mt-0.5 truncate text-[14px] sm:text-[15px] text-white/65">
                {formatCurrentDate()}
              </div>
            </div>
            {/* Branch Switcher / Filter */}
            {isManager && branchesList.length > 0 && (
              <div className="hidden sm:flex items-center gap-3 ml-2 pl-5 border-l border-white/15">
                <span className="text-sm font-semibold text-white whitespace-nowrap">Branch:</span>
                <select
                  value={selectedBranchId}
                  onChange={(e) => {
                    setSelectedBranchId(e.target.value)
                    setOrdersPage(1)
                  }}
                  className="admin-topbar-select px-4 text-sm font-semibold"
                >
                  <option value="ALL">All Branches</option>
                  {branchesList.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.isDefault ? "(HQ)" : `(${b.district})`}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="flex flex-shrink-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setRefreshToken((value) => value + 1)}
              disabled={isLoading}
              className="admin-topbar-btn flex h-12 sm:h-[52px] items-center gap-2 px-4 sm:px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className={`h-4 w-4 text-white ${isLoading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
              </svg>
              <span className="hidden sm:inline">
                {isLoading ? "Refreshing…" : "Refresh"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate("home")}
              className="admin-topbar-btn flex h-12 sm:h-[52px] items-center gap-2 px-4 sm:px-5 text-sm font-semibold"
            >
              <span>Storefront</span>
            </button>
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                aria-label={`Account menu for ${admin?.name || "user"}`}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen((open) => !open)}
                className="flex h-12 sm:h-[52px] max-w-52 items-center gap-2.5 rounded-full border border-white/[0.08] bg-[#16387a] p-1.5 pr-3.5 text-left transition hover:bg-[#1d4696] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a00] sm:max-w-60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff8a00] text-xs font-bold text-white shadow-sm">
                  {profileInitials}
                </span>
                <span className="hidden min-w-0 flex-1 sm:block">
                  <span className="block truncate text-sm font-bold leading-tight text-white">
                    {admin?.name || "Account"}
                  </span>
                  <span className="block truncate text-xs leading-tight text-white/65">
                    {isManager ? "Manager" : admin?.workerRole ? admin.workerRole.replace(/_/g, " ") : "Staff"}
                  </span>
                </span>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className={`hidden h-4 w-4 shrink-0 text-white/75 transition-transform sm:block ${profileMenuOpen ? "rotate-180" : ""}`}
                >
                  <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account options"
                  className="admin-modal-surface absolute right-0 top-full z-[60] mt-3 w-72 max-w-[calc(100vw-2rem)] overflow-hidden"
                >
                  <div className="border-b border-[#eef2f8] bg-[#f4f7fc] p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ff8a00] text-sm font-bold text-white shadow-sm">
                        {profileInitials}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-[#0f1b33]">
                          {admin?.name || "Account"}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-[#5b6b86]">
                          {admin?.email}
                        </span>
                      </span>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#dcf7e8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#15924d]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#15924d]" />
                      {isManager ? "Manager account" : "User account"}
                    </span>
                  </div>
                  <div className="space-y-1 p-2">
                    {isManager && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSection("settings")
                          setProfileMenuOpen(false)
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#f4f7fc] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1565e0]"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e6efff] text-[#1565e0]" aria-hidden="true">
                          <NavOutlineIcon id="settings" className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-[#0f1b33]">Settings &amp; Content</span>
                          <span className="mt-0.5 block text-[11px] text-[#5b6b86]">Manage your store configuration</span>
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        logout()
                        navigate("/admin/login")
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#fde4e4]/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e02424]"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fde4e4] text-[#e02424]" aria-hidden="true">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />
                        </svg>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[#e02424]">Log out</span>
                        <span className="mt-0.5 block text-[11px] text-[#5b6b86]">End this admin session</span>
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="admin-content-area flex-1 p-6 sm:p-8">
        {actionSuccess && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-[#15924d]/25 bg-[#dcf7e8] p-4 text-sm font-semibold text-[#15924d] transition-all">
            <span>{actionSuccess}</span>
            <button
              type="button"
              onClick={() => setActionSuccess(null)}
              className="text-xs text-[#15924d]/80 hover:text-[#15924d] font-bold px-2 py-1"
            >
              Close
            </button>
          </div>
        )}
        {/* Overview */}
        {section === "overview" && (
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-[0.06em] text-[#5b6b86]">
                  DASHBOARD OVERVIEW
                </div>
                <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">
                  Good to see you
                </h1>
                <p className="mt-1 text-base sm:text-[17px] text-[#5b6b86]">
                  Here’s what’s happening across your store today.
                </p>
              </div>
              <span className="admin-btn-secondary hidden items-center px-4 py-2 text-xs font-semibold sm:inline-flex">
                <span
                  className="mr-2 h-2 w-2 rounded-full"
                  style={{
                    background: isUsingFallback ? "#ff8a00" : "#15924d",
                  }}
                />
                <span style={{ color: isUsingFallback ? "#ff8a00" : "#15924d" }}>
                  {isLoading
                    ? "Syncing data"
                    : isUsingFallback
                      ? "Data offline"
                      : "Live overview"}
                </span>
              </span>
            </div>

            {isLoading && !dashboardData && (
              <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }, (_, index) => (
                  <div
                    key={index}
                    className="admin-panel h-36 animate-pulse"
                  />
                ))}
              </div>
            )}

            {!isLoading && isUsingFallback && (
              <div className="mb-6 flex items-start gap-3 rounded-[22px] border border-[#ff8a00]/30 bg-[#fff1e0] p-4 text-[#0f1b33]">
                <div>
                  <div className="text-sm font-bold">
                    Live database data is unavailable
                  </div>
                  <div className="mt-1 text-xs leading-5 text-[#5b6b86]">
                    {loadError ??
                      "Connect the dashboard API to show current store activity. No sample figures are being displayed."}
                  </div>
                </div>
              </div>
            )}

            <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((s, idx) => {
                const isNegativeBadge = /low|risk|alert|down|-|cancel|unpaid|pend/i.test(s.change || "")
                const isOrangeTint = idx % 2 === 1
                return (
                  <div
                    key={s.label}
                    className="admin-card admin-card-hover group"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="text-[15px] font-semibold uppercase tracking-[0.02em] text-[#5b6b86]">
                        {s.label}
                      </div>
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]"
                        style={{
                          background: isOrangeTint ? "#fff1e0" : "#e6efff",
                          color: isOrangeTint ? "#ff8a00" : "#1565e0",
                        }}
                      >
                        <NavOutlineIcon id={s.icon} className="h-5 w-5" />
                      </span>
                    </div>
                    <div className="text-[34px] sm:text-[38px] font-extrabold leading-tight tracking-[-0.01em] text-[#0f1b33]">
                      {s.value}
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 rounded-[10px] px-3 py-1.5 text-[14px] sm:text-[15px] font-bold"
                        style={{
                          background: isNegativeBadge ? "var(--danger-bg)" : "var(--success-bg)",
                          color: isNegativeBadge ? "var(--danger-text)" : "var(--success-text)",
                        }}
                      >
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                          {isNegativeBadge ? (
                            <path strokeLinecap="round" strokeLinejoin="round" d="m4 6 4 4 4-4" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" d="m4 10 4-4 4 4" />
                          )}
                        </svg>
                        {s.change}
                      </span>
                    </div>
                  </div>
                )
              })}
              {!isLoading && !isUsingFallback && stats.length === 0 && (
                <div className="admin-panel p-6 text-sm text-[#5b6b86] sm:col-span-2 xl:col-span-4">
                  There are no dashboard statistics to show yet.
                </div>
              )}
            </div>

            <div className="admin-panel mb-6 p-6">
              <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[#eef2f8] pb-4">
                <div>
                  <div className="text-[19px] font-bold text-[#0f1b33]">
                    Confirmed Sales Performance
                  </div>
                  <div className="mt-1 text-[13px] text-[#5b6b86] font-medium">
                    Verified customer payments only (MTN MoMo & Airtel Money) ·{" "}
                    {revenueRange === "7d"
                      ? "Last 7 days"
                      : revenueRange === "30d"
                        ? "Last 30 days"
                        : "Last 12 months"}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="hidden items-center gap-3 text-xs font-semibold text-[#5b6b86] md:flex">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-[#1565e0]" /> Current
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-[#a9c8fb]" /> Prior
                    </span>
                  </div>
                  <div className="hidden text-right sm:block">
                    <div className="text-base font-extrabold text-[#1565e0]">
                      {formatPrice(totalRangeRevenue)}
                    </div>
                    <div className="text-[11px] uppercase font-semibold tracking-wider text-[#5b6b86]">
                      Period Verified Total
                    </div>
                  </div>
                  <div
                    role="group"
                    aria-label="Revenue chart date range"
                    className="inline-flex items-center gap-1 rounded-full border border-[#eef2f8] bg-[#f4f7fc] p-1"
                  >
                    {(
                      [
                        { value: "7d", label: "Last 7 days" },
                        { value: "30d", label: "Last 30 days" },
                        { value: "12m", label: "Last 12 months" },
                      ] as const
                    ).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setRevenueRange(option.value)}
                        aria-pressed={revenueRange === option.value}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          revenueRange === option.value
                            ? "bg-[#ff8a00] text-white shadow-xs"
                            : "text-[#5b6b86] hover:text-[#0f1b33]"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3 Summary KPI Chips */}
              <div className="mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl border border-[#eef2f8] bg-[#f4f7fc]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5b6b86]">Total Inflow</span>
                  <div className="text-lg font-extrabold text-[#1565e0] mt-1">{formatPrice(totalRangeRevenue)}</div>
                </div>
                <div className="p-4 rounded-2xl border border-[#eef2f8] bg-[#f4f7fc]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5b6b86]">Peak Single Day</span>
                  <div className="text-lg font-extrabold text-[#0f1b33] mt-1">{formatPrice(maxRevenue)}</div>
                </div>
                <div className="p-4 rounded-2xl border border-[#eef2f8] bg-[#f4f7fc]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5b6b86]">Daily Average</span>
                  <div className="text-lg font-extrabold text-[#0f1b33] mt-1">
                    {formatPrice(Math.round(totalRangeRevenue / Math.max(1, revenueTrend.length)))}
                  </div>
                </div>
              </div>

              {isLoading && dashboardData ? (
                <div className="flex h-52 items-center justify-center text-sm text-[#5b6b86]">
                  Updating sales data…
                </div>
              ) : revenueTrend.length > 0 ? (
                <div className="relative pt-2">
                  <div className="pointer-events-none absolute inset-x-0 top-2 flex h-40 flex-col justify-between">
                    {[0, 1, 2].map((line) => (
                      <div
                        key={line}
                        className="border-t border-[#eef2f8]"
                      />
                    ))}
                  </div>
                  <div className="relative flex h-40 items-end gap-1.5 sm:gap-2">
                    {revenueTrend.map((point, index) => {
                      const hasRevenue = point.amount > 0
                      const barHeight =
                        maxRevenue > 0 && hasRevenue
                          ? Math.max(8, (point.amount / maxRevenue) * 100)
                          : 0

                      return (
                        <div
                          key={point.date}
                          className="flex h-full min-w-0 flex-1 items-end justify-center group"
                        >
                          {hasRevenue ? (
                            <div
                              title={`${formatPrice(point.amount)} · ${point.date}`}
                              className="w-full max-w-10 rounded-t-[4px] transition-all duration-300 group-hover:brightness-95"
                              style={{
                                height: `${barHeight}%`,
                                minHeight: 6,
                                background:
                                  index === revenueTrend.length - 1
                                    ? "#1565e0"
                                    : "#a9c8fb",
                              }}
                            />
                          ) : (
                            <div
                              title={`RWF 0 on ${point.date}`}
                              className="w-full max-w-10 h-1 rounded-full bg-[#e8eef8] mb-0.5 transition-all group-hover:bg-[#a9c8fb]"
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                  <div className="mt-3 flex gap-1.5 sm:gap-2 border-t border-[#eef2f8] pt-2.5">
                    {revenueTrend.map((point, index) => {
                      const showLabel =
                        revenueRange !== "30d" ||
                        index % 5 === 0 ||
                        index === revenueTrend.length - 1
                      return (
                        <div
                          key={point.date}
                          className="min-w-0 flex-1 text-center text-[13px] font-medium text-[#5b6b86] truncate"
                        >
                          {showLabel ? formatChartDate(point.date) : ""}
                        </div>
                      )
                    })}
                  </div>
                  <div className="mt-3 flex justify-between text-[13px] font-medium text-[#5b6b86]">
                    <span>Baseline: RWF 0</span>
                    <span>Peak Day: {formatPrice(maxRevenue)}</span>
                  </div>
                </div>
              ) : (
                <div className="flex h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-[#dfe6f1] bg-[#f4f7fc] text-center text-[#5b6b86]">
                  <div className="text-sm font-bold text-[#0f1b33]">
                    No confirmed sales in this period
                  </div>
                  <div className="mt-1 text-xs text-[#5b6b86]">
                    Once customer payments are received, daily sales bars will appear here.
                  </div>
                </div>
              )}
            </div>

            {/* Branch Comparison Table (Overview) */}
            {isManager && dashboardData?.branchStats && dashboardData.branchStats.length > 0 && (
              <div className="admin-panel mb-6 p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#eef2f8] pb-4">
                  <div>
                    <span className="rounded-full bg-[#e6efff] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1565e0]">
                      Regional Performance
                    </span>
                    <h3 className="mt-1.5 text-[19px] font-bold text-[#0f1b33]">
                      Branch Comparison &amp; Orders Summary
                    </h3>
                    <p className="text-xs text-[#5b6b86]">
                      Compare order volumes, status distributions, and revenue across active branches.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection("branches")}
                    className="admin-btn-secondary px-4 py-2 text-xs font-semibold"
                  >
                    Manage Branches
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#eef2f8] text-[13px] font-semibold uppercase tracking-[0.05em] text-[#5b6b86]">
                        <th className="py-3.5 px-4">Branch</th>
                        <th className="py-3.5 px-4">Location</th>
                        <th className="py-3.5 px-4 text-center">Total Orders</th>
                        <th className="py-3.5 px-4 text-center">Unpaid / In Review</th>
                        <th className="py-3.5 px-4 text-center">Paid / Pending</th>
                        <th className="py-3.5 px-4 text-center">Delivered</th>
                        <th className="py-3.5 px-4 text-center">Cancelled</th>
                        <th className="py-3.5 px-4 text-right">Revenue (Paid)</th>
                        <th className="py-3.5 px-4 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f3f9] text-[15px] text-[#0f1b33]">
                      {dashboardData.branchStats.map((b) => (
                        <tr key={b.branchId} className="hover:bg-[#f8faff] transition-colors">
                          <td className="p-4 font-semibold text-[#0f1b33] flex items-center gap-2">
                            {b.branchName}
                            {b.isDefault && (
                              <span className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold bg-[#fff1e0] text-[#ff8a00]">
                                HQ
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-[#5b6b86]">{b.district || "—"}</td>
                          <td className="p-4 text-center font-bold text-[#0f1b33]">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBranchId(b.branchId)
                                setSection("orders")
                                setOrdersPage(1)
                              }}
                              className="font-mono hover:text-[#1565e0] hover:underline"
                              title="Filter orders for this branch"
                            >
                              {b.totalOrders}
                            </button>
                          </td>
                          <td className="p-4 text-center font-mono font-semibold text-[#ff8a00]">
                            {b.unpaidOrders}
                          </td>
                          <td className="p-4 text-center font-mono font-semibold text-[#1565e0]">
                            {b.paidOrders}
                          </td>
                          <td className="p-4 text-center font-mono font-semibold text-[#15924d]">
                            {b.deliveredOrders}
                          </td>
                          <td className="p-4 text-center font-mono font-medium text-[#5b6b86]">
                            {b.cancelledOrders}
                          </td>
                          <td className="p-4 text-right font-mono font-bold text-[#0f1b33]">
                            RWF {b.totalPaidRevenue.toLocaleString()}
                          </td>
                          <td className="p-4 text-center">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                b.status === "ACTIVE"
                                  ? "bg-[#dcf7e8] text-[#15924d]"
                                  : "bg-[#f4f7fc] text-[#5b6b86]"
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Order Type & Status Matrix Overview */}
            <div className="admin-panel mb-6 p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#eef2f8] pb-4">
                <div>
                  <span className="rounded-full bg-[#fff1e0] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#ff8a00]">
                    Order Portfolio Overview
                  </span>
                  <h3 className="mt-1.5 text-[19px] font-bold text-[#0f1b33]">
                    Orders by Service Type &amp; Status
                  </h3>
                  <p className="text-xs text-[#5b6b86]">
                    Click any count to filter the active orders table directly. Wholesale and Shopping skip negotiation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOrderTypeFilter("ALL")
                    setOrderFilter("ALL")
                    setPaymentFilter("ALL")
                    setSection("orders")
                  }}
                  className="admin-btn-secondary px-4 py-2 text-xs font-semibold"
                >
                  View All Orders
                </button>
              </div>

              {/* Service Types Summary Cards */}
              <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { id: "shipping", label: "Shipping", iconId: "companyOrders", desc: "Air & Sea cargo" },
                  { id: "sourcing", label: "Sourcing", iconId: "products", desc: "Global procurement" },
                  { id: "wholesale", label: "Wholesale", iconId: "orders", desc: "Bulk & MOQs" },
                  { id: "shopping", label: "Shopping", iconId: "paymentApprovals", desc: "Retail store" },
                ].map((type, idx) => {
                  const typeTotal = (dashboardData?.ordersByType || []).find((t) => t.orderType === type.id)?.total ?? 0
                  const isOrange = idx % 2 === 1
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => handleFilterByOverview(type.id, "ALL")}
                      className="admin-card admin-card-hover group flex flex-col justify-between text-left"
                    >
                      <div className="flex w-full items-start justify-between">
                        <div className="text-[15px] font-semibold uppercase tracking-[0.02em] text-[#5b6b86]">{type.label}</div>
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-[12px]"
                          style={{
                            background: isOrange ? "#fff1e0" : "#e6efff",
                            color: isOrange ? "#ff8a00" : "#1565e0",
                          }}
                        >
                          <NavOutlineIcon id={type.iconId} className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="font-mono text-[32px] font-extrabold text-[#0f1b33] group-hover:text-[#1565e0] transition-colors">
                          {typeTotal}
                        </div>
                        <div className="text-[13px] text-[#5b6b86] mt-0.5">{type.desc}</div>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Categorized Status Matrix */}
              <div className="grid gap-5 lg:grid-cols-3">
                {/* UNPAID GROUP */}
                <div className="rounded-2xl border border-[#eef2f8] bg-[#f4f7fc] p-4">
                  <div className="mb-3 flex items-center justify-between border-b border-[#eef2f8] pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#ff8a00]">
                      Unpaid Orders
                    </span>
                    <span className="rounded-full bg-[#fff1e0] px-2.5 py-0.5 text-[10px] font-bold text-[#ff8a00]">
                      Pre-Payment
                    </span>
                  </div>
                  <div className="space-y-2">
                    {ORDER_STATUS_GROUPS.UNPAID.map((statusKey) => {
                      const meta = ORDER_STATUS_META[statusKey]
                      const totalForStatus = (dashboardData?.ordersByTypeAndStatus || [])
                        .filter((r) => r.status === statusKey)
                        .reduce((sum, r) => sum + r.total, 0)
                      return (
                        <div
                          key={statusKey}
                          className="flex items-center justify-between rounded-xl border border-[#eef2f8] bg-white p-3 transition hover:border-[#a9c8fb]"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#0f1b33]">{meta?.label || statusKey}</div>
                            <div className="text-[11px] text-[#5b6b86]">{meta?.description}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleFilterByOverview(undefined, statusKey)}
                            className="rounded-full bg-[#fff1e0] px-3 py-1 font-mono text-xs font-bold text-[#ff8a00] transition hover:bg-[#ff8a00] hover:text-white"
                            title={`Filter orders with status ${meta?.label}`}
                          >
                            {totalForStatus}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* PAID GROUP */}
                <div className="rounded-2xl border border-[#eef2f8] bg-[#f4f7fc] p-4">
                  <div className="mb-3 flex items-center justify-between border-b border-[#eef2f8] pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#15924d]">
                      Paid Orders
                    </span>
                    <span className="rounded-full bg-[#dcf7e8] px-2.5 py-0.5 text-[10px] font-bold text-[#15924d]">
                      In Fulfillment
                    </span>
                  </div>
                  <div className="space-y-2">
                    {ORDER_STATUS_GROUPS.PAID.map((statusKey) => {
                      const meta = ORDER_STATUS_META[statusKey]
                      const totalForStatus = (dashboardData?.ordersByTypeAndStatus || [])
                        .filter((r) => r.status === statusKey)
                        .reduce((sum, r) => sum + r.total, 0)
                      return (
                        <div
                          key={statusKey}
                          className="flex items-center justify-between rounded-xl border border-[#eef2f8] bg-white p-3 transition hover:border-[#a9c8fb]"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#0f1b33]">{meta?.label || statusKey}</div>
                            <div className="text-[11px] text-[#5b6b86]">{meta?.description}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleFilterByOverview(undefined, statusKey)}
                            className="rounded-full bg-[#dcf7e8] px-3 py-1 font-mono text-xs font-bold text-[#15924d] transition hover:bg-[#15924d] hover:text-white"
                            title={`Filter orders with status ${meta?.label}`}
                          >
                            {totalForStatus}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* OTHER / CANCELLED */}
                <div className="rounded-2xl border border-[#eef2f8] bg-[#f4f7fc] p-4">
                  <div className="mb-3 flex items-center justify-between border-b border-[#eef2f8] pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0f1b33]">
                      Other Statuses
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#5b6b86] border border-[#eef2f8]">
                      Closed
                    </span>
                  </div>
                  <div className="space-y-2">
                    {ORDER_STATUS_GROUPS.OTHER.map((statusKey) => {
                      const meta = ORDER_STATUS_META[statusKey]
                      const totalForStatus = (dashboardData?.ordersByTypeAndStatus || [])
                        .filter((r) => r.status === statusKey)
                        .reduce((sum, r) => sum + r.total, 0)
                      return (
                        <div
                          key={statusKey}
                          className="flex items-center justify-between rounded-xl border border-[#eef2f8] bg-white p-3 transition hover:border-[#a9c8fb]"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#0f1b33]">{meta?.label || statusKey}</div>
                            <div className="text-[11px] text-[#5b6b86]">{meta?.description}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleFilterByOverview(undefined, statusKey)}
                            className="rounded-full bg-[#fde4e4] px-3 py-1 font-mono text-xs font-bold text-[#e02424] transition hover:bg-[#e02424] hover:text-white"
                            title={`Filter orders with status ${meta?.label}`}
                          >
                            {totalForStatus}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-[0.06em] text-[#5b6b86]">
                  OPERATION MAP
                </div>
                <h2 className="text-xl font-bold text-[#0f1b33]">
                  How the business is moving
                </h2>
                <p className="mt-1 text-sm text-[#5b6b86]">
                  Live distribution across fulfillment, collections, and stock.
                </p>
              </div>
            </div>

            <div className="mb-6 grid gap-5 xl:grid-cols-3">
              <section className="admin-panel p-6">
                <div className="mb-5 flex items-center justify-between border-b border-[#eef2f8] pb-3.5">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1565e0] bg-[#e6efff] px-2.5 py-0.5 rounded-full">
                      Fulfillment Stages
                    </span>
                    <h3 className="text-[19px] font-bold text-[#0f1b33] mt-1.5">
                      Order pipeline
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#15924d] font-semibold">
                    <span className="h-2 w-2 rounded-full bg-[#15924d]" /> Live sync
                  </span>
                </div>
                <DonutBreakdown data={orderPipeline} centerLabel="orders" />
              </section>

              <section className="admin-panel p-6">
                <div className="mb-5 flex items-center justify-between border-b border-[#eef2f8] pb-3.5">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#15924d] bg-[#dcf7e8] px-2.5 py-0.5 rounded-full">
                      Collection Status
                    </span>
                    <h3 className="text-[19px] font-bold text-[#0f1b33] mt-1.5">
                      Payment health
                    </h3>
                  </div>
                  <span className="text-xs text-[#5b6b86] font-medium">Verified MoMo</span>
                </div>
                <DonutBreakdown
                  data={paymentBreakdown}
                  centerLabel="payments"
                />
              </section>

              <section className="admin-panel p-6">
                <div className="mb-5 flex items-center justify-between border-b border-[#eef2f8] pb-3.5">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#ff8a00] bg-[#fff1e0] px-2.5 py-0.5 rounded-full">
                      Stock Alert
                    </span>
                    <h3 className="text-[19px] font-bold text-[#0f1b33] mt-1.5">
                      Inventory health
                    </h3>
                  </div>
                  <span className="text-xs text-[#5b6b86] font-medium">Catalog risk</span>
                </div>
                <DonutBreakdown data={inventoryHealth} centerLabel="products" />
              </section>
            </div>

            <div className="mb-6 grid gap-5 lg:grid-cols-2">
              <section className="admin-panel p-6">
                <div className="mb-5 flex items-start justify-between gap-3 border-b border-[#eef2f8] pb-3.5">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1565e0] bg-[#e6efff] px-2.5 py-0.5 rounded-full">
                      Market Segments
                    </span>
                    <h3 className="text-[19px] font-bold text-[#0f1b33] mt-1.5">
                      Category performance
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5b6b86]">
                      Confirmed revenue generated by product category
                    </p>
                  </div>
                  <span className="rounded-full bg-[#f4f7fc] px-2.5 py-1 text-[11px] uppercase font-bold text-[#5b6b86]">
                    Revenue
                  </span>
                </div>
                <HorizontalBreakdown
                  data={categorySales}
                  valueLabel={(item) => formatPrice(item.amount ?? 0)}
                />
              </section>

              <section className="admin-panel p-6">
                <div className="mb-5 flex items-start justify-between gap-3 border-b border-[#eef2f8] pb-3.5">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#ff8a00] bg-[#fff1e0] px-2.5 py-0.5 rounded-full">
                      Velocity
                    </span>
                    <h3 className="text-[19px] font-bold text-[#0f1b33] mt-1.5">
                      Top-selling products
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5b6b86]">
                      Units sold from successfully paid orders
                    </p>
                  </div>
                  <span className="rounded-full bg-[#f4f7fc] px-2.5 py-1 text-[11px] uppercase font-bold text-[#5b6b86]">
                    Units
                  </span>
                </div>
                <HorizontalBreakdown
                  data={topProducts}
                  valueLabel={(item) => `${item.value.toLocaleString()} sold`}
                  color="linear-gradient(90deg, #1565e0, #3b82f6)"
                />
              </section>
            </div>

            <div className="admin-panel p-6">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#eef2f8] pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1565e0] bg-[#e6efff] px-2.5 py-0.5 rounded-full">
                    Order Activity
                  </span>
                  <h3 className="font-bold text-[#0f1b33] mt-1.5 text-[19px]">Recent orders</h3>
                  <p className="mt-0.5 text-xs text-[#5b6b86]">
                    Latest activity from your customer orders
                  </p>
                </div>
                <button
                  onClick={() => setSection("orders")}
                  className="admin-btn-secondary px-4 py-2 text-xs font-semibold"
                >
                  View all orders
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px]">
                  <thead>
                    <tr className="border-b border-[#eef2f8]">
                      {["Order ID", "Customer", "Amount", "Status", "Date"].map(
                        (heading) => (
                          <th
                            key={heading}
                            className="p-4 text-left text-[13px] font-semibold uppercase tracking-[0.05em] text-[#5b6b86]"
                          >
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f3f9] text-[15px] text-[#0f1b33]">
                    {recentOrders.slice(0, 5).map((order) => (
                      <tr
                        key={order.id}
                        onClick={() => {
                          if (hasPermission("orders.contact")) {
                            setMessageThreadOrderId(order.id)
                            setSection("messages")
                          } else {
                            setSection("orders")
                          }
                        }}
                        title="Open this client's order chat"
                        className="cursor-pointer transition-colors hover:bg-[#f8faff]"
                      >
                        <td className="p-4 font-mono text-sm font-bold text-[#1565e0]">
                          #{order.id.slice(0, 8)}
                        </td>
                        <td className="p-4 text-[#0f1b33] font-medium">
                          {order.customer}
                        </td>
                        <td className="p-4 font-bold text-[#0f1b33]">
                          {formatPrice(order.amount)}
                        </td>
                        <td className="p-4">
                          <span
                            className="rounded-full px-3 py-1 text-xs font-bold"
                            style={{
                              background: `${STATUS_COLORS[order.status] ?? "#1565e0"}18`,
                              color: STATUS_COLORS[order.status] ?? "#1565e0",
                            }}
                          >
                            {order.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="p-4 text-sm font-medium text-[#5b6b86]">
                          {order.date}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {recentOrders.length === 0 && (
                  <div className="py-12 text-center">
                    <div className="text-sm font-semibold text-[#0f1b33]">
                      No orders yet
                    </div>
                    <div className="mt-1 text-xs text-[#5b6b86]">
                      New customer orders will appear here.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Freight Batches */}
        {section === "batches" && (
          <BatchesPanel canManageBatches={hasPermission("batches.manage")} />
        )}

        {/* Payment Approvals */}
        {section === "paymentApprovals" && (
          <PaymentApprovalsPanel onPaymentProcessed={() => setRefreshToken((v) => v + 1)} />
        )}

        {/* Client Messages */}
        {section === "messages" && (
          <ClientMessagesPanel
            selectedBranchId={selectedBranchId}
            refreshToken={refreshToken}
            initialOrderId={messageThreadOrderId}
            canSendMessages={hasPermission("orders.contact")}
            onMessagesChanged={() => setRefreshToken((v) => v + 1)}
          />
        )}

        {/* Orders */}
        {section === "orders" && (
          <div>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
                  CUSTOMER MANAGEMENT
                </div>
                <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">
                  Customer orders
                </h1>
                <p className="mt-1 text-[13px] text-[#5b6b86]">
                  Real-time order tracking, payment verification, and dispatch.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {hasPermission("orders.create") && (
                  <button
                    type="button"
                    onClick={() => setIsCreateOrderOpen(true)}
                    className="admin-btn-primary flex items-center gap-1.5 text-xs sm:text-sm"
                  >
                    <span className="text-base leading-none font-bold">+</span> Create Order
                  </button>
                )}
                <div className="admin-btn-secondary flex items-center gap-2 px-3.5 py-2 text-xs font-medium">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      background: liveUpdatesConnected ? "#22c55e" : "#f59e0b",
                    }}
                  />
                  {liveUpdatesConnected
                    ? "Live order updates on"
                    : "Reconnecting to live updates"}
                </div>
              </div>
            </div>

            <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_140px_140px_140px_140px_100px]">
              <input
                value={orderSearch}
                onChange={(event) => {
                  setOrderSearch(event.target.value)
                  setOrdersPage(1)
                }}
                aria-label="Search customer orders"
                placeholder="Search ID, customer, phone, email, product…"
                className="min-w-0 rounded-xl px-4 py-2.5 text-sm"
              />
              <select
                value={orderTypeFilter}
                onChange={(event) => {
                  setOrderTypeFilter(event.target.value)
                  setOrdersPage(1)
                }}
                aria-label="Filter by order type"
                className="rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="ALL">All order types</option>
                <option value="shopping">Shopping (Retail)</option>
                <option value="wholesale">Wholesale</option>
                <option value="sourcing">Sourcing quote</option>
                <option value="shipping">Shipping quote</option>
              </select>
              <select
                value={orderFilter}
                onChange={(event) => {
                  setOrderFilter(event.target.value)
                  setOrdersPage(1)
                }}
                aria-label="Filter by order status"
                className="rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="ALL">All order statuses</option>
                {Object.keys(STATUS_COLORS).map((status) => (
                  <option key={status} value={status}>
                    {status.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
              <select
                value={paymentFilter}
                onChange={(event) => {
                  setPaymentFilter(event.target.value)
                  setOrdersPage(1)
                }}
                aria-label="Filter by payment status"
                className="rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="ALL">All payment statuses</option>
                {[
                  "UNPAID",
                  "WAITING_APPROVAL",
                  "PENDING",
                  "PROCESSING",
                  "PAID",
                  "REJECTED",
                  "FAILED",
                  "CANCELLED",
                  "REFUNDED",
                ].map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <select
                value={channelFilter}
                onChange={(event) => {
                  setChannelFilter(event.target.value)
                  setOrdersPage(1)
                }}
                aria-label="Filter by channel"
                className="rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="ALL">All Channels</option>
                <option value="web">Online Web Orders</option>
                <option value="whatsapp">WhatsApp Enquiries</option>
              </select>
              {isManager && (
                <select
                  value={selectedBranchId}
                  onChange={(event) => {
                    setSelectedBranchId(event.target.value)
                    setOrdersPage(1)
                  }}
                  aria-label="Filter by branch"
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="ALL">All branches</option>
                  {branchesList.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.isDefault ? "(HQ)" : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {ordersError && (
              <div
                role="alert"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e02424]/25 bg-[#fde4e4] p-4 text-sm text-[#e02424]"
              >
                <span>Customer orders could not be loaded: {ordersError}</span>
                <button
                  type="button"
                  className="admin-btn-secondary px-3 py-1.5 text-xs font-semibold"
                  onClick={() => setRefreshToken((value) => value + 1)}
                >
                  Try again
                </button>
              </div>
            )}

            <div className="admin-panel overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-[#eef2f8] bg-[#f4f7fc] text-[12px] font-semibold uppercase tracking-[0.04em] text-[#5b6b86]">
                  <tr>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Branch</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5 text-right">Total</th>
                    <th className="px-4 py-3.5">Payment status</th>
                    <th className="px-4 py-3.5">Order status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                {ordersLoading && !ordersData && (
                  <tbody>
                    <tr><td colSpan={7} className="px-4 py-12 text-center text-[#5b6b86]">Loading orders…</td></tr>
                  </tbody>
                )}
                {ordersData?.orders.map((order) => {
                  const statusColor = STATUS_COLORS[order.status] ?? "#5b6b86"
                  const paymentColor = order.paymentStatus === "PAID"
                    ? "#15924d"
                    : ["FAILED", "CANCELLED", "REJECTED"].includes(order.paymentStatus)
                      ? "#e02424"
                      : "#ff8a00"
                  const expanded = expandedOrderIds.includes(order.id)
                  const addressEntries = Object.entries(order.deliveryAddress ?? {})
                    .filter((entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1].trim()))

                  return (
                    <tbody key={order.id} className="divide-y divide-[#f0f3f9]">
                      <tr className="transition-colors hover:bg-[#f8faff]">
                        <td
                          className={`px-4 py-3.5 font-semibold text-[#0f1b33] ${
                            hasPermission("orders.contact") ? "cursor-pointer hover:text-[#1565e0]" : ""
                          }`}
                          onClick={() => {
                            if (hasPermission("orders.contact")) {
                              setMessageThreadOrderId(order.id)
                              setSection("messages")
                            }
                          }}
                          title={hasPermission("orders.contact") ? `Open chat for ${order.customerName}'s order` : undefined}
                        >
                          <div>{order.customerName}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              order.orderType === 'wholesale'
                                ? 'bg-[#fff1e0] text-[#c26100] border-[#ff8a00]/30'
                                : order.orderType === 'sourcing'
                                  ? 'bg-[#e6efff] text-[#1565e0] border-[#1565e0]/20'
                                  : order.orderType === 'shipping'
                                    ? 'bg-[#dcf7e8] text-[#15924d] border-[#15924d]/20'
                                    : 'bg-[#f4f7fc] text-[#0f1b33] border-[#dfe6f1]'
                            }`}>
                              {order.orderType === 'wholesale' ? 'Wholesale' : order.orderType === 'sourcing' ? 'Sourcing' : order.orderType === 'shipping' ? 'Shipping' : 'Shopping'}
                            </span>
                            {order.batchCode && (
                              <span
                                className="inline-flex rounded-full border border-[#1565e0]/25 bg-[#e6efff] px-2 py-0.5 text-[10px] font-bold text-[#1565e0]"
                                title={`Assigned to batch ${order.batchCode}`}
                              >
                                📦 {order.batchCode}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-[#5b6b86]">
                          {order.branchName ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#f4f7fc] border border-[#dfe6f1] text-[#0f1b33]">
                              🏢 {order.branchName}
                            </span>
                          ) : (
                            <span className="text-xs text-[#5b6b86]">Head Office</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#5b6b86]">
                          {new Intl.DateTimeFormat("en-RW", {
                            dateStyle: "medium",
                            timeStyle: "short",
                            timeZone: "Africa/Kigali",
                          }).format(new Date(order.createdAt))}
                          <div className="mt-1">
                            <LiveCountdown
                              targetDate={order.requestedDeliveryTime || new Date(new Date(order.createdAt).getTime() + 48 * 3600 * 1000).toISOString()}
                              isCompleted={order.status === "DELIVERED" || order.status === "CANCELLED"}
                              completedText={order.status === "DELIVERED" ? "Delivered" : "Cancelled"}
                            />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#0f1b33]">{formatPrice(order.total)}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
                            style={{ color: paymentColor, background: `${paymentColor}18` }}
                          >
                            {order.paymentStatus}
                          </span>
                          {order.mtnTransactionId && (
                            <div className="mt-1 font-mono text-[10px] font-bold text-[#c26100] bg-[#fff1e0] rounded-lg px-1.5 py-0.5 border border-[#ff8a00]/25 truncate max-w-[140px]" title={`MTN MoMo: ${order.mtnTransactionId}`}>
                              MoMo: {order.mtnTransactionId}
                            </div>
                          )}
                          {order.paymentRejectionReason && (
                            <div className="mt-1 text-[10px] text-[#e02424] bg-[#fde4e4] rounded-lg px-1.5 py-0.5 border border-[#e02424]/20 truncate max-w-[140px]" title={order.paymentRejectionReason}>
                              Rejected: {order.paymentRejectionReason}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
                            style={{ color: statusColor, background: `${statusColor}18` }}
                          >
                            {order.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="flex flex-nowrap items-center justify-end gap-1.5 whitespace-nowrap">
                            {order.paymentStatus === "PAID" && order.status !== "CANCELLED" && (hasPermission("orders.update") || hasPermission("batches.manage")) && (
                              <button
                                type="button"
                                onClick={() => setOrderForBatch(order)}
                                className="shrink-0 whitespace-nowrap rounded-full border border-[#ff8a00]/35 bg-[#fff1e0] px-3 py-1.5 text-xs font-semibold text-[#c26100] transition hover:bg-[#ffe4c2]"
                                title={order.batchCode ? `Assigned to ${order.batchCode} — click to reassign` : "Send paid order with all details to a freight batch"}
                              >
                                📦 Add to Batch
                              </button>
                            )}
                            {(order.orderType === "sourcing" || order.orderType === "shipping" || ["RECEIVED", "UNDER_NEGOTIATION", "QUOTATION_SENT"].includes(order.status)) ? (
                              <button
                                type="button"
                                onClick={() => setOrderForThread(order)}
                                className="shrink-0 whitespace-nowrap rounded-full border border-[#1565e0]/25 bg-[#e6efff] px-3 py-1.5 text-xs font-semibold text-[#1565e0] transition hover:bg-[#d7e6ff]"
                                title="Open negotiation thread and manage quotations"
                              >
                                💬 Quotation &amp; Chat
                              </button>
                            ) : hasPermission("orders.contact") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMessageThreadOrderId(order.id)
                                  setSection("messages")
                                }}
                                className="shrink-0 whitespace-nowrap rounded-full border border-[#1565e0]/25 bg-[#e6efff] px-3 py-1.5 text-xs font-semibold text-[#1565e0] transition hover:bg-[#d7e6ff]"
                                title="Send and view messages with this client"
                              >
                                💬 Message
                              </button>
                            )}
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={`order-details-${order.id}`}
                              onClick={() => setExpandedOrderIds((current) => current.includes(order.id)
                                ? current.filter((id) => id !== order.id)
                                : [...current, order.id])}
                              className="admin-btn-secondary shrink-0 whitespace-nowrap px-3 py-1.5 text-xs font-semibold"
                            >
                              {expanded ? "Hide details" : "View details"}
                            </button>
                            {hasPermission("orders.update") && (
                              <button
                                type="button"
                                onClick={() => setOrderForEdit(order)}
                                className="admin-btn-primary-sm shrink-0 whitespace-nowrap text-xs"
                              >
                                Edit
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {expanded && (
                        <tr id={`order-details-${order.id}`}>
                          <td colSpan={7} className="bg-[#f4f7fc] px-4 py-4 sm:px-6">
                            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,1fr)]">
                              <section>
                                <h3 className="mb-2 text-sm font-semibold text-[#0f1b33]">Products ordered</h3>
                                <div className="overflow-x-auto rounded-2xl border border-[#eef2f8] bg-white">
                                  <table className="w-full min-w-[460px] text-xs">
                                    <thead className="border-b border-[#eef2f8] bg-[#f4f7fc] font-semibold text-[#5b6b86]">
                                      <tr>
                                        <th className="px-3 py-2 text-left">Product</th>
                                        <th className="px-3 py-2 text-right">Quantity</th>
                                        <th className="px-3 py-2 text-right">Unit price</th>
                                        <th className="px-3 py-2 text-right">Total</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#f0f3f9]">
                                      {(order.items ?? []).map((item, index) => (
                                        <tr key={`${order.id}-${index}`}>
                                          <td className="px-3 py-2 font-semibold text-[#0f1b33]">{item.productName}</td>
                                          <td className="px-3 py-2 text-right text-[#5b6b86]">{item.quantity}</td>
                                          <td className="px-3 py-2 text-right text-[#5b6b86]">{item.unitPrice == null ? "—" : formatPrice(item.unitPrice)}</td>
                                          <td className="px-3 py-2 text-right font-semibold text-[#0f1b33]">{item.lineTotal == null ? "—" : formatPrice(item.lineTotal)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </section>
                              <section className="space-y-3 text-sm">
                                <div>
                                  <h3 className="mb-1 text-sm font-semibold text-[#0f1b33]">Contact information</h3>
                                  <div className="text-[#5b6b86]">Phone: {order.phone || "Not provided"}</div>
                                  <div className="break-all text-[#5b6b86]">Email: {order.email || "Not provided"}</div>
                                </div>
                                <div>
                                  <h3 className="mb-1 text-sm font-semibold text-[#0f1b33]">Shipping address</h3>
                                  {addressEntries.length ? (
                                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                                      {addressEntries.map(([key, value]) => (
                                        <div key={key} className="contents">
                                          <dt className="font-semibold capitalize text-[#5b6b86]">{key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}</dt>
                                          <dd className="text-[#0f1b33]">{value}</dd>
                                        </div>
                                      ))}
                                    </dl>
                                  ) : <p className="text-xs text-[#5b6b86]">No shipping address recorded.</p>}
                                </div>
                                {order.customerInstructions && (
                                  <p className="text-xs text-[#5b6b86]"><strong className="text-[#0f1b33]">Customer instructions:</strong> {order.customerInstructions}</p>
                                )}
                                {order.adminNotes && (
                                  <p className="text-xs text-[#5b6b86]"><strong className="text-[#0f1b33]">Admin notes:</strong> {order.adminNotes}</p>
                                )}
                              </section>
                            </div>
                            <div className="mt-4 flex flex-nowrap items-center justify-end gap-2 overflow-x-auto whitespace-nowrap border-t border-[#eef2f8] pt-3">
                              {hasPermission("orders.contact") && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMessageThreadOrderId(order.id)
                                    setSection("messages")
                                  }}
                                  className="shrink-0 whitespace-nowrap rounded-full border border-[#1565e0]/25 bg-[#e6efff] px-3 py-1.5 text-xs font-semibold text-[#1565e0] hover:bg-[#d7e6ff] inline-flex items-center gap-1 transition"
                                >
                                  💬 Open Chat
                                </button>
                              )}
                              {hasPermission("orders.contact") && order.phone && (
                                <a
                                  href={`https://wa.me/${order.phone.replace(/[^0-9]/g, "")}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="shrink-0 whitespace-nowrap rounded-full border border-[#15924d]/20 bg-[#dcf7e8] px-3 py-1.5 text-xs font-semibold text-[#15924d] hover:bg-[#c8f0da] inline-flex items-center gap-1 transition"
                                >
                                  💬 Contact via WhatsApp
                                </a>
                              )}
                              {hasPermission("orders.contact") && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMessageThreadOrderId(order.id)
                                    setSection("messages")
                                  }}
                                  className="shrink-0 whitespace-nowrap rounded-full border border-[#1565e0]/25 bg-[#e6efff] px-3 py-1.5 text-xs font-semibold text-[#1565e0] hover:bg-[#d7e6ff] inline-flex items-center gap-1 transition"
                                >
                                  💬 Open Chat
                                </button>
                              )}
                              {hasPermission("orders.contact") && order.phone && (
                                <a
                                  href={`tel:${order.phone}`}
                                  className="shrink-0 whitespace-nowrap rounded-full border border-[#1565e0]/20 bg-[#e6efff] px-3 py-1.5 text-xs font-semibold text-[#1565e0] hover:bg-[#d7e6ff] inline-flex items-center gap-1 transition"
                                >
                                  📞 Call Customer
                                </a>
                              )}
                              {hasPermission("payments.approve") && order.paymentStatus !== "PAID" && (order.status === "WAITING_APPROVAL" || order.paymentStatus === "WAITING_APPROVAL" || order.mtnTransactionId) && (
                                <button
                                  type="button"
                                  onClick={() => void handleApproveMoMoPayment(order.id)}
                                  className="shrink-0 whitespace-nowrap rounded-full bg-[#15924d] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#117a40] transition"
                                >
                                  ✓ Approve MoMo
                                </button>
                              )}
                              {order.paymentStatus === "PAID" && order.status !== "CANCELLED" && (hasPermission("orders.update") || hasPermission("batches.manage")) && (
                                <button
                                  type="button"
                                  onClick={() => setOrderForBatch(order)}
                                  className="shrink-0 whitespace-nowrap rounded-full border border-[#ff8a00]/35 bg-[#fff1e0] px-3 py-1.5 text-xs font-semibold text-[#c26100] hover:bg-[#ffe4c2] transition"
                                >
                                  📦 {order.batchCode ? `Add to Batch (${order.batchCode})` : "Add to Batch"}
                                </button>
                              )}
                              {order.paymentStatus !== "PAID" && order.status !== "CANCELLED" && (hasPermission("payments.approve") || hasPermission("orders.update")) && (
                                <button
                                  type="button"
                                  onClick={() => void handleRecordPayment(order.id)}
                                  className="shrink-0 whitespace-nowrap rounded-full border border-[#15924d]/20 bg-[#dcf7e8] px-3 py-1.5 text-xs font-semibold text-[#15924d] hover:bg-[#c8f0da] transition"
                                >
                                  Record paid
                                </button>
                              )}
                              {order.status !== "CANCELLED" && order.status !== "DELIVERED" && hasPermission("orders.update") && (
                                <button
                                  type="button"
                                  onClick={() => setOrderIdToCancel(order.id)}
                                  className="shrink-0 whitespace-nowrap rounded-full border border-[#ff8a00]/25 bg-[#fff1e0] px-3 py-1.5 text-xs font-semibold text-[#c26100] hover:bg-[#ffe4c2] transition"
                                >
                                  Cancel order
                                </button>
                              )}
                              {(hasPermission("orders.status") || hasPermission("orders.update")) && order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                                <button
                                  type="button"
                                  onClick={() => void handleMarkDelivered(order.id)}
                                  className="shrink-0 whitespace-nowrap rounded-full bg-[#15924d] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#117a40] inline-flex items-center gap-1 transition"
                                >
                                  ✓ Mark Delivered
                                </button>
                              )}
                              {hasPermission("orders.delete") && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOrder(order.id)}
                                  className="admin-btn-danger shrink-0 whitespace-nowrap px-3 py-1.5 text-xs"
                                >
                                  Archive order
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  )
                })}
                {!ordersLoading && !ordersError && ordersData?.orders.length === 0 && (
                  <tbody>
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <div className="mb-2 text-3xl text-[#5b6b86]" aria-hidden="true">▤</div>
                        <div className="font-semibold text-[#0f1b33]">No customer orders found</div>
                        <div className="mt-1 text-sm text-[#5b6b86]">Submitted checkout orders will appear here automatically.</div>
                      </td>
                    </tr>
                  </tbody>
                )}
              </table>
            </div>

            {ordersData && (
              <div className="admin-panel mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="text-xs font-medium text-[#5b6b86]">
                  {ordersData.totalOrders === 0
                    ? "No orders"
                    : `Showing ${ordersData.orders.length} of ${ordersData.totalOrders} orders`}
                </div>
                {ordersData.totalOrders > ORDERS_PAGE_SIZE && (
                  <button
                    type="button"
                    disabled={ordersLoading}
                    onClick={() => {
                      if (ordersData.hasNextPage) {
                        if (ordersError) setRefreshToken((value) => value + 1)
                        else setOrdersPage((page) => page + 1)
                      } else {
                        setExpandedOrderIds([])
                        setOrdersPage(1)
                      }
                    }}
                    className="admin-btn-secondary px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {ordersLoading ? "Loading…" : ordersData.hasNextPage ? ordersError ? "Retry" : "View more" : "Show less"}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Company Purchase Orders */}
        {section === "companyOrders" && (
          <div>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
                  SUPPLY CHAIN & PURCHASING
                </div>
                <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">
                  Company Purchase Orders
                </h1>
                <p className="mt-1 text-[13px] text-[#5b6b86]">
                  Manage supplier procurement, shipping carriers, arrival countdowns, and stock intake in USD ($).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {hasPermission("procurement.manage") && (
                  <button
                    type="button"
                    onClick={() => setIsCreateCompanyOrderOpen(true)}
                    className="admin-btn-primary flex items-center gap-1.5 text-xs sm:text-sm"
                  >
                    <span className="text-base leading-none font-bold">+</span> Create Purchase Order
                  </button>
                )}
              </div>
            </div>

            {/* Metrics */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="admin-card admin-card-hover">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#5b6b86]">Total POs</div>
                <div className="text-[28px] font-bold text-[#0f1b33] mt-1">{companyOrders.length}</div>
              </div>
              <div className="admin-card admin-card-hover">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#5b6b86]">Total USD Value</div>
                <div className="text-[28px] font-bold text-[#1565e0] mt-1">
                  ${companyOrders.reduce((acc, po) => acc + (po.totalAmount || 0), 0).toLocaleString()}
                </div>
              </div>
              <div className="admin-card admin-card-hover">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#5b6b86]">In Transit / Pending</div>
                <div className="text-[28px] font-bold text-[#ff8a00] mt-1">
                  {companyOrders.filter(po => po.status === "ORDERED" || po.status === "SHIPPED").length}
                </div>
              </div>
              <div className="admin-card admin-card-hover">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#5b6b86]">Received / Added to Stock</div>
                <div className="text-[28px] font-bold text-[#15924d] mt-1">
                  {companyOrders.filter(po => po.status === "RECEIVED" || po.status === "PARTIALLY_RECEIVED").length}
                </div>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(240px,1fr)_200px]">
              <input
                value={companyOrderSearch}
                onChange={(e) => setCompanyOrderSearch(e.target.value)}
                placeholder="Search PO#, supplier, shipping carrier, product…"
                className="rounded-xl px-4 py-2.5 text-sm"
              />
              <select
                value={companyOrderStatusFilter}
                onChange={(e) => setCompanyOrderStatusFilter(e.target.value)}
                className="rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="ALL">All PO Statuses</option>
                <option value="ORDERED">ORDERED</option>
                <option value="SHIPPED">SHIPPED</option>
                <option value="PARTIALLY_RECEIVED">PARTIALLY RECEIVED</option>
                <option value="RECEIVED">RECEIVED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div className="space-y-3">
              {companyOrdersLoading && (
                <div className="admin-panel h-32 animate-pulse" />
              )}
              {!companyOrdersLoading && companyOrders.length === 0 && (
                <div className="admin-panel border-dashed p-12 text-center text-[#5b6b86]">
                  <div className="text-3xl mb-2">🚢</div>
                  <div className="font-semibold text-[#0f1b33]">No company purchase orders found</div>
                  <div className="text-xs mt-1">Click "+ Create Purchase Order" to log a supplier order in USD.</div>
                </div>
              )}
              {!companyOrdersLoading && companyOrders.slice(0, visibleCompanyOrderCount).map((po) => {
                const isExpanded = expandedCompanyOrderIds.includes(po.id)
                const statusColor =
                  po.status === "RECEIVED" ? "#15924d" :
                  po.status === "SHIPPED" ? "#1565e0" :
                  po.status === "PARTIALLY_RECEIVED" ? "#ff8a00" :
                  po.status === "CANCELLED" ? "#e02424" : "#1565e0"
                const placedDate = new Date(po.createdAt || po.orderDate)
                const formattedPlacedDate = Number.isNaN(placedDate.getTime())
                  ? "—"
                  : placedDate.toLocaleDateString("en-RW", { dateStyle: "medium" })

                return (
                  <article
                    key={po.id}
                    className="admin-panel overflow-hidden"
                    style={{ borderLeft: `4px solid ${statusColor}` }}
                  >
                    <div className="grid gap-4 p-4 sm:grid-cols-2 sm:items-center lg:grid-cols-[1.1fr_1.5fr_1fr_1fr_1fr_auto]">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5b6b86]">PO number</div>
                        <div className="font-mono text-sm font-bold text-[#0f1b33]">#{po.poNumber}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5b6b86]">Supplier</div>
                        <div className="truncate text-sm font-semibold text-[#0f1b33]">{po.supplierName}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5b6b86]">Date</div>
                        <div className="text-sm text-[#5b6b86]">{formattedPlacedDate}</div>
                        <div className="mt-1">
                          <LiveCountdown
                            targetDate={po.expectedArrival}
                            isCompleted={po.status === "RECEIVED" || po.status === "CANCELLED"}
                            completedText={po.status === "RECEIVED" ? "Received" : "Cancelled"}
                            variant="company"
                          />
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5b6b86]">Total</div>
                        <div className="text-sm font-bold text-[#1565e0]">${po.totalAmount.toLocaleString()} USD</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5b6b86]">Status</div>
                        <span
                          className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
                          style={{ background: `${statusColor}18`, color: statusColor }}
                        >
                          {po.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => setExpandedCompanyOrderIds((current) => (
                            isExpanded ? current.filter((id) => id !== po.id) : [...current, po.id]
                          ))}
                          aria-expanded={isExpanded}
                          className="admin-btn-secondary px-3 py-1.5 text-xs font-semibold"
                        >
                          {isExpanded ? "Hide details" : "View details"}
                        </button>
                        {hasPermission("procurement.manage") && (
                          <button
                            type="button"
                            onClick={() => setPoForEdit(po)}
                            className="admin-btn-primary-sm text-xs"
                          >
                            Edit
                          </button>
                        )}
                        {hasPermission("procurement.manage") && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCompanyOrder(po.id, po.poNumber)}
                            className="admin-btn-danger px-3 py-1.5 text-xs"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-4 border-t border-[#eef2f8] bg-[#f4f7fc] p-4">
                        <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                          <div><span className="font-semibold text-[#5b6b86]">Supplier contact</span><div className="mt-1 text-[#0f1b33]">{po.supplierContact || "—"}</div></div>
                          <div><span className="font-semibold text-[#5b6b86]">Shipping company</span><div className="mt-1 text-[#0f1b33]">{po.shippingCompany || "—"}</div></div>
                          <div><span className="font-semibold text-[#5b6b86]">Expected arrival</span><div className="mt-1 text-[#0f1b33]">{po.expectedArrival ? new Date(po.expectedArrival).toLocaleString("en-RW", { dateStyle: "medium", timeStyle: "short" }) : "—"}</div></div>
                          <div><span className="font-semibold text-[#5b6b86]">Payment status</span><div className="mt-1 text-[#0f1b33]">{po.paymentStatus}</div></div>
                        </div>
                        <div className="overflow-x-auto rounded-2xl border border-[#eef2f8] bg-white">
                          <table className="w-full min-w-[620px] text-xs">
                            <thead className="border-b border-[#eef2f8] bg-[#f4f7fc] text-left text-[11px] uppercase tracking-wide text-[#5b6b86]">
                              <tr>
                                <th className="px-3 py-2">Item</th>
                                <th className="px-3 py-2">Category</th>
                                <th className="px-3 py-2 text-right">Quantity</th>
                                <th className="px-3 py-2 text-right">Received</th>
                                <th className="px-3 py-2 text-right">Unit price</th>
                                <th className="px-3 py-2 text-right">Line total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f0f3f9]">
                              {po.items.map((item) => (
                                <tr key={item.id}>
                                  <td className="px-3 py-2 font-semibold text-[#0f1b33]">{item.productName}</td>
                                  <td className="px-3 py-2 text-[#5b6b86]">{item.category}</td>
                                  <td className="px-3 py-2 text-right font-semibold text-[#0f1b33]">{item.quantityOrdered}</td>
                                  <td className="px-3 py-2 text-right text-[#5b6b86]">{item.quantityReceived}</td>
                                  <td className="px-3 py-2 text-right text-[#5b6b86]">${item.unitPrice.toFixed(2)}</td>
                                  <td className="px-3 py-2 text-right font-bold text-[#0f1b33]">${item.totalPrice.toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="text-[#5b6b86]">
                            Shipping: ${po.shippingCost.toFixed(2)} · Other charges: ${po.otherCharges.toFixed(2)}
                            <div className="mt-1 whitespace-pre-wrap"><strong className="text-[#0f1b33]">Notes:</strong> {po.notes || "—"}</div>
                          </div>
                          {po.status !== "RECEIVED" && po.status !== "CANCELLED" && hasPermission("procurement.manage") && (
                            <button
                              type="button"
                              onClick={() => setPoForReceive(po)}
                              className="rounded-full bg-[#15924d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#117a40] transition"
                            >
                              Add to Stock
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
            {!companyOrdersLoading && companyOrders.length > 5 && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCompanyOrderCount((current) => (
                    current >= companyOrders.length ? 5 : Math.min(current + 5, companyOrders.length)
                  ))}
                  className="admin-btn-secondary px-5 py-2.5 text-xs font-semibold"
                >
                  {visibleCompanyOrderCount >= companyOrders.length ? "Show less" : "View more"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Products */}
        {section === "products" && (
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
              <div>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
                  MANAGEMENT
                </div>
                <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">Products</h1>
              </div>
              {(hasPermission("products.create") || hasPermission("products.manage")) && (
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(true)}
                  className="admin-btn-primary text-xs sm:text-sm"
                >
                  + Add Product
                </button>
              )}
            </div>

            <div className="flex gap-3 mb-6">
              <input
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products..."
                className="flex-1 px-4 py-2.5 rounded-xl text-sm"
              />
            </div>

            <div className="space-y-3">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="admin-panel flex items-center gap-4 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-[#f4f7fc] border border-[#eef2f8]">
                    <Image
                      src={p.image}
                      alt={p.name}
                      fill
                      sizes="56px"
                      unoptimized={p.image.includes("images.unsplash.com")}
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[#0f1b33] text-sm truncate">
                      {p.name}
                    </div>
                    <div className="text-xs mt-1 flex flex-wrap items-center gap-2 text-[#5b6b86]">
                      <span>{p.brand} · {p.sku}</span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono bg-[#fff1e0] text-[#c26100]">
                        MOQ: {p.moq || 1}
                      </span>
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold"
                        style={{
                          background: p.listingType === 'wholesale' ? '#fff1e0' : p.listingType === 'retail' ? '#e6efff' : '#dcf7e8',
                          color: p.listingType === 'wholesale' ? '#c26100' : p.listingType === 'retail' ? '#1565e0' : '#15924d',
                        }}
                      >
                        {p.listingType === 'wholesale' ? 'Wholesale Only' : p.listingType === 'retail' ? 'Retail Only' : 'Wholesale & Retail'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right hidden sm:block">
                    <div className="font-bold text-sm text-[#1565e0]">
                      {formatPrice(p.price)}
                    </div>
                    {p.wholesalePrice != null && (
                      <div className="text-xs font-semibold text-[#ff8a00]">
                        WS: {formatPrice(p.wholesalePrice)} <span className="text-[#5b6b86] font-normal">(MOQ: {p.moq || 1})</span>
                      </div>
                    )}
                    <div className="text-xs text-[#5b6b86]">
                      Stock: {p.quantity}
                    </div>
                  </div>
                  <div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        p.active
                          ? "bg-[#dcf7e8] text-[#15924d]"
                          : "bg-[#fde4e4] text-[#e02424]"
                      }`}
                    >
                      {p.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {(hasPermission("products.update") || hasPermission("products.manage")) && (
                      <button
                        type="button"
                        onClick={() => setProductToEdit(p as any)}
                        className="admin-btn-secondary px-3 py-1.5 text-xs font-semibold"
                      >
                        Edit
                      </button>
                    )}
                    {(hasPermission("products.delete") || hasPermission("products.manage")) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setConfirmDeleteProduct({ id: p.id, name: p.name })
                        }}
                        className="admin-btn-danger px-3 py-1.5 text-xs"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {filteredProducts.length === 0 && (
                <div className="admin-panel border-dashed p-10 text-center text-sm text-[#5b6b86]">
                  {products.length === 0
                    ? "No products are available from the dashboard API."
                    : "No products match your search."}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Inventory */}
        {section === "inventory" && (
          <div>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
                  VALUATION & STOCK CONTROL
                </div>
                <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">
                  Inventory & Stock Management
                </h1>
                <p className="mt-1 text-[13px] text-[#5b6b86]">
                  Warehouse stock valuations, safety alert thresholds, expected full stock benchmarks, and movement logs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPreselectedStockItem(null)
                    setIsRemoveStockOpen(true)
                  }}
                  className="admin-btn-secondary px-4 py-2.5 text-xs font-semibold"
                >
                  − Manual Stock Removal
                </button>
              </div>
            </div>

            {/* Valuation & Alerts Summary Cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="admin-card admin-card-hover">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5b6b86]">Warehouse Valuation</div>
                <div className="text-xl font-bold text-[#1565e0] mt-1.5">
                  {formatPrice(stockOverview?.totalInventoryValue ?? 0)}
                </div>
              </div>
              <div className="admin-card admin-card-hover">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5b6b86]">Total Units In Stock</div>
                <div className="text-xl font-bold text-[#0f1b33] mt-1.5">
                  {(stockOverview?.totalStockUnits ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="admin-card admin-card-hover">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#e02424] flex items-center gap-1">
                  <span>🔴</span> Low Stock (≤ Min)
                </div>
                <div className="text-xl font-bold text-[#e02424] mt-1.5">
                  {stockOverview?.lowStockCount ?? 0}
                </div>
              </div>
              <div className="admin-card admin-card-hover">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#ff8a00] flex items-center gap-1">
                  <span>🟡</span> Average Stock
                </div>
                <div className="text-xl font-bold text-[#ff8a00] mt-1.5">
                  {stockOverview?.averageStockCount ?? 0}
                </div>
              </div>
              <div className="admin-card admin-card-hover">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#15924d] flex items-center gap-1">
                  <span>🟢</span> Full Stock (≥ Target)
                </div>
                <div className="text-xl font-bold text-[#15924d] mt-1.5">
                  {stockOverview?.fullStockCount ?? 0}
                </div>
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="mb-5 inline-flex flex-wrap items-center gap-1.5 rounded-full bg-white border border-[#eef2f8] p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setStockTab("items")}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  stockTab === "items"
                    ? "bg-gradient-to-r from-[#ff8a00] to-[#ffa52e] text-white shadow-xs"
                    : "text-[#5b6b86] hover:text-[#0f1b33]"
                }`}
              >
                📦 Product Stock Levels ({stockOverview?.items.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setStockTab("movements")}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  stockTab === "movements"
                    ? "bg-gradient-to-r from-[#ff8a00] to-[#ffa52e] text-white shadow-xs"
                    : "text-[#5b6b86] hover:text-[#0f1b33]"
                }`}
              >
                📜 Stock Movement History ({stockMovements.length})
              </button>
            </div>

            {stockTab === "items" ? (
              <div>
                <div className="mb-4">
                  <input
                    value={stockSearch}
                    onChange={(e) => setStockSearch(e.target.value)}
                    placeholder="Search stock by product name, SKU, category…"
                    className="w-full max-w-md rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                <div className="admin-panel overflow-x-auto">
                  <table className="w-full min-w-[700px] text-sm">
                    <thead>
                      <tr className="border-b border-[#eef2f8] bg-[#f4f7fc] text-left text-[12px] font-semibold uppercase tracking-[0.04em] text-[#5b6b86]">
                        <th className="py-3.5 px-4">Product / SKU</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Stock vs Target</th>
                        <th className="py-3.5 px-4 text-right">Selling Price</th>
                        <th className="py-3.5 px-4 text-right">Stock Valuation</th>
                        <th className="py-3.5 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f3f9]">
                      {stockOverview?.items
                        .filter((item) =>
                          item.name.toLowerCase().includes(stockSearch.toLowerCase()) ||
                          item.sku.toLowerCase().includes(stockSearch.toLowerCase()) ||
                          item.category.toLowerCase().includes(stockSearch.toLowerCase())
                        )
                        .map((item) => {
                          const pctOfTarget = item.targetStock > 0 ? Math.round((item.quantity / item.targetStock) * 100) : 0
                          const statusBadgeColor =
                            item.statusColor === "RED" ? { bg: "bg-[#fde4e4]", text: "text-[#e02424]", label: "Low Stock" } :
                            item.statusColor === "YELLOW" ? { bg: "bg-[#fff1e0]", text: "text-[#c26100]", label: "Average Stock" } :
                            { bg: "bg-[#dcf7e8]", text: "text-[#15924d]", label: "Full Stock" }

                          return (
                            <tr key={item.id} className="transition-colors hover:bg-[#f8faff]">
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-[#0f1b33]">{item.name}</div>
                                <div className="text-xs text-[#5b6b86] font-mono mt-0.5">{item.sku} · {item.category}</div>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusBadgeColor.bg} ${statusBadgeColor.text}`}>
                                  {statusBadgeColor.label}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 min-w-[170px]">
                                <div className="flex items-center justify-between text-xs mb-1">
                                  <span className="font-semibold text-[#0f1b33]">{item.quantity} units</span>
                                  <span className="text-[11px] text-[#5b6b86]">Target: {item.targetStock} ({pctOfTarget}%)</span>
                                </div>
                                <div className="h-2 rounded-full overflow-hidden bg-[#e8eef7]">
                                  <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                      width: `${Math.min(100, pctOfTarget)}%`,
                                      background: item.statusColor === "RED" ? "#e02424" : item.statusColor === "YELLOW" ? "#ff8a00" : "#1565e0",
                                    }}
                                  />
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-right font-semibold text-[#0f1b33]">{formatPrice(item.sellingPrice)}</td>
                              <td className="py-3.5 px-4 text-right font-bold text-[#1565e0]">{formatPrice(item.totalValue)}</td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreselectedStockItem(item)
                                      setIsRemoveStockOpen(true)
                                    }}
                                    className="admin-btn-danger px-2.5 py-1 text-xs"
                                    title="Manually remove damaged, expired or adjusted stock"
                                  >
                                    − Deduct
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setStockItemToEdit(item)}
                                    className="admin-btn-secondary px-2.5 py-1 text-xs font-semibold"
                                    title="Set expected full stock target & unit cost"
                                  >
                                    ⚙️ Target
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div>
                <div className="admin-panel overflow-x-auto">
                  <table className="w-full min-w-[700px] text-sm">
                    <thead>
                      <tr className="border-b border-[#eef2f8] bg-[#f4f7fc] text-left text-[12px] font-semibold uppercase tracking-[0.04em] text-[#5b6b86]">
                        <th className="py-3.5 px-4">Date & Time</th>
                        <th className="py-3.5 px-4">Product / SKU</th>
                        <th className="py-3.5 px-4">Movement Type</th>
                        <th className="py-3.5 px-4 text-right">Qty Change</th>
                        <th className="py-3.5 px-4">Reason / Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f3f9]">
                      {stockMovements.map((m) => {
                        const isPositive = m.quantity > 0
                        const typeBadgeColor =
                          m.movementType === "PURCHASE_RECEIPT" ? "bg-[#dcf7e8] text-[#15924d]" :
                          m.movementType === "MANUAL_REMOVAL" ? "bg-[#fde4e4] text-[#e02424]" :
                          m.movementType === "SALE" ? "bg-[#e6efff] text-[#1565e0]" :
                          "bg-[#fff1e0] text-[#c26100]"

                        return (
                          <tr key={m.id} className="transition-colors hover:bg-[#f8faff]">
                            <td className="py-3.5 px-4 text-xs text-[#5b6b86]">
                              {new Date(m.createdAt).toLocaleString("en-RW", { dateStyle: "medium", timeStyle: "short" })}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-[#0f1b33]">{m.productName}</div>
                              <div className="text-xs text-[#5b6b86] font-mono">{m.sku}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${typeBadgeColor}`}>
                                {m.movementType.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-bold" style={{ color: isPositive ? "#15924d" : "#e02424" }}>
                              {isPositive ? `+${m.quantity}` : m.quantity}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#5b6b86] max-w-xs truncate">{m.reason}</td>
                          </tr>
                        )
                      })}
                      {stockMovements.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-[#5b6b86]">
                            No stock movement history recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Settings & Content */}
        {((section === "settings" && isManager) || section === "announcements") && (
          <div>
            {section === "settings" && (
              <>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
                  STORE CONFIGURATION & CONTENT
                </div>
                <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33] mb-1">
                  Settings & Content
                </h1>
                <p className="text-[13px] text-[#5b6b86] mb-7">
                  Update store contact channels, Mobile Money accounts, delivery pricing, and promotional banners.
                </p>

                <form onSubmit={handleSaveSettings} className="space-y-5">
              {/* Store & Contacts */}
              <div className="admin-panel p-6">
                <h3 className="font-semibold text-[#0f1b33] mb-4 text-[15px]">Store Identity & Contact Channels</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Store Name</label>
                    <input
                      value={settingsData?.shopName ?? "DubazaarMart"}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, shopName: e.target.value } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Contact Email</label>
                    <input
                      value={settingsData?.companyEmail ?? "IntoreTech@gmail.com"}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, companyEmail: e.target.value } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Store Phone Number</label>
                    <input
                      value={settingsData?.phoneNumber ?? "+250 788 123 456"}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, phoneNumber: e.target.value } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Official WhatsApp Number</label>
                    <input
                      value={settingsData?.whatsappNumber ?? "+250789545954"}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, whatsappNumber: e.target.value } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Physical Address</label>
                    <input
                      value={settingsData?.businessAddress ?? "KG 15 Ave, Kigali, Rwanda"}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, businessAddress: e.target.value } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Info */}
              <div className="admin-panel p-6">
                <h3 className="font-semibold text-[#0f1b33] mb-4 text-[15px]">Mobile Money Payment Settings</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">MTN MoMo Merchant / Receiver Number</label>
                    <input
                      value={settingsData?.momoNumber ?? "*182*8*1*..."}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, momoNumber: e.target.value } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Airtel Money Merchant / Receiver Number</label>
                    <input
                      value={settingsData?.momoNumber ? settingsData.momoNumber : "*182*8*2*..."}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, momoNumber: e.target.value } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Settings */}
              <div className="admin-panel p-6">
                <h3 className="font-semibold text-[#0f1b33] mb-4 text-[15px]">Delivery Fees (RWF)</h3>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Standard Delivery Fee (RWF)</label>
                    <input
                      type="number"
                      value={settingsData?.standardDeliveryFee ?? 10000}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, standardDeliveryFee: Number(e.target.value) } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Express Delivery Fee (RWF)</label>
                    <input
                      type="number"
                      value={settingsData?.expressDeliveryFee ?? 25000}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, expressDeliveryFee: Number(e.target.value) } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5b6b86] mb-1">Free Delivery Threshold (RWF)</label>
                    <input
                      type="number"
                      value={settingsData?.freeDeliveryThreshold ?? 500000}
                      onChange={(e) => setSettingsData(prev => prev ? { ...prev, freeDeliveryThreshold: Number(e.target.value) } : null)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="admin-panel p-6">
                <h3 className="font-semibold text-[#0f1b33] mb-2 text-[15px]">User registration</h3>
                <label className="flex items-start gap-3 text-sm text-[#5b6b86]">
                  <input
                    type="checkbox"
                    checked={settingsData?.allowStaffRegistration ?? false}
                    onChange={(event) => setSettingsData((previous) => previous
                      ? { ...previous, allowStaffRegistration: event.target.checked }
                      : null)}
                    className="mt-1"
                  />
                  <span>
                    Allow public user registration. New accounts remain pending and receive no permissions until a manager activates and configures them.
                  </span>
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={settingsSaving}
                  className="admin-btn-primary text-sm disabled:opacity-50"
                >
                  {settingsSaving ? "Saving Settings…" : "Save Store Settings"}
                </button>
              </div>
                </form>
              </>
            )}

            {section === "announcements" && (
              <div className="mb-7">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
                  STORE COMMUNICATIONS
                </div>
                <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33] mb-1">
                  Announcements
                </h1>
                <p className="text-[13px] text-[#5b6b86]">
                  Create store-wide messages and control when they appear at the top of the customer store.
                </p>
              </div>
            )}

            <div className={section === "settings" ? "admin-panel mt-8 p-6" : ""}>
              <AnnouncementsPanel embedded={section === "settings"} />
            </div>
          </div>
        )}
        {section === "testimonials" && <TestimonialsPanel />}
        {section === "categories" && <CategoryImagesPanel />}
        {section === "heroSlides" && (
          <HeroSlidesPanel canManage={isManager} />
        )}
        {section === "staff" && isManager && <StaffManagementPanel />}
        {section === "branches" && isManager && <BranchesManagementPanel />}
        {section === "audit" && isManager && <AuditLogPanel />}
        </div>
      </main>
      </div>

      <AddProductModal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        onProductAdded={(newProd) => {
          setActionSuccess(`Product "${newProd.name}" added successfully!`)
          setTimeout(() => setActionSuccess(null), 3500)
          // Re-fetch products from backend so the list updates immediately
          fetchProductsFromBackend()
          setRefreshToken((v) => v + 1)
        }}
      />

      <CreateOrderModal
        isOpen={isCreateOrderOpen}
        products={products as any}
        onClose={() => setIsCreateOrderOpen(false)}
        onOrderCreated={() => {
          setActionSuccess("New order placed and recorded successfully!")
          setTimeout(() => setActionSuccess(null), 3500)
          setOrdersPage(1)
          setRefreshToken((v) => v + 1)
        }}
      />

      <EditAdminOrderModal
        order={orderForEdit}
        onClose={() => setOrderForEdit(null)}
        onOrderSaved={(updatedOrder) => {
          setOrdersData((current) => current
            ? {
                ...current,
                orders: current.orders.map((order) => order.id === updatedOrder.id ? updatedOrder : order),
              }
            : current)
          setOrderForEdit(null)
          setActionSuccess(`Order #${updatedOrder.id.slice(0, 8)} updated successfully.`)
          setTimeout(() => setActionSuccess(null), 3500)
        }}
      />

      <CancelOrderModal
        isOpen={orderIdToCancel !== null}
        orderId={orderIdToCancel ?? ""}
        onClose={() => setOrderIdToCancel(null)}
        onConfirmed={handleCancelOrder}
      />

      <CreateCompanyOrderModal
        isOpen={isCreateCompanyOrderOpen}
        onClose={() => setIsCreateCompanyOrderOpen(false)}
        onOrderCreated={(newPo) => {
          setActionSuccess(`Company Purchase Order #${newPo.poNumber} created successfully!`)
          setTimeout(() => setActionSuccess(null), 3500)
          setRefreshToken((v) => v + 1)
        }}
      />

      <EditCompanyOrderModal
        po={poForEdit}
        onClose={() => setPoForEdit(null)}
        onOrderSaved={(saved) => {
          setCompanyOrders((current) => current.map((po) => po.id === saved.id ? saved : po))
          setActionSuccess(`Purchase Order #${saved.poNumber} updated successfully.`)
          setTimeout(() => setActionSuccess(null), 3500)
        }}
      />

      <ReceiveCompanyOrderModal
        isOpen={poForReceive !== null}
        po={poForReceive}
        onClose={() => setPoForReceive(null)}
        onStockAdded={(_updatedPo, msg) => {
          setActionSuccess(msg)
          setTimeout(() => setActionSuccess(null), 3500)
          setRefreshToken((v) => v + 1)
        }}
      />

      <RemoveStockModal
        isOpen={isRemoveStockOpen}
        stockItems={stockOverview?.items ?? []}
        preselectedProduct={preselectedStockItem}
        onClose={() => {
          setIsRemoveStockOpen(false)
          setPreselectedStockItem(null)
        }}
        onStockRemoved={(msg) => {
          setActionSuccess(msg)
          setTimeout(() => setActionSuccess(null), 3500)
          setRefreshToken((v) => v + 1)
        }}
      />

      <EditStockItemModal
        isOpen={stockItemToEdit !== null}
        item={stockItemToEdit}
        onClose={() => setStockItemToEdit(null)}
        onUpdated={(msg) => {
          setActionSuccess(msg)
          setTimeout(() => setActionSuccess(null), 3500)
          setRefreshToken((v) => v + 1)
        }}
      />

      <EditProductModal
        isOpen={productToEdit !== null}
        product={productToEdit}
        onClose={() => setProductToEdit(null)}
        onProductUpdated={(saved) => {
          setActionSuccess(`Product "${saved.name}" updated successfully!`)
          setTimeout(() => setActionSuccess(null), 3500)
          fetchProductsFromBackend()
          setRefreshToken((v) => v + 1)
        }}
      />

      {/* Delete Order Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDeleteOrder !== null}
        title="Archive Order"
        message={`Archive Order #${confirmDeleteOrder}? It will leave the active list but remain in the database for your records.`}
        confirmLabel="Archive Order"
        danger
        onConfirm={async () => {
          if (confirmDeleteOrder) {
            await executeDeleteOrder(confirmDeleteOrder)
          }
        }}
        onClose={() => setConfirmDeleteOrder(null)}
      />

      {/* Delete Purchase Order Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDeletePo !== null}
        title="Archive Purchase Order"
        message={`Archive Purchase Order #${confirmDeletePo?.poNumber}? It will leave the active list but remain in the database for your records.`}
        confirmLabel="Archive PO"
        danger
        onConfirm={async () => {
          if (confirmDeletePo) {
            await executeDeleteCompanyOrder(confirmDeletePo.id, confirmDeletePo.poNumber)
          }
        }}
        onClose={() => setConfirmDeletePo(null)}
      />

      {/* Delete Product Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDeleteProduct !== null}
        title="Archive Product"
        message={`Archive "${confirmDeleteProduct?.name}"? It will be removed from the store catalog while its order history is preserved.`}
        confirmLabel="Archive Product"
        danger
        onConfirm={async () => {
          if (confirmDeleteProduct) {
            const { id, name } = confirmDeleteProduct
            setConfirmDeleteProduct(null)
            try {
              await deleteProduct(id)
              setActionSuccess(`Product "${name}" archived.`)
              setTimeout(() => setActionSuccess(null), 3000)
              fetchProductsFromBackend()
              setRefreshToken((v) => v + 1)
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Failed to archive product", "Archive Failed")
            }
          }
        }}
        onClose={() => setConfirmDeleteProduct(null)}
      />

      {/* Negotiation & Quotation Thread Modal */}
      {orderForThread && (
        <OrderThreadModal
          orderId={orderForThread.id}
          orderTitle={`${(orderForThread.orderType || "order").toUpperCase()} #${orderForThread.id.slice(0, 8)} - ${orderForThread.customerName}`}
          isOpen={true}
          onClose={() => {
            setOrderForThread(null)
            setRefreshToken((v) => v + 1)
          }}
          isStaffMode={true}
          canManageQuotations={hasPermission("quotations.manage")}
        />
      )}

      {/* Add Paid Order to Freight Batch Modal */}
      <AddToBatchModal
        order={orderForBatch}
        isOpen={Boolean(orderForBatch)}
        onClose={() => setOrderForBatch(null)}
        onAssigned={(updatedOrder, batchCode) => {
          setOrdersData((prev) =>
            prev
              ? {
                  ...prev,
                  orders: prev.orders.map((o) =>
                    o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o,
                  ),
                }
              : prev,
          )
          setActionSuccess(`Order #${updatedOrder.id.slice(0, 8)} added to batch ${batchCode} with all details.`)
          setTimeout(() => setActionSuccess(null), 4000)
          setOrderForBatch(null)
          setRefreshToken((v) => v + 1)
        }}
      />
    </div>
  )
}
