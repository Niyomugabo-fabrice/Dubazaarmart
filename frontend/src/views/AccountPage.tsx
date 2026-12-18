'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useCustomerAuth } from '../store/customerAuthStore'
import CustomerAuthView from './account/CustomerAuthView'
import CustomerDashboardSection from './account/CustomerDashboardSection'
import CustomerOrdersSection from './account/CustomerOrdersSection'
import CustomerQuotationsSection from './account/CustomerQuotationsSection'
import CustomerMessagesSection from './account/CustomerMessagesSection'
import CustomerPaymentsSection from './account/CustomerPaymentsSection'
import CustomerTrackShipmentSection from './account/CustomerTrackShipmentSection'
import CustomerNotificationsSection from './account/CustomerNotificationsSection'
import CustomerProfileSection from './account/CustomerProfileSection'
import CustomerOrderDetailModal from './account/CustomerOrderDetailModal'
import { fetchCustomerNotifications } from '../lib/customerApi'
import { useCart } from '../store/cartStore'

type TabType =
  | 'dashboard'
  | 'orders'
  | 'quotations'
  | 'messages'
  | 'payments'
  | 'track'
  | 'notifications'
  | 'profile'

export default function AccountPage() {
  const { user, isAuthenticated, isReady, logout } = useCustomerAuth()
  const { wishlist } = useCart()

  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  // Listen to url query if present
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const tabParam = params.get('tab') as TabType
      if (
        tabParam &&
        [
          'dashboard',
          'orders',
          'quotations',
          'messages',
          'payments',
          'track',
          'notifications',
          'profile',
        ].includes(tabParam)
      ) {
        setActiveTab(tabParam)
      }
      const orderParam = params.get('orderId')
      if (orderParam) {
        setSelectedOrderId(orderParam)
      }
    }
  }, [])

  // Poll / fetch unread notifications count
  useEffect(() => {
    if (!isAuthenticated) return
    fetchCustomerNotifications()
      .then((data) => setUnreadNotifications(data.unreadCount || 0))
      .catch(() => undefined)
  }, [isAuthenticated, activeTab, refreshKey])

  function handleTabSelect(tab: string, extraId?: string) {
    setActiveTab(tab as TabType)
    if (extraId) {
      setSelectedOrderId(extraId)
    }
  }

  if (!isReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-xs text-[#64748B] animate-pulse">Loading DubazaarMart Hub...</div>
      </div>
    )
  }

  // If customer is not signed in, show customer login / register view
  if (!isAuthenticated || !user) {
    return <CustomerAuthView onSuccess={() => setRefreshKey((k) => k + 1)} />
  }

  const navItems: Array<{ id: TabType; label: string; icon: string; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'orders', label: 'My Orders', icon: '📦' },
    { id: 'quotations', label: 'Quotations', icon: '📋' },
    { id: 'messages', label: 'Messages', icon: '💬' },
    { id: 'payments', label: 'Payments', icon: '💳' },
    { id: 'track', label: 'Track Shipment', icon: '🚢' },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: '🔔',
      badge: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
    { id: 'profile', label: 'Profile & Settings', icon: '⚙️' },
  ]

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:block lg:col-span-1 space-y-4 sticky top-24">
            <div className="bg-white rounded-3xl border border-[#E2E8F0] p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-[#0A1F44] text-white flex items-center justify-center font-bold text-sm">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-sm text-[#0A1F44] leading-tight truncate">
                    {user.name}
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate">{user.email}</div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                <Link
                  href="/wishlist"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A1F44] hover:text-[#FF6A00] transition-colors"
                >
                  <span>❤️</span>
                  <span>Wishlist</span>
                  {wishlist.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#0A1F44] text-[10px] font-bold text-white">
                      {wishlist.length}
                    </span>
                  )}
                </Link>
                <button
                  onClick={logout}
                  title="Sign out"
                  className="text-xs font-semibold text-[#64748B] hover:text-red-600 px-2.5 py-1 rounded-lg hover:bg-red-50 transition-colors"
                >
                  Sign out
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#E2E8F0] p-4 shadow-sm space-y-1">
              <div className="px-3 py-2 text-[11px] font-black uppercase tracking-wider text-[#64748B]">
                Account Menu
              </div>
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                    activeTab === item.id
                      ? 'bg-[#0A1F44] text-white shadow-sm'
                      : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0A1F44]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-base">{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        activeTab === item.id ? 'bg-[#FF6A00] text-white' : 'bg-red-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Quick Sourcing / Shipping CTA Box */}
            <div className="bg-gradient-to-br from-[#FFF7E8] to-[#FFF1D6] rounded-3xl border border-[#FFB800] p-5 space-y-3">
              <h4 className="text-xs font-black text-[#0A1F44] uppercase tracking-wider">
                Need Fast Procurement?
              </h4>
              <p className="text-[11px] text-[#475569]">
                Submit sourcing requests or book sea and air cargo shipments from China &amp; Dubai.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/sourcing"
                  className="w-full text-center py-2 px-3 rounded-xl bg-[#FF6A00] text-white text-xs font-bold hover:bg-[#E55A00] transition-colors"
                >
                  Request Sourcing →
                </Link>
                <Link
                  href="/shipping"
                  className="w-full text-center py-2 px-3 rounded-xl bg-white text-[#0A1F44] border border-[#0A1F44] text-xs font-bold hover:bg-slate-50 transition-colors"
                >
                  Book Shipping →
                </Link>
              </div>
            </div>
          </aside>

          {/* Mobile User Strip & Horizontal Tabs */}
          <div className="lg:hidden col-span-1 space-y-2">
            <div className="flex items-center justify-between bg-white rounded-2xl border border-[#E2E8F0] px-4 py-2.5 shadow-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 shrink-0 rounded-full bg-[#0A1F44] text-white flex items-center justify-center font-bold text-xs">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-xs text-[#0A1F44] truncate">{user.name}</div>
                  <div className="text-[10px] text-[#64748B] truncate">{user.email}</div>
                </div>
              </div>
              <button
                onClick={logout}
                className="shrink-0 text-xs font-semibold text-[#64748B] hover:text-red-600 px-2.5 py-1 rounded-lg hover:bg-red-50 transition-colors"
              >
                Sign out
              </button>
            </div>
            <div className="flex overflow-x-auto bg-white rounded-2xl border border-[#E2E8F0] p-1.5 gap-1 shadow-sm">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === item.id
                      ? 'bg-[#0A1F44] text-white shadow-sm'
                      : 'text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="w-2 h-2 rounded-full bg-[#FF6A00]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content Area */}
          <main className="col-span-1 lg:col-span-3">
            {activeTab === 'dashboard' && (
              <CustomerDashboardSection
                customer={user}
                onSelectTab={handleTabSelect}
                onSelectOrder={(id) => setSelectedOrderId(id)}
              />
            )}

            {activeTab === 'orders' && (
              <CustomerOrdersSection onSelectOrder={(id) => setSelectedOrderId(id)} />
            )}

            {activeTab === 'quotations' && (
              <CustomerQuotationsSection
                initialOrderId={selectedOrderId || undefined}
                onSelectOrder={(id) => setSelectedOrderId(id)}
              />
            )}

            {activeTab === 'messages' && (
              <CustomerMessagesSection initialOrderId={selectedOrderId || undefined} />
            )}

            {activeTab === 'payments' && (
              <CustomerPaymentsSection
                initialOrderId={selectedOrderId || undefined}
                onSelectOrder={(id) => setSelectedOrderId(id)}
              />
            )}

            {activeTab === 'track' && (
              <CustomerTrackShipmentSection onSelectOrder={(id) => setSelectedOrderId(id)} />
            )}

            {activeTab === 'notifications' && (
              <CustomerNotificationsSection
                onSelectTab={handleTabSelect}
                onSelectOrder={(id) => setSelectedOrderId(id)}
              />
            )}

            {activeTab === 'profile' && (
              <CustomerProfileSection customer={user} onLogout={logout} />
            )}
          </main>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrderId && (
        <CustomerOrderDetailModal
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onRefresh={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  )
}
