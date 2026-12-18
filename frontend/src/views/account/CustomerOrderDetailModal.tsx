'use client'

import { useEffect, useState } from 'react'
import {
  CustomerOrderDetail,
  acceptCustomerQuotation,
  askCustomerQuotationChanges,
  declineCustomerQuotation,
  fetchCustomerOrderDetail,
  retryCustomerPayment,
  sendCustomerMessage,
} from '../../lib/customerApi'

interface Props {
  orderId: string
  onClose: () => void
  onRefresh?: () => void
}

export default function CustomerOrderDetailModal({
  orderId,
  onClose,
  onRefresh,
}: Props) {
  const [order, setOrder] = useState<CustomerOrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Message reply
  const [newMsg, setNewMsg] = useState('')
  const [msgAttachment, setMsgAttachment] = useState('')
  const [sendingMsg, setSendingMsg] = useState(false)

  // Quotation action modals
  const [acceptModalQuotationId, setAcceptModalQuotationId] = useState<string | null>(null)
  const [mtnTxId, setMtnTxId] = useState('')
  const [accepting, setAccepting] = useState(false)

  const [changesModal, setChangesModal] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)

  const [declineModal, setDeclineModal] = useState(false)
  const [declineReason, setDeclineReason] = useState('')
  const [declining, setDeclining] = useState(false)

  // Retry payment modal
  const [retryModal, setRetryModal] = useState(false)
  const [retryMtnId, setRetryMtnId] = useState('')
  const [retrying, setRetrying] = useState(false)

  function loadOrder() {
    setLoading(true)
    fetchCustomerOrderDetail(orderId)
      .then((data) => {
        setOrder(data)
        setError(null)
      })
      .catch((err) => {
        setError(err.message || 'Failed to load order details.')
      })
      .finally(() => {
        setLoading(false)
      })
  }

  useEffect(() => {
    loadOrder()
  }, [orderId])

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!newMsg.trim()) return
    setSendingMsg(true)
    try {
      await sendCustomerMessage(
        orderId,
        newMsg.trim(),
        msgAttachment.trim() ? [msgAttachment.trim()] : [],
      )
      setNewMsg('')
      setMsgAttachment('')
      loadOrder()
    } catch (err: any) {
      alert(err.message || 'Failed to send message.')
    } finally {
      setSendingMsg(false)
    }
  }

  async function handleAcceptQuotation() {
    if (!mtnTxId.trim()) {
      alert('Please enter your MTN Mobile Money transaction ID.')
      return
    }
    setAccepting(true)
    try {
      await acceptCustomerQuotation(orderId, mtnTxId.trim())
      setAcceptModalQuotationId(null)
      setMtnTxId('')
      loadOrder()
      onRefresh?.()
    } catch (err: any) {
      alert(err.message || 'Failed to accept quotation.')
    } finally {
      setAccepting(false)
    }
  }

  async function handleAskChanges() {
    if (!feedback.trim()) {
      alert('Please enter your feedback or change request.')
      return
    }
    setSubmittingFeedback(true)
    try {
      await askCustomerQuotationChanges(orderId, feedback.trim())
      setChangesModal(false)
      setFeedback('')
      loadOrder()
      onRefresh?.()
    } catch (err: any) {
      alert(err.message || 'Failed to submit feedback.')
    } finally {
      setSubmittingFeedback(false)
    }
  }

  async function handleDeclineQuotation() {
    setDeclining(true)
    try {
      await declineCustomerQuotation(orderId, declineReason.trim() || undefined)
      setDeclineModal(false)
      setDeclineReason('')
      loadOrder()
      onRefresh?.()
    } catch (err: any) {
      alert(err.message || 'Failed to decline quotation.')
    } finally {
      setDeclining(false)
    }
  }

  async function handleRetryPayment() {
    if (!retryMtnId.trim()) {
      alert('Please enter your new MTN Mobile Money transaction ID.')
      return
    }
    setRetrying(true)
    try {
      await retryCustomerPayment(orderId, retryMtnId.trim())
      setRetryModal(false)
      setRetryMtnId('')
      loadOrder()
      onRefresh?.()
    } catch (err: any) {
      alert(err.message || 'Failed to retry payment.')
    } finally {
      setRetrying(false)
    }
  }

  // Status timeline steps
  const timelineSteps = [
    { key: 'RECEIVED', label: 'Received', done: true },
    {
      key: 'UNDER_NEGOTIATION',
      label: 'Negotiation',
      done: ['UNDER_NEGOTIATION', 'QUOTATION_SENT', 'WAITING_APPROVAL', 'PENDING', 'DELIVERED'].includes(
        order?.status || '',
      ),
    },
    {
      key: 'QUOTATION_SENT',
      label: 'Quotation',
      done: ['QUOTATION_SENT', 'WAITING_APPROVAL', 'PENDING', 'DELIVERED'].includes(
        order?.status || '',
      ),
    },
    {
      key: 'WAITING_APPROVAL',
      label: 'Payment Review',
      done: ['WAITING_APPROVAL', 'PENDING', 'DELIVERED'].includes(order?.status || ''),
    },
    {
      key: 'PENDING',
      label: 'Being Processed',
      done: ['PENDING', 'DELIVERED'].includes(order?.status || ''),
    },
    {
      key: 'DELIVERED',
      label: 'Delivered',
      done: order?.status === 'DELIVERED',
    },
  ]

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-[#E2E8F0]">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-[#0A1F44] to-[#1E3A8A] text-white flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[#FF6A00] text-white uppercase tracking-wider">
                {order?.orderType || 'Order'}
              </span>
              <h2 className="text-xl sm:text-2xl font-black">
                Order #{order?.orderNumber || orderId.slice(0, 8).toUpperCase()}
              </h2>
            </div>
            <p className="text-xs text-blue-100 mt-1">
              Placed on {order ? new Date(order.createdAt).toLocaleString() : '...'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold text-lg transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {loading ? (
            <div className="py-20 text-center text-sm text-[#64748B] animate-pulse">
              Loading order details...
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 text-red-600 text-xs font-semibold">
              ⚠️ {error}
            </div>
          ) : order ? (
            <>
              {/* Status Timeline */}
              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold text-[#0A1F44]">Order Status Journey</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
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
                    Current: {order.statusLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
                  {timelineSteps.map((step, idx) => (
                    <div
                      key={step.key}
                      className={`p-2.5 rounded-xl border flex flex-col items-center justify-center transition-colors ${
                        step.done
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                          : 'bg-white border-[#E2E8F0] text-[#94A3B8]'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] mb-1 font-black ${
                          step.done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {step.done ? '✓' : idx + 1}
                      </div>
                      <span className="text-[11px] leading-tight">{step.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Freight Batch & Tracking Info (if assigned) */}
              {order.batch && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">
                        {order.batch.freightType === 'Air' ? '✈️' : '🚢'}
                      </span>
                      <h4 className="text-sm font-bold text-[#0A1F44]">
                        Freight Batch: {order.batch.batchId} ({order.batch.freightType} Freight)
                      </h4>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-600 text-white">
                      Status: {order.batch.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#334155]">
                    <div className="bg-white p-3 rounded-xl border border-blue-100">
                      <span className="text-[#64748B] block text-[11px]">Estimated Arrival</span>
                      <span className="font-bold text-[#0A1F44]">
                        {order.batch.estimatedArrivalAt
                          ? new Date(order.batch.estimatedArrivalAt).toLocaleDateString()
                          : 'Pending confirmation'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-blue-100">
                      <span className="text-[#64748B] block text-[11px]">Batch Cut-off</span>
                      <span className="font-bold text-[#0A1F44]">
                        {order.batch.closedAt
                          ? new Date(order.batch.closedAt).toLocaleDateString()
                          : 'Batch still open for new orders'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-blue-100">
                      <span className="text-[#64748B] block text-[11px]">Batch Opened</span>
                      <span className="font-bold text-[#0A1F44]">
                        {new Date(order.batch.openedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Order Items Table */}
              <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden">
                <div className="bg-[#F8FAFC] px-4 py-3 border-b border-[#E2E8F0] font-bold text-xs text-[#0A1F44]">
                  Order Items ({order.items.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#F1F5F9] text-[#64748B]">
                        <th className="py-2.5 px-4 font-semibold">Product Name</th>
                        <th className="py-2.5 px-4 font-semibold text-center">Qty</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Unit Price</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {order.items.map((item) => (
                        <tr key={item.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 font-semibold text-[#0A1F44]">
                            {item.productName}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-[#475569]">
                            {item.quantity}
                          </td>
                          <td className="py-3 px-4 text-right text-[#475569]">
                            RWF {item.unitPrice.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-[#0A1F44]">
                            RWF {item.totalPrice.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-[#F8FAFC] font-bold">
                      {order.deliveryFee > 0 && (
                        <tr>
                          <td colSpan={3} className="py-2 px-4 text-right text-[#64748B]">
                            Delivery Fee:
                          </td>
                          <td className="py-2 px-4 text-right text-[#0A1F44]">
                            RWF {order.deliveryFee.toLocaleString()}
                          </td>
                        </tr>
                      )}
                      <tr className="border-t border-[#E2E8F0] text-sm">
                        <td colSpan={3} className="py-3 px-4 text-right text-[#0A1F44]">
                          Grand Total:
                        </td>
                        <td className="py-3 px-4 text-right text-[#FF6A00] font-black">
                          RWF {order.totalAmount.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Payment Details Card */}
              <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0A1F44]">
                    Payment Details
                  </h4>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      order.paymentStatus === 'PAID'
                        ? 'bg-emerald-100 text-emerald-800'
                        : order.paymentStatus === 'REJECTED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    Payment Status: {order.paymentStatus}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[#64748B] block">MTN MoMo Transaction ID:</span>
                    <span className="font-bold text-[#0A1F44] text-sm">
                      {order.mtnTransactionId || 'Not submitted yet'}
                    </span>
                  </div>
                  {order.paymentApprovedAt && (
                    <div>
                      <span className="text-[#64748B] block">Approved On:</span>
                      <span className="font-semibold text-emerald-700">
                        {new Date(order.paymentApprovedAt).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {order.paymentRejectionReason && (
                    <div className="sm:col-span-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700">
                      <span className="font-bold block">Rejection Reason:</span>
                      {order.paymentRejectionReason}
                      <button
                        onClick={() => setRetryModal(true)}
                        className="mt-2 block px-4 py-1.5 rounded-lg bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition-colors"
                      >
                        Try Again (Submit New MTN ID) →
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Quotations Section */}
              {order.quotations.length > 0 && (
                <div className="p-5 rounded-2xl bg-[#FFF7E8] border border-[#FFB800] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-[#0A1F44]">
                        Quotations ({order.quotations.length} Version
                        {order.quotations.length > 1 ? 's' : ''})
                      </h4>
                      <p className="text-xs text-[#475569]">
                        Cost breakdown provided by DubazaarMart staff
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {order.quotations.map((quo) => (
                      <div
                        key={quo.id}
                        className={`p-4 rounded-xl border bg-white shadow-sm ${
                          quo.status === 'PENDING'
                            ? 'border-[#FF6A00] ring-2 ring-[#FF6A00]/20'
                            : 'border-[#E2E8F0]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-extrabold text-xs text-[#0A1F44]">
                            Quotation Version v{quo.version}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              quo.status === 'PENDING'
                                ? 'bg-amber-100 text-amber-800'
                                : quo.status === 'ACCEPTED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : quo.status === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {quo.status}
                          </span>
                        </div>

                        {/* Breakdown */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs py-2 border-y border-[#F1F5F9]">
                          <div>
                            <span className="text-[#64748B] block text-[10px]">Product Cost</span>
                            <span className="font-bold text-[#0A1F44]">
                              RWF {quo.productCost.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#64748B] block text-[10px]">Sourcing Fee</span>
                            <span className="font-bold text-[#0A1F44]">
                              RWF {quo.sourcingFee.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#64748B] block text-[10px]">Shipping Cost</span>
                            <span className="font-bold text-[#0A1F44]">
                              RWF {quo.shippingCost.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#64748B] block text-[10px]">Total Amount</span>
                            <span className="font-black text-[#FF6A00] text-sm">
                              RWF {quo.totalAmount.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {quo.notes && (
                          <div className="mt-2 text-xs text-[#475569] italic">
                            Notes: &ldquo;{quo.notes}&rdquo;
                          </div>
                        )}

                        {/* Action buttons if Pending */}
                        {quo.status === 'PENDING' && (
                          <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-[#F1F5F9]">
                            <button
                              onClick={() => {
                                setAcceptModalQuotationId(quo.id)
                                setMtnTxId(order.mtnTransactionId || '')
                              }}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF6A00] hover:bg-[#E55A00] transition-colors shadow-sm"
                            >
                              Accept and Pay with MTN →
                            </button>
                            <button
                              onClick={() => setChangesModal(true)}
                              className="px-3 py-2 rounded-xl text-xs font-bold text-[#0A1F44] bg-white border border-[#0A1F44] hover:bg-[#0A1F44] hover:text-white transition-colors"
                            >
                              Ask for Changes
                            </button>
                            <button
                              onClick={() => setDeclineModal(true)}
                              className="px-3 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Order Messages / Negotiation Thread */}
              <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[#0A1F44]">Order Messages &amp; Support</h4>
                    <p className="text-xs text-[#64748B]">
                      Direct conversation with DubazaarMart staff
                    </p>
                  </div>
                  <span className="text-xs text-[#64748B]">
                    {order.messages.length} message{order.messages.length === 1 ? '' : 's'}
                  </span>
                </div>

                {/* Message List */}
                <div className="max-h-60 overflow-y-auto space-y-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  {order.messages.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#94A3B8]">
                      No messages on this order yet. Send a message below to reach out to our staff.
                    </div>
                  ) : (
                    order.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          msg.senderType === 'customer' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl p-3 text-xs ${
                            msg.senderType === 'customer'
                              ? 'bg-[#FF6A00] text-white rounded-br-none shadow-sm'
                              : 'bg-white text-[#0A1F44] border border-[#E2E8F0] rounded-bl-none shadow-sm'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-1 font-bold text-[10px] opacity-80">
                            <span>{msg.senderName}</span>
                            <span>•</span>
                            <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="whitespace-pre-wrap">{msg.message}</p>
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {msg.attachments.map((att, i) => (
                                <a
                                  key={i}
                                  href={att}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block text-[11px] underline opacity-90 truncate"
                                >
                                  📎 Attachment {i + 1}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Message Input */}
                <form onSubmit={handleSendMessage} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMsg}
                      onChange={(e) => setNewMsg(e.target.value)}
                      placeholder="Type a message or question for our team..."
                      className="flex-1 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs focus:border-[#FF6A00] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !newMsg.trim()}
                      className="px-5 py-2.5 rounded-xl bg-[#0A1F44] text-white text-xs font-bold hover:bg-[#1E3A8A] transition-colors disabled:opacity-50"
                    >
                      {sendingMsg ? 'Sending...' : 'Send'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#64748B]">Optional Attachment Link:</span>
                    <input
                      type="url"
                      value={msgAttachment}
                      onChange={(e) => setMsgAttachment(e.target.value)}
                      placeholder="https://... photo or document link"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[11px] focus:outline-none"
                    />
                  </div>
                </form>
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-xl text-xs font-bold text-[#0A1F44] bg-white border border-[#E2E8F0] hover:bg-slate-100 transition-colors"
          >
            Close
          </button>
        </div>
      </div>

      {/* Accept & Pay MTN Modal */}
      {acceptModalQuotationId && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#0A1F44]">Accept Quotation &amp; Submit MTN Payment</h3>
            <p className="text-xs text-[#475569] mt-1">
              Please send payment via MTN Mobile Money to DubazaarMart and enter your transaction ID below.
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
                onClick={() => setAcceptModalQuotationId(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleAcceptQuotation}
                disabled={accepting || !mtnTxId.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#FF6A00] hover:bg-[#E55A00] disabled:opacity-50"
              >
                {accepting ? 'Submitting...' : 'Confirm & Submit Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ask for Changes Modal */}
      {changesModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#0A1F44]">Request Quotation Changes</h3>
            <p className="text-xs text-[#475569] mt-1">
              Explain what you would like adjusted (quantity, alternative product, shipping speed, etc.).
            </p>
            <textarea
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="e.g. Can we source a higher grade or reduce the shipping volume?"
              className="w-full mt-3 p-3 rounded-xl border border-[#E2E8F0] text-xs focus:border-[#FF6A00] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setChangesModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleAskChanges}
                disabled={submittingFeedback || !feedback.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#0A1F44] hover:bg-[#1E3A8A] disabled:opacity-50"
              >
                {submittingFeedback ? 'Submitting...' : 'Send Request to Staff'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Decline Quotation Modal */}
      {declineModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-red-600">Decline Quotation</h3>
            <p className="text-xs text-[#475569] mt-1">
              Are you sure you want to decline this quotation? You can specify a reason below.
            </p>
            <input
              type="text"
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="e.g. Price exceeds budget / no longer required"
              className="w-full mt-3 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setDeclineModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleDeclineQuotation}
                disabled={declining}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
              >
                {declining ? 'Declining...' : 'Decline Quotation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Retry Payment Modal */}
      {retryModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#0A1F44]">Retry MTN Payment Approval</h3>
            <p className="text-xs text-[#475569] mt-1">
              Submit a new MTN Mobile Money transaction ID for our finance staff to verify.
            </p>
            <input
              type="text"
              required
              value={retryMtnId}
              onChange={(e) => setRetryMtnId(e.target.value)}
              placeholder="e.g. 1928374655"
              className="w-full mt-3 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:border-[#FF6A00] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setRetryModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleRetryPayment}
                disabled={retrying || !retryMtnId.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#FF6A00] hover:bg-[#E55A00] disabled:opacity-50"
              >
                {retrying ? 'Submitting...' : 'Submit New Transaction ID'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
