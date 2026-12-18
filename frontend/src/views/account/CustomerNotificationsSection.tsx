'use client'

import { useEffect, useState } from 'react'
import {
  CustomerNotificationItem,
  fetchCustomerNotifications,
  markAllCustomerNotificationsRead,
  markCustomerNotificationRead,
} from '../../lib/customerApi'

interface Props {
  onSelectTab: (tab: string, extraId?: string) => void
  onSelectOrder?: (orderId: string) => void
}

export default function CustomerNotificationsSection({
  onSelectTab,
}: Props) {
  const [notifications, setNotifications] = useState<CustomerNotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  function loadNotifications() {
    setLoading(true)
    fetchCustomerNotifications()
      .then((data) => {
        setNotifications(data.notifications || [])
        setUnreadCount(data.unreadCount || 0)
      })
      .catch(() => {
        setNotifications([])
      })
      .finally(() => {
        setLoading(false)
      })
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  async function handleMarkRead(n: CustomerNotificationItem) {
    if (!n.read) {
      await markCustomerNotificationRead(n.id)
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)),
      )
      setUnreadCount((c) => Math.max(0, c - 1))
    }

    // Navigate to link or relevant tab
    if (n.type === 'QUOTATION') {
      onSelectTab('quotations')
    } else if (n.type === 'PAYMENT') {
      onSelectTab('payments')
    } else if (n.type === 'SHIPMENT') {
      onSelectTab('track')
    } else if (n.type === 'MESSAGE') {
      onSelectTab('messages')
    } else {
      onSelectTab('orders')
    }
  }

  async function handleMarkAllRead() {
    await markAllCustomerNotificationsRead()
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
    setUnreadCount(0)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-black text-[#0A1F44]">Notifications</h2>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#FF6A00] text-white">
                {unreadCount} new
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">
            Instant on-site updates regarding quotations, payment verifications, batch departures, and messages.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="px-4 py-2 rounded-xl text-xs font-bold text-[#0A1F44] bg-white border border-[#E2E8F0] hover:bg-slate-50 transition-colors shadow-sm"
          >
            Mark All as Read ✓
          </button>
        )}
      </div>

      {/* SMS & Email Extensibility Banner */}
      <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-4 text-xs text-blue-950 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-base">📱</span>
          <span>
            <strong>SMS &amp; Email Notifications:</strong> In addition to live in-app alerts, SMS dispatch notifications directly to your MTN number and Email digests are ready and configured in your profile settings.
          </span>
        </div>
        <button
          onClick={() => onSelectTab('profile')}
          className="shrink-0 font-bold text-[#FF6A00] hover:underline"
        >
          Preferences →
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-[#64748B] animate-pulse">
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-12 text-center text-xs text-[#64748B]">
          <p className="text-3xl mb-2">🔔</p>
          You have no notifications right now.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-sm divide-y divide-[#F1F5F9] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => handleMarkRead(n)}
              className={`p-5 flex items-start justify-between gap-4 cursor-pointer transition-colors ${
                !n.read ? 'bg-amber-50/30 hover:bg-amber-50/50' : 'hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 text-base ${
                    n.type === 'QUOTATION'
                      ? 'bg-amber-100 text-amber-800'
                      : n.type === 'PAYMENT'
                      ? 'bg-emerald-100 text-emerald-800'
                      : n.type === 'SHIPMENT'
                      ? 'bg-blue-100 text-blue-800'
                      : n.type === 'MESSAGE'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {n.type === 'QUOTATION'
                    ? '📋'
                    : n.type === 'PAYMENT'
                    ? '💳'
                    : n.type === 'SHIPMENT'
                    ? '✈️'
                    : n.type === 'MESSAGE'
                    ? '💬'
                    : '📦'}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-xs text-[#0A1F44]">{n.title}</span>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-[#FF6A00] inline-block" />
                    )}
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-700">
                      {n.type}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-1">{n.message}</p>
                  <span className="text-[10px] text-[#94A3B8] mt-1.5 block">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>

              <span className="text-xs font-bold text-[#FF6A00] shrink-0 hover:underline">
                View →
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
