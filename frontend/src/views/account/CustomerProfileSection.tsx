'use client'

import { useEffect, useState } from 'react'
import {
  CustomerSavedAddress,
  CustomerUser,
  setCustomerSession,
  getCustomerToken,
} from '../../store/customerAuthStore'
import { changeCustomerPassword, updateCustomerProfile } from '../../lib/customerApi'
import { type Branch, getActiveBranches } from '../../lib/branchesApi'

interface Props {
  customer: CustomerUser
  onLogout: () => void
}

export default function CustomerProfileSection({ customer, onLogout }: Props) {
  // Profile form
  const [name, setName] = useState(customer.name)
  const [phone, setPhone] = useState(customer.phone)
  const [branchId, setBranchId] = useState(customer.branchId || '')
  const [branches, setBranches] = useState<Branch[]>([])
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  )

  useEffect(() => {
    getActiveBranches().then((data) => {
      setBranches(data)
      if (!customer.branchId) {
        const def = data.find((b) => b.isDefault) || data[0]
        if (def) setBranchId(def.id)
      }
    }).catch(() => {})
  }, [customer.branchId])

  // Notification preferences
  const [prefs, setPrefs] = useState({
    orderUpdates: customer.notificationPreferences?.orderUpdates ?? true,
    quotations: customer.notificationPreferences?.quotations ?? true,
    promotions: customer.notificationPreferences?.promotions ?? false,
  })

  // Saved Addresses
  const [addresses, setAddresses] = useState<CustomerSavedAddress[]>(
    customer.savedAddresses || [],
  )
  const [showAddAddress, setShowAddAddress] = useState(false)
  const [addrLabel, setAddrLabel] = useState('')
  const [addrFullName, setAddrFullName] = useState(customer.name)
  const [addrPhone, setAddrPhone] = useState(customer.phone)
  const [addrLine, setAddrLine] = useState('')
  const [addrCity, setAddrCity] = useState('Kigali')
  const [addrDistrict, setAddrDistrict] = useState('')

  // Password form
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPass, setChangingPass] = useState(false)
  const [passMsg, setPassMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    setSavingProfile(true)
    setProfileMsg(null)
    try {
      const updated = await updateCustomerProfile({
        name: name.trim(),
        phone: phone.trim(),
        branchId: branchId || null,
      })
      const token = getCustomerToken()
      if (token && updated) {
        setCustomerSession(token, updated)
      }
      setProfileMsg({ type: 'success', text: 'Profile updated successfully!' })
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.message || 'Failed to update profile.' })
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleTogglePref(key: keyof typeof prefs) {
    const updated = { ...prefs, [key]: !prefs[key] }
    setPrefs(updated)
    try {
      const res = await updateCustomerProfile({
        notificationPreferences: updated,
      })
      const token = getCustomerToken()
      if (token && res) {
        setCustomerSession(token, res)
      }
    } catch {
      // Revert if failed
      setPrefs(prefs)
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault()
    if (!addrLine.trim() || !addrFullName.trim()) return

    const newAddr: CustomerSavedAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || 'Home',
      fullName: addrFullName.trim(),
      phoneNumber: addrPhone.trim(),
      addressLine1: addrLine.trim(),
      city: addrCity.trim(),
      district: addrDistrict.trim(),
      isDefault: addresses.length === 0,
    }

    const updated = [...addresses, newAddr]
    setAddresses(updated)
    setShowAddAddress(false)
    setAddrLabel('')
    setAddrLine('')
    setAddrDistrict('')

    try {
      const res = await updateCustomerProfile({ savedAddresses: updated })
      const token = getCustomerToken()
      if (token && res) setCustomerSession(token, res)
    } catch (err: any) {
      alert(err.message || 'Failed to save address.')
    }
  }

  async function handleDeleteAddress(id: string) {
    const updated = addresses.filter((a) => a.id !== id)
    setAddresses(updated)
    try {
      const res = await updateCustomerProfile({ savedAddresses: updated })
      const token = getCustomerToken()
      if (token && res) setCustomerSession(token, res)
    } catch (err: any) {
      alert(err.message || 'Failed to delete address.')
    }
  }

  async function handleSetDefaultAddress(id: string) {
    const updated = addresses.map((a) => ({
      ...a,
      isDefault: a.id === id,
    }))
    setAddresses(updated)
    try {
      const res = await updateCustomerProfile({ savedAddresses: updated })
      const token = getCustomerToken()
      if (token && res) setCustomerSession(token, res)
    } catch (err: any) {
      alert(err.message || 'Failed to set default address.')
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    setPassMsg(null)
    if (newPassword.length < 8) {
      setPassMsg({ type: 'error', text: 'New password must be at least 8 characters.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPassMsg({ type: 'error', text: 'New passwords do not match.' })
      return
    }

    setChangingPass(true)
    try {
      await changeCustomerPassword({ currentPassword, newPassword })
      setPassMsg({ type: 'success', text: 'Password changed successfully!' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setPassMsg({ type: 'error', text: err.message || 'Failed to change password.' })
    } finally {
      setChangingPass(false)
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-[#0A1F44]">Profile &amp; Settings</h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Manage your contact information, delivery addresses, security, and notification preferences.
        </p>
      </div>

      {/* Personal Info Card */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[#0A1F44] mb-4">
          Personal Information
        </h3>

        {profileMsg && (
          <div
            className={`mb-4 p-3 rounded-xl text-xs font-semibold ${
              profileMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-600 border border-red-200'
            }`}
          >
            {profileMsg.text}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0A1F44] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold focus:border-[#FF6A00] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1F44] mb-1">
                Phone Number (MTN MoMo)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="078XXXXXXX"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold focus:border-[#FF6A00] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0A1F44] mb-1">Email Address</label>
            <input
              type="email"
              disabled
              value={customer.email}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#64748B] cursor-not-allowed"
            />
            <span className="text-[11px] text-[#94A3B8] mt-1 block">
              Email is your unique account identifier and cannot be changed.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0A1F44] mb-1">
              Assigned Dubazaar Branch
            </label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold focus:border-[#FF6A00] focus:outline-none"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.isDefault ? "(Head Office)" : `(${b.district})`}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-[#94A3B8] mt-1 block">
              Changing your branch applies to all new orders you place.
            </span>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0A1F44] hover:bg-[#1E3A8A] transition-colors disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Saved Delivery Addresses */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#0A1F44]">
              Saved Delivery Addresses
            </h3>
            <p className="text-xs text-[#64748B]">Used for automatic checkout and shipping orders</p>
          </div>
          <button
            onClick={() => setShowAddAddress(!showAddAddress)}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF6A00] hover:bg-[#E55A00] transition-colors"
          >
            {showAddAddress ? 'Cancel' : '+ Add Address'}
          </button>
        </div>

        {/* Add Address Form */}
        {showAddAddress && (
          <form
            onSubmit={handleAddAddress}
            className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3 animate-fadeIn"
          >
            <h4 className="text-xs font-bold text-[#0A1F44]">Add New Address</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#0A1F44] mb-1">Address Label</label>
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="e.g. Home, Office, Store"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#0A1F44] mb-1">Recipient Name</label>
                <input
                  type="text"
                  required
                  value={addrFullName}
                  onChange={(e) => setAddrFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#0A1F44] mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#0A1F44] mb-1">City / District</label>
                <input
                  type="text"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="Kigali, Gasabo"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-[#0A1F44] mb-1">
                  Street / Neighborhood Address
                </label>
                <input
                  type="text"
                  required
                  value={addrLine}
                  onChange={(e) => setAddrLine(e.target.value)}
                  placeholder="e.g. KG 123 St, Kimihurura, near convention center"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#0A1F44] hover:bg-[#1E3A8A]"
            >
              Save Address
            </button>
          </form>
        )}

        {/* Address Cards */}
        {addresses.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#94A3B8]">
            No saved addresses. Click &ldquo;+ Add Address&rdquo; to save one.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {addresses.map((a) => (
              <div
                key={a.id}
                className={`p-4 rounded-2xl border transition-all ${
                  a.isDefault
                    ? 'border-[#FF6A00] bg-orange-50/20'
                    : 'border-[#E2E8F0] bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs text-[#0A1F44]">{a.label}</span>
                  {a.isDefault ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#FF6A00] text-white">
                      Default
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSetDefaultAddress(a.id)}
                      className="text-[11px] text-[#64748B] hover:text-[#0A1F44] underline"
                    >
                      Make Default
                    </button>
                  )}
                </div>
                <div className="text-xs text-[#475569] space-y-0.5">
                  <div className="font-semibold text-[#0A1F44]">{a.fullName}</div>
                  <div>{a.phoneNumber}</div>
                  <div>{a.addressLine1}</div>
                  <div>
                    {a.district ? `${a.district}, ` : ''}
                    {a.city}
                  </div>
                </div>
                <div className="mt-3 pt-2 border-t border-[#F1F5F9] flex justify-end">
                  <button
                    onClick={() => handleDeleteAddress(a.id)}
                    className="text-[11px] font-bold text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Notification Preferences */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#0A1F44]">
            Notification Preferences
          </h3>
          <p className="text-xs text-[#64748B]">Configure on-site, SMS, and email alerts</p>
        </div>

        <div className="divide-y divide-[#F1F5F9] text-xs">
          <div className="py-3 flex items-center justify-between">
            <div>
              <span className="font-bold text-[#0A1F44] block">Order Status Updates</span>
              <span className="text-[#64748B]">
                Receive instant alerts when orders are processed, shipped, or delivered.
              </span>
            </div>
            <button
              onClick={() => handleTogglePref('orderUpdates')}
              className={`w-12 h-6 rounded-full p-1 transition-colors ${
                prefs.orderUpdates ? 'bg-[#FF6A00]' : 'bg-slate-200'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  prefs.orderUpdates ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <span className="font-bold text-[#0A1F44] block">Quotation Notifications</span>
              <span className="text-[#64748B]">
                Get notified as soon as staff sends a price breakdown or update.
              </span>
            </div>
            <button
              onClick={() => handleTogglePref('quotations')}
              className={`w-12 h-6 rounded-full p-1 transition-colors ${
                prefs.quotations ? 'bg-[#FF6A00]' : 'bg-slate-200'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  prefs.quotations ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <span className="font-bold text-[#0A1F44] block">Promotions &amp; Discounts</span>
              <span className="text-[#64748B]">
                Exclusive wholesale deals and special seasonal discount offers.
              </span>
            </div>
            <button
              onClick={() => handleTogglePref('promotions')}
              className={`w-12 h-6 rounded-full p-1 transition-colors ${
                prefs.promotions ? 'bg-[#FF6A00]' : 'bg-slate-200'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  prefs.promotions ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Change Password Card */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[#0A1F44] mb-4">
          Change Password
        </h3>

        {passMsg && (
          <div
            className={`mb-4 p-3 rounded-xl text-xs font-semibold ${
              passMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-600 border border-red-200'
            }`}
          >
            {passMsg.text}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-bold text-[#0A1F44] mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold focus:border-[#FF6A00] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0A1F44] mb-1">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold focus:border-[#FF6A00] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0A1F44] mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold focus:border-[#FF6A00] focus:outline-none"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={changingPass}
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0A1F44] hover:bg-[#1E3A8A] transition-colors disabled:opacity-50"
            >
              {changingPass ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Account Logout Action */}
      <div className="pt-4 flex justify-end">
        <button
          onClick={onLogout}
          className="px-6 py-2.5 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
        >
          Sign Out of My Account
        </button>
      </div>
    </div>
  )
}
