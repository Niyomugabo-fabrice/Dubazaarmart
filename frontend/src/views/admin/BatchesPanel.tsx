"use client"

import { useEffect, useState } from "react"
import {
  fetchFreightBatches,
  createFreightBatch,
  type FreightBatchListItem,
  type FreightBatchStatus,
  type FreightType,
} from "../../lib/dashboardApi"
import BatchDetailModal from "./BatchDetailModal"
import { useToast } from "../../components/ui/Toast"

function formatPrice(n: number) {
  return `${n.toLocaleString()} RWF`
}

function getStatusBadge(status: FreightBatchStatus) {
  switch (status) {
    case "OPEN":
      return { label: "Open (Accepting Orders)", bg: "bg-emerald-100 text-emerald-800 border-emerald-300" }
    case "CLOSED":
      return { label: "Closed (Cut-off)", bg: "bg-amber-100 text-amber-800 border-amber-300" }
    case "IN_TRANSIT":
      return { label: "In Transit", bg: "bg-blue-100 text-blue-800 border-blue-300" }
    case "ARRIVED":
      return { label: "Arrived", bg: "bg-purple-100 text-purple-800 border-purple-300" }
    case "COMPLETED":
      return { label: "Completed", bg: "bg-slate-100 text-slate-800 border-slate-300" }
    default:
      return { label: status, bg: "bg-slate-100 text-slate-800 border-slate-300" }
  }
}

interface BatchesPanelProps {
  canManageBatches?: boolean
}

export default function BatchesPanel({ canManageBatches = true }: BatchesPanelProps) {
  const toast = useToast()
  const [batches, setBatches] = useState<FreightBatchListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [freightTypeFilter, setFreightTypeFilter] = useState<string>("ALL")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [createType, setCreateType] = useState<FreightType>("Air")
  const [createNotes, setCreateNotes] = useState("")
  const [creating, setCreating] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    let isMounted = true

    async function loadBatches() {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchFreightBatches({
          freightType: freightTypeFilter,
          status: statusFilter,
        })
        if (!isMounted) return
        setBatches(data)
      } catch (err) {
        if (!isMounted) return
        setError(err instanceof Error ? err.message : "Failed to load freight batches.")
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadBatches()
    return () => {
      isMounted = false
    }
  }, [freightTypeFilter, statusFilter, refreshToken])

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault()
    try {
      setCreating(true)
      const res = await createFreightBatch({
        freightType: createType,
        notes: createNotes.trim() || undefined,
      })
      toast.success(`Created new ${createType} batch: ${res.batchId}`)
      setIsCreateModalOpen(false)
      setCreateNotes("")
      setRefreshToken((v) => v + 1)
      setSelectedBatchId(res.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create batch.")
    } finally {
      setCreating(false)
    }
  }

  // Summary statistics across batches
  const totalBatchRevenue = batches.reduce((sum, b) => sum + b.totals.batchTotal, 0)
  const totalOrdersInBatches = batches.reduce((sum, b) => sum + b.totals.orderCount, 0)
  const openBatchesCount = batches.filter((b) => b.status === "OPEN").length

  return (
    <div>
      {/* Header */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">LOGISTICS DISPATCH</div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">
            Freight batches
          </h1>
          <p className="mt-1 text-[13px] text-[#5b6b86]">
            Sea &amp; Air consolidated shipments, automatic order grouping, and exact calculated totals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canManageBatches && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="admin-btn-primary flex items-center gap-1.5 text-xs sm:text-sm"
            >
              <span className="text-base leading-none font-bold">+</span> New Freight Batch
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="admin-card admin-card-hover">
          <span className="text-xs font-semibold text-[#5b6b86] uppercase tracking-wide">
            Total Consolidated Revenue
          </span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0f1b33]">
            {formatPrice(totalBatchRevenue)}
          </div>
          <div className="mt-1 text-xs text-[#5b6b86]">From all freight batches</div>
        </div>

        <div className="admin-card admin-card-hover">
          <span className="text-xs font-semibold text-[#5b6b86] uppercase tracking-wide">
            Open Batches (Active)
          </span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#15924d]">
            {openBatchesCount}
          </div>
          <div className="mt-1 text-xs text-[#5b6b86]">Currently receiving paid orders</div>
        </div>

        <div className="admin-card admin-card-hover">
          <span className="text-xs font-semibold text-[#5b6b86] uppercase tracking-wide">
            Consolidated Orders
          </span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0f1b33]">
            {totalOrdersInBatches}
          </div>
          <div className="mt-1 text-xs text-[#5b6b86]">Total orders in batches</div>
        </div>

        <div className="admin-card admin-card-hover">
          <span className="text-xs font-semibold text-[#5b6b86] uppercase tracking-wide">
            Total Batches
          </span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#1565e0]">
            {batches.length}
          </div>
          <div className="mt-1 text-xs text-[#5b6b86]">Sea and Air manifests</div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <select
          value={freightTypeFilter}
          onChange={(e) => setFreightTypeFilter(e.target.value)}
          className="rounded-xl px-3.5 py-2 text-xs font-semibold"
        >
          <option value="ALL">All Freight Types (Sea &amp; Air)</option>
          <option value="Air">✈️ Air Freight Only</option>
          <option value="Sea">🚢 Sea Freight Only</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl px-3.5 py-2 text-xs font-semibold"
        >
          <option value="ALL">All Batch Statuses</option>
          <option value="OPEN">Open (Accepting Orders)</option>
          <option value="CLOSED">Closed (Cut-off)</option>
          <option value="IN_TRANSIT">In Transit</option>
          <option value="ARRIVED">Arrived</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 rounded-2xl border border-[#e02424]/25 bg-[#fde4e4] p-4 text-sm text-[#e02424]">
          {error}
        </div>
      )}

      {/* Batches Table */}
      <div className="admin-panel overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="border-b border-[#eef2f8] bg-[#f4f7fc] text-[12px] font-semibold uppercase tracking-[0.04em] text-[#5b6b86]">
            <tr>
              <th className="px-4 py-3.5">Batch ID</th>
              <th className="px-4 py-3.5">Freight Type</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Orders</th>
              <th className="px-4 py-3.5 text-right">Sourcing Total</th>
              <th className="px-4 py-3.5 text-right">Shipping Total</th>
              <th className="px-4 py-3.5 text-right">Batch Grand Total</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f0f3f9]">
            {loading && batches.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm text-[#5b6b86]">
                  Loading freight batches…
                </td>
              </tr>
            ) : batches.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm text-[#5b6b86]">
                  No freight batches found. Paid sourcing and shipping orders will automatically create or join batches.
                </td>
              </tr>
            ) : (
              batches.map((batch) => {
                const badge = getStatusBadge(batch.status)
                return (
                  <tr key={batch.id} className="transition-colors hover:bg-[#f8faff]">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-[#0f1b33]">
                      {batch.batchId}
                      <div className="text-[11px] font-normal text-[#5b6b86]">
                        Opened {new Date(batch.openedAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          batch.freightType === "Sea"
                            ? "border-[#15924d]/20 bg-[#dcf7e8] text-[#15924d]"
                            : "border-[#1565e0]/20 bg-[#e6efff] text-[#1565e0]"
                        }`}
                      >
                        {batch.freightType === "Sea" ? "🚢 Sea" : "✈️ Air"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.bg}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono font-bold text-[#0f1b33]">
                      {batch.totals.orderCount}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-[#5b6b86]">
                      {formatPrice(batch.totals.sourcingTotal)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-[#5b6b86]">
                      {formatPrice(batch.totals.shippingTotal)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono font-bold text-[#15924d]">
                      {formatPrice(batch.totals.batchTotal)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBatchId(batch.id)}
                        className="admin-btn-primary-sm text-xs"
                      >
                        View Manifest →
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Manual Create Batch Modal */}
      {isCreateModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1f44]/65 p-4 backdrop-blur-xs">
          <div className="admin-modal-surface w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-[#0f1b33]">Create New Freight Batch</h2>
            <p className="mt-1 text-xs text-[#5b6b86]">
              Manually start a new batch. Note: When orders are paid, the system automatically creates an open batch if none exists.
            </p>

            <form onSubmit={handleCreateBatch} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5b6b86]">Freight Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCreateType("Air")}
                    className={`rounded-xl border p-3 text-left font-semibold transition ${
                      createType === "Air"
                        ? "border-[#1565e0] bg-[#e6efff] text-[#1565e0]"
                        : "border-[#dfe6f1] bg-white text-[#0f1b33]"
                    }`}
                  >
                    ✈️ Air Freight
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateType("Sea")}
                    className={`rounded-xl border p-3 text-left font-semibold transition ${
                      createType === "Sea"
                        ? "border-[#1565e0] bg-[#e6efff] text-[#1565e0]"
                        : "border-[#dfe6f1] bg-white text-[#0f1b33]"
                    }`}
                  >
                    🚢 Sea Freight
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="batch-notes" className="mb-1 block text-xs font-semibold text-[#5b6b86]">
                  Notes / Instructions (Optional)
                </label>
                <textarea
                  id="batch-notes"
                  rows={3}
                  value={createNotes}
                  onChange={(e) => setCreateNotes(e.target.value)}
                  placeholder="e.g. November consolidation, Guangzhou warehouse..."
                  className="w-full rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="admin-btn-secondary px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="admin-btn-primary px-4 py-2 text-xs font-semibold disabled:opacity-50"
                >
                  {creating ? "Creating…" : "Create Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Detail Modal */}
      {selectedBatchId && (
        <BatchDetailModal
          batchId={selectedBatchId}
          isOpen={true}
          onClose={() => setSelectedBatchId(null)}
          canManageBatches={canManageBatches}
          onBatchUpdated={() => setRefreshToken((v) => v + 1)}
        />
      )}
    </div>
  )
}
