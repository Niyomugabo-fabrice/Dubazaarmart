'use client'

import { useEffect, useState } from 'react'
import {
  CustomerQuotationItem,
  acceptCustomerQuotation,
  askCustomerQuotationChanges,
  declineCustomerQuotation,
  fetchCustomerQuotations,
} from '../../lib/customerApi'

interface Props {
  initialOrderId?: string
  onSelectOrder: (orderId: string) => void
}

export default function CustomerQuotationsSection({ initialOrderId, onSelectOrder }: Props) {
  const [quotations, setQuotations] = useState<CustomerQuotationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filterVersion, setFilterVersion] = useState<'all' | 'pending' | 'accepted'>('all')

  // Action Modals
  const [acceptItem, setAcceptItem] = useState<CustomerQuotationItem | null>(null)
  const [mtnTxId, setMtnTxId] = useState('')
  const [submittingPayment, setSubmittingPayment] = useState(false)

  const [changesItem, setChangesItem] = useState<CustomerQuotationItem | null>(null)
  const [feedback, setFeedback] = useState('')
  const [submittingChanges, setSubmittingChanges] = useState(false)

  const [declineItem, setDeclineItem] = useState<CustomerQuotationItem | null>(null)
  const [reason, setReason] = useState('')
  const [submittingDecline, setSubmittingDecline] = useState(false)

  function loadQuotations() {
    setLoading(true)
    fetchCustomerQuotations()
      .then((data) => {
        setQuotations(data)
      })
      .catch(() => {
        setQuotations([])
      })
      .finally(() => {
        setLoading(false)
      })
  }

  useEffect(() => {
    loadQuotations()
  }, [])

  // Auto-open accept modal if initialOrderId matches a pending quotation
  useEffect(() => {
    if (initialOrderId && quotations.length > 0) {
      const match = quotations.find((q) => q.orderId === initialOrderId && q.status === 'PENDING')
      if (match) {
        setAcceptItem(match)
        setMtnTxId(match.mtnTransactionId || '')
      }
    }
  }, [initialOrderId, quotations])

  async function handleAccept() {
    if (!acceptItem || !mtnTxId.trim()) {
      alert('Please enter your MTN Mobile Money transaction ID.')
      return
    }
    setSubmittingPayment(true)
    try {
      await acceptCustomerQuotation(acceptItem.orderId, mtnTxId.trim())
      setAcceptItem(null)
      setMtnTxId('')
      loadQuotations()
    } catch (err: any) {
      alert(err.message || 'Failed to accept quotation.')
    } finally {
      setSubmittingPayment(false)
    }
  }

  async function handleAskChanges() {
    if (!changesItem || !feedback.trim()) {
      alert('Please enter your feedback or change request.')
      return
    }
    setSubmittingChanges(true)
    try {
      await askCustomerQuotationChanges(changesItem.orderId, feedback.trim())
      setChangesItem(false as any)
      setFeedback('')
      loadQuotations()
    } catch (err: any) {
      alert(err.message || 'Failed to submit feedback.')
    } finally {
      setSubmittingChanges(false)
    }
  }

  async function handleDecline() {
    if (!declineItem) return
    setSubmittingDecline(true)
    try {
      await declineCustomerQuotation(declineItem.orderId, reason.trim() || undefined)
      setDeclineItem(null)
      setReason('')
      loadQuotations()
    } catch (err: any) {
      alert(err.message || 'Failed to decline quotation.')
    } finally {
      setSubmittingDecline(false)
    }
  }

  const filtered = quotations.filter((q) => {
    if (filterVersion === 'pending') return q.status === 'PENDING'
    if (filterVersion === 'accepted') return q.status === 'ACCEPTED'
    return true
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0A1F44]">Quotations</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Transparent price breakdowns with complete version history (v1, v2...)
          </p>
        </div>

        {/* Filter */}
        <div className="flex rounded-xl bg-white border border-[#E2E8F0] p-1 gap-1 text-xs">
          <button
            onClick={() => setFilterVersion('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              filterVersion === 'all'
                ? 'bg-[#0A1F44] text-white'
                : 'text-[#64748B] hover:text-[#0A1F44]'
            }`}
          >
            All Versions ({quotations.length})
          </button>
          <button
            onClick={() => setFilterVersion('pending')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              filterVersion === 'pending'
                ? 'bg-[#FF6A00] text-white'
                : 'text-[#64748B] hover:text-[#0A1F44]'
            }`}
          >
            Pending Action ({quotations.filter((q) => q.status === 'PENDING').length})
          </button>
          <button
            onClick={() => setFilterVersion('accepted')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              filterVersion === 'accepted'
                ? 'bg-emerald-600 text-white'
                : 'text-[#64748B] hover:text-[#0A1F44]'
            }`}
          >
            Accepted ({quotations.filter((q) => q.status === 'ACCEPTED').length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-[#64748B] animate-pulse">
          Loading quotations...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-12 text-center text-xs text-[#64748B]">
          <p className="text-3xl mb-2">📋</p>
          No quotations found for this filter. Sourcing and shipping quote requests will appear here once prepared by our staff.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((q) => (
            <div
              key={q.id}
              className={`rounded-3xl p-5 border bg-white shadow-sm transition-all flex flex-col justify-between ${
                q.status === 'PENDING'
                  ? 'border-[#FF6A00] ring-2 ring-[#FF6A00]/15'
                  : 'border-[#E2E8F0]'
              }`}
            >
              <div>
                {/* Header Row */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-[#0A1F44]">
                      Order #{q.orderNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-blue-100 text-blue-800">
                      v{q.version}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      q.status === 'PENDING'
                        ? 'bg-amber-100 text-amber-800 animate-pulse'
                        : q.status === 'ACCEPTED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : q.status === 'REJECTED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {q.status === 'PENDING' ? 'Waiting for your action' : q.status}
                  </span>
                </div>

                <div className="text-[11px] text-[#64748B] mb-3">
                  Issued: {new Date(q.createdAt).toLocaleString()} • Type: <span className="capitalize">{q.orderType}</span>
                </div>

                {/* Breakdown Card */}
                <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2 mb-3">
                  <div className="flex justify-between text-xs text-[#475569]">
                    <span>Product Cost:</span>
                    <span className="font-bold text-[#0A1F44]">
                      RWF {q.productCost.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-[#475569]">
                    <span>Sourcing Fee:</span>
                    <span className="font-bold text-[#0A1F44]">
                      RWF {q.sourcingFee.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-[#475569]">
                    <span>Shipping Cost:</span>
                    <span className="font-bold text-[#0A1F44]">
                      RWF {q.shippingCost.toLocaleString()}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0] flex justify-between text-sm font-black">
                    <span className="text-[#0A1F44]">Total Quotation:</span>
                    <span className="text-[#FF6A00]">RWF {q.totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                {q.notes && (
                  <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/60 text-xs text-amber-900 mb-3">
                    <span className="font-bold block text-[11px]">Staff Notes:</span>
                    {q.notes}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => onSelectOrder(q.orderId)}
                  className="text-xs font-bold text-[#0A1F44] hover:underline"
                >
                  View Full Order →
                </button>

                {q.status === 'PENDING' ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        setAcceptItem(q)
                        setMtnTxId(q.mtnTransactionId || '')
                      }}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-[#FF6A00] hover:bg-[#E55A00] transition-colors shadow-sm"
                    >
                      Accept &amp; Pay MTN
                    </button>
                    <button
                      onClick={() => setChangesItem(q)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#0A1F44] bg-white border border-[#0A1F44] hover:bg-[#0A1F44] hover:text-white transition-colors"
                    >
                      Ask Changes
                    </button>
                    <button
                      onClick={() => setDeclineItem(q)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                    >
                      Decline
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] text-[#64748B] italic">
                    Historical Version (Archived)
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Accept & Pay Modal */}
      {acceptItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#0A1F44]">
              Accept Quotation v{acceptItem.version}
            </h3>
            <p className="text-xs text-[#475569] mt-1">
              Order #{acceptItem.orderNumber} • Total Amount: RWF {acceptItem.totalAmount.toLocaleString()}
            </p>
            <div className="my-4 p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
              <span className="font-bold block">DubazaarMart MTN MoMo Merchant / Number:</span>
              <span className="font-black text-sm text-[#FF6A00]">078 888 8888</span> (Dubazaar Mart Ltd)
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#0A1F44]">MTN Transaction ID</label>
              <input
                type="text"
                required
                value={mtnTxId}
                onChange={(e) => setMtnTxId(e.target.value)}
                placeholder="e.g. 1928374655"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:border-[#FF6A00] focus:outline-none"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setAcceptItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleAccept}
                disabled={submittingPayment || !mtnTxId.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#FF6A00] hover:bg-[#E55A00] disabled:opacity-50"
              >
                {submittingPayment ? 'Submitting...' : 'Confirm & Pay'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ask Changes Modal */}
      {changesItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#0A1F44]">
              Request Changes on Quotation v{changesItem.version}
            </h3>
            <p className="text-xs text-[#475569] mt-1">
              Let our staff know what adjustments you need.
            </p>
            <textarea
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="e.g. Can we lower the quantity to 50 units or negotiate shipping?"
              className="w-full mt-3 p-3 rounded-xl border border-[#E2E8F0] text-xs focus:border-[#FF6A00] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setChangesItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleAskChanges}
                disabled={submittingChanges || !feedback.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#0A1F44] hover:bg-[#1E3A8A] disabled:opacity-50"
              >
                {submittingChanges ? 'Submitting...' : 'Send Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Decline Modal */}
      {declineItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-red-600">
              Decline Quotation v{declineItem.version}
            </h3>
            <p className="text-xs text-[#475569] mt-1">
              Are you sure you want to decline?
            </p>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for declining (optional)"
              className="w-full mt-3 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setDeclineItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleDecline}
                disabled={submittingDecline}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
              >
                {submittingDecline ? 'Declining...' : 'Decline'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
