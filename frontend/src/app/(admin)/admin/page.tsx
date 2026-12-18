'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminPage from '@/views/AdminPage'
import { useAdminAuth } from '@/store/adminAuthStore'

export default function Page() {
  const router = useRouter()
  const { isAuthenticated, isLoading } = useAdminAuth()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    // Check authentication on client
    if (isLoading) return
    if (!isAuthenticated) {
      router.replace('/admin/login')
    } else {
      setChecking(false)
    }
  }, [isAuthenticated, isLoading, router])

  if (isLoading || !isAuthenticated || checking) {
    return (
      <div className="admin-navy-bg min-h-screen flex items-center justify-center p-4">
        <div className="admin-panel px-8 py-6 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#ff8a00] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#5b6b86]">Verifying administrator authorization...</p>
        </div>
      </div>
    )
  }

  return <AdminPage />
}
