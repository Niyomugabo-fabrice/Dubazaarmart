'use client'

import { useEffect, useState } from 'react'
import {
  CustomerPaymentItem,
  fetchCustomerPayments,
  retryCustomerPayment,
} from '../../lib/customerApi'

interface Props {
  initialOrderId?: string
  onSelectOrder: (orderId: string) => void
}

export default function CustomerPaymentsSection({ initialOrderId, onSelectOrder }: Props) {
  const [payments, setPayments] = useState<CustomerPaymentItem[]>([])
  const [loading, setLoading] = useState(true)

  // Retry modal
  const [retryItem, setRetryItem] = useState<CustomerPaymentItem | null>(null)
  const [newMtnId, setNewMtnId] = useState('')
  const [retrying, setRetrying] = useState(false)

  // Receipt modal
  const [receiptItem, setReceiptItem] = useState<CustomerPaymentItem | null>(null)

  function loadPayments() {
    setLoading(true)
    fetchCustomerPayments()
      .then((data) => {
        setPayments(data)
      })
      .catch(() => {
        setPayments([])
      })
      .finally(() => {
        setLoading(false)
      })
  }

  useEffect(() => {
    loadPayments()
  }, [])

  useEffect(() => {
    if (initialOrderId && payments.length > 0) {
      const match = payments.find((p) => p.orderId === initialOrderId)
      if (match && match.paymentStatus === 'REJECTED') {
        setRetryItem(match)
      }
    }
  }, [initialOrderId, payments])

  async function handleRetrySubmit() {
    if (!retryItem || !newMtnId.trim()) {
      alert('Please enter your new MTN Mobile Money transaction ID.')
      return
    }
    setRetrying(true)
    try {
      await retryCustomerPayment(retryItem.orderId, newMtnId.trim())
      setRetryItem(null)
      setNewMtnId('')
      loadPayments()
    } catch (err: any) {
      alert(err.message || 'Failed to resubmit payment.')
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-[#0A1F44]">Payments &amp; Receipts</h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Review all MTN Mobile Money transactions, approvals, and downloadable official receipts.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-[#64748B] animate-pulse">
          Loading payment history...
        </div>
      ) : payments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-12 text-center text-xs text-[#64748B]">
          <p className="text-3xl mb-2">💳</p>
          No payment transactions found. When you pay for orders via MTN MoMo, they will be listed here.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-3.5 px-5 font-semibold">Order #</th>
                  <th className="py-3.5 px-4 font-semibold">Date</th>
                  <th className="py-3.5 px-4 font-semibold">MTN Tx ID</th>
                  <th className="py-3.5 px-4 font-semibold">Amount</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 px-5 font-bold text-[#0A1F44]">#{p.orderNumber}</td>
                    <td className="py-3.5 px-4 text-[#64748B]">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0A1F44]">
                      {p.mtnTransactionId}
                    </td>
                    <td className="py-3.5 px-4 font-black text-[#0A1F44]">
                      RWF {p.totalAmount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {p.paymentStatus === 'PAID' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          Approved
                        </span>
                      ) : p.paymentStatus === 'REJECTED' ? (
                        <div>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800">
                            Rejected
                          </span>
                          {p.paymentRejectionReason && (
                            <p className="text-[10px] text-red-600 mt-0.5 font-medium max-w-xs">
                              {p.paymentRejectionReason}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                          Waiting for approval
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      {p.paymentStatus === 'REJECTED' && (
                        <button
                          onClick={() => {
                            setRetryItem(p)
                            setNewMtnId('')
                          }}
                          className="px-3 py-1.5 rounded-xl font-bold text-xs bg-red-600 text-white hover:bg-red-700 transition-colors shadow-sm"
                        >
                          Try Again ↺
                        </button>
                      )}
                      {p.paymentStatus === 'PAID' && (
                        <button
                          onClick={() => setReceiptItem(p)}
                          className="px-3 py-1.5 rounded-xl font-bold text-xs bg-[#0A1F44] text-white hover:bg-[#1E3A8A] transition-colors shadow-sm"
                        >
                          View Receipt 🧾
                        </button>
                      )}
                      <button
                        onClick={() => onSelectOrder(p.orderId)}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#64748B] hover:text-[#0A1F44] hover:bg-slate-100 transition-colors"
                      >
                        Order →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Retry Modal */}
      {retryItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#0A1F44]">
              Retry Payment for Order #{retryItem.orderNumber}
            </h3>
            <p className="text-xs text-[#475569] mt-1">
              Your previous transaction ({retryItem.mtnTransactionId}) was rejected.
              {retryItem.paymentRejectionReason && (
                <span className="block mt-1 font-semibold text-red-600">
                  Reason: {retryItem.paymentRejectionReason}
                </span>
              )}
            </p>
            <div className="my-4 p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
              <span className="font-bold block">DubazaarMart MTN MoMo Merchant / Number:</span>
              <span className="font-black text-sm text-[#FF6A00]">078 888 8888</span> (Dubazaar Mart Ltd)
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#0A1F44]">New MTN Transaction ID</label>
              <input
                type="text"
                required
                value={newMtnId}
                onChange={(e) => setNewMtnId(e.target.value)}
                placeholder="e.g. 1928374655"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:border-[#FF6A00] focus:outline-none"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setRetryItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleRetrySubmit}
                disabled={retrying || !newMtnId.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#FF6A00] hover:bg-[#E55A00] disabled:opacity-50"
              >
                {retrying ? 'Submitting...' : 'Submit New ID'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-[#E2E8F0] relative">
            <button
              onClick={() => setReceiptItem(null)}
              className="absolute right-4 top-4 text-[#64748B] hover:text-[#0A1F44] text-xl font-bold"
            >
              ✕
            </button>

            {/* Receipt Document */}
            <div id="printable-receipt" className="space-y-5 print:p-0">
              <div className="text-center border-b border-[#E2E8F0] pb-4">
                <span className="text-xs font-black uppercase tracking-wider text-[#FF6A00]">
                  Official Payment Receipt
                </span>
                <h3 className="text-2xl font-black text-[#0A1F44] mt-1">DUBAZAAR MART LTD</h3>
                <p className="text-[11px] text-[#64748B]">
                  Kigali, Rwanda • support@dubazaarmart.rw • +250 788 888 888
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#64748B] block">Order Number:</span>
                  <span className="font-extrabold text-[#0A1F44]">#{receiptItem.orderNumber}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Receipt Date:</span>
                  <span className="font-semibold text-[#0A1F44]">
                    {new Date(receiptItem.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Payment Method:</span>
                  <span className="font-semibold text-[#0A1F44]">MTN Mobile Money</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">MTN Transaction ID:</span>
                  <span className="font-mono font-bold text-[#0A1F44]">
                    {receiptItem.mtnTransactionId}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2 text-xs">
                <div className="flex justify-between text-[#475569]">
                  <span>Order Type:</span>
                  <span className="font-semibold capitalize text-[#0A1F44]">{receiptItem.orderType}</span>
                </div>
                <div className="flex justify-between text-[#475569]">
                  <span>Verification Status:</span>
                  <span className="font-bold text-emerald-700">VERIFIED &amp; APPROVED</span>
                </div>
                {receiptItem.paymentApprovedAt && (
                  <div className="flex justify-between text-[#475569]">
                    <span>Approved At:</span>
                    <span className="text-[#0A1F44]">
                      {new Date(receiptItem.paymentApprovedAt).toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-[#E2E8F0] flex justify-between text-base font-black">
                  <span className="text-[#0A1F44]">Total Paid:</span>
                  <span className="text-[#FF6A00]">
                    RWF {receiptItem.totalAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="text-center pt-2">
                <div className="inline-block px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black uppercase tracking-wider">
                  ✓ PAID IN FULL
                </div>
                <p className="text-[10px] text-[#94A3B8] mt-2">
                  Thank you for doing business with DubazaarMart! Keep this receipt for your records.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex justify-end gap-2 print:hidden border-t border-[#E2E8F0] pt-4">
              <button
                onClick={() => setReceiptItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#0A1F44] hover:bg-[#1E3A8A]"
              >
                🖨️ Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
