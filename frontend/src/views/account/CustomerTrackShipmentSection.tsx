'use client'

import { useEffect, useState } from 'react'
import {
  CustomerShipmentItem,
  fetchCustomerShipments,
} from '../../lib/customerApi'

interface Props {
  onSelectOrder: (orderId: string) => void
}

export default function CustomerTrackShipmentSection({ onSelectOrder }: Props) {
  const [shipments, setShipments] = useState<CustomerShipmentItem[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCustomerShipments()
      .then((data) => {
        setShipments(data)
        if (data.length > 0) {
          setSelectedOrderId(data[0].orderId)
        }
      })
      .catch(() => {
        setShipments([])
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  const currentShipment = shipments.find((s) => s.orderId === selectedOrderId)

  // Tracking steps:
  // Closed (cut-off) -> In transit -> Arrived -> Delivered
  const trackingSteps = [
    {
      key: 'CLOSED',
      label: 'Batch Cut-off',
      description: 'Order joined batch, customs & manifest sealed',
      isReached: ['CLOSED', 'IN_TRANSIT', 'ARRIVED', 'COMPLETED'].includes(
        currentShipment?.batchStatus || '',
      ),
    },
    {
      key: 'IN_TRANSIT',
      label: 'In Transit',
      description: currentShipment?.freightType === 'Air' ? 'Air flight en route to Kigali' : 'Sea vessel en route to port',
      isReached: ['IN_TRANSIT', 'ARRIVED', 'COMPLETED'].includes(
        currentShipment?.batchStatus || '',
      ),
    },
    {
      key: 'ARRIVED',
      label: 'Arrived at Kigali Hub',
      description: 'Cargo arrived at customs clearing / Kigali warehouse',
      isReached: ['ARRIVED', 'COMPLETED'].includes(currentShipment?.batchStatus || ''),
    },
    {
      key: 'DELIVERED',
      label: 'Delivered to Customer',
      description: 'Dispatched to customer address or picked up',
      isReached: currentShipment?.orderStatus === 'DELIVERED',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-[#0A1F44]">Track Shipment</h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Follow your Sea and Air freight batches from overseas consolidation all the way to Kigali.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-[#64748B] animate-pulse">
          Loading shipment tracker...
        </div>
      ) : shipments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-12 text-center text-xs text-[#64748B]">
          <p className="text-3xl mb-2">🚢</p>
          You do not have any active sourcing or shipping orders yet. Place a request to track cargo shipments.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Order Selector Dropdown/Cards */}
          <div className="bg-white rounded-3xl border border-[#E2E8F0] p-5 shadow-sm">
            <label className="block text-xs font-bold text-[#0A1F44] mb-2 uppercase tracking-wider">
              Choose Shipment Order
            </label>
            <div className="flex overflow-x-auto gap-2 pb-1">
              {shipments.map((s) => (
                <button
                  key={s.orderId}
                  onClick={() => setSelectedOrderId(s.orderId)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold text-left shrink-0 transition-all border ${
                    selectedOrderId === s.orderId
                      ? 'bg-[#0A1F44] text-white border-[#0A1F44] shadow-sm'
                      : 'bg-[#F8FAFC] text-[#0A1F44] border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{s.freightType === 'Air' ? '✈️' : '🚢'}</span>
                    <span>Order #{s.orderNumber}</span>
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      selectedOrderId === s.orderId ? 'text-amber-200' : 'text-[#64748B]'
                    }`}
                  >
                    Batch: {s.batchId || 'Awaiting Batch'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Shipment Tracking Visualizer Card */}
          {currentShipment && (
            <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-8">
              {/* Batch Overview Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">
                      {currentShipment.freightType === 'Air' ? '✈️' : '🚢'}
                    </span>
                    <h3 className="text-lg font-black text-[#0A1F44]">
                      {currentShipment.freightType} Freight Batch:{' '}
                      <span className="text-[#FF6A00] font-mono">
                        {currentShipment.batchId || 'PENDING ASSIGNMENT'}
                      </span>
                    </h3>
                  </div>
                  <p className="text-xs text-[#475569]">
                    Order #{currentShipment.orderNumber} • {currentShipment.itemsCount} Cargo Item(s)
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[11px] text-[#64748B] block">Expected Arrival</span>
                    <span className="text-sm font-extrabold text-[#0A1F44]">
                      {currentShipment.estimatedArrivalAt
                        ? new Date(currentShipment.estimatedArrivalAt).toLocaleDateString()
                        : 'Est. 7-14 Days'}
                    </span>
                  </div>
                  <button
                    onClick={() => onSelectOrder(currentShipment.orderId)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-[#0A1F44] border border-[#0A1F44] hover:bg-[#0A1F44] hover:text-white transition-colors"
                  >
                    View Order
                  </button>
                </div>
              </div>

              {/* Progress Steps */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Shipment Progression (Closed → In transit → Arrived → Delivered)
                </h4>

                <div className="relative">
                  {/* Step Indicators */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    {trackingSteps.map((step, idx) => (
                      <div
                        key={step.key}
                        className={`rounded-2xl p-4 border transition-all ${
                          step.isReached
                            ? 'bg-emerald-50/70 border-emerald-300 ring-2 ring-emerald-400/20 shadow-sm'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                              step.isReached
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {step.isReached ? '✓' : idx + 1}
                          </div>
                          <span
                            className={`text-xs font-bold ${
                              step.isReached ? 'text-emerald-900' : 'text-slate-600'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#475569]">{step.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cargo Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#F1F5F9] text-xs">
                <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-[#E2E8F0]">
                  <span className="text-[#64748B] block mb-1">Batch Cut-off Date</span>
                  <span className="font-bold text-[#0A1F44]">
                    {currentShipment.closedAt
                      ? new Date(currentShipment.closedAt).toLocaleDateString()
                      : 'Batch currently open (accepting orders)'}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-[#E2E8F0]">
                  <span className="text-[#64748B] block mb-1">Freight Type</span>
                  <span className="font-bold text-[#0A1F44]">
                    {currentShipment.freightType === 'Air' ? '✈️ Express Air Cargo' : '🚢 Sea Freight Container'}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-[#E2E8F0]">
                  <span className="text-[#64748B] block mb-1">Current Batch Status</span>
                  <span className="font-bold text-[#FF6A00] uppercase">
                    {currentShipment.batchStatus}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
