"use client"

import { useEffect, useState } from "react"
import {
  assignOrderToBatch,
  createFreightBatch,
  fetchFreightBatches,
  type AdminOrder,
  type FreightBatchListItem,
  type FreightBatchStatus,
  type FreightType,
} from "../lib/dashboardApi"
import { useToast } from "./ui/Toast"

interface AddToBatchModalProps {
  order: AdminOrder | null
  isOpen: boolean
  onClose: () => void
  onAssigned: (updatedOrder: AdminOrder, batchCode: string) => void
}

function formatPrice(n: number) {
  return `${Number(n || 0).toLocaleString()} RWF`
}

function getBatchStatusStyle(status: FreightBatchStatus) {
  switch (status) {
    case "OPEN":
      return { label: "OPEN", classes: "bg-[#dcf7e8] text-[#15924d] border-[#15924d]/25" }
    case "CLOSED":
      return { label: "CLOSED", classes: "bg-[#fff1e0] text-[#c26100] border-[#ff8a00]/25" }
    case "IN_TRANSIT":
      return { label: "IN TRANSIT", classes: "bg-[#e6efff] text-[#1565e0] border-[#1565e0]/25" }
    case "ARRIVED":
      return { label: "ARRIVED", classes: "bg-[#ede9fe] text-[#6d28d9] border-[#6d28d9]/25" }
    case "COMPLETED":
      return { label: "COMPLETED", classes: "bg-[#f4f7fc] text-[#5b6b86] border-[#dfe6f1]" }
    default:
      return { label: status, classes: "bg-[#f4f7fc] text-[#5b6b86] border-[#dfe6f1]" }
  }
}

export default function AddToBatchModal({
  order,
  isOpen,
  onClose,
  onAssigned,
}: AddToBatchModalProps) {
  const toast = useToast()
  const [batches, setBatches] = useState<FreightBatchListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedBatchId, setSelectedBatchId] = useState<string>("")
  const [submitting, setSubmitting] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newFreightType, setNewFreightType] = useState<FreightType>("Air")
  const [newBatchNotes, setNewBatchNotes] = useState("")
  const [creatingBatch, setCreatingBatch] = useState(false)

  async function loadAllBatches(preferredId?: string) {
    try {
      setLoading(true)
      setError(null)
      const list = await fetchFreightBatches()
      setBatches(list)

      if (preferredId && list.some((b) => b.id === preferredId)) {
        setSelectedBatchId(preferredId)
      } else if (order?.batchId && list.some((b) => b.id === order.batchId)) {
        setSelectedBatchId(order.batchId)
      } else {
        const openMatch = list.find((b) => b.status === "OPEN")
        setSelectedBatchId(openMatch ? openMatch.id : list[0]?.id ?? "")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load batches.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen && order) {
      setShowCreateForm(false)
      setNewBatchNotes("")
      void loadAllBatches()
    }
  }, [isOpen, order?.id])

  if (!isOpen || !order) return null

  const addressText = Object.entries(order.deliveryAddress ?? {})
    .filter((entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1].trim()))
    .map(([, val]) => val.trim())
    .join(", ")

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault()
    if (creatingBatch) return
    try {
      setCreatingBatch(true)
      const created = await createFreightBatch({
        freightType: newFreightType,
        notes: newBatchNotes.trim() || undefined,
      })
      toast.success(`Batch ${created.batchId} created and selected.`, "Batch Created")
      setShowCreateForm(false)
      setNewBatchNotes("")
      await loadAllBatches(created.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create batch.", "Error")
    } finally {
      setCreatingBatch(false)
    }
  }

  async function handleAssign() {
    if (!order || !selectedBatchId || submitting) return
    try {
      setSubmitting(true)
      const res = await assignOrderToBatch(order.id, selectedBatchId)
      toast.success(
        `Order #${order.id.slice(0, 8)} sent to batch ${res.batch.batchId} with all details.`,
        "Added to Batch",
      )
      onAssigned(res.order, res.batch.batchId)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add order to batch.", "Error")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="admin-modal-surface my-auto flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[22px] border border-[#e6ecf5] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#eef2f8] bg-[#f4f7fc] px-6 py-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
              LOGISTICS &amp; BATCH ASSIGNMENT
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-[#0f1b33]">
              Add Paid Order #{order.id.slice(0, 8)} to Freight Batch
            </h2>
            <p className="mt-0.5 text-xs text-[#5b6b86]">
              Select any batch from the list below to send this order and all its customer/item details directly into that batch.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-2 text-[#5b6b86] transition hover:bg-[#e6ecf5] hover:text-[#0f1b33]"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Order Details Preview */}
          <div className="rounded-2xl border border-[#eef2f8] bg-[#f4f7fc] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#0f1b33]">#{order.id}</span>
                <span className="rounded-full bg-[#dcf7e8] px-2.5 py-0.5 text-[11px] font-bold text-[#15924d]">
                  {order.paymentStatus}
                </span>
                <span className="rounded-full border border-[#dfe6f1] bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#0f1b33]">
                  {order.orderType || "order"}
                </span>
                {order.batchCode && (
                  <span className="rounded-full border border-[#1565e0]/25 bg-[#e6efff] px-2.5 py-0.5 text-[11px] font-bold text-[#1565e0]">
                    Current Batch: {order.batchCode}
                  </span>
                )}
              </div>
              <div className="text-sm font-bold text-[#0f1b33]">{formatPrice(order.total)}</div>
            </div>

            <div className="mt-3 grid gap-2 text-xs text-[#5b6b86] sm:grid-cols-2">
              <div>
                <span className="font-semibold text-[#0f1b33]">Customer:</span> {order.customerName}
                {order.phone ? ` (${order.phone})` : ""}
              </div>
              <div>
                <span className="font-semibold text-[#0f1b33]">Branch:</span>{" "}
                {order.branchName || "Head Office"}
              </div>
              {addressText && (
                <div className="sm:col-span-2">
                  <span className="font-semibold text-[#0f1b33]">Delivery Address:</span> {addressText}
                </div>
              )}
              {(order.items?.length ?? 0) > 0 && (
                <div className="sm:col-span-2">
                  <span className="font-semibold text-[#0f1b33]">Items ({order.items.length}):</span>{" "}
                  {order.items.map((item) => `${item.productName} ×${item.quantity}`).join(", ")}
                </div>
              )}
            </div>
          </div>

          {/* All Batches Header + Quick Create */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0f1b33]">
                All Freight Batches ({batches.length})
              </h3>
              <p className="text-xs text-[#5b6b86]">
                Showing all batches across Air &amp; Sea freight.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm((prev) => !prev)}
              className="admin-btn-secondary px-3 py-1.5 text-xs font-semibold"
            >
              {showCreateForm ? "Cancel New Batch" : "+ Create New Batch"}
            </button>
          </div>

          {showCreateForm && (
            <form
              onSubmit={handleCreateBatch}
              className="rounded-2xl border border-[#1565e0]/20 bg-[#f4f7fc] p-4 space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0f1b33]">
                    Freight Type
                  </label>
                  <select
                    value={newFreightType}
                    onChange={(e) => setNewFreightType(e.target.value as FreightType)}
                    className="admin-input w-full text-xs"
                  >
                    <option value="Air">✈️ Air Freight (Express)</option>
                    <option value="Sea">🚢 Sea Freight (Cargo)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0f1b33]">
                    Batch Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={newBatchNotes}
                    onChange={(e) => setNewBatchNotes(e.target.value)}
                    placeholder="e.g. Guangzhou consolidation"
                    className="admin-input w-full text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creatingBatch}
                  className="admin-btn-primary-sm text-xs disabled:opacity-50"
                >
                  {creatingBatch ? "Creating..." : "Create & Select Batch"}
                </button>
              </div>
            </form>
          )}

          {/* Batches List */}
          {loading ? (
            <div className="py-10 text-center text-sm text-[#5b6b86]">
              Loading all freight batches...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-[#e02424]/25 bg-[#fde4e4] p-4 text-center text-xs font-semibold text-[#e02424]">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void loadAllBatches()}
                className="mt-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0f1b33] shadow-xs"
              >
                Retry
              </button>
            </div>
          ) : batches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dfe6f1] bg-[#f4f7fc] p-8 text-center">
              <div className="text-sm font-semibold text-[#0f1b33]">No batches created yet</div>
              <p className="mt-1 text-xs text-[#5b6b86]">
                Click &ldquo;+ Create New Batch&rdquo; above to create one and add this order.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
              {batches.map((batch) => {
                const isSelected = selectedBatchId === batch.id
                const isCurrent = order.batchId === batch.id
                const statusBadge = getBatchStatusStyle(batch.status)
                return (
                  <button
                    key={batch.id}
                    type="button"
                    onClick={() => setSelectedBatchId(batch.id)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-[#ff8a00] bg-[#fff8ee] ring-2 ring-[#ff8a00]/25"
                        : "border-[#eef2f8] bg-white hover:border-[#cfd9ea] hover:bg-[#f8faff]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-[#ff8a00] bg-[#ff8a00] text-white"
                              : "border-[#cbd5e1] bg-white"
                          }`}
                        >
                          {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                        <span className="font-mono text-sm font-bold text-[#0f1b33]">
                          {batch.batchId}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            batch.freightType === "Air"
                              ? "bg-[#e6efff] text-[#1565e0]"
                              : "bg-[#f4f7fc] text-[#0f1b33] border border-[#dfe6f1]"
                          }`}
                        >
                          {batch.freightType === "Air" ? "✈️ Air Freight" : "🚢 Sea Freight"}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusBadge.classes}`}
                        >
                          {statusBadge.label}
                        </span>
                        {isCurrent && (
                          <span className="rounded-full bg-[#dcf7e8] px-2 py-0.5 text-[10px] font-bold text-[#15924d]">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold text-[#0f1b33]">
                          {batch.totals.orderCount} {batch.totals.orderCount === 1 ? "order" : "orders"} ·{" "}
                          {formatPrice(batch.totals.batchTotal)}
                        </div>
                      </div>
                    </div>
                    {batch.notes && (
                      <p className="mt-1.5 pl-6 text-xs text-[#5b6b86] line-clamp-1">
                        {batch.notes}
                      </p>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#eef2f8] bg-[#f4f7fc] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="admin-btn-secondary px-4 py-2 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleAssign()}
            disabled={!selectedBatchId || submitting || loading}
            className="admin-btn-primary px-5 py-2 text-xs font-semibold disabled:opacity-50"
          >
            {submitting ? "Adding to Batch..." : "Add to Batch"}
          </button>
        </div>
      </div>
    </div>
  )
}
