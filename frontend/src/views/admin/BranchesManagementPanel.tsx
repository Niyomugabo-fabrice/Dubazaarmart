"use client"

import { useCallback, useEffect, useState } from "react"
import {
  type Branch,
  type CreateBranchInput,
  type UpdateBranchInput,
  createBranch,
  listAdminBranches,
  toggleBranchStatus,
  updateBranch,
} from "../../lib/branchesApi"
import { useAdminAuth } from "../../store/adminAuthStore"

export default function BranchesManagementPanel() {
  const { admin, token } = useAdminAuth()
  const authToken = token || undefined
  const isManager = admin?.role === "MANAGER"

  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Modal form state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [formData, setFormData] = useState<CreateBranchInput>({
    name: "",
    district: "",
    address: "",
    phone: "",
    status: "ACTIVE",
  })
  const [saving, setSaving] = useState(false)

  const loadBranches = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const data = await listAdminBranches(authToken)
      setBranches(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load branches")
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadBranches()
  }, [loadBranches])

  const openCreateModal = () => {
    setEditingBranch(null)
    setFormData({
      name: "",
      district: "",
      address: "",
      phone: "",
      status: "ACTIVE",
    })
    setIsModalOpen(true)
  }

  const openEditModal = (branch: Branch) => {
    setEditingBranch(branch)
    setFormData({
      name: branch.name,
      district: branch.district,
      address: branch.address,
      phone: branch.phone,
      status: branch.status,
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return
    setSaving(true)
    setError(null)
    try {
      if (editingBranch) {
        const updatePayload: UpdateBranchInput = {
          name: formData.name.trim(),
          district: formData.district.trim(),
          address: formData.address.trim(),
          phone: formData.phone.trim(),
          status: formData.status,
        }
        await updateBranch(editingBranch.id, updatePayload, authToken)
        setSuccessMessage(`Branch "${formData.name}" updated successfully.`)
      } else {
        await createBranch(formData, authToken)
        setSuccessMessage(`Branch "${formData.name}" created successfully.`)
      }
      setIsModalOpen(false)
      await loadBranches()
      setTimeout(() => setSuccessMessage(null), 4000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save branch")
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (branch: Branch) => {
    if (branch.isDefault) {
      alert("The default Head Office branch cannot be deactivated.")
      return
    }
    const confirmText = branch.status === "ACTIVE"
      ? `Are you sure you want to deactivate "${branch.name}"? It will be hidden from new customer registrations and order forms.`
      : `Activate "${branch.name}"?`

    if (!window.confirm(confirmText)) return

    try {
      await toggleBranchStatus(branch.id, authToken)
      await loadBranches()
      setSuccessMessage(`Branch status updated.`)
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to toggle branch status")
    }
  }

  if (!isManager) {
    return (
      <div className="admin-panel p-8 text-center text-[#5b6b86]">
        <p className="font-semibold text-[#e02424]">Access Denied</p>
        <p className="mt-1 text-sm">Only Managers can access Branch Management.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">Branch Management</h2>
          <p className="text-[13px] text-[#5b6b86] mt-1">
            Manage DubazaarMart branches, operational hubs, and service coverage locations.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="admin-btn-primary inline-flex items-center gap-2 text-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add New Branch
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#fde4e4] border border-[#e02424]/25 text-[#e02424] text-sm">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-2xl bg-[#dcf7e8] border border-[#15924d]/25 text-[#15924d] text-sm font-medium">
          {successMessage}
        </div>
      )}

      {/* Branches Table */}
      <div className="admin-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#eef2f8] bg-[#f4f7fc] text-[12px] font-semibold text-[#5b6b86] uppercase tracking-[0.04em]">
                <th className="py-3.5 px-4">Branch Name</th>
                <th className="py-3.5 px-4">District / Location</th>
                <th className="py-3.5 px-4">Physical Address</th>
                <th className="py-3.5 px-4">Phone Contact</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f3f9] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#5b6b86]">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-[#1565e0] border-t-transparent" />
                    <p className="mt-2 text-xs">Loading branches...</p>
                  </td>
                </tr>
              ) : branches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#5b6b86]">
                    No branches found.
                  </td>
                </tr>
              ) : (
                branches.map((branch) => (
                  <tr key={branch.id} className="hover:bg-[#f8faff] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#0f1b33] flex items-center gap-2">
                        {branch.name}
                        {branch.isDefault && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#fff1e0] text-[#c26100]">
                            Head Office
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#5b6b86]">{branch.district || "—"}</td>
                    <td className="py-3.5 px-4 text-[#5b6b86]">{branch.address || "—"}</td>
                    <td className="py-3.5 px-4 text-[#5b6b86] font-mono text-xs">{branch.phone || "—"}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          branch.status === "ACTIVE"
                            ? "bg-[#dcf7e8] text-[#15924d]"
                            : "bg-[#f4f7fc] text-[#5b6b86]"
                        }`}
                      >
                        {branch.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(branch)}
                        className="admin-btn-secondary px-3 py-1.5 text-xs font-semibold"
                      >
                        Edit
                      </button>
                      {!branch.isDefault && (
                        <button
                          onClick={() => handleToggleStatus(branch)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                            branch.status === "ACTIVE"
                              ? "admin-btn-danger"
                              : "text-[#15924d] bg-[#dcf7e8] hover:bg-[#c8f0da]"
                          }`}
                        >
                          {branch.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0a1f44]/65 backdrop-blur-xs">
          <div className="admin-modal-surface max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-[#0f1b33]">
              {editingBranch ? "Edit Branch" : "Add New Branch"}
            </h3>
            <p className="text-xs text-[#5b6b86] mt-1">
              Branches allow orders, officers, and customer accounts to be organized regionally.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5b6b86] mb-1">
                  Branch Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Nyabugogo Branch"
                  className="w-full px-3.5 py-2 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5b6b86] mb-1">
                  District / Location *
                </label>
                <input
                  type="text"
                  required
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  placeholder="e.g. Nyarugenge"
                  className="w-full px-3.5 py-2 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5b6b86] mb-1">
                  Physical Address
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g. Commercial Street, Kigali"
                  className="w-full px-3.5 py-2 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5b6b86] mb-1">
                  Phone Contact
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. +250 788 123 456"
                  className="w-full px-3.5 py-2 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5b6b86] mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as "ACTIVE" | "INACTIVE" })}
                  className="w-full px-3.5 py-2 rounded-xl text-sm"
                >
                  <option value="ACTIVE">Active (Available for orders & customers)</option>
                  <option value="INACTIVE">Inactive (Hidden from customers)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#eef2f8]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="admin-btn-secondary px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="admin-btn-primary px-5 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingBranch ? "Save Changes" : "Create Branch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
