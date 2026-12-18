"use client"

interface MessageStatusTicksProps {
  deliveredAt?: string | null
  readAt?: string | null
  sending?: boolean
  variant?: "dark" | "orange" | "light"
  className?: string
}

export default function MessageStatusTicks({
  deliveredAt,
  readAt,
  sending = false,
  variant = "dark",
  className = "",
}: MessageStatusTicksProps) {
  const isSentOnly = sending || !deliveredAt
  const isRead = Boolean(!isSentOnly && readAt)

  if (isSentOnly) {
    const colorClass =
      variant === "light" ? "text-[#64748b]" : "text-white/75"
    return (
      <span
        className={`inline-flex items-center ${colorClass} ${className}`}
        title="Sent"
        aria-label="Sent"
      >
        <svg viewBox="0 0 16 12" className="h-3 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2 6.5 5.7 10 14 2" />
        </svg>
      </span>
    )
  }

  if (isRead) {
    return (
      <span
        className={`inline-flex items-center text-[#38bdf8] ${className}`}
        title={`Read ${new Date(readAt!).toLocaleString()}`}
        aria-label="Read"
      >
        <svg viewBox="0 0 22 12" className="h-3 w-4" fill="none" stroke="currentColor" strokeWidth="1.95" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M1.5 6.5 5.2 10 13.5 2" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 6.5 11.2 10 19.5 2" />
        </svg>
      </span>
    )
  }

  const deliveredColor =
    variant === "light" ? "text-[#64748b]" : "text-white/80"

  return (
    <span
      className={`inline-flex items-center ${deliveredColor} ${className}`}
      title={`Delivered ${new Date(deliveredAt!).toLocaleString()}`}
      aria-label="Delivered"
    >
      <svg viewBox="0 0 22 12" className="h-3 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M1.5 6.5 5.2 10 13.5 2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 6.5 11.2 10 19.5 2" />
      </svg>
    </span>
  )
}
