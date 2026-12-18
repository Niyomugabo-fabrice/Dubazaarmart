import { apiFetch, apiUrl } from '../services/api-client'

export interface Branch {
  id: string
  name: string
  district: string
  address: string
  phone: string
  status: 'ACTIVE' | 'INACTIVE'
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export type BranchRecord = Branch

export interface CreateBranchInput {
  name: string
  district: string
  address: string
  phone: string
  status?: 'ACTIVE' | 'INACTIVE'
}

export interface UpdateBranchInput {
  name?: string
  district?: string
  address?: string
  phone?: string
  status?: 'ACTIVE' | 'INACTIVE'
}

export interface BranchComparisonStat {
  branchId: string
  branchName: string
  district: string
  status: 'ACTIVE' | 'INACTIVE'
  isDefault: boolean
  totalOrders: number
  unpaidOrders: number
  paidOrders: number
  deliveredOrders: number
  cancelledOrders: number
  totalPaidRevenue: number
}

/**
 * Public active branches for storefront, registration, and checkout
 */
export async function getActiveBranches(): Promise<Branch[]> {
  try {
    const res = await fetch(apiUrl('/branches'))
    if (!res.ok) return []
    return res.json()
  } catch {
    return []
  }
}

/**
 * Admin: list all branches
 */
export async function listAdminBranches(token?: string): Promise<Branch[]> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await apiFetch(apiUrl('/admin/branches'), { headers })
  if (!res.ok) throw new Error('Failed to fetch branches')
  return res.json()
}

/**
 * Admin: create a new branch
 */
export async function createBranch(input: CreateBranchInput, token?: string): Promise<Branch> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await apiFetch(apiUrl('/admin/branches'), {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Failed to create branch')
  }
  return res.json()
}

/**
 * Admin: update a branch
 */
export async function updateBranch(id: string, input: UpdateBranchInput, token?: string): Promise<Branch> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await apiFetch(apiUrl(`/admin/branches/${id}`), {
    method: 'PATCH',
    headers,
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Failed to update branch')
  }
  return res.json()
}

/**
 * Admin: toggle branch active/inactive status
 */
export async function toggleBranchStatus(id: string, token?: string): Promise<Branch> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await apiFetch(apiUrl(`/admin/branches/${id}/toggle-status`), {
    method: 'PATCH',
    headers,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Failed to toggle branch status')
  }
  return res.json()
}
