'use client'

import { useEffect, useState } from 'react'
import {
  CustomerOrderSummary,
  fetchCustomerMessages,
  fetchCustomerOrders,
  sendCustomerMessage,
} from '../../lib/customerApi'
import MessageStatusTicks from '../../components/MessageStatusTicks'

interface Props {
  initialOrderId?: string
}

export default function CustomerMessagesSection({ initialOrderId }: Props) {
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string>(initialOrderId || '')
  const [messages, setMessages] = useState<
    Array<{
      id: string
      senderType: 'customer' | 'staff' | 'system'
      senderName: string
      message: string
      attachments: string[]
      deliveredAt?: string | null
      readAt?: string | null
      createdAt: string
    }>
  >([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [newMsg, setNewMsg] = useState('')
  const [attachment, setAttachment] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (initialOrderId) {
      setSelectedOrderId(initialOrderId)
    }
  }, [initialOrderId])

  useEffect(() => {
    fetchCustomerOrders({})
      .then((data) => {
        setOrders(data.orders || [])
        if (!initialOrderId && !selectedOrderId && data.orders && data.orders.length > 0) {
          setSelectedOrderId(data.orders[0].id)
        }
      })
      .catch(() => {
        setOrders([])
      })
      .finally(() => {
        setLoadingOrders(false)
      })
  }, [])

  useEffect(() => {
    if (!selectedOrderId) return
    setLoadingMessages(true)
    fetchCustomerMessages(selectedOrderId)
      .then((data) => {
        setMessages(data.messages || [])
      })
      .catch(() => {
        setMessages([])
      })
      .finally(() => {
        setLoadingMessages(false)
      })
  }, [selectedOrderId])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedOrderId || !newMsg.trim()) return
    const text = newMsg.trim()
    const attachments = attachment.trim() ? [attachment.trim()] : undefined
    const tempId = `temp-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        senderType: 'customer',
        senderName: 'You',
        message: text,
        attachments: attachments || [],
        deliveredAt: null,
        readAt: null,
        createdAt: new Date().toISOString(),
      },
    ])
    setNewMsg('')
    setAttachment('')
    setSending(true)
    try {
      await sendCustomerMessage(selectedOrderId, text, attachments)
      const refreshed = await fetchCustomerMessages(selectedOrderId)
      setMessages(refreshed.messages || [])
    } catch (err: any) {
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId))
      setNewMsg(text)
      alert(err.message || 'Failed to send message.')
    } finally {
      setSending(false)
    }
  }

  const currentOrder = orders.find((o) => o.id === selectedOrderId)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-[#0A1F44]">Messages &amp; Support</h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Dedicated conversation threads with DubazaarMart staff per order, with attachments.
        </p>
      </div>

      {loadingOrders ? (
        <div className="py-20 text-center text-xs text-[#64748B] animate-pulse">
          Loading conversations...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-12 text-center text-xs text-[#64748B]">
          <p className="text-3xl mb-2">💬</p>
          You do not have any orders yet. Place an order to start a conversation with our staff.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Order Threads Selector */}
          <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-[22px] border border-[#eef2f8] p-4 shadow-[0_4px_18px_rgba(15,27,51,0.05)] flex flex-col h-[600px]">
            <h3 className="text-xs font-bold text-[#5b6b86] uppercase tracking-wider mb-3 px-2 border-b border-[#eef2f8] pb-3">
              Select Order Thread ({orders.length})
            </h3>
            <div className="space-y-2 flex-1 overflow-y-auto pr-1">
              {orders.map((o) => {
                const isSelected = selectedOrderId === o.id
                return (
                  <button
                    key={o.id}
                    onClick={() => setSelectedOrderId(o.id)}
                    className={`w-full text-left p-3.5 rounded-2xl transition border ${
                      isSelected
                        ? 'border-[#1565e0] bg-[#e6efff]/70 shadow-xs text-[#0f1b33]'
                        : 'border-[#eef2f8] bg-white hover:bg-[#f8faff] text-[#0f1b33]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0f1b33]">#{o.orderNumber}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#e6efff] text-[#1565e0]">
                        {o.orderType}
                      </span>
                    </div>
                    <div className="text-xs text-[#5b6b86] truncate mt-1.5">
                      {o.itemsSummary || `${o.itemsCount} item(s)`}
                    </div>
                    <div className="text-[10px] mt-1.5 text-[#1565e0] font-semibold">
                      Status: {o.statusLabel}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Chat Window */}
          <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-[22px] border border-[#eef2f8] shadow-[0_4px_18px_rgba(15,27,51,0.05)] flex flex-col h-[600px] overflow-hidden">
            {/* Thread Header */}
            <div className="px-5 py-4 bg-[#f4f7fc] border-b border-[#eef2f8] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#0f1b33]">
                  Conversation for Order #{currentOrder?.orderNumber || selectedOrderId.slice(0, 8).toUpperCase()}
                </h3>
                <p className="text-xs text-[#5b6b86] mt-0.5">
                  Direct line to DubazaarMart staff · Messages are logged and monitored
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#dcf7e8] text-[#15924d]">
                Live Support
              </span>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 p-5 overflow-y-auto space-y-3 bg-[#f8faff]">
              {loadingMessages ? (
                <div className="py-20 text-center text-xs text-[#5b6b86] animate-pulse">
                  Loading conversation...
                </div>
              ) : messages.length === 0 ? (
                <div className="py-16 text-center text-xs text-[#5b6b86]">
                  <p className="text-2xl mb-1">💬</p>
                  No messages yet for this order. Send a note below to talk with our team!
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.senderType === 'system') {
                    return (
                      <div key={msg.id} className="my-2 text-center">
                        <span className="inline-block rounded-full border border-[#dfe6f1] bg-white px-3.5 py-1 text-[11px] text-[#5b6b86]">
                          {msg.message}
                        </span>
                      </div>
                    )
                  }

                  const isCustomer = msg.senderType === 'customer'
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                    >
                      <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-[#5b6b86]">
                        <span>{isCustomer ? 'You' : msg.senderName}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold uppercase ${
                            isCustomer
                              ? 'bg-[#e6efff] text-[#1565e0]'
                              : 'bg-[#f4f7fc] text-[#0f2a5c] border border-[#dfe6f1]'
                          }`}
                        >
                          {isCustomer ? 'Client' : 'Staff'}
                        </span>
                      </div>

                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-2xs ${
                          isCustomer
                            ? 'rounded-br-xs bg-[#0f2a5c] text-white'
                            : 'rounded-bl-xs border border-[#eef2f8] bg-white text-[#0f1b33]'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.message}</p>
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div
                            className={`mt-2 space-y-1 pt-2 border-t ${
                              isCustomer ? 'border-white/20' : 'border-[#eef2f8]'
                            }`}
                          >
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
                        <div
                          className={`mt-1.5 flex items-center justify-end gap-1 text-[10px] ${
                            isCustomer ? 'text-white/70' : 'text-[#5b6b86]'
                          }`}
                        >
                          <span>
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isCustomer && (
                            <MessageStatusTicks
                              deliveredAt={msg.deliveredAt}
                              readAt={msg.readAt}
                              sending={msg.id.startsWith('temp-')}
                              variant="dark"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSend} className="p-4 bg-white border-t border-[#E2E8F0] space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMsg}
                  onChange={(e) => setNewMsg(e.target.value)}
                  placeholder="Type your message or inquiry..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs focus:border-[#FF6A00] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !newMsg.trim()}
                  className="px-5 py-2.5 rounded-xl bg-[#0A1F44] text-white text-xs font-bold hover:bg-[#1E3A8A] transition-colors disabled:opacity-50 shadow-sm"
                >
                  {sending ? 'Sending...' : 'Send'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#64748B]">Optional Attachment Link:</span>
                <input
                  type="url"
                  value={attachment}
                  onChange={(e) => setAttachment(e.target.value)}
                  placeholder="https://... image or document link"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[11px] focus:outline-none"
                />
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
