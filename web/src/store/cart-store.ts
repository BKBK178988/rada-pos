import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useSettingsStore } from './settings-store'

export interface CartItem {
  id: string
  productId: string
  variantId?: string
  name: string
  sku: string
  quantity: number
  unitPrice: number
  originalPrice?: number
  discountAmount: number
  discountPercent: number
  discountReason?: string
  modifiers?: {
    id: string
    name: string
    price: number
  }[]
  notes?: string
  isTaxable: boolean
  taxRate: number
}

export interface CartCustomer {
  id: string
  name: string
  phone?: string
  email?: string
  membershipTierId?: string
  pointsBalance: number
}

export interface CartState {
  // Items
  items: CartItem[]
  
  // Customer
  customer: CartCustomer | null
  
  // Table (for restaurant)
  tableId: string | null
  tableName: string | null
  guestCount: number
  
  // Order type
  orderType: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY' | null
  
  // Discount
  discountType: 'PERCENT' | 'AMOUNT' | null
  discountValue: number
  discountReason: string | null
  
  // Notes
  notes: string
  
  // Hold
  isHeld: boolean
  holdName: string | null
  
  // Calculated values
  subtotal: number
  itemDiscountTotal: number
  cartDiscountAmount: number
  taxAmount: number
  serviceCharge: number
  grandTotal: number
  itemCount: number
}

interface CartActions {
  // Item actions
  addItem: (item: Omit<CartItem, 'id'>) => void
  updateItem: (id: string, updates: Partial<CartItem>) => void
  removeItem: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  applyItemDiscount: (id: string, discountType: 'PERCENT' | 'AMOUNT', value: number, reason?: string) => void
  clearItemDiscount: (id: string) => void
  
  // Customer actions
  setCustomer: (customer: CartCustomer | null) => void
  
  // Table actions
  setTable: (tableId: string | null, tableName: string | null) => void
  setGuestCount: (count: number) => void
  
  // Order type
  setOrderType: (type: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY' | null) => void
  
  // Discount actions
  applyCartDiscount: (type: 'PERCENT' | 'AMOUNT', value: number, reason?: string) => void
  clearCartDiscount: () => void
  
  // Notes
  setNotes: (notes: string) => void
  
  // Hold
  holdCart: (name: string) => void
  unholdCart: () => void
  
  // Cart actions
  clearCart: () => void
  recalculate: () => void
}

const calculateTotals = (state: CartState): Partial<CartState> => {
  // Get VAT settings from settings store
  const settingsState = useSettingsStore.getState()
  const { showVat, vatRate, vatMode } = settingsState.receiptSettings
  
  const subtotal = state.items.reduce((sum, item) => {
    const modifiersTotal = item.modifiers?.reduce((m, mod) => m + mod.price, 0) || 0
    return sum + (item.unitPrice + modifiersTotal) * item.quantity
  }, 0)
  
  const itemDiscountTotal = state.items.reduce((sum, item) => sum + item.discountAmount * item.quantity, 0)
  
  let cartDiscountAmount = 0
  if (state.discountType === 'PERCENT') {
    cartDiscountAmount = (subtotal - itemDiscountTotal) * (state.discountValue / 100)
  } else if (state.discountType === 'AMOUNT') {
    cartDiscountAmount = state.discountValue
  }
  
  const afterDiscount = subtotal - itemDiscountTotal - cartDiscountAmount
  
  // Calculate VAT based on mode
  let taxAmount = 0
  let displaySubtotal = afterDiscount
  
  if (showVat && vatRate > 0) {
    if (vatMode === 'inclusive') {
      // ราคารวม VAT แล้ว - แยก VAT ออกจากราคา
      // ราคาจริง = ราคาขาย / (1 + vatRate/100)
      // VAT = ราคาขาย - ราคาจริง
      const priceBeforeVat = afterDiscount / (1 + vatRate / 100)
      taxAmount = afterDiscount - priceBeforeVat
      displaySubtotal = priceBeforeVat
    } else if (vatMode === 'exclusive') {
      // ราคาไม่รวม VAT - บวก VAT เพิ่ม
      taxAmount = afterDiscount * (vatRate / 100)
      displaySubtotal = afterDiscount
    }
    // vatMode === 'none' → taxAmount = 0
  }
  
  const serviceCharge = state.orderType === 'DINE_IN' ? afterDiscount * 0.10 : 0
  
  // grandTotal ขึ้นอยู่กับ mode
  let grandTotal
  if (vatMode === 'inclusive') {
    // ราคารวม VAT แล้ว ไม่ต้องบวกเพิ่ม
    grandTotal = afterDiscount + serviceCharge
  } else {
    // ราคาไม่รวม VAT หรือไม่มี VAT
    grandTotal = afterDiscount + taxAmount + serviceCharge
  }
  
  const itemCount = state.items.reduce((sum, item) => sum + item.quantity, 0)
  
  return {
    subtotal: Math.round(displaySubtotal * 100) / 100,
    itemDiscountTotal: Math.round(itemDiscountTotal * 100) / 100,
    cartDiscountAmount: Math.round(cartDiscountAmount * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    serviceCharge: Math.round(serviceCharge * 100) / 100,
    grandTotal: Math.round(grandTotal * 100) / 100,
    itemCount,
  }
}

const initialState: CartState = {
  items: [],
  customer: null,
  tableId: null,
  tableName: null,
  guestCount: 1,
  orderType: null,
  discountType: null,
  discountValue: 0,
  discountReason: null,
  notes: '',
  isHeld: false,
  holdName: null,
  subtotal: 0,
  itemDiscountTotal: 0,
  cartDiscountAmount: 0,
  taxAmount: 0,
  serviceCharge: 0,
  grandTotal: 0,
  itemCount: 0,
}

// Generate unique ID (fallback for browsers without crypto.randomUUID)
const generateId = (): string => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback: generate a random ID
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 15)
}

export const useCartStore = create<CartState & CartActions>()(
  persist(
    (set, get) => ({
      ...initialState,
      
      addItem: (item) => {
        const id = generateId()
        set((state) => {
          // Check if same product exists
          const existingIndex = state.items.findIndex(
            i => i.productId === item.productId && 
                 i.variantId === item.variantId &&
                 JSON.stringify(i.modifiers) === JSON.stringify(item.modifiers)
          )
          
          let newItems: CartItem[]
          if (existingIndex >= 0) {
            newItems = [...state.items]
            newItems[existingIndex] = {
              ...newItems[existingIndex],
              quantity: newItems[existingIndex].quantity + item.quantity,
            }
          } else {
            newItems = [...state.items, { ...item, id }]
          }
          
          const newState = { ...state, items: newItems }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      updateItem: (id, updates) => {
        set((state) => {
          const newItems = state.items.map(item =>
            item.id === id ? { ...item, ...updates } : item
          )
          const newState = { ...state, items: newItems }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      removeItem: (id) => {
        set((state) => {
          const newItems = state.items.filter(item => item.id !== id)
          const newState = { ...state, items: newItems }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id)
          return
        }
        set((state) => {
          const newItems = state.items.map(item =>
            item.id === id ? { ...item, quantity } : item
          )
          const newState = { ...state, items: newItems }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      applyItemDiscount: (id, discountType, value, reason) => {
        set((state) => {
          const newItems = state.items.map(item => {
            if (item.id !== id) return item
            
            let discountAmount = 0
            let discountPercent = 0
            
            if (discountType === 'PERCENT') {
              discountPercent = value
              discountAmount = item.unitPrice * (value / 100)
            } else {
              discountAmount = value
              discountPercent = (value / item.unitPrice) * 100
            }
            
            return {
              ...item,
              discountAmount,
              discountPercent,
              discountReason: reason,
            }
          })
          const newState = { ...state, items: newItems }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      clearItemDiscount: (id) => {
        set((state) => {
          const newItems = state.items.map(item =>
            item.id === id
              ? { ...item, discountAmount: 0, discountPercent: 0, discountReason: undefined }
              : item
          )
          const newState = { ...state, items: newItems }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      setCustomer: (customer) => set({ customer }),
      
      setTable: (tableId, tableName) => set({ tableId, tableName }),
      
      setGuestCount: (guestCount) => set({ guestCount }),
      
      setOrderType: (orderType) => {
        set((state) => {
          const newState = { ...state, orderType }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      applyCartDiscount: (type, value, reason) => {
        set((state) => {
          const newState = {
            ...state,
            discountType: type,
            discountValue: value,
            discountReason: reason || null,
          }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      clearCartDiscount: () => {
        set((state) => {
          const newState = {
            ...state,
            discountType: null,
            discountValue: 0,
            discountReason: null,
          }
          return { ...newState, ...calculateTotals(newState) }
        })
      },
      
      setNotes: (notes) => set({ notes }),
      
      holdCart: (name) => set({ isHeld: true, holdName: name }),
      
      unholdCart: () => set({ isHeld: false, holdName: null }),
      
      clearCart: () => set(initialState),
      
      recalculate: () => {
        set((state) => ({ ...state, ...calculateTotals(state) }))
      },
    }),
    {
      name: 'rada-pos-cart',
    }
  )
)
