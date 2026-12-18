export default function Loading() {
  return (
    <div className="admin-navy-bg min-h-screen flex items-center justify-center p-4" role="status" aria-live="polite">
      <div className="admin-panel px-8 py-6 text-center">
        <span className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#ff8a00] border-t-transparent" />
        <span className="sr-only">Loading admin workspace</span>
      </div>
    </div>
  )
}
