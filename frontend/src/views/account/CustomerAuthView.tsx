'use client'

import { useEffect, useState } from 'react'
import SiteLogo from '../../components/SiteLogo'
import { loginCustomer, registerCustomer } from '../../store/customerAuthStore'
import { type Branch, getActiveBranches } from '../../lib/branchesApi'

interface Props {
  onSuccess: () => void
}

export default function CustomerAuthView({ onSuccess }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [branchId, setBranchId] = useState('')
  const [branches, setBranches] = useState<Branch[]>([])
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    getActiveBranches().then((data) => {
      setBranches(data)
      const def = data.find((b) => b.isDefault) || data[0]
      if (def) setBranchId(def.id)
    }).catch(() => {})
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    if (mode === 'login') {
      if (!email.trim() || !password) {
        setError('Please enter your email and password.')
        return
      }
      setLoading(true)
      const res = await loginCustomer(email, password)
      setLoading(false)
      if (res.success) {
        onSuccess()
      } else {
        setError(res.error || 'Login failed. Please verify your credentials.')
      }
    } else {
      if (!name.trim()) {
        setError('Please enter your full name.')
        return
      }
      if (!email.trim() || !email.includes('@')) {
        setError('Please enter a valid email address.')
        return
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.')
        return
      }
      setLoading(true)
      const res = await registerCustomer({
        name,
        email,
        phone,
        password,
        branchId: branchId || undefined,
      })
      setLoading(false)
      if (res.success) {
        onSuccess()
      } else {
        setError(res.error || 'Registration failed. Please try again.')
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-xl border border-[#E2E8F0]">
          {/* Logo & Header */}
          <div className="text-center mb-8">
            <div className="inline-flex justify-center mb-3">
              <SiteLogo className="h-14 w-14" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-2 bg-[#FF6A00]/10 text-[#FF6A00]">
              🛍️ DUBAZAAR MART
            </div>
            <h1 className="text-2xl font-extrabold text-[#0A1F44]">
              {mode === 'login' ? 'Customer Account Sign In' : 'Create Customer Account'}
            </h1>
            <p className="text-xs text-[#475569] mt-1.5">
              {mode === 'login'
                ? 'Sign in to track orders, manage quotations, and view shipments.'
                : 'Create an account to track your orders and save your delivery details.'}
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex rounded-2xl bg-[#F1F5F9] p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError(null)
              }}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#0A1F44] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0A1F44]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError(null)
              }}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                mode === 'register'
                  ? 'bg-white text-[#0A1F44] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0A1F44]'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium flex items-center gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-700 font-medium flex items-center gap-2">
              <span>✅</span>
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-[#0A1F44] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jean Claude Mugisha"
                  className="w-full px-4 py-2.5 rounded-xl text-sm border border-[#E2E8F0] focus:border-[#FF6A00] focus:outline-none transition-colors"
                />
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-[#0A1F44] mb-1">
                  Preferred Dubazaar Branch
                </label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm border border-[#E2E8F0] focus:border-[#FF6A00] focus:outline-none transition-colors"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.isDefault ? "(Head Office)" : `(${b.district})`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#0A1F44] mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-2.5 rounded-xl text-sm border border-[#E2E8F0] focus:border-[#FF6A00] focus:outline-none transition-colors"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-[#0A1F44] mb-1">
                  Phone (MTN MoMo Number)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 078XXXXXXX"
                  className="w-full px-4 py-2.5 rounded-xl text-sm border border-[#E2E8F0] focus:border-[#FF6A00] focus:outline-none transition-colors"
                />
              </div>
            )}

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-[#0A1F44]">Password</label>
                {mode === 'register' && (
                  <span className="text-[11px] text-[#64748B]">Min 8 characters</span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-xl text-sm border border-[#E2E8F0] focus:border-[#FF6A00] focus:outline-none transition-colors pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-[#64748B] hover:text-[#0A1F44] text-xs"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl font-bold text-white bg-[#FF6A00] hover:bg-[#E55A00] transition-colors disabled:opacity-50 text-sm shadow-md"
            >
              {loading
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In to My Account'
                : 'Create Account & Continue'}
            </button>
          </form>

          {/* Auto-linking hint */}
          <div className="mt-6 pt-5 border-t border-[#F1F5F9] text-center">
            <p className="text-[11px] text-[#64748B]">
              📦 Have you placed orders as a guest before? Simply register or sign in with the same email
              address to automatically see all your previous orders and quotations!
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
