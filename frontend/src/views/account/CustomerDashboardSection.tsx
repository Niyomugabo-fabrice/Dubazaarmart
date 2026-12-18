'use client'

import { useEffect, useState } from 'react'
import {
  CustomerAttentionItem,
  CustomerDashboardSummary,
  CustomerOrderSummary,
  fetchCustomerDashboard,
} from '../../lib/customerApi'
import { CustomerUser } from '../../store/customerAuthStore'

interface Props {
  customer: CustomerUser
  onSelectTab: (tab: string, extraId?: string) => void
  onSelectOrder: (orderId: string) => void
}

export default function CustomerDashboardSection({
  customer,
  onSelectTab,
  onSelectOrder,
}: Props) {
  const [summary, setSummary] = useState<CustomerDashboardSummary | null>(null)
  const [needsAttention, setNeedsAttention] = useState<CustomerAttentionItem[]>([])
  const [recentOrders, setRecentOrders] = useState<CustomerOrderSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    fetchCustomerDashboard()
      .then((data) => {
        if (!mounted) return
        setSummary(data.summary)
        setNeedsAttention(data.needsAttention || [])
        setRecentOrders(data.recentOrders || [])
        setError(null)
      })
      .catch((err) => {
        if (!mounted) return
        setError(err.message || 'Failed to load dashboard data.')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-white rounded-3xl border border-[#E2E8F0]" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-24 bg-white rounded-2xl border border-[#E2E8F0]" />
          <div className="h-24 bg-white rounded-2xl border border-[#E2E8F0]" />
          <div className="h-24 bg-white rounded-2xl border border-[#E2E8F0]" />
          <div className="h-24 bg-white rounded-2xl border border-[#E2E8F0]" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0A1F44] to-[#1E3A8A] p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10">
          <span className="text-xs font-bold uppercase tracking-wider text-[#FF6A00] bg-[#FF6A00]/10 px-3 py-1 rounded-full">
            Welcome Back
          </span>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold">
            Hello, {customer.name}! 👋
          </h2>
          <p className="mt-1 text-sm text-blue-100 max-w-xl">
            Track your DubazaarMart orders, review live quotations, communicate directly with procurement staff, and trace your sea and air cargo batches.
          </p>
        </div>
        <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-white/5 rounded-full pointer-events-none" />
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          ⚠️ {error}
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Orders */}
        <button
          onClick={() => onSelectTab('orders')}
          className="text-left rounded-2xl bg-white p-5 border border-[#E2E8F0] shadow-sm hover:border-[#FF6A00] transition-colors"
        >
          <div className="text-xs font-bold text-[#64748B]">Active Orders</div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0A1F44]">
            {summary?.activeOrders || 0}
          </div>
          <div className="mt-1 text-[11px] text-[#FF6A00] font-semibold">
            In progress / fulfillment →
          </div>
        </button>

        {/* Quotations Waiting */}
        <button
          onClick={() => onSelectTab('quotations')}
          className="text-left rounded-2xl bg-white p-5 border border-[#E2E8F0] shadow-sm hover:border-[#FF6A00] transition-colors"
        >
          <div className="text-xs font-bold text-[#64748B]">Quotations Ready</div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#D97706]">
            {summary?.quotationsWaiting || 0}
          </div>
          <div className="mt-1 text-[11px] text-[#D97706] font-semibold">
            Awaiting your approval →
          </div>
        </button>

        {/* Payments Pending Approval */}
        <button
          onClick={() => onSelectTab('payments')}
          className="text-left rounded-2xl bg-white p-5 border border-[#E2E8F0] shadow-sm hover:border-[#FF6A00] transition-colors"
        >
          <div className="text-xs font-bold text-[#64748B]">Payment Approval</div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#F59E0B]">
            {summary?.paymentsWaiting || 0}
          </div>
          <div className="mt-1 text-[11px] text-[#F59E0B] font-semibold">
            Under staff review →
          </div>
        </button>

        {/* Delivered Orders */}
        <button
          onClick={() => onSelectTab('orders')}
          className="text-left rounded-2xl bg-white p-5 border border-[#E2E8F0] shadow-sm hover:border-[#FF6A00] transition-colors"
        >
          <div className="text-xs font-bold text-[#64748B]">Delivered</div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#059669]">
            {summary?.deliveredOrders || 0}
          </div>
          <div className="mt-1 text-[11px] text-[#059669] font-semibold">
            Completed orders →
          </div>
        </button>
      </div>

      {/* Needs Your Attention Section */}
      {needsAttention.length > 0 && (
        <div className="rounded-3xl bg-amber-50/70 border border-amber-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">⚡</span>
            <h3 className="text-base font-bold text-[#92400E]">Needs Your Attention</h3>
            <span className="ml-auto text-xs px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 font-bold">
              {needsAttention.length} item{needsAttention.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="space-y-3">
            {needsAttention.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-amber-200/60 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#0A1F44]">{item.title}</span>
                    <span className="text-xs text-[#64748B]">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5">{item.description}</p>
                </div>
                <button
                  onClick={() => {
                    if (item.actionType === 'QUOTATION') onSelectTab('quotations', item.orderId)
                    else if (item.actionType === 'PAYMENT') onSelectTab('payments', item.orderId)
                    else onSelectOrder(item.orderId)
                  }}
                  className="shrink-0 px-4 py-2 rounded-xl text-xs font-bold bg-[#FF6A00] text-white hover:bg-[#E55A00] transition-colors"
                >
                  Take Action →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Orders Card */}
      <div className="rounded-3xl bg-white border border-[#E2E8F0] p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-[#0A1F44]">Recent Orders</h3>
            <p className="text-xs text-[#64748B]">Your latest 5 orders and quote requests</p>
          </div>
          <button
            onClick={() => onSelectTab('orders')}
            className="text-xs font-bold text-[#FF6A00] hover:underline"
          >
            View All Orders →
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#64748B]">
            <p className="text-2xl mb-2">📦</p>
            You have no orders yet. Explore our shop or submit a sourcing/shipping request!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#F1F5F9] text-[#64748B]">
                  <th className="pb-3 font-semibold">Order #</th>
                  <th className="pb-3 font-semibold">Type</th>
                  <th className="pb-3 font-semibold">Items</th>
                  <th className="pb-3 font-semibold">Total</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 font-bold text-[#0A1F44]">#{order.orderNumber}</td>
                    <td className="py-3.5 capitalize text-[#475569]">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {order.orderType}
                      </span>
                    </td>
                    <td className="py-3.5 text-[#475569] max-w-xs truncate">
                      {order.itemsSummary || `${order.itemsCount} item(s)`}
                    </td>
                    <td className="py-3.5 font-bold text-[#0A1F44]">
                      RWF {order.totalAmount.toLocaleString()}
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          order.status === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : order.status === 'PENDING'
                            ? 'bg-blue-100 text-blue-800'
                            : order.status === 'QUOTATION_SENT'
                            ? 'bg-amber-100 text-amber-800'
                            : order.status === 'WAITING_APPROVAL'
                            ? 'bg-orange-100 text-orange-800'
                            : order.status === 'CANCELLED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {order.statusLabel}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        onClick={() => onSelectOrder(order.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#FF6A00] hover:bg-[#FF6A00]/10 transition-colors"
                      >
                        Details →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
