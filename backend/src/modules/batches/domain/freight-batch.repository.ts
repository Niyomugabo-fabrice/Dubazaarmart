import type { FreightBatchEntity, FreightBatchStatus, FreightType } from '../infrastructure/persistence/typeorm/freight-batch.entity'

export interface CreateBatchInput {
  freightType: FreightType
  notes?: string
}

export interface BatchCalculatedTotals {
  sourcingTotal: number
  shippingTotal: number
  batchTotal: number
  orderCount: number
  totalUnits: number
}

export interface FreightBatchRepository {
  findOpenBatch(freightType: FreightType): Promise<FreightBatchEntity | null>
  createBatch(freightType: FreightType, notes?: string): Promise<FreightBatchEntity>
  findOrCreateOpenBatch(freightType: FreightType): Promise<FreightBatchEntity>
  listBatches(query?: { freightType?: string; status?: string }): Promise<FreightBatchEntity[]>
  findById(id: string): Promise<FreightBatchEntity | null>
  findByBatchId(batchId: string): Promise<FreightBatchEntity | null>
  updateStatus(id: string, status: FreightBatchStatus, notes?: string): Promise<FreightBatchEntity | null>
  assignOrderToBatch(orderId: string, batchId: string): Promise<void>
  calculateBatchTotals(batchId: string): Promise<BatchCalculatedTotals>
}

export const FREIGHT_BATCH_REPOSITORY = Symbol('FREIGHT_BATCH_REPOSITORY')
