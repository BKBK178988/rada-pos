"use client"

import { useState, useEffect, use, useCallback, useRef } from "react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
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
const ORDER_STATUS = {
  pending: { label: "รอยืนยัน", color: "text-yellow-600", bg: "bg-yellow-50", icon: Clock },
  confirmed: { label: "ยืนยันแล้ว", color: "text-blue-600", bg: "bg-blue-50", icon: CheckCircle },
  preparing: { label: "กำลังทำ", color: "text-orange-600", bg: "bg-orange-50", icon: ChefHat },
  ready: { label: "พร้อมเสิร์ฟ", color: "text-green-600", bg: "bg-green-50", icon: Utensils },
  served: { label: "เสิร์ฟแล้ว", color: "text-gray-600", bg: "bg-gray-50", icon: CheckCircle },
}

export default function CustomerOrderPage({ params }: { params: Promise<{ tableId: string }> }) {
  const resolvedParams = use(params)
  const searchParams = useSearchParams()
  const tableName = searchParams.get("name") || "โต๊ะ"
  
  const [table, setTable] = useState<TableInfo | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [cart, setCart] = useState<CartItem[]>([])
  const [showCart, setShowCart] = useState(false)
  const [showOrderStatus, setShowOrderStatus] = useState(false)
  const [currentOrders, setCurrentOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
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

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true)
        
        // Headers to bypass ngrok browser warning
        const fetchHeaders = {
          'ngrok-skip-browser-warning': 'true',
        }
        
        // Fetch table info
        const tableRes = await fetch(`/api/tables/${resolvedParams.tableId}`, { headers: fetchHeaders })
        if (tableRes.ok) {
          const tableData = await tableRes.json()
          setTable(tableData)
        }

        // Fetch categories
        const catRes = await fetch("/api/categories", { headers: fetchHeaders })
        if (catRes.ok) {
          const catData = await catRes.json()
          setCategories(catData.filter((c: Category) => c.isActive))
        }

        // Fetch products
        const prodRes = await fetch("/api/products", { headers: fetchHeaders })
        if (prodRes.ok) {
          const prodData = await prodRes.json()
          setProducts(prodData.filter((p: Product) => p.isActive))
        }

        // Fetch existing orders for this table
        const ordersRes = await fetch(`/api/orders?tableId=${resolvedParams.tableId}`, { headers: fetchHeaders })
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json()
          setCurrentOrders(ordersData.filter((o: Order) => 
            o.status !== 'paid' && o.status !== 'cancelled'
          ))
        }

        setIsLoading(false)
      } catch (err) {
        console.error("Error loading data:", err)
        setError("ไม่สามารถโหลดข้อมูลได้")
        setIsLoading(false)
      }
    }

    loadData()

    // Poll for order status updates
    const interval = setInterval(async () => {
      try {
        const ordersRes = await fetch(`/api/orders?tableId=${resolvedParams.tableId}`, {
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
    }, 10000) // Poll every 10 seconds

    return () => clearInterval(interval)
  }, [resolvedParams.tableId])

  // Preload promotion images
  const imagesLoaded = useRef<Set<string>>(new Set())
  useEffect(() => {
    activePromotions.forEach(promo => {
      if (promo.imageUrl && !imagesLoaded.current.has(promo.imageUrl)) {
        const img = new window.Image()
        img.src = promo.imageUrl
        img.onload = () => imagesLoaded.current.add(promo.imageUrl)
      }
    })
  }, [activePromotions])

  // Auto-slide promotions with stable reference
  const promoCount = activePromotions.length
  useEffect(() => {
    if (!promotionSettings.autoSlide || promoCount <= 1) return
    
    const slideInterval = setInterval(() => {
      setCurrentPromoIndex(prev => (prev + 1) % promoCount)
    }, promotionSettings.slideInterval)
    
    return () => clearInterval(slideInterval)
  }, [promotionSettings.autoSlide, promotionSettings.slideInterval, promoCount])

  // Promotion slider handlers - memoized
  const nextPromo = useCallback(() => {
    setCurrentPromoIndex(prev => (prev + 1) % promoCount)
  }, [promoCount])
  
  const prevPromo = useCallback(() => {
    setCurrentPromoIndex(prev => (prev - 1 + promoCount) % promoCount)
  }, [promoCount])

  // Filter products by category
  const filteredProducts = selectedCategory
    ? products.filter(p => p.categoryId === selectedCategory)
    : products

  // Cart total
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0)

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
    setCart(prev =>
      prev.map(item =>
        item.productId === productId
          ? { ...item, quantity: Math.max(0, item.quantity + delta) }
          : item
      ).filter(item => item.quantity > 0)
    )
  }

  // Remove from cart
  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.productId !== productId))
  }

  // Add note to item
  const addNote = (productId: string, note: string) => {
    setCart(prev =>
      prev.map(item =>
        item.productId === productId
          ? { ...item, note }
          : item
      )
    )
    setItemNote(null)
  }

  // Send order
  const sendOrder = async () => {
    if (cart.length === 0 || isSending) return

    try {
      setIsSending(true)
      setError(null)

      // Get latest orders to check for existing order
      const checkOrdersRes = await fetch(`/api/orders?tableId=${resolvedParams.tableId}`, {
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
            tableId: resolvedParams.tableId,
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
      const ordersRes = await fetch(`/api/orders?tableId=${resolvedParams.tableId}`)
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
      
      // Send notification to staff
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          type: 'CALL_STAFF',
          tableId: resolvedParams.tableId,
          tableName: table?.name || tableName,
          message: `โต๊ะ ${table?.name || tableName} เรียกพนักงาน`,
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
      
      // Send notification to staff
      const response = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          type: 'REQUEST_BILL',
          tableId: resolvedParams.tableId,
          tableName: table?.name || tableName,
          message: `โต๊ะ ${table?.name || tableName} ขอเช็คบิล`,
          orderIds: currentOrders.map(o => o.id),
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

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">กำลังโหลด...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-blue-600 text-white p-4 shadow-lg sticky top-0 z-40">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{table?.name || tableName}</h1>
            <p className="text-sm text-blue-100">
              {table?.zone?.name || 'Rada Restaurant'} • สั่งอาหารออนไลน์
            </p>
          </div>
          <div className="flex gap-2">
            {currentOrders.length > 0 && (
              <button
                onClick={() => setShowOrderStatus(true)}
                className="relative p-2 bg-blue-500 rounded-lg hover:bg-blue-400 transition-colors"
              >
                <Clock className="h-6 w-6" />
                <span className="absolute -top-1 -right-1 bg-green-500 text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {currentOrders.length}
                </span>
              </button>
            )}
            <button
              onClick={() => setShowCart(true)}
              className="relative p-2 bg-blue-500 rounded-lg hover:bg-blue-400 transition-colors"
            >
              <ShoppingCart className="h-6 w-6" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Success Toast */}
      {orderSuccess && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-bounce">
          <div className="bg-green-500 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            ส่งออเดอร์สำเร็จ!
          </div>
        </div>
      )}

      {/* Error Toast */}
      {error && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50">
          <div className="bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            {error}
            <button onClick={() => setError(null)} className="ml-2">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Promotion Banner */}
      {promotionSettings.enabled && promotionSettings.showOnOrderPage && activePromotions.length > 0 && (
        <div className="relative overflow-hidden shadow-lg bg-gray-900">
          {/* Aspect ratio container */}
          <div className="relative w-full" style={{ aspectRatio: '16/7' }}>
            {activePromotions.map((promo, index) => {
              const isActive = index === currentPromoIndex
              return (
                <div
                  key={promo.id}
                  className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                    isActive 
                      ? 'opacity-100 z-10' 
                      : 'opacity-0 z-0 pointer-events-none'
                  }`}
                  style={{ 
                    transform: 'translateZ(0)',
                    backfaceVisibility: 'hidden'
                  }}
                  aria-hidden={!isActive}
                >
                  {promo.imageUrl ? (
                    <>
                      {/* Background Image */}
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                        <Image
                          src={promo.imageUrl}
                          alt={promo.title}
                          fill
                          className="object-contain"
                          priority={index === 0}
                          sizes="100vw"
                        />
                      </div>
                      {/* Bottom overlay for text */}
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent py-4 px-6">
                        <div className="text-center max-w-2xl mx-auto">
                          <h3 className="text-lg md:text-xl lg:text-2xl font-bold text-white drop-shadow-lg">
                            {promo.title}
                          </h3>
                          {promo.description && (
                            <p className="text-xs md:text-sm text-white/90 mt-1 drop-shadow line-clamp-2">
                              {promo.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    /* No image - colorful gradient background */
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500 via-red-500 to-pink-500 flex flex-col items-center justify-center p-6">
                      <div className="text-center max-w-lg">
                        <div className="inline-block mb-2">
                          <span className="text-4xl md:text-5xl">🎉</span>
                        </div>
                        <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white drop-shadow-lg">
                          {promo.title}
                        </h3>
                        {promo.description && (
                          <p className="text-sm md:text-base text-white/95 mt-2 drop-shadow leading-relaxed">
                            {promo.description}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            
            {/* Navigation arrows */}
            {activePromotions.length > 1 && (
              <>
                <button
                  onClick={prevPromo}
                  className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-20 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full p-2 md:p-2.5 shadow-lg"
                  type="button"
                >
                  <ChevronLeft className="h-4 w-4 md:h-5 md:w-5 text-white" />
                </button>
                <button
                  onClick={nextPromo}
                  className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-20 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full p-2 md:p-2.5 shadow-lg"
                  type="button"
                >
                  <ChevronRight className="h-4 w-4 md:h-5 md:w-5 text-white" />
                </button>
              </>
            )}
            
            {/* Dots indicator */}
            {activePromotions.length > 1 && (
              <div className="absolute bottom-12 md:bottom-14 left-1/2 -translate-x-1/2 z-20 flex gap-1.5 md:gap-2 bg-black/30 backdrop-blur-sm px-2 md:px-3 py-1 md:py-1.5 rounded-full">
                {activePromotions.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentPromoIndex(index)}
                    type="button"
                    className={`rounded-full transition-all duration-300 ${
                      index === currentPromoIndex 
                        ? 'w-5 md:w-6 h-2 bg-white shadow-md' 
                        : 'w-2 h-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Categories */}
      <div className="bg-white shadow-sm sticky top-16 z-30">
        <div className="flex overflow-x-auto p-2 gap-2 no-scrollbar">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-full whitespace-nowrap transition-colors ${
              !selectedCategory
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            ทั้งหมด
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-full whitespace-nowrap transition-colors flex items-center gap-1 ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat.icon && <span>{cat.icon}</span>}
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div className="flex-1 p-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProducts.map(product => (
            <div
              key={product.id}
              className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="aspect-square bg-gray-100 flex items-center justify-center text-4xl relative">
                {product.imageUrl ? (
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <Coffee className="h-12 w-12 text-gray-300" />
                )}
              </div>
              <div className="p-3">
                <h3 className="font-medium text-gray-800 truncate">{product.name}</h3>
                <p className="text-blue-600 font-bold">{formatCurrency(product.price)}</p>
                <button
                  onClick={() => addToCart(product)}
                  className="mt-2 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  เพิ่ม
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Coffee className="h-16 w-16 mx-auto mb-4 text-gray-300" />
            <p>ไม่พบสินค้า</p>
          </div>
        )}
      </div>

      {/* Cart Button (fixed) */}
      {cart.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40">
          <button
            onClick={() => setShowCart(true)}
            className="w-full bg-blue-600 text-white py-4 rounded-xl shadow-lg flex items-center justify-between px-6 hover:bg-blue-700 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              ดูตะกร้า ({cartItemCount} รายการ)
            </span>
            <span className="font-bold">{formatCurrency(cartTotal)}</span>
          </button>
        </div>
      )}

      {/* Cart Modal */}
      <Modal
        isOpen={showCart}
        onClose={() => setShowCart(false)}
        title="ตะกร้าสินค้า"
      >
        <div className="space-y-4 max-h-[60vh] overflow-auto">
          {cart.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>ยังไม่มีสินค้าในตะกร้า</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.productId} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <h4 className="font-medium text-gray-800">{item.name}</h4>
                  <p className="text-blue-600">{formatCurrency(item.price)}</p>
                  {item.note && (
                    <p className="text-xs text-gray-500 mt-1">📝 {item.note}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.productId, -1)}
                    className="p-1 bg-gray-200 rounded-full hover:bg-gray-300"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-medium">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.productId, 1)}
                    className="p-1 bg-gray-200 rounded-full hover:bg-gray-300"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatCurrency(item.price * item.quantity)}</p>
                  <button
                    onClick={() => setItemNote({ id: item.productId, note: item.note || '' })}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    เพิ่มโน้ต
                  </button>
                </div>
                <button
                  onClick={() => removeFromCart(item.productId)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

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
            บันทึก
          </Button>
        </ModalFooter>
      </Modal>

      {/* Order Status Modal */}
      <Modal
        isOpen={showOrderStatus}
        onClose={() => setShowOrderStatus(false)}
        title="สถานะออเดอร์"
      >
        <div className="space-y-4 max-h-[60vh] overflow-auto">
          {currentOrders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>ยังไม่มีออเดอร์</p>
            </div>
          ) : (
            currentOrders.map(order => {
              const statusConfig = ORDER_STATUS[order.status as keyof typeof ORDER_STATUS] || ORDER_STATUS.pending
              const StatusIcon = statusConfig.icon
              
              return (
                <div key={order.id} className={`p-4 rounded-lg ${statusConfig.bg}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <StatusIcon className={`h-5 w-5 ${statusConfig.color}`} />
                      <span className={`font-medium ${statusConfig.color}`}>
                        {statusConfig.label}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      #{order.orderNumber}
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span>
                          {item.name} x{item.quantity}
                          {item.note && <span className="text-gray-400 ml-1">({item.note})</span>}
                        </span>
                        <span>{formatCurrency(item.total)}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="border-t mt-3 pt-2 flex justify-between font-medium">
                    <span>รวม</span>
                    <span>{formatCurrency(order.total)}</span>
                  </div>
                </div>
              )
            })
          )}
        </div>

        <ModalFooter>
          <Button variant="outline" onClick={() => setShowOrderStatus(false)}>
            ปิด
          </Button>
        </ModalFooter>
      </Modal>

      {/* Floating Action Buttons - Call Staff & Request Bill */}
      <div className="fixed bottom-20 left-4 z-40 flex flex-col gap-3">
        {/* Call Staff Button */}
        <button
          onClick={callStaff}
          disabled={isCallingStaff || staffCallSuccess}
          className={`flex items-center gap-2 px-4 py-3 rounded-full shadow-lg transition-all duration-300 ${
            staffCallSuccess 
              ? 'bg-green-500 text-white' 
              : 'bg-amber-500 hover:bg-amber-600 text-white'
          } ${isCallingStaff ? 'opacity-70' : ''}`}
        >
          {isCallingStaff ? (
            <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
          ) : staffCallSuccess ? (
            <Check className="h-5 w-5" />
          ) : (
            <Bell className="h-5 w-5" />
          )}
          <span className="font-medium">
            {staffCallSuccess ? 'เรียกแล้ว!' : 'เรียกพนักงาน'}
          </span>
        </button>

        {/* Request Bill Button */}
        <button
          onClick={requestBill}
          disabled={isRequestingBill || billRequestSuccess}
          className={`flex items-center gap-2 px-4 py-3 rounded-full shadow-lg transition-all duration-300 ${
            billRequestSuccess 
              ? 'bg-green-500 text-white' 
              : 'bg-blue-500 hover:bg-blue-600 text-white'
          } ${isRequestingBill ? 'opacity-70' : ''}`}
        >
          {isRequestingBill ? (
            <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
          ) : billRequestSuccess ? (
            <Check className="h-5 w-5" />
          ) : (
            <Receipt className="h-5 w-5" />
          )}
          <span className="font-medium">
            {billRequestSuccess ? 'แจ้งแล้ว!' : 'ขอเช็คบิล'}
          </span>
        </button>
      </div>

      {/* Bottom padding for cart button */}
      {cart.length > 0 && <div className="h-24" />}

      {/* Hide scrollbar style */}
      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  )
}
