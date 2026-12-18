"use client"

import { useEffect, useState } from "react"
import {
  fetchFreightBatchDetail,
  updateFreightBatchStatus,
  type FreightBatchDetail,
  type FreightBatchStatus,
} from "../../lib/dashboardApi"
import { useToast } from "../../components/ui/Toast"

interface BatchDetailModalProps {
  batchId: string
  isOpen: boolean
  onClose: () => void
  canManageBatches?: boolean
  onBatchUpdated?: () => void
}

function formatPrice(n: number) {
  return `${n.toLocaleString()} RWF`
}

function getBatchStatusBadge(status: FreightBatchStatus) {
  switch (status) {
    case "OPEN":
      return { label: "Open (Accepting Orders)", bg: "bg-emerald-100 text-emerald-800 border-emerald-300" }
    case "CLOSED":
      return { label: "Closed (Cut-off)", bg: "bg-amber-100 text-amber-800 border-amber-300" }
    case "IN_TRANSIT":
      return { label: "In Transit", bg: "bg-blue-100 text-blue-800 border-blue-300" }
    case "ARRIVED":
      return { label: "Arrived in Rwanda", bg: "bg-purple-100 text-purple-800 border-purple-300" }
    case "COMPLETED":
      return { label: "Completed", bg: "bg-slate-100 text-slate-800 border-slate-300" }
    default:
      return { label: status, bg: "bg-slate-100 text-slate-800 border-slate-300" }
  }
}

export default function BatchDetailModal({
  batchId,
  isOpen,
  onClose,
  canManageBatches = true,
  onBatchUpdated,
}: BatchDetailModalProps) {
  const toast = useToast()
  const [batch, setBatch] = useState<FreightBatchDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [notes, setNotes] = useState("")

  useEffect(() => {
    if (!isOpen || !batchId) return
    let isMounted = true

    async function loadBatch() {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchFreightBatchDetail(batchId)
        if (!isMounted) return
        setBatch(data)
        setNotes(data.notes || "")
      } catch (err) {
        if (!isMounted) return
        setError(err instanceof Error ? err.message : "Failed to load batch details.")
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadBatch()
    return () => {
      isMounted = false
    }
  }, [isOpen, batchId])

  async function handleStatusChange(newStatus: FreightBatchStatus) {
    if (!batch) return
    try {
      setUpdatingStatus(true)
      const updated = await updateFreightBatchStatus(batch.id, {
        status: newStatus,
        notes: notes.trim(),
      })
      setBatch(updated)
      toast.success(`Batch status updated to ${updated.status}.`)
      onBatchUpdated?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.")
    } finally {
      setUpdatingStatus(false)
    }
  }

  if (!isOpen) return null

  const statusBadge = batch ? getBatchStatusBadge(batch.status) : null

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1f44]/65 p-4 backdrop-blur-xs">
      <div className="admin-modal-surface relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#eef2f8] p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f4f7fc] border border-[#eef2f8] text-2xl shadow-xs">
              {batch?.freightType === "Sea" ? "🚢" : "✈️"}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-mono text-xl font-bold text-[#0f1b33]">
                  {batch?.batchId || batchId}
                </h2>
                {statusBadge && (
                  <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge.bg}`}>
                    {statusBadge.label}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5b6b86]">
                {batch?.freightType} Freight Batch • Opened {batch?.openedAt ? new Date(batch.openedAt).toLocaleDateString() : ""}
                {batch?.closedAt ? ` • Cut-off: ${new Date(batch.closedAt).toLocaleDateString()}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#5b6b86] hover:bg-[#f4f7fc] hover:text-[#0f1b33]"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="py-16 text-center text-sm text-[#5b6b86]">
              Loading batch orders and exact calculation totals…
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-[#e02424]/25 bg-[#fde4e4] p-4 text-sm text-[#e02424]">
              {error}
            </div>
          )}

          {batch && (
            <>
              {/* Calculated Totals Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="admin-card admin-card-hover">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#ff8a00]">
                    Sourcing Total
                  </span>
                  <div className="mt-2 font-mono text-xl font-bold text-[#0f1b33]">
                    {formatPrice(batch.totals.sourcingTotal)}
                  </div>
                  <div className="mt-1 text-[11px] text-[#5b6b86]">
                    From verified paid sourcing orders
                  </div>
                </div>

                <div className="admin-card admin-card-hover">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1565e0]">
                    Shipping Total
                  </span>
                  <div className="mt-2 font-mono text-xl font-bold text-[#0f1b33]">
                    {formatPrice(batch.totals.shippingTotal)}
                  </div>
                  <div className="mt-1 text-[11px] text-[#5b6b86]">
                    From air &amp; sea freight orders
                  </div>
                </div>

                <div className="admin-card admin-card-hover">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#15924d]">
                    Batch Grand Total
                  </span>
                  <div className="mt-2 font-mono text-2xl font-bold text-[#15924d]">
                    {formatPrice(batch.totals.batchTotal)}
                  </div>
                  <div className="mt-1 text-[11px] text-[#5b6b86]">
                    Exact sum (Sourcing + Shipping)
                  </div>
                </div>

                <div className="admin-card admin-card-hover">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5b6b86]">
                    Orders &amp; Units
                  </span>
                  <div className="mt-2 font-mono text-2xl font-bold text-[#0f1b33]">
                    {batch.totals.orderCount} <span className="text-xs font-normal text-[#5b6b86]">orders</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#5b6b86]">
                    {batch.totals.totalUnits} items in cargo
                  </div>
                </div>
              </div>

              {/* Status Transition Control (For Staff/Managers) */}
              {canManageBatches && (
                <div className="rounded-2xl border border-[#eef2f8] bg-[#f4f7fc] p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#0f1b33]">
                      Batch Lifecycle Status (Cut-off &amp; Transit Flow)
                    </span>
                    <span className="text-xs text-[#5b6b86]">
                      When Closed, new orders automatically open a new batch.
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(["OPEN", "CLOSED", "IN_TRANSIT", "ARRIVED", "COMPLETED"] as FreightBatchStatus[]).map((st) => {
                      const isActive = batch.status === st
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={updatingStatus || isActive}
                          onClick={() => handleStatusChange(st)}
                          className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                            isActive
                              ? "bg-gradient-to-r from-[#ff8a00] to-[#ffa52e] text-white shadow-sm"
                              : "admin-btn-secondary disabled:opacity-50"
                          }`}
                        >
                          {st === "OPEN"
                            ? "1. Open"
                            : st === "CLOSED"
                              ? "2. Close (Cut-off)"
                              : st === "IN_TRANSIT"
                                ? "3. In Transit"
                                : st === "ARRIVED"
                                  ? "4. Arrived"
                                  : "5. Completed"}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Orders in this Batch Table */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0f1b33]">
                    Consolidated Orders in this Batch ({batch.orders.length})
                  </h3>
                  <span className="text-xs text-[#5b6b86]">
                    Detailed contact &amp; delivery info for sourcing agents
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-[#eef2f8] bg-white">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead className="border-b border-[#eef2f8] bg-[#f4f7fc] font-semibold uppercase tracking-[0.04em] text-[#5b6b86]">
                      <tr>
                        <th className="px-4 py-3">Order Number</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Branch</th>
                        <th className="px-4 py-3">Items / Goods</th>
                        <th className="px-4 py-3">Weight / Volume</th>
                        <th className="px-4 py-3">Customer Contact (Call &amp; Address)</th>
                        <th className="px-4 py-3 text-right">Amount Paid</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f3f9]">
                      {batch.orders.map((order) => {
                        const addressStr = Object.values(order.deliveryAddress || {})
                          .filter((v) => typeof v === "string" && Boolean(v.trim()))
                          .join(", ")

                        return (
                          <tr key={order.id} className="hover:bg-[#f8faff] transition-colors">
                            <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-[#1565e0]">
                              #{order.id.slice(0, 8)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                  order.orderType === "sourcing"
                                    ? "bg-[#fff1e0] text-[#c26100] border-[#ff8a00]/25"
                                    : "bg-[#e6efff] text-[#1565e0] border-[#1565e0]/20"
                                }`}
                              >
                                {order.orderType.toUpperCase()}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-[#5b6b86]">
                              {order.branchName ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#f4f7fc] text-[#0f1b33]">
                                  🏢 {order.branchName}
                                </span>
                              ) : (
                                <span className="text-[#5b6b86] text-[10px]">Head Office</span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-medium text-[#0f1b33]">
                              {order.items.length > 0 ? (
                                <ul className="space-y-0.5">
                                  {order.items.map((item, idx) => (
                                    <li key={idx}>
                                      • {item.productName} (x{item.quantity})
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <span>{(order.requestDetails?.cargoDescription as string) || (order.requestDetails?.productName as string) || "General goods"}</span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-[#5b6b86]">
                              {order.weightOrVolume || "—"}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#0f1b33]">{order.customerName}</div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <a
                                  href={`tel:${order.phone}`}
                                  className="text-[#1565e0] hover:underline font-mono"
                                >
                                  📞 {order.phone}
                                </a>
                                {order.phone && (
                                  <a
                                    href={`https://wa.me/${order.phone.replace(/[^0-9]/g, "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[#15924d] hover:underline"
                                  >
                                    💬 WA
                                  </a>
                                )}
                              </div>
                              {order.email && <div className="text-[#5b6b86] text-[11px]">{order.email}</div>}
                              {addressStr && (
                                <div className="mt-1 text-[11px] text-[#5b6b86] line-clamp-1" title={addressStr}>
                                  📍 {addressStr}
                                </div>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold text-[#0f1b33]">
                              {formatPrice(order.amountPaid)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>

                  {batch.orders.length === 0 && (
                    <div className="py-12 text-center text-sm text-[#5b6b86]">
                      No paid sourcing or shipping orders have joined this batch yet.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#eef2f8] bg-[#f4f7fc] px-6 py-4">
          <div className="text-xs text-[#5b6b86]">
            Batch ID: <strong className="font-mono text-[#0f1b33]">{batch?.batchId || batchId}</strong>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="admin-btn-primary px-5 py-2 text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
