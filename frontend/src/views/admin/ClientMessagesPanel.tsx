"use client"

import { useEffect, useRef, useState } from "react"
import {
  fetchAdminMessageThreads,
  fetchOrderThread,
  sendOrderMessage,
  type AdminMessageThread,
  type AdminOrder,
  type OrderMessage,
} from "../../lib/dashboardApi"
import { useToast } from "../../components/ui/Toast"
import MessageStatusTicks from "../../components/MessageStatusTicks"

interface ClientMessagesPanelProps {
  selectedBranchId?: string
  refreshToken?: number
  initialOrderId?: string | null
  canSendMessages?: boolean
  onMessagesChanged?: () => void
}

function formatTimeAgoOrDate(iso?: string | null) {
  if (!iso) return ""
  const date = new Date(iso)
  const diffMs = Date.now() - date.getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return new Intl.DateTimeFormat("en-RW", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

function formatPrice(n: number) {
  return `RWF ${Number(n || 0).toLocaleString()}`
}

export default function ClientMessagesPanel({
  selectedBranchId = "ALL",
  refreshToken = 0,
  initialOrderId = null,
  canSendMessages = true,
  onMessagesChanged,
}: ClientMessagesPanelProps) {
  const toast = useToast()
  const [threads, setThreads] = useState<AdminMessageThread[]>([])
  const [awaitingReplyCount, setAwaitingReplyCount] = useState(0)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<"ALL" | "awaiting_reply" | "with_messages">("ALL")
  const [loadingThreads, setLoadingThreads] = useState(true)
  const [threadsError, setThreadsError] = useState<string | null>(null)

  const [selectedOrderId, setSelectedOrderId] = useState<string>(initialOrderId || "")
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null)
  const [messages, setMessages] = useState<OrderMessage[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)

  const [newMessage, setNewMessage] = useState("")
  const [attachmentUrl, setAttachmentUrl] = useState("")
  const [showAttachmentInput, setShowAttachmentInput] = useState(false)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const appliedInitialOrderRef = useRef<string | null>(null)

  useEffect(() => {
    if (initialOrderId && appliedInitialOrderRef.current !== initialOrderId) {
      appliedInitialOrderRef.current = initialOrderId
      setSearch("")
      setFilter("ALL")
      setSelectedOrderId(initialOrderId)
    } else if (!initialOrderId) {
      appliedInitialOrderRef.current = null
    }
  }, [initialOrderId])

  useEffect(() => {
    let isMounted = true
    setLoadingThreads(true)
    setThreadsError(null)
    const timer = setTimeout(() => {
      fetchAdminMessageThreads({
        search: search.trim(),
        filter,
        branchId: selectedBranchId,
      })
        .then((res) => {
          if (!isMounted) return
          setThreads(res.threads)
          setAwaitingReplyCount(res.awaitingReplyCount)
          setSelectedOrderId((current) => {
            if (current && (current === initialOrderId || res.threads.some((t) => t.orderId === current))) {
              return current
            }
            if (initialOrderId) return initialOrderId
            return res.threads[0]?.orderId || ""
          })
        })
        .catch((err) => {
          if (isMounted) {
            setThreadsError(err instanceof Error ? err.message : "Failed to load conversations.")
          }
        })
        .finally(() => {
          if (isMounted) setLoadingThreads(false)
        })
    }, 180)

    return () => {
      isMounted = false
      clearTimeout(timer)
    }
  }, [search, filter, selectedBranchId, refreshToken, initialOrderId])

  useEffect(() => {
    if (!selectedOrderId) {
      setMessages([])
      setSelectedOrder(null)
      return
    }
    let isMounted = true
    setLoadingMessages(true)
    fetchOrderThread(selectedOrderId, true)
      .then((res) => {
        if (!isMounted) return
        setSelectedOrder(res.order)
        setMessages(res.messages || [])
      })
      .catch((err) => {
        if (isMounted) {
          toast.error(err instanceof Error ? err.message : "Failed to load conversation messages.")
        }
      })
      .finally(() => {
        if (isMounted) setLoadingMessages(false)
      })
    return () => {
      isMounted = false
    }
  }, [selectedOrderId, refreshToken])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length, selectedOrderId])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedOrderId || !newMessage.trim() || sending) return
    const text = newMessage.trim()
    const attachments = attachmentUrl.trim() ? [attachmentUrl.trim()] : undefined
    const tempId = `temp-${Date.now()}`
    const optimisticMsg: OrderMessage = {
      id: tempId,
      orderId: selectedOrderId,
      senderType: "staff",
      senderName: "You",
      message: text,
      attachments: attachments || [],
      deliveredAt: null,
      readAt: null,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimisticMsg])
    setNewMessage("")
    setAttachmentUrl("")
    setShowAttachmentInput(false)
    try {
      setSending(true)
      const res = await sendOrderMessage(selectedOrderId, text, undefined, "staff", attachments)
      setMessages((prev) => prev.map((msg) => (msg.id === tempId ? res.message : msg)))
      setThreads((prev) =>
        prev.map((t) =>
          t.orderId === selectedOrderId
            ? {
                ...t,
                messageCount: t.messageCount + 1,
                lastMessage: text,
                lastSenderType: "staff",
                lastSenderName: res.message.senderName,
                lastMessageAt: res.message.createdAt,
                lastMessageDeliveredAt: res.message.deliveredAt || res.message.createdAt,
                lastMessageReadAt: res.message.readAt || null,
                awaitingReply: false,
              }
            : t,
        ),
      )
      onMessagesChanged?.()
    } catch (err) {
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId))
      setNewMessage(text)
      toast.error(err instanceof Error ? err.message : "Failed to send message.", "Message Failed")
    } finally {
      setSending(false)
    }
  }

  const matchedThread = threads.find((t) => t.orderId === selectedOrderId)
  const activeThread: AdminMessageThread | undefined =
    matchedThread ??
    (selectedOrder && selectedOrder.id === selectedOrderId
      ? {
          orderId: selectedOrder.id,
          orderNumber: selectedOrder.id.slice(0, 8).toUpperCase(),
          customerName: selectedOrder.customerName,
          phone: selectedOrder.phone || "",
          email: selectedOrder.email || "",
          orderType: selectedOrder.orderType || "shopping",
          status: selectedOrder.status,
          paymentStatus: selectedOrder.paymentStatus,
          total: selectedOrder.total,
          branchId: selectedOrder.branchId ?? null,
          branchName: selectedOrder.branchName ?? null,
          itemsSummary:
            (selectedOrder.items ?? [])
              .map((item) => `${item.productName}${item.quantity > 1 ? ` ×${item.quantity}` : ""}`)
              .join(", ") || "Custom order",
          messageCount: messages.length,
          lastMessage: messages[messages.length - 1]?.message ?? null,
          lastSenderType: messages[messages.length - 1]?.senderType ?? null,
          lastSenderName: messages[messages.length - 1]?.senderName ?? null,
          lastMessageAt: messages[messages.length - 1]?.createdAt ?? null,
          lastMessageDeliveredAt: messages[messages.length - 1]?.deliveredAt ?? null,
          lastMessageReadAt: messages[messages.length - 1]?.readAt ?? null,
          awaitingReply: messages[messages.length - 1]?.senderType === "customer",
          createdAt: selectedOrder.createdAt,
        }
      : undefined)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">
            CLIENT COMMUNICATION
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">
            Client Messages
          </h1>
          <p className="mt-1 text-[13px] text-[#5b6b86]">
            Send and receive real-time messages with customers across all retail, wholesale, sourcing, and shipping orders.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {awaitingReplyCount > 0 && (
            <span className="rounded-full border border-[#ff8a00]/30 bg-[#fff1e0] px-3.5 py-1.5 text-xs font-bold text-[#c26100]">
              {awaitingReplyCount} awaiting staff reply
            </span>
          )}
          <button
            type="button"
            onClick={() => onMessagesChanged?.()}
            className="admin-btn-secondary px-4 py-2 text-xs font-semibold"
          >
            Refresh Inbox
          </button>
        </div>
      </div>

      {threadsError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#e02424]/25 bg-[#fde4e4] p-4 text-sm text-[#e02424]"
        >
          {threadsError}
        </div>
      )}

      {/* Two-pane Inbox */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Conversations List */}
        <div className="admin-panel flex h-[640px] flex-col overflow-hidden p-4 lg:col-span-5 xl:col-span-4">
          <div className="space-y-3 border-b border-[#eef2f8] pb-3.5">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client name, phone, email…"
              aria-label="Search client conversations"
              className="admin-input w-full px-3.5 text-xs"
            />
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "ALL", label: "All Clients" },
                  { id: "awaiting_reply", label: `Needs Reply (${awaitingReplyCount})` },
                  { id: "with_messages", label: "Active Chats" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    filter === tab.id
                      ? "bg-[#0f2a5c] text-white"
                      : "border border-[#dfe6f1] bg-[#f4f7fc] text-[#5b6b86] hover:text-[#0f1b33]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
            {loadingThreads && threads.length === 0 ? (
              <div className="py-16 text-center text-xs text-[#5b6b86]">
                Loading conversations…
              </div>
            ) : threads.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#dfe6f1] bg-[#f4f7fc] p-8 text-center">
                <div className="text-sm font-semibold text-[#0f1b33]">No conversations found</div>
                <p className="mt-1 text-xs text-[#5b6b86]">
                  Customer orders and incoming messages will appear here.
                </p>
              </div>
            ) : (
              threads.map((thread) => {
                const isSelected = thread.orderId === selectedOrderId
                return (
                  <button
                    key={thread.orderId}
                    type="button"
                    onClick={() => setSelectedOrderId(thread.orderId)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-[#1565e0] bg-[#e6efff]/70 shadow-xs"
                        : thread.awaitingReply
                          ? "border-[#ff8a00]/40 bg-[#fff9f0] hover:bg-[#fff3e0]"
                          : "border-[#eef2f8] bg-white hover:bg-[#f8faff]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-[#0f1b33]">
                            {thread.customerName}
                          </span>
                          {thread.awaitingReply && (
                            <span className="shrink-0 rounded-full bg-[#ff8a00] px-2 py-0.5 text-[10px] font-bold text-white">
                              New
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#5b6b86]">
                          <span className="uppercase font-semibold text-[#1565e0]">
                            {thread.orderType}
                          </span>
                          <span>·</span>
                          <span className="truncate">{thread.phone || thread.email}</span>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] font-medium text-[#5b6b86]">
                        {formatTimeAgoOrDate(thread.lastMessageAt || thread.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs text-[#5b6b86]">
                      {thread.lastMessage ? (
                        <>
                          {thread.lastSenderType === "staff" && (
                            <span className="mr-1 inline-flex align-middle">
                              <MessageStatusTicks
                                deliveredAt={thread.lastMessageDeliveredAt}
                                readAt={thread.lastMessageReadAt}
                                variant="light"
                              />
                            </span>
                          )}
                          <span className="font-semibold text-[#0f1b33]">
                            {thread.lastSenderType === "staff"
                              ? "You: "
                              : thread.lastSenderType === "customer"
                                ? `${thread.customerName}: `
                                : ""}
                          </span>
                          {thread.lastMessage}
                        </>
                      ) : (
                        <span className="italic">
                          {thread.itemsSummary} · Click to message client
                        </span>
                      )}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#5b6b86]">
                      <span>{thread.branchName || "Head Office"}</span>
                      <span className="font-semibold text-[#0f1b33]">
                        {thread.messageCount} {thread.messageCount === 1 ? "msg" : "msgs"}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Active Conversation Thread */}
        <div className="admin-panel flex h-[640px] flex-col overflow-hidden lg:col-span-7 xl:col-span-8">
          {!selectedOrderId || !activeThread ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="mb-2 text-3xl text-[#1565e0]">💬</div>
              <div className="text-base font-bold text-[#0f1b33]">
                Select a client conversation
              </div>
              <p className="mt-1 max-w-sm text-xs text-[#5b6b86]">
                Choose any client on the left to view incoming messages and send direct updates to their account.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef2f8] bg-[#f4f7fc] px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[#0f1b33]">
                      {activeThread.customerName}
                    </h2>
                    <span className="rounded-full border border-[#1565e0]/20 bg-[#e6efff] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1565e0]">
                      {activeThread.orderType}
                    </span>
                    <span className="rounded-full border border-[#dfe6f1] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#0f1b33]">
                      {activeThread.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#5b6b86]">
                    <span>Order #{activeThread.orderNumber}</span>
                    {activeThread.phone && <span>Tel: {activeThread.phone}</span>}
                    {activeThread.email && <span>Email: {activeThread.email}</span>}
                    <span className="font-semibold text-[#0f1b33]">
                      {formatPrice(selectedOrder?.total ?? activeThread.total)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {activeThread.phone && (
                    <a
                      href={`https://wa.me/${activeThread.phone.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-[#15924d]/20 bg-[#dcf7e8] px-3 py-1.5 text-xs font-semibold text-[#15924d] transition hover:bg-[#c8f0da]"
                    >
                      WhatsApp
                    </a>
                  )}
                  {activeThread.phone && (
                    <a
                      href={`tel:${activeThread.phone}`}
                      className="rounded-full border border-[#1565e0]/20 bg-[#e6efff] px-3 py-1.5 text-xs font-semibold text-[#1565e0] transition hover:bg-[#d7e6ff]"
                    >
                      Call
                    </a>
                  )}
                </div>
              </div>

              {/* Order Summary Strip */}
              <div className="border-b border-[#eef2f8] bg-white px-5 py-2.5 text-xs text-[#5b6b86]">
                <span className="font-semibold text-[#0f1b33]">Items / Cargo:</span>{" "}
                {activeThread.itemsSummary}
              </div>

              {/* Messages Feed */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#f8faff] p-5">
                {loadingMessages && messages.length === 0 ? (
                  <div className="py-16 text-center text-xs text-[#5b6b86]">
                    Loading conversation messages…
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-16 text-center text-xs text-[#5b6b86]">
                    No messages yet with {activeThread.customerName}. Send the first message below.
                  </div>
                ) : (
                  messages.map((m) => {
                    if (m.senderType === "system") {
                      return (
                        <div key={m.id} className="my-2 text-center">
                          <span className="inline-block rounded-full border border-[#dfe6f1] bg-white px-3.5 py-1 text-[11px] text-[#5b6b86]">
                            {m.message}
                          </span>
                        </div>
                      )
                    }

                    const isStaff = m.senderType === "staff"
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isStaff ? "items-end" : "items-start"}`}
                      >
                        <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-[#5b6b86]">
                          <span>{m.senderName}</span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold uppercase ${
                              isStaff
                                ? "bg-[#e6efff] text-[#1565e0]"
                                : "bg-[#fff1e0] text-[#c26100]"
                            }`}
                          >
                            {isStaff ? "Staff" : "Client"}
                          </span>
                          <span>·</span>
                          <span>{formatTimeAgoOrDate(m.createdAt)}</span>
                        </div>

                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-2xs ${
                            isStaff
                              ? "rounded-br-xs bg-[#0f2a5c] text-white"
                              : "rounded-bl-xs border border-[#eef2f8] bg-white text-[#0f1b33]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.message}</p>
                          {m.attachments && m.attachments.length > 0 && (
                            <div
                              className={`mt-2 space-y-1 border-t pt-2 ${
                                isStaff ? "border-white/20" : "border-[#eef2f8]"
                              }`}
                            >
                              {m.attachments.map((att, idx) => (
                                <a
                                  key={idx}
                                  href={att}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block truncate text-[11px] underline opacity-90 hover:opacity-100"
                                >
                                  Attachment {idx + 1}: {att}
                                </a>
                              ))}
                            </div>
                          )}
                          <div
                            className={`mt-1.5 flex items-center justify-end gap-1 text-[10px] ${
                              isStaff ? "text-white/70" : "text-[#5b6b86]"
                            }`}
                          >
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {isStaff && (
                              <MessageStatusTicks
                                deliveredAt={m.deliveredAt}
                                readAt={m.readAt}
                                sending={m.id.startsWith("temp-")}
                                variant="dark"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Compose Bar */}
              {canSendMessages ? (
                <form
                  onSubmit={handleSend}
                  className="space-y-2 border-t border-[#eef2f8] bg-white p-4"
                >
                  {showAttachmentInput && (
                    <input
                      type="url"
                      value={attachmentUrl}
                      onChange={(e) => setAttachmentUrl(e.target.value)}
                      placeholder="Optional attachment URL (https://...)"
                      className="admin-input w-full px-3.5 text-xs"
                    />
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAttachmentInput((v) => !v)}
                      className="admin-btn-secondary shrink-0 px-3 py-2 text-xs font-semibold"
                      title="Attach a document or image link"
                    >
                      {showAttachmentInput ? "Hide Link" : "+ Link"}
                    </button>
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder={`Message ${activeThread.customerName}...`}
                      className="admin-input min-w-0 flex-1 px-4 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={sending || !newMessage.trim()}
                      className="admin-btn-primary shrink-0 px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
                    >
                      {sending ? "Sending…" : "Send Message"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="border-t border-[#eef2f8] bg-[#f4f7fc] px-5 py-3 text-xs text-[#5b6b86]">
                  Read-only view: you need order contact permission to send replies.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
