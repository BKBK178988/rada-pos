"use client"

import { useState, useEffect, useCallback, Suspense } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSearchParams, useRouter } from "next/navigation"
import { useCartStore } from "@/store/cart-store"
import { useUserStore } from "@/store/user-store"
import { useSettingsStore, THAI_BANKS, CARD_NETWORKS } from "@/store/settings-store"
import { useTranslation } from "@/hooks/useTranslation"
import { useNotificationSound } from "@/components/delivery-notification"
import { useBarcodeScanner } from "@/hooks/useBarcodeScanner"
import { BarcodeScannerModal } from "@/components/barcode-scanner"
import { ROLE_INFO, UserRole, hasPermission, Permission } from "@/lib/roles"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Modal, ModalFooter } from "@/components/ui/modal"
import { Receipt } from "@/components/receipt"
import { OrderReviewSlip } from "@/components/receipt"
import { PromptPayQR } from "@/components/promptpay-qr"
import { formatCurrency, formatNumber } from "@/lib/utils"
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  User,
  CreditCard,
  Banknote,
  QrCode,
  X,
  Menu,
  Clock,
  Home,
  FileText,
  Settings,
  LogOut,
  UtensilsCrossed,
  Package,
  Printer,
  Truck,
  MapPin,
  Loader2,
  Landmark,
  Check,
  Copy,
  Bell,
  Receipt as ReceiptIcon,
  Shield,
  Users,
  ScanLine,
} from "lucide-react"

// Types for API data
interface Category {
  id: string
  name: string
  icon?: string
  color?: string
  productCount?: number
}

interface Product {
  id: string
  sku: string
  barcode?: string | null
  name: string
  price: number
  categoryId: string
  imageUrl?: string | null
  category?: Category
  isActive?: boolean
}

interface SplitPaymentEntry {
  id: string
  method: string
  amount: number
  cashReceived?: number
  bankAccountId?: string
  cardNetwork?: string
  cardLast4?: string
}

function POSPageContent() {
  const searchParams = useSearchParams()
  const tableId = searchParams.get("table")
  const tableName = searchParams.get("tableName")
  
  // Translation hook
  const { t } = useTranslation()
  
  // User store for role-based access
  const { user, roles, permissions, logout: storeLogout } = useUserStore()
  const userRole = (roles[0] as UserRole) || 'cashier'
  const roleInfo = ROLE_INFO[userRole] || { label: 'ผู้ใช้', color: 'gray' }
  const userPermissions = permissions as Permission[]
  
  // Check if user has specific permission
  const canAccess = (permission: Permission) => {
    if (roles.includes('admin')) return true
    return hasPermission(userPermissions, permission)
  }
  
  // Data from API
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)
  
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [showPayment, setShowPayment] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false)
  const [barcodeFeedback, setBarcodeFeedback] = useState<{ type: 'success' | 'notfound'; text: string } | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null)
  const [cashReceived, setCashReceived] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const [showOrderSent, setShowOrderSent] = useState(false) // Modal for order sent success
  const [showOrderReview, setShowOrderReview] = useState(false) // Modal for order review slip / draft bill
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null)
  const [orderNumber, setOrderNumber] = useState<string | null>(null)
  // Store receipt data when payment is complete
  const [receiptData, setReceiptData] = useState<{
    items: typeof items
    subtotal: number
    taxAmount: number
    grandTotal: number
    paymentMethod: string
    cashReceived: number
    changeAmount: number
    splitPayments?: SplitPaymentEntry[]
  } | null>(null)
  
  // Get payment settings from settings store
  const { paymentSettings, bankSettings, receiptSettings } = useSettingsStore()
  
  // Bank transfer state
  const [selectedBank, setSelectedBank] = useState<string | null>(null)
  const [cardNetwork, setCardNetwork] = useState<string | null>(null)
  const [cardLast4, setCardLast4] = useState("")
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null)

  // Split payment state
  const [isSplitMode, setIsSplitMode] = useState(false)
  const [splitPayments, setSplitPayments] = useState<SplitPaymentEntry[]>([])
  const [newSplitMethod, setNewSplitMethod] = useState<string | null>(null)
  const [newSplitAmount, setNewSplitAmount] = useState("")
  const [newSplitCash, setNewSplitCash] = useState("")
  const [newSplitBank, setNewSplitBank] = useState<string | null>(null)
  const [newSplitCardNetwork, setNewSplitCardNetwork] = useState<string | null>(null)
  const [newSplitCardLast4, setNewSplitCardLast4] = useState("")
  
  // Notification state
  const [notifications, setNotifications] = useState<Array<{
    id: string
    type: 'CALL_STAFF' | 'REQUEST_BILL' | 'NEW_ORDER' | 'FOOD_READY'
    tableId: string
    tableName: string
    message: string
    createdAt: Date
    read: boolean
  }>>([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(false)
  const { playNotificationSound, playUrgentSound, initializeAudio } = useNotificationSound()
  
  // Enable audio on first user interaction
  useEffect(() => {
    if (audioEnabled) return
    
    const enableAudio = () => {
      initializeAudio()
      setAudioEnabled(true)
      // Remove listeners after first interaction
      document.removeEventListener('click', enableAudio)
      document.removeEventListener('keydown', enableAudio)
      document.removeEventListener('touchstart', enableAudio)
    }
    
    document.addEventListener('click', enableAudio)
    document.addEventListener('keydown', enableAudio)
    document.addEventListener('touchstart', enableAudio)
    
    return () => {
      document.removeEventListener('click', enableAudio)
      document.removeEventListener('keydown', enableAudio)
      document.removeEventListener('touchstart', enableAudio)
    }
  }, [audioEnabled, initializeAudio])
  
  const {
    items,
    subtotal,
    taxAmount,
    grandTotal,
    itemCount,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCartStore()

  const router = useRouter()

  // Load categories and products from API
  const loadCategoriesAndProducts = useCallback(async () => {
    setIsLoadingData(true)
    try {
      const [catResponse, prodResponse] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/products?isActive=true')
      ])
      
      if (catResponse.ok) {
        const catData = await catResponse.json()
        setCategories(catData)
      }
      
      if (prodResponse.ok) {
        const prodData = await prodResponse.json()
        setProducts(prodData)
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setIsLoadingData(false)
    }
  }, [])

  useEffect(() => {
    loadCategoriesAndProducts()
  }, [loadCategoriesAndProducts])

  // Fetch notifications periodically
  const fetchNotifications = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications?unread=true')
      if (response.ok) {
        const data = await response.json()
        const newNotifications = data.notifications || []
        
        // Play sound if there are new notifications
        setNotifications(prev => {
          if (newNotifications.length > prev.length && prev.length > 0) {
            // New notifications arrived - play urgent sound
            playUrgentSound()
          } else if (newNotifications.length > 0 && prev.length === 0) {
            // First notifications - play notification sound
            playNotificationSound()
          }
          return newNotifications
        })
      }
    } catch (error) {
      console.error('Error fetching notifications:', error)
    }
  }, [playNotificationSound, playUrgentSound])

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds: [notificationId] })
      })
      setNotifications(prev => prev.filter(n => n.id !== notificationId))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true })
      })
      setNotifications([])
    } catch (error) {
      console.error('Error marking all as read:', error)
    }
  }

  // Poll notifications every 5 seconds
  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 5000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  // Load existing order for table if any
  useEffect(() => {
    const loadTableOrder = async () => {
      if (!tableId) return
      
      try {
        // Fetch table with orders
        const response = await fetch(`/api/tables/${tableId}`)
        if (response.ok) {
          const tableData = await response.json()
          
          // If table has pending orders, load the latest one
          if (tableData.orders && tableData.orders.length > 0) {
            const latestOrder = tableData.orders.find((o: { status: string }) => 
              o.status === 'pending' || o.status === 'confirmed'
            )
            
            if (latestOrder) {
              setCurrentOrderId(latestOrder.id)
              setOrderNumber(latestOrder.orderNumber)
              
              // Load order items into cart
              if (latestOrder.items && latestOrder.items.length > 0) {
                clearCart() // Clear existing cart first
                latestOrder.items.forEach((item: {
                  productId: string
                  name: string
                  sku?: string
                  price: number
                  quantity: number
                }) => {
                  addItem({
                    productId: item.productId || item.name,
                    name: item.name,
                    sku: item.sku || '',
                    quantity: item.quantity,
                    unitPrice: item.price,
                    discountAmount: 0,
                    discountPercent: 0,
                    isTaxable: true,
                    taxRate: 7,
                  })
                })
              }
            }
          }
        }
      } catch (error) {
        console.error('Error loading table order:', error)
      }
    }
    
    loadTableOrder()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableId]) // Only reload when tableId changes

  // Barcode scan handler – called by both hardware scanner and camera modal
  const handleBarcodeDetected = useCallback((code: string) => {
    const trimmed = code.trim()
    if (!trimmed) return

    const matched = products.find(
      (p) =>
        (p.barcode && p.barcode === trimmed) ||
        (p.sku && p.sku === trimmed)
    )

    if (matched) {
      handleAddProduct(matched)
      setBarcodeFeedback({ type: 'success', text: `เพิ่ม "${matched.name}" ลงตะกร้าแล้ว` })
    } else {
      setBarcodeFeedback({ type: 'notfound', text: `ไม่พบสินค้าสำหรับบาร์โค้ด: ${trimmed}` })
    }
    setTimeout(() => setBarcodeFeedback(null), 2500)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products])

  // Hardware barcode scanner (USB/Bluetooth HID keyboard emulation)
  useBarcodeScanner({
    onScan: handleBarcodeDetected,
    enabled: !showBarcodeScanner, // disable when camera modal is open
  })

  // Filter products
  const filteredProducts = products.filter((product) => {
    const matchesCategory = !selectedCategory || product.categoryId === selectedCategory
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.sku && product.sku.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (product.barcode && product.barcode.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesCategory && matchesSearch
  })

  const handleAddProduct = async (product: Product) => {
    // Add to cart first
    addItem({
      productId: product.id,
      name: product.name,
      sku: product.sku || '',
      quantity: 1,
      unitPrice: product.price,
      discountAmount: 0,
      discountPercent: 0,
      isTaxable: true,
      taxRate: 7,
    })
    
    // If we have an existing order, add item to it
    if (currentOrderId) {
      try {
        await fetch(`/api/orders/${currentOrderId}/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: [{
              productId: product.id,
              name: product.name,
              sku: product.sku,
              price: product.price,
              quantity: 1,
              total: product.price,
            }]
          })
        })
      } catch (error) {
        console.error('Error adding item to order:', error)
      }
    }
  }

  // Create or update order when cart changes (for table orders)
  const createOrUpdateOrder = async () => {
    if (items.length === 0) return null
    
    try {
      // If we already have an order, just return the ID (items already added via handleAddProduct)
      if (currentOrderId) {
        // Update order totals
        const response = await fetch(`/api/orders/${currentOrderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subtotal,
            vat: taxAmount,
            total: grandTotal,
          })
        })
        if (response.ok) {
          return currentOrderId
        }
        // If update failed, try to create a new order
        console.warn('Failed to update existing order, creating new one')
      }
      
      // Create new order with all items
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableId: tableId || undefined,
          orderType: tableId ? 'dine_in' : 'takeaway',
          status: 'pending',
          subtotal,
          vat: taxAmount,
          total: grandTotal,
          items: items.map(item => ({
            productId: item.productId,
            name: item.name,
            price: item.unitPrice,
            quantity: item.quantity,
            total: item.unitPrice * item.quantity,
          }))
        })
      })
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error('Failed to create order:', errorData)
        throw new Error(errorData.error || 'Failed to create order')
      }
      
      const order = await response.json()
      setCurrentOrderId(order.id)
      setOrderNumber(order.orderNumber)
      
      // Update table status to occupied if this is a table order
      if (tableId) {
        await fetch(`/api/tables/${tableId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'occupied' })
        })
      }
      
      return order.id
    } catch (error) {
      console.error('Error creating/updating order:', error)
      throw error
    }
  }

  // Helper: add a new entry to the split payments list
  const addSplitEntry = () => {
    if (!newSplitMethod) {
      alert('กรุณาเลือกช่องทางชำระเงิน')
      return
    }
    const amount = parseFloat(newSplitAmount)
    if (!amount || amount <= 0) {
      alert('กรุณากรอกจำนวนเงิน')
      return
    }
    const currentSplitTotal = splitPayments.reduce((s, p) => s + p.amount, 0)
    const remainder = grandTotal - currentSplitTotal
    if (amount > remainder + 0.01) {
      alert(`จำนวนเงินเกินยอดที่เหลือ ฿${remainder.toFixed(2)}`)
      return
    }
    if (newSplitMethod === 'TRANSFER' && !newSplitBank && bankSettings.accounts.filter(a => a.isActive !== false).length > 0) {
      alert('กรุณาเลือกบัญชีธนาคาร')
      return
    }
    if (newSplitMethod === 'CASH' && newSplitCash && parseFloat(newSplitCash) < amount) {
      alert('จำนวนเงินสดที่รับน้อยกว่ายอดที่ต้องชำระ')
      return
    }

    setSplitPayments(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      method: newSplitMethod,
      amount,
      cashReceived: newSplitMethod === 'CASH' ? (parseFloat(newSplitCash) || amount) : undefined,
      bankAccountId: newSplitMethod === 'TRANSFER' ? (newSplitBank ?? undefined) : undefined,
      cardNetwork: newSplitMethod === 'CARD' ? (newSplitCardNetwork ?? undefined) : undefined,
      cardLast4: newSplitMethod === 'CARD' ? (newSplitCardLast4 || undefined) : undefined,
    }])
    setNewSplitMethod(null)
    setNewSplitAmount('')
    setNewSplitCash('')
    setNewSplitBank(null)
    setNewSplitCardNetwork(null)
    setNewSplitCardLast4('')
  }

  const handlePayment = async () => {
    // ─── Split payment mode ───────────────────────────────────────────
    if (isSplitMode) {
      if (splitPayments.length === 0) {
        alert('กรุณาเพิ่มช่องทางชำระเงินอย่างน้อย 1 ช่องทาง')
        return
      }
      const splitTotal = splitPayments.reduce((s, p) => s + p.amount, 0)
      if (Math.abs(splitTotal - grandTotal) > 0.01) {
        alert(`ยอดชำระ ฿${splitTotal.toFixed(2)} ไม่ตรงกับยอดรวม ฿${grandTotal.toFixed(2)}`)
        return
      }
      setIsProcessing(true)
      try {
        let orderId = currentOrderId
        if (!orderId) orderId = await createOrUpdateOrder()
        if (!orderId) throw new Error('Failed to create order')

        for (const entry of splitPayments) {
          const payRes = await fetch(`/api/orders/${orderId}/pay`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ method: entry.method, amount: entry.amount }),
          })
          if (!payRes.ok) {
            const err = await payRes.json().catch(() => ({}))
            throw new Error(err.error || 'Payment failed')
          }
        }

        // Mark the order paymentMethod as 'SPLIT' so reports can group it correctly
        if (splitPayments.length > 1) {
          await fetch(`/api/orders/${orderId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentMethod: 'SPLIT' }),
          })
        }

        const totalCashRec = splitPayments
          .filter(p => p.method === 'CASH')
          .reduce((s, p) => s + (p.cashReceived ?? p.amount), 0)
        const totalCashAmt = splitPayments
          .filter(p => p.method === 'CASH')
          .reduce((s, p) => s + p.amount, 0)

        setReceiptData({
          items: [...items],
          subtotal,
          taxAmount,
          grandTotal,
          paymentMethod: 'SPLIT',
          cashReceived: totalCashRec,
          changeAmount: totalCashRec - totalCashAmt,
          splitPayments: [...splitPayments],
        })

        setIsProcessing(false)
        setShowPayment(false)
        setIsSplitMode(false)
        setSplitPayments([])
        setShowSuccess(true)
        setTimeout(() => { setShowSuccess(false); setShowReceipt(true) }, 1500)
      } catch (error) {
        console.error('Split payment error:', error)
        setIsProcessing(false)
        alert('เกิดข้อผิดพลาดในการชำระเงิน: ' + (error instanceof Error ? error.message : 'กรุณาลองใหม่'))
      }
      return
    }

    // ─── Single payment mode ──────────────────────────────────────────
    if (!paymentMethod) {
      alert('กรุณาเลือกวิธีชำระเงิน')
      return
    }
    
    // For cash payment, check if enough cash received
    if (paymentMethod === 'CASH') {
      const cash = parseFloat(cashReceived) || 0
      if (cash < grandTotal) {
        alert('จำนวนเงินที่รับไม่เพียงพอ')
        return
      }
    }
    
    setIsProcessing(true)
    
    try {
      // Create order first if not exists
      let orderId = currentOrderId
      if (!orderId) {
        orderId = await createOrUpdateOrder()
      }
      
      if (!orderId) {
        throw new Error('Failed to create order')
      }
      
      // Process payment via API
      const payResponse = await fetch(`/api/orders/${orderId}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: paymentMethod, // API expects 'method' not 'paymentMethod'
          amount: grandTotal,
        })
      })
      
      if (!payResponse.ok) {
        const errorData = await payResponse.json().catch(() => ({}))
        throw new Error(errorData.error || 'Payment failed')
      }
      
      // Store receipt data before clearing cart
      setReceiptData({
        items: [...items],
        subtotal,
        taxAmount,
        grandTotal,
        paymentMethod,
        cashReceived: parseFloat(cashReceived) || grandTotal,
        changeAmount: paymentMethod === 'CASH' ? (parseFloat(cashReceived) || 0) - grandTotal : 0,
      })
      
      setIsProcessing(false)
      setShowPayment(false)
      setShowSuccess(true)
      
      // Show receipt option after success
      setTimeout(() => {
        setShowSuccess(false)
        setShowReceipt(true)
      }, 1500)
    } catch (error) {
      console.error('Payment error:', error)
      setIsProcessing(false)
      alert('เกิดข้อผิดพลาดในการชำระเงิน: ' + (error instanceof Error ? error.message : 'กรุณาลองใหม่'))
    }
  }

  // Send order to kitchen (for dine-in without immediate payment)
  const handleSendToKitchen = async () => {
    if (items.length === 0) {
      alert('กรุณาเพิ่มสินค้าก่อนส่งออเดอร์')
      return
    }
    
    setIsProcessing(true)
    try {
      const orderId = await createOrUpdateOrder()
      
      if (orderId) {
        // Update order status to confirmed
        const updateResponse = await fetch(`/api/orders/${orderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'confirmed' })
        })
        
        if (!updateResponse.ok) {
          throw new Error('Failed to update order status')
        }
        
        // Clear cart and show order sent modal
        clearCart()
        setShowOrderSent(true)
      } else {
        throw new Error('Failed to create or update order')
      }
    } catch (error) {
      console.error('Error sending to kitchen:', error)
      alert('เกิดข้อผิดพลาดในการส่งออเดอร์: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setIsProcessing(false)
    }
  }

  const changeAmount = cashReceived ? parseFloat(cashReceived) - grandTotal : 0

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Header */}
      <header className="h-14 bg-blue-600 text-white flex items-center justify-between px-4 shadow-lg">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 hover:bg-blue-500 rounded-lg transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold">Rada POS</h1>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Notifications Bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-blue-500 rounded-lg transition-colors relative"
            >
              <Bell className="h-5 w-5" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full text-xs flex items-center justify-center font-bold animate-pulse">
                  {notifications.length}
                </span>
              )}
            </button>
            
            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-lg shadow-xl border z-50 max-h-96 overflow-auto">
                <div className="p-3 border-b flex items-center justify-between bg-gray-50">
                  <span className="font-semibold text-gray-700">การแจ้งเตือน</span>
                  {notifications.length > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      อ่านทั้งหมด
                    </button>
                  )}
                </div>
                
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    <Bell className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">ไม่มีการแจ้งเตือนใหม่</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {notifications.map(notif => (
                      <div
                        key={notif.id}
                        className={`p-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                          notif.type === 'CALL_STAFF' ? 'border-l-4 border-l-amber-500' :
                          notif.type === 'FOOD_READY' ? 'border-l-4 border-l-green-500' :
                          notif.type === 'NEW_ORDER' ? 'border-l-4 border-l-purple-500' :
                          'border-l-4 border-l-blue-500'
                        }`}
                        onClick={() => markAsRead(notif.id)}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-full ${
                            notif.type === 'CALL_STAFF' ? 'bg-amber-100' :
                            notif.type === 'FOOD_READY' ? 'bg-green-100' :
                            notif.type === 'NEW_ORDER' ? 'bg-purple-100' :
                            'bg-blue-100'
                          }`}>
                            {notif.type === 'CALL_STAFF' ? (
                              <Bell className={`h-4 w-4 text-amber-600`} />
                            ) : notif.type === 'FOOD_READY' ? (
                              <Bell className="h-4 w-4 text-green-600" />
                            ) : notif.type === 'NEW_ORDER' ? (
                              <Bell className="h-4 w-4 text-purple-600" />
                            ) : (
                              <ReceiptIcon className={`h-4 w-4 text-blue-600`} />
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-gray-800 text-sm">
                              {notif.type === 'CALL_STAFF' ? 'เรียกพนักงาน' :
                               notif.type === 'FOOD_READY' ? '🍽️ อาหารพร้อมเสิร์ฟ' :
                               notif.type === 'NEW_ORDER' ? 'ออเดอร์ใหม่' :
                               'ขอเช็คบิล'}
                            </p>
                            <p className="text-gray-600 text-sm">{notif.message}</p>
                            <p className="text-gray-400 text-xs mt-1">
                              {new Date(notif.createdAt).toLocaleTimeString('th-TH', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          
          <Badge variant="secondary" className="bg-blue-500 text-white">
            <Clock className="h-3 w-3 mr-1" />
            กะที่ 1
          </Badge>
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
              userRole === 'admin' ? 'bg-red-500' : 
              userRole === 'manager' ? 'bg-purple-500' : 'bg-blue-500'
            }`}>
              {userRole === 'admin' ? <Shield className="h-4 w-4 text-white" /> : 
               userRole === 'manager' ? <Users className="h-4 w-4 text-white" /> : 
               <User className="h-4 w-4 text-white" />}
            </div>
            <div className="text-sm">
              <p className="font-medium">{user?.displayName || user?.username || 'ผู้ใช้'}</p>
              <p className={`text-xs ${
                userRole === 'admin' ? 'text-red-400' :
                userRole === 'manager' ? 'text-purple-400' : 'text-blue-400'
              }`}>{roleInfo.label}</p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Menu */}
        {showMenu && (
          <div className="w-64 bg-white border-r shadow-lg flex flex-col">
            {/* User Info */}
            <div className="p-4 border-b">
              <div className="flex items-center gap-3">
                <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                  userRole === 'admin' ? 'bg-red-100' : 
                  userRole === 'manager' ? 'bg-purple-100' : 'bg-blue-100'
                }`}>
                  {userRole === 'admin' ? <Shield className={`h-5 w-5 text-red-600`} /> : 
                   userRole === 'manager' ? <Users className={`h-5 w-5 text-purple-600`} /> : 
                   <User className={`h-5 w-5 text-blue-600`} />}
                </div>
                <div>
                  <p className="font-medium text-gray-800">{user?.displayName || user?.username}</p>
                  <p className={`text-xs ${
                    userRole === 'admin' ? 'text-red-500' :
                    userRole === 'manager' ? 'text-purple-500' : 'text-blue-500'
                  }`}>{roleInfo.label}</p>
                </div>
              </div>
            </div>
            
            <nav className="flex-1 p-4 space-y-2">
              <Link href="/pos" className="flex items-center gap-3 px-4 py-3 bg-blue-50 text-blue-600 rounded-lg font-medium">
                <ShoppingCart className="h-5 w-5" />
                {t.nav.pos}
              </Link>
              {canAccess('pos.tables') && (
                <Link href="/pos/tables" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                  <UtensilsCrossed className="h-5 w-5" />
                  {t.nav.tables}
                </Link>
              )}
              {canAccess('delivery.access') && (
                <Link href="/delivery" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                  <Truck className="h-5 w-5" />
                  {t.nav.delivery}
                </Link>
              )}
              {canAccess('dashboard.view') && (
                <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                  <Home className="h-5 w-5" />
                  {t.nav.dashboard}
                </Link>
              )}
              {canAccess('products.view') && (
                <Link href="/products" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                  <Package className="h-5 w-5" />
                  {t.nav.products}
                </Link>
              )}
              {canAccess('reports.view') && (
                <Link href="/reports" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                  <FileText className="h-5 w-5" />
                  {t.nav.reports}
                </Link>
              )}
              {canAccess('settings.view') && (
                <Link href="/settings" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                  <Settings className="h-5 w-5" />
                  {t.nav.settings}
                </Link>
              )}
            </nav>
            
            <div className="p-4 border-t">
              <button 
                onClick={() => {
                  storeLogout()
                  // Clear cookies
                  document.cookie = 'access_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
                  document.cookie = 'refresh_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
                  router.push('/login')
                }}
                className="flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg w-full"
              >
                <LogOut className="h-5 w-5" />
                {t.logout}
              </button>
            </div>
          </div>
        )}

        {/* Products Section */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search Bar */}
          <div className="p-4 bg-white border-b space-y-2">
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder={t.pos.searchProducts}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-4 w-4" />}
                  rightIcon={
                    searchQuery ? (
                      <button onClick={() => setSearchQuery("")}>
                        <X className="h-4 w-4" />
                      </button>
                    ) : null
                  }
                />
              </div>
              <button
                onClick={() => setShowBarcodeScanner(true)}
                title="สแกนบาร์โค้ด"
                className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-lg transition-colors shrink-0 font-medium text-sm"
              >
                <ScanLine className="h-4 w-4" />
                <span className="hidden sm:inline">สแกน</span>
              </button>
            </div>
            {/* Barcode feedback toast */}
            {barcodeFeedback && (
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium animate-fade-in ${
                barcodeFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}>
                <ScanLine className="h-4 w-4 shrink-0" />
                {barcodeFeedback.text}
              </div>
            )}
          </div>

          {/* Categories */}
          <div className="p-4 bg-white border-b flex gap-2 overflow-x-auto">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                !selectedCategory
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {t.pos.allCategories}
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-2 ${
                  selectedCategory === category.id
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {category.icon && <span>{category.icon}</span>}
                {category.name}
              </button>
            ))}
          </div>

          {/* Products Grid */}
          <div className="flex-1 overflow-auto p-4">
            {isLoadingData ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-500">{t.loading}</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => handleAddProduct(product)}
                    className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all hover:scale-105 text-left"
                  >
                    <div className="w-full aspect-square mb-3 relative rounded-lg overflow-hidden bg-gray-100">
                      {product.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl">
                          📦
                        </div>
                      )}
                    </div>
                    <h3 className="font-medium text-gray-900 truncate">{product.name}</h3>
                    <p className="text-xs text-gray-500">{product.sku}</p>
                    <p className="mt-2 text-lg font-bold text-blue-600">
                      {formatCurrency(product.price)}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {!isLoadingData && filteredProducts.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>{t.pos.noProducts}</p>
              </div>
            )}
          </div>
        </div>

        {/* Cart Section */}
        <div className="w-96 bg-white border-l flex flex-col shadow-lg">
          {/* Cart Header */}
          <div className="p-4 border-b">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                {t.pos.cart}
              </h2>
              {items.length > 0 && (
                <Badge>{itemCount} {t.pos.items}</Badge>
              )}
            </div>
            
            {/* Table Info */}
            {tableId && (
              <div className="bg-blue-50 rounded-lg p-2 flex items-center gap-2 text-blue-700">
                <MapPin className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {tableName ? decodeURIComponent(tableName) : `โต๊ะ ${tableId.slice(0, 8)}`}
                </span>
                {orderNumber && (
                  <Badge variant="secondary" className="ml-auto text-xs">
                    #{orderNumber}
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-auto p-4">
            {items.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>{t.pos.emptyCart}</p>
                <p className="text-sm">{t.pos.addProductsHint}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="bg-gray-50 rounded-lg p-3"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-medium">{item.name}</h4>
                        <p className="text-sm text-gray-500">
                          {formatCurrency(item.unitPrice)}
                        </p>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="h-8 w-8 rounded-lg bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-8 text-center font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="h-8 w-8 rounded-lg bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      
                      <span className="font-bold">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Summary */}
          {items.length > 0 && (
            <div className="border-t p-4 space-y-3 bg-gray-50">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {receiptSettings.showVat && receiptSettings.vatMode === 'inclusive' 
                    ? 'รวมสินค้า (ก่อน VAT)' 
                    : t.pos.subtotal}
                </span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {receiptSettings.showVat && receiptSettings.vatRate > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    {receiptSettings.vatMode === 'inclusive' 
                      ? `VAT ${receiptSettings.vatRate}% (รวมในราคา)`
                      : `${t.pos.vat} ${receiptSettings.vatRate}%`}
                  </span>
                  <span>{formatCurrency(taxAmount)}</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between text-lg font-bold">
                <span>{t.pos.total}</span>
                <span className="text-blue-600">{formatCurrency(grandTotal)}</span>
              </div>
              
              <div className="grid grid-cols-2 gap-3 pt-3">
                <Button
                  variant="outline"
                  onClick={clearCart}
                >
                  {t.pos.clearCart}
                </Button>
                {tableId ? (
                  // For table orders: show both send to kitchen and pay buttons
                  <>
                    <Button
                      onClick={handleSendToKitchen}
                      disabled={isProcessing}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {isProcessing ? t.saving : t.orders.preparing}
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={() => setShowPayment(true)}
                  >
                    {t.pos.checkout}
                  </Button>
                )}
              </div>

              {/* Print order-review draft bill button */}
              <Button
                variant="outline"
                className="w-full border-gray-400 text-gray-700 hover:bg-gray-100"
                onClick={() => setShowOrderReview(true)}
              >
                <Printer className="h-4 w-4 mr-2" />
                พิมพ์บิลทวนออเดอร์
              </Button>
              
              {/* Pay button always visible for table orders */}
              {tableId && items.length > 0 && (
                <Button
                  onClick={() => setShowPayment(true)}
                  className="w-full"
                >
                  {t.pos.checkout} ({formatCurrency(grandTotal)})
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <Modal
        isOpen={showPayment}
        onClose={() => { setShowPayment(false); setIsSplitMode(false); setSplitPayments([]); setNewSplitMethod(null); setNewSplitAmount('') }}
        title={t.payment.title}
        size="lg"
      >
        <div className="space-y-6">
          {/* Amount Summary */}
          <div className="bg-blue-50 rounded-xl p-4 text-center">
            <p className="text-sm text-gray-600 mb-1">{t.payment.amountDue}</p>
            <p className="text-4xl font-bold text-blue-600">
              {formatCurrency(grandTotal)}
            </p>
          </div>

          {/* Payment Method Header + Split Toggle */}
          <div className="flex items-center justify-between">
            <h3 className="font-medium">{t.payment.selectMethod}</h3>
            <button
              onClick={() => {
                setIsSplitMode(!isSplitMode)
                setSplitPayments([])
                setNewSplitMethod(null)
                setNewSplitAmount("")
                setNewSplitCash("")
                setNewSplitBank(null)
                setNewSplitCardNetwork(null)
                setNewSplitCardLast4("")
                setPaymentMethod(null)
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border-2 transition-all ${
                isSplitMode
                  ? "border-purple-600 bg-purple-50 text-purple-700"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              <CreditCard className="h-4 w-4" />
              แยกชำระ
            </button>
          </div>

          {!isSplitMode ? (
            /* ─── Single Payment Mode ─── */
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  onClick={() => {
                    setPaymentMethod("CASH")
                    setSelectedBank(null)
                    setCardNetwork(null)
                  }}
                  className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                    paymentMethod === "CASH"
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <Banknote className="h-8 w-8 text-green-600" />
                  <span className="font-medium text-sm">{t.payment.cash}</span>
                </button>
                
                <button
                  onClick={() => {
                    setPaymentMethod("CARD")
                    setSelectedBank(null)
                  }}
                  className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                    paymentMethod === "CARD"
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <CreditCard className="h-8 w-8 text-blue-600" />
                  <span className="font-medium text-sm">{t.payment.card}</span>
                </button>
                
                <button
                  onClick={() => {
                    setPaymentMethod("TRANSFER")
                    setCardNetwork(null)
                  }}
                  className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                    paymentMethod === "TRANSFER"
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <Landmark className="h-8 w-8 text-amber-600" />
                  <span className="font-medium text-sm">โอนเงิน</span>
                </button>
                
                <button
                  onClick={() => {
                    setPaymentMethod("PROMPTPAY")
                    setSelectedBank(null)
                    setCardNetwork(null)
                  }}
                  className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                    paymentMethod === "PROMPTPAY"
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <QrCode className="h-8 w-8 text-purple-600" />
                  <span className="font-medium text-sm">{t.payment.promptpay}</span>
                </button>
              </div>

              {/* Cash Input */}
              {paymentMethod === "CASH" && (
                <div className="space-y-3">
                  <label className="font-medium">{t.payment.cashReceived}</label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    className="text-2xl text-center font-bold h-14"
                  />
                  <div className="grid grid-cols-4 gap-2">
                    {[100, 500, 1000, 2000].map((amount) => (
                      <Button
                        key={amount}
                        variant="outline"
                        onClick={() => setCashReceived(amount.toString())}
                      >
                        ฿{formatNumber(amount)}
                      </Button>
                    ))}
                  </div>
                  {cashReceived && parseFloat(cashReceived) >= grandTotal && (
                    <div className="bg-green-50 rounded-xl p-4 text-center">
                      <p className="text-sm text-gray-600 mb-1">{t.payment.change}</p>
                      <p className="text-3xl font-bold text-green-600">
                        {formatCurrency(changeAmount)}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Card Payment */}
              {paymentMethod === "CARD" && (
                <div className="space-y-4">
                  <div>
                    <label className="font-medium mb-3 block">เลือกประเภทบัตร</label>
                    <div className="grid grid-cols-5 gap-2">
                      {CARD_NETWORKS.filter(card => 
                        bankSettings.acceptedCards.includes(card.code)
                      ).map((card) => (
                        <button
                          key={card.code}
                          onClick={() => setCardNetwork(card.code)}
                          className={`p-3 rounded-lg border-2 flex flex-col items-center gap-2 transition-all ${
                            cardNetwork === card.code
                              ? "border-blue-600 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div 
                            className="w-10 h-6 rounded flex items-center justify-center text-white text-xs font-bold"
                            style={{ backgroundColor: card.color }}
                          >
                            {card.code === 'VISA' ? 'VISA' : 
                             card.code === 'MASTERCARD' ? 'MC' : 
                             card.code === 'JCB' ? 'JCB' :
                             card.code === 'AMEX' ? 'AMEX' : 'UP'}
                          </div>
                          <span className="text-xs">{card.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {cardNetwork && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        4 หลักท้ายของบัตร (ไม่บังคับ)
                      </label>
                      <Input
                        value={cardLast4}
                        onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="xxxx"
                        maxLength={4}
                        className="text-center text-xl tracking-widest"
                      />
                    </div>
                  )}
                  <div className="bg-blue-50 rounded-xl p-4 text-center">
                    <CreditCard className="h-12 w-12 mx-auto text-blue-600 mb-2" />
                    <p className="text-sm text-gray-600">กรุณาให้ลูกค้าแตะหรือรูดบัตร</p>
                    {cardNetwork && (
                      <p className="text-lg font-semibold text-blue-700 mt-1">
                        {CARD_NETWORKS.find(c => c.code === cardNetwork)?.name}
                        {cardLast4 && ` **** ${cardLast4}`}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Bank Transfer */}
              {paymentMethod === "TRANSFER" && bankSettings.accounts.length > 0 && (
                <div className="space-y-4">
                  <label className="font-medium block">เลือกบัญชีธนาคารที่รับโอน</label>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {bankSettings.accounts.filter(acc => acc.isActive !== false).map((account) => {
                      const bank = THAI_BANKS.find(b => b.code === account.bankCode)
                      return (
                        <button
                          key={account.id}
                          onClick={() => setSelectedBank(account.id)}
                          className={`w-full p-4 rounded-xl border-2 flex items-center gap-4 transition-all text-left ${
                            selectedBank === account.id
                              ? "border-blue-600 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div 
                            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold shrink-0"
                            style={{ backgroundColor: bank?.color || '#666' }}
                          >
                            {account.bankCode.substring(0, 2)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-medium truncate">{bank?.name || account.bankName}</p>
                              {account.qrCodeImage && (
                                <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded shrink-0">
                                  <QrCode className="h-3 w-3" />
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500">{account.accountNumber}</p>
                            <p className="text-sm text-gray-500 truncate">{account.accountName}</p>
                          </div>
                          <div className="flex flex-col gap-1">
                            {selectedBank === account.id && (
                              <Check className="h-5 w-5 text-blue-600" />
                            )}
                            <div
                              onClick={(e) => {
                                e.stopPropagation()
                                navigator.clipboard.writeText(account.accountNumber)
                                setCopiedAccount(account.id)
                                setTimeout(() => setCopiedAccount(null), 2000)
                              }}
                              className="p-1.5 hover:bg-gray-100 rounded cursor-pointer"
                              title="คัดลอกเลขบัญชี"
                            >
                              {copiedAccount === account.id ? (
                                <Check className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                  {selectedBank && (() => {
                    const account = bankSettings.accounts.find(a => a.id === selectedBank)
                    if (account?.qrCodeImage) {
                      return (
                        <div className="bg-white rounded-xl p-4 border-2 border-blue-200">
                          <p className="text-sm font-medium text-center mb-3 text-gray-700">
                            QR Code สำหรับโอนเงิน
                          </p>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img 
                            src={account.qrCodeImage} 
                            alt="QR Code ธนาคาร" 
                            className="w-48 h-48 object-contain mx-auto"
                          />
                          <p className="text-xs text-gray-500 text-center mt-2">
                            สแกน QR Code นี้เพื่อโอนเงิน
                          </p>
                        </div>
                      )
                    }
                    return null
                  })()}
                  {selectedBank && (
                    <div className="bg-amber-50 rounded-xl p-4">
                      <p className="text-sm text-amber-800 text-center">
                        💡 กรุณาตรวจสอบหลักฐานการโอนเงินก่อนยืนยัน
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* No Bank Account Warning */}
              {paymentMethod === "TRANSFER" && bankSettings.accounts.length === 0 && (
                <div className="bg-yellow-50 rounded-xl p-6 text-center">
                  <Landmark className="h-12 w-12 mx-auto text-yellow-500 mb-3" />
                  <p className="font-medium text-yellow-800">ยังไม่มีบัญชีธนาคาร</p>
                  <p className="text-sm text-yellow-600 mt-1">กรุณาเพิ่มบัญชีธนาคารในหน้าตั้งค่า</p>
                  <Link href="/settings">
                    <Button variant="outline" size="sm" className="mt-3">
                      <Settings className="h-4 w-4 mr-2" />
                      ไปหน้าตั้งค่า
                    </Button>
                  </Link>
                </div>
              )}

              {/* PromptPay QR */}
              {paymentMethod === "PROMPTPAY" && (
                <PromptPayQR 
                  promptPayId={paymentSettings.promptpayId || ""} 
                  amount={grandTotal} 
                />
              )}
            </>
          ) : (
            /* ─── Split Payment Mode ─── */
            <div className="space-y-4">
              {/* Added payment entries */}
              {splitPayments.length > 0 && (
                <div className="space-y-2">
                  {splitPayments.map((entry) => {
                    const methodLabel = (m: string) => {
                      const map: Record<string, string> = { CASH: 'เงินสด', CARD: 'บัตรเครดิต', TRANSFER: 'โอนเงิน', PROMPTPAY: 'PromptPay' }
                      return map[m] ?? m
                    }
                    const methodIcon = (m: string) => {
                      if (m === 'CASH') return <Banknote className="h-5 w-5 text-green-600" />
                      if (m === 'CARD') return <CreditCard className="h-5 w-5 text-blue-600" />
                      if (m === 'TRANSFER') return <Landmark className="h-5 w-5 text-amber-600" />
                      return <QrCode className="h-5 w-5 text-purple-600" />
                    }
                    return (
                      <div key={entry.id} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 border border-gray-200">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {methodIcon(entry.method)}
                          <div className="min-w-0">
                            <p className="font-medium text-sm">{methodLabel(entry.method)}</p>
                            {entry.method === 'CARD' && entry.cardNetwork && (
                              <p className="text-xs text-gray-500">{entry.cardNetwork}{entry.cardLast4 ? ` **** ${entry.cardLast4}` : ''}</p>
                            )}
                            {entry.method === 'TRANSFER' && entry.bankAccountId && (() => {
                              const acc = bankSettings.accounts.find(a => a.id === entry.bankAccountId)
                              const bk = acc ? THAI_BANKS.find(b => b.code === acc.bankCode) : null
                              return acc ? <p className="text-xs text-gray-500">{bk?.name || acc.bankName}</p> : null
                            })()}
                            {entry.method === 'CASH' && entry.cashReceived && entry.cashReceived > entry.amount && (
                              <p className="text-xs text-gray-500">รับ ฿{entry.cashReceived.toFixed(2)} ทอน ฿{(entry.cashReceived - entry.amount).toFixed(2)}</p>
                            )}
                          </div>
                        </div>
                        <span className="font-bold text-blue-600 shrink-0">{formatCurrency(entry.amount)}</span>
                        <button
                          onClick={() => setSplitPayments(prev => prev.filter(x => x.id !== entry.id))}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Remaining amount indicator */}
              {(() => {
                const splitTotal = splitPayments.reduce((s, p) => s + p.amount, 0)
                const remainder = grandTotal - splitTotal
                return (
                  <div className={`rounded-xl p-3 text-center ${remainder > 0.001 ? 'bg-amber-50' : 'bg-green-50'}`}>
                    <p className="text-xs text-gray-500 mb-0.5">{remainder > 0.001 ? 'ยอดคงเหลือที่ต้องชำระ' : 'ชำระครบแล้ว ✓'}</p>
                    <p className={`text-2xl font-bold ${remainder > 0.001 ? 'text-amber-600' : 'text-green-600'}`}>
                      {formatCurrency(Math.max(0, remainder))}
                    </p>
                  </div>
                )
              })()}

              {/* New payment entry form */}
              {splitPayments.reduce((s, p) => s + p.amount, 0) < grandTotal - 0.01 && (
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 space-y-3">
                  <p className="text-sm font-semibold text-gray-600">+ เพิ่มช่องทางชำระเงิน</p>
                  {/* Method icons */}
                  <div className="grid grid-cols-4 gap-2">
                    {(['CASH', 'CARD', 'TRANSFER', 'PROMPTPAY'] as const).map((m) => {
                      const icons: Record<string, React.ReactNode> = {
                        CASH: <Banknote className="h-5 w-5 text-green-600" />,
                        CARD: <CreditCard className="h-5 w-5 text-blue-600" />,
                        TRANSFER: <Landmark className="h-5 w-5 text-amber-600" />,
                        PROMPTPAY: <QrCode className="h-5 w-5 text-purple-600" />,
                      }
                      const labels: Record<string, string> = { CASH: 'เงินสด', CARD: 'บัตร', TRANSFER: 'โอน', PROMPTPAY: 'QR' }
                      return (
                        <button
                          key={m}
                          onClick={() => setNewSplitMethod(newSplitMethod === m ? null : m)}
                          className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${
                            newSplitMethod === m ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          {icons[m]}
                          <span className="text-xs font-medium">{labels[m]}</span>
                        </button>
                      )
                    })}
                  </div>

                  {newSplitMethod && (
                    <div className="space-y-3">
                      {/* Amount input */}
                      <div>
                        <label className="text-sm font-medium text-gray-700 block mb-1">จำนวนเงิน</label>
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            value={newSplitAmount}
                            onChange={(e) => setNewSplitAmount(e.target.value)}
                            placeholder={(grandTotal - splitPayments.reduce((s, p) => s + p.amount, 0)).toFixed(2)}
                            className="text-right font-bold"
                          />
                          <Button
                            variant="outline"
                            className="shrink-0"
                            onClick={() => setNewSplitAmount((grandTotal - splitPayments.reduce((s, p) => s + p.amount, 0)).toFixed(2))}
                          >
                            เต็ม
                          </Button>
                        </div>
                      </div>

                      {/* CASH: cash received */}
                      {newSplitMethod === 'CASH' && (
                        <div>
                          <label className="text-sm font-medium text-gray-700 block mb-1">รับเงิน (ถ้าต่างจากยอด)</label>
                          <Input
                            type="number"
                            value={newSplitCash}
                            onChange={(e) => setNewSplitCash(e.target.value)}
                            placeholder={newSplitAmount || "0.00"}
                          />
                          {newSplitCash && parseFloat(newSplitAmount) > 0 && parseFloat(newSplitCash) >= parseFloat(newSplitAmount) && (
                            <p className="text-sm text-green-600 mt-1 font-medium">
                              เงินทอน: ฿{(parseFloat(newSplitCash) - parseFloat(newSplitAmount)).toFixed(2)}
                            </p>
                          )}
                        </div>
                      )}

                      {/* CARD: card network + last4 */}
                      {newSplitMethod === 'CARD' && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-5 gap-2">
                            {CARD_NETWORKS.filter(c => bankSettings.acceptedCards.includes(c.code)).map((card) => (
                              <button
                                key={card.code}
                                onClick={() => setNewSplitCardNetwork(card.code)}
                                className={`p-2 rounded-lg border-2 flex flex-col items-center gap-1 transition-all ${
                                  newSplitCardNetwork === card.code ? 'border-blue-600 bg-blue-50' : 'border-gray-200'
                                }`}
                              >
                                <div className="w-8 h-5 rounded flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: card.color }}>
                                  {card.code === 'VISA' ? 'VI' : card.code === 'MASTERCARD' ? 'MC' : card.code === 'JCB' ? 'JC' : 'AX'}
                                </div>
                                <span className="text-xs">{card.name}</span>
                              </button>
                            ))}
                          </div>
                          <Input
                            value={newSplitCardLast4}
                            onChange={(e) => setNewSplitCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="4 หลักท้าย (ไม่บังคับ)"
                            className="text-center tracking-widest"
                          />
                        </div>
                      )}

                      {/* TRANSFER: bank account selector */}
                      {newSplitMethod === 'TRANSFER' && (
                        <div className="space-y-2 max-h-44 overflow-y-auto">
                          {bankSettings.accounts.filter(a => a.isActive !== false).length === 0 ? (
                            <p className="text-sm text-yellow-600 bg-yellow-50 rounded-lg p-3">ยังไม่มีบัญชีธนาคาร กรุณาเพิ่มในหน้าตั้งค่า</p>
                          ) : (
                            bankSettings.accounts.filter(a => a.isActive !== false).map(account => {
                              const bank = THAI_BANKS.find(b => b.code === account.bankCode)
                              return (
                                <button
                                  key={account.id}
                                  onClick={() => setNewSplitBank(newSplitBank === account.id ? null : account.id)}
                                  className={`w-full p-3 rounded-xl border-2 flex items-center gap-3 text-left transition-all ${
                                    newSplitBank === account.id ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                                  }`}
                                >
                                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0" style={{ backgroundColor: bank?.color || '#666' }}>
                                    {account.bankCode.substring(0, 2)}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-sm truncate">{bank?.name || account.bankName}</p>
                                    <p className="text-xs text-gray-500">{account.accountNumber}</p>
                                  </div>
                                  {newSplitBank === account.id && <Check className="h-4 w-4 text-blue-600 shrink-0" />}
                                </button>
                              )
                            })
                          )}
                        </div>
                      )}

                      {/* PROMPTPAY: show QR for the entered amount */}
                      {newSplitMethod === 'PROMPTPAY' && newSplitAmount && parseFloat(newSplitAmount) > 0 && (
                        <PromptPayQR
                          promptPayId={paymentSettings.promptpayId || ""}
                          amount={parseFloat(newSplitAmount)}
                        />
                      )}

                      <Button
                        onClick={addSplitEntry}
                        className="w-full bg-blue-600 hover:bg-blue-700"
                        disabled={
                          !newSplitMethod ||
                          !newSplitAmount ||
                          parseFloat(newSplitAmount) <= 0 ||
                          (newSplitMethod === 'CASH' && !!newSplitCash && parseFloat(newSplitCash) < parseFloat(newSplitAmount)) ||
                          (newSplitMethod === 'TRANSFER' && !newSplitBank && bankSettings.accounts.filter(a => a.isActive !== false).length > 0)
                        }
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        เพิ่มช่องทางนี้
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowPayment(false)
                setIsSplitMode(false)
                setSplitPayments([])
                setNewSplitMethod(null)
                setNewSplitAmount("")
              }}
            >
              {t.cancel}
            </Button>
            <Button
              onClick={handlePayment}
              disabled={
                isSplitMode
                  ? splitPayments.length === 0 || Math.abs(splitPayments.reduce((s, p) => s + p.amount, 0) - grandTotal) > 0.01
                  : !paymentMethod ||
                    (paymentMethod === "CASH" && parseFloat(cashReceived || "0") < grandTotal) ||
                    (paymentMethod === "CARD" && !cardNetwork) ||
                    (paymentMethod === "TRANSFER" && !selectedBank)
              }
              isLoading={isProcessing}
            >
              {t.payment.confirmPayment}
            </Button>
          </ModalFooter>
        </div>
      </Modal>

      {/* Success Modal */}
      <Modal
        isOpen={showSuccess}
        onClose={() => {
          setShowSuccess(false)
          clearCart()
          setPaymentMethod(null)
          setCashReceived("")
        }}
        showCloseButton={false}
        closeOnOutsideClick={false}
      >
        <div className="text-center py-8">
          <div className="w-20 h-20 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-4">
            <svg
              className="h-10 w-10 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            {t.payment.paymentSuccess}
          </h3>
          <p className="text-gray-500 mb-6">
            {t.payment.orderRecorded}
          </p>
          
          <div className="flex gap-3 justify-center">
            <Button
              variant="outline"
              onClick={() => {
                setShowSuccess(false)
                clearCart()
                setPaymentMethod(null)
                setCashReceived("")
              }}
            >
              {t.close}
            </Button>
            <Button
              onClick={() => {
                setShowSuccess(false)
                setShowReceipt(true)
              }}
              className="flex items-center gap-2"
            >
              <Printer className="h-4 w-4" />
              {t.receipt.print}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Receipt Modal */}
      <Modal
        isOpen={showReceipt}
        onClose={() => {
          setShowReceipt(false)
          clearCart()
          setPaymentMethod(null)
          setCashReceived("")
          setReceiptData(null)
          setIsSplitMode(false)
          setSplitPayments([])
        }}
        title={t.receipt.title}
        size="lg"
        closeOnOutsideClick={false}
      >
        {receiptData && (
          <Receipt
            items={receiptData.items}
            subtotal={receiptData.subtotal}
            taxAmount={receiptData.taxAmount}
            grandTotal={receiptData.grandTotal}
            paymentMethod={receiptData.paymentMethod}
            cashReceived={receiptData.cashReceived}
            changeAmount={receiptData.changeAmount}
            orderNumber={orderNumber || undefined}
            splitPayments={receiptData.splitPayments}
          />
        )}
        <ModalFooter>
          <div className="flex gap-3 w-full">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setShowReceipt(false)
                clearCart()
                setPaymentMethod(null)
                setCashReceived("")
                setReceiptData(null)
                setIsSplitMode(false)
                setSplitPayments([])
                setCurrentOrderId(null)
                setOrderNumber(null)
                
                // Navigate back to tables if this was a table order
                if (tableId) {
                  router.push('/pos/tables')
                }
              }}
            >
              {t.close}
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                // Trigger print function in Receipt component
                const printButton = document.querySelector('#receipt-print-button') as HTMLButtonElement
                if (printButton) {
                  printButton.click()
                } else {
                  // Fallback: use window.print
                  window.print()
                }
              }}
            >
              <Printer className="h-4 w-4 mr-2" />
              {t.receipt.print}
            </Button>
          </div>
        </ModalFooter>
      </Modal>

      {/* Order Sent Modal */}
      <Modal
        isOpen={showOrderSent}
        onClose={() => setShowOrderSent(false)}
        title="ส่งออเดอร์สำเร็จ"
        size="sm"
      >
        <div className="text-center py-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            ส่งออเดอร์ไปครัวเรียบร้อยแล้ว!
          </h3>
          {orderNumber && (
            <p className="text-gray-600 mb-2">หมายเลขออเดอร์: {orderNumber}</p>
          )}
          {tableName && (
            <p className="text-gray-600">โต๊ะ: {decodeURIComponent(tableName)}</p>
          )}
        </div>
        <ModalFooter>
          <div className="flex gap-3 w-full">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setShowOrderSent(false)
              }}
            >
              สั่งเพิ่ม
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                setShowOrderSent(false)
                router.push('/pos/tables')
              }}
            >
              <UtensilsCrossed className="h-4 w-4 mr-2" />
              กลับหน้าโต๊ะ
            </Button>
          </div>
        </ModalFooter>
      </Modal>

      {/* Camera Barcode Scanner Modal */}
      <BarcodeScannerModal
        isOpen={showBarcodeScanner}
        onClose={() => setShowBarcodeScanner(false)}
        onScan={handleBarcodeDetected}
      />

      {/* Order Review Slip Modal (ใบทวนออเดอร์) */}
      <Modal
        isOpen={showOrderReview}
        onClose={() => setShowOrderReview(false)}
        title="ใบทวนออเดอร์"
        size="lg"
      >
        <OrderReviewSlip
          items={items}
          subtotal={subtotal}
          taxAmount={taxAmount}
          grandTotal={grandTotal}
          orderNumber={orderNumber || undefined}
          tableName={tableName ? decodeURIComponent(tableName) : undefined}
          cashierName={user?.displayName || user?.username || 'Admin'}
        />
        <ModalFooter>
          <div className="flex gap-3 w-full">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowOrderReview(false)}
            >
              {t.close}
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                setShowOrderReview(false)
                setShowPayment(true)
              }}
            >
              <CreditCard className="h-4 w-4 mr-2" />
              ไปหน้าชำระเงิน
            </Button>
          </div>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// Loading fallback component
function POSLoading() {
  return (
    <div className="h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto mb-4" />
        <p className="text-gray-600">กำลังโหลด...</p>
      </div>
    </div>
  )
}

// Main page component wrapped with Suspense
export default function POSPage() {
  return (
    <Suspense fallback={<POSLoading />}>
      <POSPageContent />
    </Suspense>
  )
}
