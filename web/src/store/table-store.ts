import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Types
export interface TableOrder {
  id: string
  orderNumber: string
  total: number
  items: number
  startTime: string
}

export interface TableReservation {
  name: string
  phone?: string
  time: string
  guests: number
  note?: string
}

export interface Table {
  id: string
  name: string
  seats: number
  status: TableStatus
  zone: string
  zoneId?: string
  qrCode?: string
  order?: TableOrder
  reservation?: TableReservation
  isActive: boolean
  sortOrder: number
}

export type TableStatus = "available" | "occupied" | "reserved" | "cleaning"

export interface Zone {
  id: string
  name: string
  color: string
  sortOrder: number
  isActive: boolean
}

interface TableState {
  tables: Table[]
  zones: Zone[]
  isLoading: boolean
  error: string | null
  lastUpdated: number | null
  
  // Actions - Tables
  setTables: (tables: Table[]) => void
  addTable: (table: Table) => void
  updateTable: (id: string, data: Partial<Table>) => void
  removeTable: (id: string) => void
  
  // Actions - Zones
  setZones: (zones: Zone[]) => void
  addZone: (zone: Zone) => void
  updateZone: (id: string, data: Partial<Zone>) => void
  removeZone: (id: string) => void
  
  // Actions - Status
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  
  // Table operations
  openTable: (tableId: string, guests: number) => Promise<{ orderId: string } | null>
  closeTable: (tableId: string) => Promise<boolean>
  updateTableStatus: (tableId: string, status: TableStatus) => Promise<boolean>
  makeReservation: (tableId: string, reservation: TableReservation) => Promise<boolean>
  cancelReservation: (tableId: string) => Promise<boolean>
  
  // Fetch
  fetchTables: () => Promise<void>
  fetchZones: () => Promise<void>
  
  // Generate QR
  generateTableQRUrl: (tableId: string, tableName: string) => string
}

const API_BASE = '/api'

export const useTableStore = create<TableState>()(
  persist(
    (set) => ({
      tables: [],
      zones: [],
      isLoading: false,
      error: null,
      lastUpdated: null,
      
      // Set tables
      setTables: (tables) => set({ tables, lastUpdated: Date.now() }),
      
      // Add table
      addTable: (table) => set(state => ({
        tables: [...state.tables, table],
        lastUpdated: Date.now()
      })),
      
      // Update table
      updateTable: (id, data) => set(state => ({
        tables: state.tables.map(t => t.id === id ? { ...t, ...data } : t),
        lastUpdated: Date.now()
      })),
      
      // Remove table
      removeTable: (id) => set(state => ({
        tables: state.tables.filter(t => t.id !== id),
        lastUpdated: Date.now()
      })),
      
      // Set zones
      setZones: (zones) => set({ zones }),
      
      // Add zone
      addZone: (zone) => set(state => ({
        zones: [...state.zones, zone]
      })),
      
      // Update zone
      updateZone: (id, data) => set(state => ({
        zones: state.zones.map(z => z.id === id ? { ...z, ...data } : z)
      })),
      
      // Remove zone
      removeZone: (id) => set(state => ({
        zones: state.zones.filter(z => z.id !== id)
      })),
      
      // Loading state
      setLoading: (loading) => set({ isLoading: loading }),
      
      // Error state
      setError: (error) => set({ error }),
      
      // Open table - creates order and sets status to occupied
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      openTable: async (tableId, guests) => {
        try {
          set({ isLoading: true, error: null })
          
          // Create a new order for this table
          const response = await fetch(`${API_BASE}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tableId,
              orderType: 'dine_in',
              status: 'pending',
              subtotal: 0,
              total: 0,
              items: []
            })
          })
          
          if (!response.ok) throw new Error('Failed to create order')
          
          const order = await response.json()
          
          // Update local table state
          const now = new Date()
          const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
          
          set(state => ({
            tables: state.tables.map(t => t.id === tableId ? {
              ...t,
              status: 'occupied' as TableStatus,
              order: {
                id: order.id,
                orderNumber: order.orderNumber,
                total: 0,
                items: 0,
                startTime: timeStr
              },
              reservation: undefined
            } : t),
            isLoading: false,
            lastUpdated: Date.now()
          }))
          
          return { orderId: order.id }
        } catch (error) {
          console.error('Error opening table:', error)
          set({ error: 'ไม่สามารถเปิดโต๊ะได้', isLoading: false })
          return null
        }
      },
      
      // Close table - clear order and set status
      closeTable: async (tableId) => {
        try {
          set({ isLoading: true, error: null })
          
          // Update table status via API
          const response = await fetch(`${API_BASE}/tables/${tableId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'cleaning' })
          })
          
          if (!response.ok) throw new Error('Failed to close table')
          
          set(state => ({
            tables: state.tables.map(t => t.id === tableId ? {
              ...t,
              status: 'cleaning' as TableStatus,
              order: undefined
            } : t),
            isLoading: false,
            lastUpdated: Date.now()
          }))
          
          return true
        } catch (error) {
          console.error('Error closing table:', error)
          set({ error: 'ไม่สามารถปิดโต๊ะได้', isLoading: false })
          return false
        }
      },
      
      // Update table status
      updateTableStatus: async (tableId, status) => {
        try {
          set({ isLoading: true, error: null })
          
          const response = await fetch(`${API_BASE}/tables/${tableId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
          })
          
          if (!response.ok) throw new Error('Failed to update table status')
          
          set(state => ({
            tables: state.tables.map(t => t.id === tableId ? {
              ...t,
              status,
              order: status === 'available' || status === 'cleaning' ? undefined : t.order,
              reservation: status === 'available' || status === 'occupied' ? undefined : t.reservation
            } : t),
            isLoading: false,
            lastUpdated: Date.now()
          }))
          
          return true
        } catch (error) {
          console.error('Error updating table status:', error)
          set({ error: 'ไม่สามารถอัพเดทสถานะโต๊ะได้', isLoading: false })
          return false
        }
      },
      
      // Make reservation
      makeReservation: async (tableId, reservation) => {
        try {
          set({ isLoading: true, error: null })
          
          // Update local state (can add API call later)
          set(state => ({
            tables: state.tables.map(t => t.id === tableId ? {
              ...t,
              status: 'reserved' as TableStatus,
              reservation
            } : t),
            isLoading: false,
            lastUpdated: Date.now()
          }))
          
          return true
        } catch (error) {
          console.error('Error making reservation:', error)
          set({ error: 'ไม่สามารถจองโต๊ะได้', isLoading: false })
          return false
        }
      },
      
      // Cancel reservation
      cancelReservation: async (tableId) => {
        try {
          set({ isLoading: true, error: null })
          
          // Update table status via API
          const response = await fetch(`${API_BASE}/tables/${tableId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'available' })
          })
          
          if (!response.ok) throw new Error('Failed to cancel reservation')
          
          set(state => ({
            tables: state.tables.map(t => t.id === tableId ? {
              ...t,
              status: 'available' as TableStatus,
              reservation: undefined
            } : t),
            isLoading: false,
            lastUpdated: Date.now()
          }))
          
          return true
        } catch (error) {
          console.error('Error canceling reservation:', error)
          set({ error: 'ไม่สามารถยกเลิกการจองได้', isLoading: false })
          return false
        }
      },
      
      // Fetch tables from API
      fetchTables: async () => {
        try {
          set({ isLoading: true, error: null })
          
          const response = await fetch(`${API_BASE}/tables`)
          if (!response.ok) throw new Error('Failed to fetch tables')
          
          const data = await response.json()
          
          // Transform API data to our Table type
          const tables: Table[] = data.map((t: {
            id: string
            name: string
            seats: number
            status: string
            zoneId?: string
            zone?: { id: string; name: string; color?: string }
            sortOrder: number
            isActive: boolean
            orders?: Array<{
              id: string
              orderNumber: string
              total: number
              items: Array<unknown>
              createdAt: string
              status: string
            }>
          }) => ({
            id: t.id,
            name: t.name,
            seats: t.seats,
            status: t.status as TableStatus,
            zone: t.zone?.name || 'indoor',
            zoneId: t.zoneId,
            sortOrder: t.sortOrder,
            isActive: t.isActive,
            order: t.orders && t.orders.length > 0 && t.orders.find((o: { status: string }) => o.status !== 'paid' && o.status !== 'cancelled')
              ? {
                  id: t.orders[0].id,
                  orderNumber: t.orders[0].orderNumber,
                  total: t.orders[0].total,
                  items: t.orders[0].items?.length || 0,
                  startTime: new Date(t.orders[0].createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
                }
              : undefined
          }))
          
          set({ tables, isLoading: false, lastUpdated: Date.now() })
        } catch (error) {
          console.error('Error fetching tables:', error)
          set({ error: 'ไม่สามารถโหลดข้อมูลโต๊ะได้', isLoading: false })
        }
      },
      
      // Fetch zones from API
      fetchZones: async () => {
        try {
          const response = await fetch(`${API_BASE}/zones`)
          if (!response.ok) throw new Error('Failed to fetch zones')
          
          const data = await response.json()
          set({ zones: data })
        } catch (error) {
          console.error('Error fetching zones:', error)
        }
      },
      
      // Generate QR URL for customer ordering
      generateTableQRUrl: (tableId, tableName) => {
        if (typeof window === 'undefined') return ''
        const baseUrl = window.location.origin
        return `${baseUrl}/order/${tableId}?name=${encodeURIComponent(tableName)}`
      }
    }),
    {
      name: 'table-store',
      partialize: (state) => ({
        tables: state.tables,
        zones: state.zones,
        lastUpdated: state.lastUpdated
      }),
    }
  )
)

// Helper hooks
export const useTablesByZone = (zoneId: string | null) => {
  const tables = useTableStore(state => state.tables)
  if (!zoneId || zoneId === 'all') return tables
  return tables.filter(t => t.zone === zoneId || t.zoneId === zoneId)
}

export const useTableStats = () => {
  const tables = useTableStore(state => state.tables)
  return {
    total: tables.length,
    available: tables.filter(t => t.status === 'available').length,
    occupied: tables.filter(t => t.status === 'occupied').length,
    reserved: tables.filter(t => t.status === 'reserved').length,
    cleaning: tables.filter(t => t.status === 'cleaning').length,
  }
}

export const useTable = (tableId: string) => {
  return useTableStore(state => state.tables.find(t => t.id === tableId))
}
