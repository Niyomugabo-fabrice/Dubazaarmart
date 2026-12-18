'use client'

import { useEffect, useState } from 'react'
import {
  CustomerOrderSummary,
  fetchCustomerOrders,
} from '../../lib/customerApi'

interface Props {
  onSelectOrder: (orderId: string) => void
}

export default function CustomerOrdersSection({ onSelectOrder }: Props) {
  const [tab, setTab] = useState<'all' | 'shopping' | 'wholesale' | 'sourcing' | 'shipping'>('all')
  const [status, setStatus] = useState<string>('all')
  const [freightType, setFreightType] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  function loadOrders() {
    setLoading(true)
    fetchCustomerOrders({
      tab,
      status: status !== 'all' ? status : undefined,
      freightType: freightType !== 'all' ? freightType : undefined,
      search: search.trim() || undefined,
      page,
    })
      .then((data) => {
        setOrders(data.orders || [])
        setTotal(data.total || 0)
        setTotalPages(data.totalPages || 1)
      })
      .catch(() => {
        setOrders([])
      })
      .finally(() => {
        setLoading(false)
      })
  }

  useEffect(() => {
    loadOrders()
  }, [tab, status, freightType, page])

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPage(1)
    loadOrders()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-[#0A1F44]">My Orders</h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          View all your retail shopping, wholesale purchases, sourcing requests, and cargo shipments.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto rounded-2xl bg-white border border-[#E2E8F0] p-1.5 gap-1 shadow-sm">
        {(
          [
            { id: 'all', label: 'All Orders' },
            { id: 'shopping', label: 'Retail Shopping' },
            { id: 'wholesale', label: 'Wholesale' },
            { id: 'sourcing', label: 'Product Sourcing' },
            { id: 'shipping', label: 'Shipping & Cargo' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id)
              setPage(1)
            }}
            className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              tab === t.id
                ? 'bg-[#0A1F44] text-white shadow-sm'
                : 'text-[#64748B] hover:text-[#0A1F44] hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-sm flex flex-wrap items-center justify-between gap-3">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[200px]">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order # or product name..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-[#E2E8F0] focus:border-[#FF6A00] focus:outline-none"
            />
            <span className="absolute left-3 top-2.5 text-xs text-[#94A3B8]">🔍</span>
          </div>
        </form>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="px-3 py-2 text-xs rounded-xl border border-[#E2E8F0] bg-white font-semibold text-[#0A1F44] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="RECEIVED">Received</option>
            <option value="UNDER_NEGOTIATION">Under Negotiation</option>
            <option value="QUOTATION_SENT">Quotation Ready</option>
            <option value="WAITING_APPROVAL">Payment Awaiting Approval</option>
            <option value="PENDING">Being Processed</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          {/* Freight Type Filter */}
          <select
            value={freightType}
            onChange={(e) => {
              setFreightType(e.target.value)
              setPage(1)
            }}
            className="px-3 py-2 text-xs rounded-xl border border-[#E2E8F0] bg-white font-semibold text-[#0A1F44] focus:outline-none"
          >
            <option value="all">All Freight (Sea &amp; Air)</option>
            <option value="Sea">🚢 Sea Freight</option>
            <option value="Air">✈️ Air Freight</option>
          </select>
        </div>
      </div>

      {/* Orders List Table / Cards */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-[#64748B] animate-pulse">
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#64748B]">
            <p className="text-3xl mb-2">📋</p>
            No orders match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-3.5 px-5 font-semibold">Order #</th>
                  <th className="py-3.5 px-4 font-semibold">Date</th>
                  <th className="py-3.5 px-4 font-semibold">Type</th>
                  <th className="py-3.5 px-4 font-semibold">Items</th>
                  <th className="py-3.5 px-4 font-semibold">Freight &amp; Batch</th>
                  <th className="py-3.5 px-4 font-semibold">Total</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-5 font-black text-[#0A1F44]">#{o.orderNumber}</td>
                    <td className="py-3.5 px-4 text-[#64748B]">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {o.orderType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] max-w-[220px] truncate">
                      {o.itemsSummary || `${o.itemsCount} item(s)`}
                    </td>
                    <td className="py-3.5 px-4">
                      {o.freightType ? (
                        <div className="flex flex-col">
                          <span className="font-semibold text-[#0A1F44]">
                            {o.freightType === 'Air' ? '✈️ Air' : '🚢 Sea'}
                          </span>
                          {o.batchId && (
                            <span className="text-[10px] text-[#64748B]">Batch: {o.batchId}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-black text-[#0A1F44]">
                      RWF {o.totalAmount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          o.status === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : o.status === 'PENDING'
                            ? 'bg-blue-100 text-blue-800'
                            : o.status === 'QUOTATION_SENT'
                            ? 'bg-amber-100 text-amber-800'
                            : o.status === 'WAITING_APPROVAL'
                            ? 'bg-orange-100 text-orange-800'
                            : o.status === 'CANCELLED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {o.statusLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        onClick={() => onSelectOrder(o.id)}
                        className="px-3 py-1.5 rounded-xl font-bold text-xs bg-[#FF6A00] text-white hover:bg-[#E55A00] transition-colors shadow-sm"
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
            <span>
              Showing {orders.length} of {total} orders
            </span>
            <div className="flex gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1 rounded-lg border border-[#E2E8F0] disabled:opacity-50 hover:bg-white"
              >
                Previous
              </button>
              <span className="px-3 py-1 font-bold text-[#0A1F44]">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1 rounded-lg border border-[#E2E8F0] disabled:opacity-50 hover:bg-white"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
