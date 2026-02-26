"use client"

import { useState, useEffect } from "react"
// Use native img instead of Next.js Image for better compatibility with ngrok
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  X, 
  Send,
  Clock,
  CheckCircle,
  AlertCircle,
  ChefHat,
  Utensils,
  Coffee,
  ChevronLeft,
  ChevronRight,
  Bell,
  Receipt,
  Check
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal, ModalFooter } from "@/components/ui/modal"
import { formatCurrency } from "@/lib/utils"
import { useSettingsStore } from "@/store/settings-store"

// Cart Item type
interface CartItem {
  productId: string
  name: string
  price: number
  quantity: number
  note?: string
}

// Order Item from API
interface OrderItem {
  id: string
  name: string
  quantity: number
  price: number
  total: number
  note?: string
  status?: string
}

// Order from API
interface Order {
  id: string
  orderNumber: string
  status: string
  total: number
  items: OrderItem[]
  createdAt: string
}

// Product from API
interface Product {
  id: string
  name: string
  price: number
  categoryId?: string
  imageUrl?: string
  description?: string
  isActive: boolean
}

// Category from API
interface Category {
  id: string
  name: string
  icon?: string
  color?: string
  isActive: boolean
}

// Table from API
interface TableInfo {
  id: string
  name: string
  seats: number
  status: string
  zone?: {
    name: string
  }
}

// Status config
const ORDER_STATUS: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  pending: { label: "รอยืนยัน", color: "text-yellow-600", bg: "bg-yellow-50", icon: Clock },
  confirmed: { label: "ยืนยันแล้ว", color: "text-blue-600", bg: "bg-blue-50", icon: CheckCircle },
  preparing: { label: "กำลังทำ", color: "text-orange-600", bg: "bg-orange-50", icon: ChefHat },
  ready: { label: "พร้อมเสิร์ฟ", color: "text-green-600", bg: "bg-green-50", icon: Utensils },
  served: { label: "เสิร์ฟแล้ว", color: "text-gray-600", bg: "bg-gray-50", icon: CheckCircle },
}

interface OrderClientProps {
  tableId: string
  tableName: string
  initialTable: TableInfo | null
  initialCategories: Category[]
  initialProducts: Product[]
  initialOrders: Order[]
}

export default function OrderClient({
  tableId,
  tableName,
  initialTable,
  initialCategories,
  initialProducts,
  initialOrders
}: OrderClientProps) {
  const [table] = useState<TableInfo | null>(initialTable)
  const [categories] = useState<Category[]>(initialCategories)
  const [products] = useState<Product[]>(initialProducts)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [cart, setCart] = useState<CartItem[]>([])
  const [showCart, setShowCart] = useState(false)
  const [showOrderStatus, setShowOrderStatus] = useState(false)
  const [currentOrders, setCurrentOrders] = useState<Order[]>(initialOrders)
  const [isSending, setIsSending] = useState(false)
  const [orderSuccess, setOrderSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [itemNote, setItemNote] = useState<{ id: string; note: string } | null>(null)
  
  // Call staff and check bill state
  const [isCallingStaff, setIsCallingStaff] = useState(false)
  const [staffCallSuccess, setStaffCallSuccess] = useState(false)
  const [isRequestingBill, setIsRequestingBill] = useState(false)
  const [billRequestSuccess, setBillRequestSuccess] = useState(false)
  
  // Promotion slider state
  const [currentPromoIndex, setCurrentPromoIndex] = useState(0)
  const [isHydrated, setIsHydrated] = useState(false)
  const { promotionSettings } = useSettingsStore()
  
  // Handle hydration
  useEffect(() => {
    setIsHydrated(true)
  }, [])
  
  // Get active promotions - safe access
  const activePromotions = isHydrated && promotionSettings?.promotions 
    ? promotionSettings.promotions.filter(p => p.isActive) 
    : []

  // Poll for order status updates
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const ordersRes = await fetch(`/api/orders?tableId=${tableId}`, {
          headers: { 'ngrok-skip-browser-warning': 'true' }
        })
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json()
          setCurrentOrders(ordersData.filter((o: Order) => 
            o.status !== 'paid' && o.status !== 'cancelled'
          ))
        }
      } catch (err) {
        console.error("Error polling orders:", err)
      }
    }, 10000)

    return () => clearInterval(interval)
  }, [tableId])

  // Auto slide promotions
  useEffect(() => {
    if (!promotionSettings?.autoSlide || activePromotions.length <= 1) return

    const interval = setInterval(() => {
      setCurrentPromoIndex(prev => (prev + 1) % activePromotions.length)
    }, (promotionSettings.slideInterval || 5) * 1000)

    return () => clearInterval(interval)
  }, [activePromotions.length, promotionSettings?.autoSlide, promotionSettings?.slideInterval])

  // Filter products by category
  const filteredProducts = selectedCategory
    ? products.filter(p => p.categoryId === selectedCategory)
    : products

  // Cart calculations
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  // Add to cart
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id)
      if (existing) {
        return prev.map(item =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prev, {
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: 1
      }]
    })
  }

  // Update quantity
  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.productId === productId) {
          const newQty = item.quantity + delta
          if (newQty <= 0) return null
          return { ...item, quantity: newQty }
        }
        return item
      }).filter((item): item is CartItem => item !== null)
    })
  }

  // Add note to item
  const addNote = (productId: string, note: string) => {
    setCart(prev => prev.map(item =>
      item.productId === productId ? { ...item, note } : item
    ))
    setItemNote(null)
  }

  // Remove from cart
  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.productId !== productId))
  }

  // Send order
  const sendOrder = async () => {
    if (cart.length === 0 || isSending) return

    try {
      setIsSending(true)
      setError(null)

      // Get latest orders to check for existing order
      const checkOrdersRes = await fetch(`/api/orders?tableId=${tableId}`, {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      })
      
      let existingOrder = null
      if (checkOrdersRes.ok) {
        const ordersData = await checkOrdersRes.json()
        existingOrder = ordersData.find((o: Order) => 
          o.status !== 'paid' && o.status !== 'cancelled'
        )
      }

      if (existingOrder) {
        // Add items to existing order
        const response = await fetch(`/api/orders/${existingOrder.id}/items`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true'
          },
          body: JSON.stringify({
            items: cart.map(item => ({
              productId: item.productId,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              total: item.price * item.quantity,
              note: item.note
            }))
          })
        })

        if (!response.ok) throw new Error('Failed to add items')
      } else {
        // Create new order
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true'
          },
          body: JSON.stringify({
            tableId: tableId,
            orderType: 'dine_in',
            status: 'pending',
            subtotal: cartTotal,
            total: cartTotal,
            items: cart.map(item => ({
              productId: item.productId,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              total: item.price * item.quantity,
              note: item.note
            }))
          })
        })

        if (!response.ok) throw new Error('Failed to create order')
      }

      // Clear cart and show success
      setCart([])
      setShowCart(false)
      setOrderSuccess(true)

      // Refresh orders
      const ordersRes = await fetch(`/api/orders?tableId=${tableId}`, {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      })
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json()
        setCurrentOrders(ordersData.filter((o: Order) => 
          o.status !== 'paid' && o.status !== 'cancelled'
        ))
      }

      // Hide success message after 3 seconds
      setTimeout(() => setOrderSuccess(false), 3000)
    } catch (err) {
      console.error("Error sending order:", err)
      setError("ไม่สามารถส่งออเดอร์ได้ กรุณาลองใหม่")
    } finally {
      setIsSending(false)
    }
  }

  // Call staff function
  const callStaff = async () => {
    try {
      setIsCallingStaff(true)
      
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          type: 'call_staff',
          title: 'ลูกค้าเรียก',
          message: `${table?.name || tableName} ต้องการความช่วยเหลือ`,
          tableId: tableId,
          tableName: table?.name || tableName
        })
      })

      setStaffCallSuccess(true)
      setTimeout(() => setStaffCallSuccess(false), 3000)
    } catch (err) {
      console.error("Error calling staff:", err)
      setError("ไม่สามารถเรียกพนักงานได้ กรุณาลองใหม่")
    } finally {
      setIsCallingStaff(false)
    }
  }

  // Request bill function
  const requestBill = async () => {
    try {
      setIsRequestingBill(true)
      setError(null)
      
      const response = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          type: 'request_bill',
          title: 'ขอเช็คบิล',
          message: `${table?.name || tableName} ต้องการเช็คบิล`,
          tableId: tableId,
          tableName: table?.name || tableName,
          orderId: currentOrders[0]?.id
        })
      })

      if (!response.ok) {
        throw new Error('Failed to request bill')
      }

      setBillRequestSuccess(true)
      setTimeout(() => setBillRequestSuccess(false), 3000)
    } catch (err) {
      console.error("Error requesting bill:", err)
      setError("ไม่สามารถขอบิลได้ กรุณาลองใหม่")
    } finally {
      setIsRequestingBill(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col" style={{ minHeight: '100vh', backgroundColor: '#f3f4f6', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header className="bg-blue-600 text-white p-4 shadow-lg sticky top-0 z-40" style={{ backgroundColor: '#2563eb', color: 'white', padding: '1rem', position: 'sticky', top: 0, zIndex: 40 }}>
        <div className="flex items-center justify-between" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 className="text-xl font-bold" style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{table?.name || tableName}</h1>
            <p className="text-sm text-blue-100" style={{ fontSize: '0.875rem', color: '#dbeafe' }}>
              {table?.zone?.name || 'Rada Restaurant'} • สั่งอาหารออนไลน์
            </p>
          </div>
          <div className="flex gap-2" style={{ display: 'flex', gap: '0.5rem' }}>
            {currentOrders.length > 0 && (
              <button
                onClick={() => setShowOrderStatus(true)}
                className="relative p-2 bg-blue-500 rounded-full"
              >
                <Clock className="h-6 w-6" />
                <span className="absolute -top-1 -right-1 bg-yellow-400 text-blue-900 text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {currentOrders.length}
                </span>
              </button>
            )}
            <button
              onClick={() => setShowCart(true)}
              className="relative p-2 bg-blue-500 rounded-full"
            >
              <ShoppingCart className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Promotion Banner */}
      {promotionSettings?.showOnOrderPage && activePromotions.length > 0 && (
        <div className="relative bg-linear-to-r from-orange-500 to-red-500 overflow-hidden">
          <div className="relative h-32 md:h-40">
            {activePromotions.map((promo, index) => (
              <div
                key={promo.id}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  index === currentPromoIndex ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {promo.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={promo.imageUrl}
                    alt={promo.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0 }}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full p-4">
                    <div className="text-center text-white">
                      <h3 className="text-lg font-bold">{promo.title}</h3>
                      {promo.description && (
                        <p className="text-sm opacity-90">{promo.description}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          
          {activePromotions.length > 1 && (
            <>
              <button
                onClick={() => setCurrentPromoIndex(prev => 
                  prev === 0 ? activePromotions.length - 1 : prev - 1
                )}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-black/30 rounded-full text-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => setCurrentPromoIndex(prev => 
                  (prev + 1) % activePromotions.length
                )}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-black/30 rounded-full text-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                {activePromotions.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentPromoIndex(index)}
                    className={`h-2 w-2 rounded-full transition-colors ${
                      index === currentPromoIndex ? 'bg-white' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Success Message */}
      {orderSuccess && (
        <div className="bg-green-500 text-white p-4 flex items-center justify-center gap-2">
          <CheckCircle className="h-5 w-5" />
          <span>ส่งออเดอร์สำเร็จ!</span>
        </div>
      )}

      {/* Staff Call Success */}
      {staffCallSuccess && (
        <div className="bg-blue-500 text-white p-4 flex items-center justify-center gap-2">
          <Bell className="h-5 w-5" />
          <span>เรียกพนักงานแล้ว กรุณารอสักครู่</span>
        </div>
      )}

      {/* Bill Request Success */}
      {billRequestSuccess && (
        <div className="bg-purple-500 text-white p-4 flex items-center justify-center gap-2">
          <Receipt className="h-5 w-5" />
          <span>ขอเช็คบิลแล้ว พนักงานจะมาหาคุณเร็วๆ นี้</span>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-500 text-white p-4 flex items-center justify-center gap-2">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-2">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Categories */}
      <div className="bg-white shadow-sm sticky top-18 z-30" style={{ backgroundColor: 'white', position: 'sticky', top: '72px', zIndex: 30, boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}>
        <div className="flex overflow-x-auto p-2 gap-2 scrollbar-hide" style={{ display: 'flex', overflowX: 'auto', padding: '0.5rem', gap: '0.5rem' }}>
          <button
            onClick={() => setSelectedCategory(null)}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              selectedCategory === null
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
            style={{ 
              flexShrink: 0, 
              padding: '0.5rem 1rem', 
              borderRadius: '9999px', 
              fontSize: '0.875rem',
              fontWeight: 500,
              backgroundColor: selectedCategory === null ? '#2563eb' : '#f3f4f6',
              color: selectedCategory === null ? 'white' : '#374151',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            ทั้งหมด
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-1 ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              style={{ 
                flexShrink: 0, 
                padding: '0.5rem 1rem', 
                borderRadius: '9999px', 
                fontSize: '0.875rem',
                fontWeight: 500,
                backgroundColor: selectedCategory === cat.id ? '#2563eb' : '#f3f4f6',
                color: selectedCategory === cat.id ? 'white' : '#374151',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}
            >
              {cat.icon && <span>{cat.icon}</span>}
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div className="flex-1 p-4" style={{ flex: 1, padding: '1rem' }}>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', 
          gap: '1rem' 
        }}>
          {filteredProducts.map(product => {
            const cartItem = cart.find(item => item.productId === product.id)
            return (
              <div
                key={product.id}
                className="bg-white rounded-xl shadow-sm overflow-hidden"
                style={{ 
                  backgroundColor: 'white', 
                  borderRadius: '0.75rem', 
                  overflow: 'hidden',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                }}
              >
                <div className="relative h-32 bg-gray-100" style={{ position: 'relative', height: '8rem', backgroundColor: '#f3f4f6' }}>
                  {product.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      style={{ 
                        width: '100%', 
                        height: '100%', 
                        objectFit: 'cover',
                        position: 'absolute',
                        top: 0,
                        left: 0
                      }}
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                      <Coffee className="h-12 w-12 text-gray-300" style={{ height: '3rem', width: '3rem', color: '#d1d5db' }} />
                    </div>
                  )}
                </div>
                <div className="p-3" style={{ padding: '0.75rem' }}>
                  <h3 className="font-medium text-sm line-clamp-2" style={{ fontWeight: 500, fontSize: '0.875rem' }}>{product.name}</h3>
                  <p className="text-blue-600 font-bold mt-1" style={{ color: '#2563eb', fontWeight: 'bold', marginTop: '0.25rem' }}>
                    {formatCurrency(product.price)}
                  </p>
                  {cartItem ? (
                    <div className="flex items-center justify-between mt-2" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                      <button
                        onClick={() => updateQuantity(product.id, -1)}
                        className="p-1 rounded-full bg-gray-100 hover:bg-gray-200"
                        style={{ padding: '0.25rem', borderRadius: '9999px', backgroundColor: '#f3f4f6', border: 'none', cursor: 'pointer' }}
                      >
                        <Minus className="h-4 w-4" style={{ height: '1rem', width: '1rem' }} />
                      </button>
                      <span className="font-bold" style={{ fontWeight: 'bold' }}>{cartItem.quantity}</span>
                      <button
                        onClick={() => updateQuantity(product.id, 1)}
                        className="p-1 rounded-full bg-blue-600 text-white hover:bg-blue-700"
                        style={{ padding: '0.25rem', borderRadius: '9999px', backgroundColor: '#2563eb', color: 'white', border: 'none', cursor: 'pointer' }}
                      >
                        <Plus className="h-4 w-4" style={{ height: '1rem', width: '1rem' }} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(product)}
                      className="w-full mt-2 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-1"
                      style={{ 
                        width: '100%', 
                        marginTop: '0.5rem', 
                        padding: '0.5rem', 
                        backgroundColor: '#2563eb', 
                        color: 'white', 
                        borderRadius: '0.5rem', 
                        fontSize: '0.875rem', 
                        fontWeight: 500, 
                        border: 'none', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      <Plus className="h-4 w-4" style={{ height: '1rem', width: '1rem' }} />
                      เพิ่ม
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="sticky bottom-0 bg-white border-t shadow-lg p-4 flex gap-2" style={{ 
        position: 'sticky', 
        bottom: 0, 
        backgroundColor: 'white', 
        borderTop: '1px solid #e5e7eb', 
        padding: '1rem', 
        display: 'flex', 
        gap: '0.5rem',
        boxShadow: '0 -4px 6px rgba(0,0,0,0.1)'
      }}>
        <button
          onClick={callStaff}
          disabled={isCallingStaff}
          className="flex-1 py-3 bg-yellow-500 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-yellow-600 transition-colors disabled:opacity-50"
          style={{ 
            flex: 1, 
            padding: '0.75rem', 
            backgroundColor: '#eab308', 
            color: 'white', 
            borderRadius: '0.75rem', 
            fontWeight: 500, 
            border: 'none', 
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          <Bell className="h-5 w-5" style={{ height: '1.25rem', width: '1.25rem' }} />
          {isCallingStaff ? 'กำลังเรียก...' : 'เรียกพนักงาน'}
        </button>
        <button
          onClick={requestBill}
          disabled={isRequestingBill}
          className="flex-1 py-3 bg-purple-500 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-purple-600 transition-colors disabled:opacity-50"
          style={{ 
            flex: 1, 
            padding: '0.75rem', 
            backgroundColor: '#a855f7', 
            color: 'white', 
            borderRadius: '0.75rem', 
            fontWeight: 500, 
            border: 'none', 
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          <Receipt className="h-5 w-5" style={{ height: '1.25rem', width: '1.25rem' }} />
          {isRequestingBill ? 'กำลังขอ...' : 'ขอเช็คบิล'}
        </button>
      </div>

      {/* Cart Modal */}
      <Modal
        isOpen={showCart}
        onClose={() => setShowCart(false)}
        title="ตะกร้าสินค้า"
        size="lg"
      >
        {cart.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <ShoppingCart className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>ยังไม่มีสินค้าในตะกร้า</p>
          </div>
        ) : (
          <div className="space-y-4">
            {cart.map(item => (
              <div key={item.productId} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <h4 className="font-medium">{item.name}</h4>
                  <p className="text-blue-600 font-bold">{formatCurrency(item.price)}</p>
                  {item.note && (
                    <p className="text-sm text-gray-500 mt-1">📝 {item.note}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.productId, -1)}
                    className="p-1 rounded-full bg-gray-200 hover:bg-gray-300"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-bold">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.productId, 1)}
                    className="p-1 rounded-full bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => setItemNote({ id: item.productId, note: item.note || '' })}
                    className="p-1 text-gray-400 hover:text-blue-600"
                  >
                    📝
                  </button>
                  <button
                    onClick={() => removeFromCart(item.productId)}
                    className="p-1 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          }
        </div>
        )}

        {cart.length > 0 && (
          <>
            <div className="border-t pt-4 mt-4">
              <div className="flex justify-between text-lg font-bold">
                <span>รวมทั้งหมด</span>
                <span className="text-blue-600">{formatCurrency(cartTotal)}</span>
              </div>
            </div>

            <ModalFooter>
              <Button variant="outline" onClick={() => setCart([])}>
                ล้างตะกร้า
              </Button>
              <Button onClick={sendOrder} disabled={isSending}>
                {isSending ? (
                  <>
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                    กำลังส่ง...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    ส่งออเดอร์
                  </>
                )}
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>

      {/* Item Note Modal */}
      <Modal
        isOpen={!!itemNote}
        onClose={() => setItemNote(null)}
        title="เพิ่มหมายเหตุ"
      >
        <Input
          value={itemNote?.note || ''}
          onChange={(e) => setItemNote(prev => prev ? { ...prev, note: e.target.value } : null)}
          placeholder="เช่น ไม่ใส่ผัก, เผ็ดน้อย"
        />
        <ModalFooter>
          <Button variant="outline" onClick={() => setItemNote(null)}>
            ยกเลิก
          </Button>
          <Button onClick={() => itemNote && addNote(itemNote.id, itemNote.note)}>
            <Check className="h-4 w-4 mr-2" />
            บันทึก
          </Button>
        </ModalFooter>
      </Modal>

      {/* Order Status Modal */}
      <Modal
        isOpen={showOrderStatus}
        onClose={() => setShowOrderStatus(false)}
        title="สถานะออเดอร์"
        size="lg"
      >
        {currentOrders.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Clock className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>ยังไม่มีออเดอร์</p>
          </div>
        ) : (
          <div className="space-y-4">
            {currentOrders.map(order => {
              const status = ORDER_STATUS[order.status] || ORDER_STATUS.pending
              const StatusIcon = status.icon
              return (
                <div key={order.id} className="border rounded-lg overflow-hidden">
                  <div className={`p-3 ${status.bg} flex items-center justify-between`}>
                    <div className="flex items-center gap-2">
                      <StatusIcon className={`h-5 w-5 ${status.color}`} />
                      <span className={`font-medium ${status.color}`}>
                        {status.label}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      #{order.orderNumber}
                    </span>
                  </div>
                  <div className="p-3 space-y-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span>
                          {item.name} x{item.quantity}
                          {item.note && <span className="text-gray-400 ml-1">({item.note})</span>}
                        </span>
                        <span className="font-medium">{formatCurrency(item.total)}</span>
                      </div>
                    ))}
                    <div className="border-t pt-2 flex justify-between font-bold">
                      <span>รวม</span>
                      <span className="text-blue-600">{formatCurrency(order.total)}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Modal>
    </div>
  )
}
