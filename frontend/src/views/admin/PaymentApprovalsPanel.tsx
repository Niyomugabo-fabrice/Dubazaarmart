"use client"

import { useEffect, useState } from "react"
import {
  fetchPaymentApprovals,
  approvePayment,
  rejectPayment,
  type AdminOrder,
} from "../../lib/dashboardApi"
import { useToast } from "../../components/ui/Toast"

interface PaymentApprovalsPanelProps {
  onPaymentProcessed?: () => void
}

const REJECTION_PRESETS = [
  "Transaction ID not found in MTN statement",
  "Amount received does not match order total",
  "Duplicate or already used transaction ID",
  "Payment sent to wrong recipient / merchant",
]

function formatPrice(n: number) {
  return `${n.toLocaleString()} RWF`
}

function getOrderTypeBadge(orderType?: string) {
  const type = (orderType || "shopping").toLowerCase()
  if (type === "wholesale") {
    return { label: "Wholesale", bg: "bg-purple-100 text-purple-800 border-purple-200" }
  }
  if (type === "sourcing") {
    return { label: "Sourcing Quote", bg: "bg-amber-100 text-amber-800 border-amber-200" }
  }
  if (type === "shipping") {
    return { label: "Shipping Quote", bg: "bg-teal-100 text-teal-800 border-teal-200" }
  }
  return { label: "Shopping (Retail)", bg: "bg-blue-100 text-blue-800 border-blue-200" }
}

export default function PaymentApprovalsPanel({ onPaymentProcessed }: PaymentApprovalsPanelProps) {
  const toast = useToast()
  const [approvals, setApprovals] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null)

  // Rejection modal state
  const [orderToReject, setOrderToReject] = useState<AdminOrder | null>(null)
  const [rejectionReason, setRejectionReason] = useState(REJECTION_PRESETS[0])
  const [customReason, setCustomReason] = useState("")

  async function loadApprovals() {
    try {
      setLoading(true)
      setError(null)
      const res = await fetchPaymentApprovals()
      setApprovals(res.approvals)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load payment approvals")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApprovals()
  }, [])

  async function handleApprove(order: AdminOrder) {
    if (actionLoadingId) return
    setActionLoadingId(order.id)
    try {
      await approvePayment(order.id)
      toast.success(
        `Payment for Order #${order.id.slice(0, 8)} approved! Order status is now Paid → Pending dispatch.`,
        "Payment Approved"
      )
      setApprovals((prev) => prev.filter((o) => o.id !== order.id))
      onPaymentProcessed?.()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to approve payment",
        "Approval Failed"
      )
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleConfirmReject() {
    if (!orderToReject || actionLoadingId) return
    const finalReason = customReason.trim() ? customReason.trim() : rejectionReason
    setActionLoadingId(orderToReject.id)
    try {
      await rejectPayment(orderToReject.id, finalReason)
      toast.success(
        `Payment for Order #${orderToReject.id.slice(0, 8)} rejected. Customer will be notified to retry.`,
        "Payment Rejected"
      )
      setApprovals((prev) => prev.filter((o) => o.id !== orderToReject.id))
      setOrderToReject(null)
      setCustomReason("")
      onPaymentProcessed?.()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to reject payment",
        "Rejection Failed"
      )
    } finally {
      setActionLoadingId(null)
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
    setCopiedTxId(text)
    setTimeout(() => setCopiedTxId(null), 2500)
    toast.success("Transaction ID copied to clipboard", "Copied")
  }

  const filtered = approvals.filter((item) => {
    const term = search.toLowerCase()
    return (
      item.id.toLowerCase().includes(term) ||
      item.customerName.toLowerCase().includes(term) ||
      (item.phone && item.phone.toLowerCase().includes(term)) ||
      (item.mtnTransactionId && item.mtnTransactionId.toLowerCase().includes(term)) ||
      (item.orderType && item.orderType.toLowerCase().includes(term))
    )
  })

  const totalPendingAmount = approvals.reduce((sum, item) => sum + (item.total || 0), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
            FINANCE & VERIFICATION
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">
            Payment Approvals
          </h1>
          <p className="mt-1 text-[13px] text-[#5b6b86]">
            Review, verify, and approve incoming MTN Mobile Money customer payments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadApprovals}
            disabled={loading}
            className="admin-btn-secondary flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            <span className={loading ? "animate-spin" : ""}>🔄</span> Refresh List
          </button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="admin-card admin-card-hover">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#ff8a00]">
            Pending Payment Approvals
          </div>
          <div className="mt-2 text-[28px] font-bold text-[#0f1b33]">
            {approvals.length}
          </div>
          <p className="mt-1 text-xs text-[#5b6b86]">Orders awaiting MTN transaction verification</p>
        </div>

        <div className="admin-card admin-card-hover">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#15924d]">
            Total Pending Value
          </div>
          <div className="mt-2 text-[28px] font-bold text-[#0f1b33]">
            {formatPrice(totalPendingAmount)}
          </div>
          <p className="mt-1 text-xs text-[#5b6b86]">Value of payments awaiting approval</p>
        </div>

        <div className="admin-card admin-card-hover sm:col-span-2 lg:col-span-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#5b6b86]">
            Merchant MoMo Account
          </div>
          <div className="mt-2 font-mono text-lg font-bold text-[#1565e0] select-all">
            *182*8*1*0789545954#
          </div>
          <p className="mt-1 text-xs text-[#5b6b86]">Merchant: DubazaarMart (+250 789 545 954)</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order ID, customer, phone, or MTN transaction ID…"
          className="w-full max-w-md rounded-xl px-4 py-2.5 text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="text-xs font-medium text-[#5b6b86] hover:text-[#0f1b33]"
          >
            Clear
          </button>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-2xl border border-[#e02424]/25 bg-[#fde4e4] p-4 text-sm text-[#e02424] flex justify-between items-center">
          <span>Failed to load approvals: {error}</span>
          <button
            type="button"
            onClick={loadApprovals}
            className="admin-btn-secondary px-3 py-1 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Approvals Table */}
      <div className="admin-panel overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="border-b border-[#eef2f8] bg-[#f4f7fc] text-[12px] font-semibold uppercase tracking-[0.04em] text-[#5b6b86]">
            <tr>
              <th className="px-4 py-3.5">Order / Ref</th>
              <th className="px-4 py-3.5">Type</th>
              <th className="px-4 py-3.5">Customer</th>
              <th className="px-4 py-3.5">Phone</th>
              <th className="px-4 py-3.5 text-right">Amount</th>
              <th className="px-4 py-3.5">MTN Transaction ID</th>
              <th className="px-4 py-3.5">Submitted</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f0f3f9]">
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-[#5b6b86]">
                  <div className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#1565e0] border-t-transparent" />
                    <span>Loading payment approvals…</span>
                  </div>
                </td>
              </tr>
            )}

            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-14 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#dcf7e8] text-2xl text-[#15924d]">
                    ✓
                  </div>
                  <h3 className="font-semibold text-base text-[#0f1b33]">
                    {search ? "No matching pending approvals" : "All payments verified!"}
                  </h3>
                  <p className="mt-1 text-xs text-[#5b6b86] max-w-sm mx-auto">
                    {search
                      ? "Try adjusting your search terms to find the order."
                      : "There are currently no MTN Mobile Money payments awaiting admin approval."}
                  </p>
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((order) => {
                const badge = getOrderTypeBadge(order.orderType)
                const isProcessing = actionLoadingId === order.id

                return (
                  <tr key={order.id} className="hover:bg-[#f8faff] transition-colors">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-[#0f1b33]">
                      #{order.id.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.bg}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#0f1b33]">
                      {order.customerName}
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap text-[#5b6b86]">
                      {order.phone ? (
                        <div className="flex items-center gap-1.5">
                          <span>{order.phone}</span>
                          <a
                            href={`https://wa.me/${order.phone.replace(/[^0-9]/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full p-1 text-[#15924d] hover:bg-[#dcf7e8]"
                            title="Chat on WhatsApp"
                          >
                            💬
                          </a>
                        </div>
                      ) : (
                        <span className="text-[#5b6b86]">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#1565e0]">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {order.mtnTransactionId ? (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#ff8a00]/30 bg-[#fff1e0] px-3 py-1">
                          <span className="font-mono text-xs font-bold text-[#c26100] select-all">
                            {order.mtnTransactionId}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(order.mtnTransactionId!)}
                            className="text-[10px] text-[#c26100] hover:text-[#0f1b33] font-bold"
                            title="Copy Transaction ID"
                          >
                            {copiedTxId === order.mtnTransactionId ? "✓" : "📋"}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs italic text-[#5b6b86]">Not provided</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#5b6b86]">
                      {new Intl.DateTimeFormat("en-RW", {
                        dateStyle: "short",
                        timeStyle: "short",
                        timeZone: "Africa/Kigali",
                      }).format(new Date(order.createdAt))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleApprove(order)}
                          className="rounded-full bg-[#15924d] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#117a40] disabled:opacity-50 transition"
                        >
                          {isProcessing ? "Approving…" : "✓ Approve"}
                        </button>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => {
                            setOrderToReject(order)
                            setRejectionReason(REJECTION_PRESETS[0])
                            setCustomReason("")
                          }}
                          className="admin-btn-danger px-3 py-1.5 text-xs disabled:opacity-50"
                        >
                          ✕ Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>

      {/* Reject Modal */}
      {orderToReject && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1f44]/65 p-4 backdrop-blur-xs">
          <div className="admin-modal-surface w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#eef2f8] pb-3">
              <h3 className="text-base font-bold text-[#0f1b33]">
                Reject Payment · Order #{orderToReject.id.slice(0, 8)}
              </h3>
              <button
                type="button"
                onClick={() => setOrderToReject(null)}
                className="rounded-full p-1 text-[#5b6b86] hover:bg-[#f4f7fc] hover:text-[#0f1b33]"
              >
                ✕
              </button>
            </div>

            <div className="mb-4 text-xs text-[#5b6b86] space-y-1">
              <div>Customer: <strong className="text-[#0f1b33]">{orderToReject.customerName}</strong> ({orderToReject.phone})</div>
              <div>Amount: <strong className="text-[#1565e0]">{formatPrice(orderToReject.total)}</strong></div>
              <div>Submitted MTN Ref: <strong className="font-mono text-[#0f1b33]">{orderToReject.mtnTransactionId || "None"}</strong></div>
            </div>

            <div className="space-y-3 mb-5">
              <label className="block text-xs font-semibold text-[#5b6b86]">
                Select Rejection Reason:
              </label>
              {REJECTION_PRESETS.map((preset) => (
                <label
                  key={preset}
                  className="flex items-center gap-2 text-xs text-[#0f1b33] cursor-pointer p-2.5 rounded-xl border border-[#dfe6f1] bg-[#f4f7fc] hover:bg-[#e6efff]/50 transition"
                >
                  <input
                    type="radio"
                    name="rejectionPreset"
                    checked={rejectionReason === preset}
                    onChange={() => setRejectionReason(preset)}
                  />
                  <span>{preset}</span>
                </label>
              ))}

              <div>
                <label htmlFor="custom-reject-reason" className="block text-xs font-semibold text-[#5b6b86] mb-1">
                  Or Custom Reason:
                </label>
                <textarea
                  id="custom-reject-reason"
                  rows={2}
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Optional details for the customer…"
                  className="w-full rounded-xl p-2.5 text-xs"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOrderToReject(null)}
                className="admin-btn-secondary flex-1 py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(actionLoadingId)}
                onClick={handleConfirmReject}
                className="flex-1 rounded-full bg-[#e02424] py-2.5 text-xs font-semibold text-white hover:bg-[#c81e1e] disabled:opacity-50 transition"
              >
                {actionLoadingId ? "Rejecting…" : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
