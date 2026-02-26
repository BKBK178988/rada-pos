"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { 
  Home, 
  ShoppingCart, 
  Package, 
  FileText, 
  Settings, 
  LogOut,
  UtensilsCrossed,
  Menu,
  Users,
  Clock,
  Plus,
  Edit,
  Trash2,
  X,
  Check,
  AlertCircle,
  Truck,
  Calendar,
  Phone,
  User,
  Utensils,
  Sparkles,
  ArrowRight,
  ArrowLeftRight,
  Receipt,
  QrCode,
  RefreshCw,
  Loader2,
  Bell,
  BellRing,
  HandHelping,
  CheckCheck,
  Volume2,
  VolumeX,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal, ModalFooter } from "@/components/ui/modal"
import { RoleGuard } from "@/components/role-guard"
import { TableQRModal, PrintAllQRCodes } from "@/components/table-qr-code"
import { formatCurrency } from "@/lib/utils"
import { useNotificationSound } from "@/components/delivery-notification"

// Table type definition
interface TableOrder {
  total: number
  items: number
  startTime: string
  orderId?: string
}

interface TableReservation {
  name: string
  phone?: string
  time: string
  guests: number
  note?: string
}

// Notification interface
interface TableNotification {
  id: string
  type: 'CALL_STAFF' | 'REQUEST_BILL' | 'NEW_ORDER' | 'FOOD_READY'
  tableId: string
  tableName: string
  message: string
  orderIds?: string[]
  createdAt: Date
  read: boolean
}

interface Table {
  id: string
  name: string
  seats: number
  status: TableStatus
  zone: string
  order?: TableOrder
  reservation?: TableReservation
}

type TableStatus = "available" | "occupied" | "reserved" | "cleaning"

const ZONES = [
  { id: "all", name: "ทั้งหมด", color: "bg-gray-500" },
  { id: "indoor", name: "ภายใน", color: "bg-blue-500" },
  { id: "outdoor", name: "ภายนอก", color: "bg-green-500" },
  { id: "vip", name: "VIP", color: "bg-purple-500" },
]

const STATUS_CONFIG = {
  available: { label: "ว่าง", color: "bg-green-500", textColor: "text-green-600", bgLight: "bg-green-50", borderColor: "border-green-300" },
  occupied: { label: "มีลูกค้า", color: "bg-red-500", textColor: "text-red-600", bgLight: "bg-red-50", borderColor: "border-red-300" },
  reserved: { label: "จองแล้ว", color: "bg-yellow-500", textColor: "text-yellow-600", bgLight: "bg-yellow-50", borderColor: "border-yellow-300" },
  cleaning: { label: "กำลังทำความสะอาด", color: "bg-gray-500", textColor: "text-gray-600", bgLight: "bg-gray-50", borderColor: "border-gray-300" },
}

function TablesPageContent() {
  const router = useRouter()
  const [showMenu, setShowMenu] = useState(false)
  const [selectedZone, setSelectedZone] = useState("all")
  const [tables, setTables] = useState<Table[]>([])
  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  
  // Notification states
  const [notifications, setNotifications] = useState<TableNotification[]>([])
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const seenNotificationIds = useRef<Set<string>>(new Set())
  const isFirstLoad = useRef(true)
  const { playNotificationSound, playUrgentSound, initializeAudio } = useNotificationSound()
  
  // Modal states
  const [showActionModal, setShowActionModal] = useState(false)
  const [showAddEditModal, setShowAddEditModal] = useState(false)
  const [showReservationModal, setShowReservationModal] = useState(false)
  const [showOpenTableModal, setShowOpenTableModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showQRModal, setShowQRModal] = useState(false)
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [transferTargetTable, setTransferTargetTable] = useState<Table | null>(null)
  const [isTransferring, setIsTransferring] = useState(false)
  
  // Form states
  const [editMode, setEditMode] = useState(false)
  const [tableForm, setTableForm] = useState({ name: "", seats: 4, zone: "indoor" })
  const [reservationForm, setReservationForm] = useState({ name: "", phone: "", time: "", guests: 1, note: "" })
  const [openTableForm, setOpenTableForm] = useState({ guests: 1 })

  // Load tables function using useCallback
  const loadTables = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      const response = await fetch('/api/tables?withOrders=true')
      if (response.ok) {
        const data = await response.json()
        const transformed: Table[] = data.map((t: {
          id: string
          name: string
          seats: number
          status: string
          zoneId?: string
          zone?: { name: string }
          orders?: Array<{
            id: string
            total: number
            items: Array<unknown>
            createdAt: string
          }>
        }) => {
          // Calculate total from all orders
          const allOrders = t.orders || []
          const totalAmount = allOrders.reduce((sum, o) => sum + (o.total || 0), 0)
          const totalItems = allOrders.reduce((sum, o) => sum + (o.items?.length || 0), 0)
          const firstOrder = allOrders[0]
          
          return {
            id: t.id,
            name: t.name,
            seats: t.seats,
            status: t.status as TableStatus,
            zone: t.zone?.name === 'ในร้าน' ? 'indoor' : 
                  (t.zone?.name === 'นอกร้าน' || t.zone?.name === 'ระเบียง') ? 'outdoor' : 
                  t.zone?.name === 'VIP' ? 'vip' : 'indoor',
            order: allOrders.length > 0 ? {
              orderId: firstOrder.id,
              total: totalAmount,
              items: totalItems,
              startTime: new Date(firstOrder.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
            } : undefined
          }
        })
        setTables(transformed)
      }
    } catch (error) {
      console.error('Error loading tables:', error)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  // Load notifications function
  const loadNotifications = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications?unread=true')
      if (response.ok) {
        const data = await response.json()
        const newNotifications: TableNotification[] = data.notifications || []
        
        // Check for truly new notifications (not seen before)
        const newNotifIds = newNotifications.map(n => n.id)
        const trulyNewNotifications = newNotifications.filter(
          n => !seenNotificationIds.current.has(n.id)
        )
        
        // Play sound for new notifications (skip first load)
        if (trulyNewNotifications.length > 0 && !isFirstLoad.current && soundEnabled) {
          const hasUrgent = trulyNewNotifications.some(
            n => n.type === 'NEW_ORDER' || n.type === 'REQUEST_BILL' || n.type === 'FOOD_READY'
          )
          console.log('🔔 New notifications:', trulyNewNotifications.length, hasUrgent ? '(URGENT)' : '')
          if (hasUrgent) {
            playUrgentSound()
          } else {
            playNotificationSound()
          }
        }
        
        // Update seen notification IDs
        newNotifIds.forEach(id => seenNotificationIds.current.add(id))
        isFirstLoad.current = false
        
        setNotifications(newNotifications)
      }
    } catch (error) {
      console.error('Error loading notifications:', error)
    }
  }, [playNotificationSound, playUrgentSound, soundEnabled])

  // Mark notification as read
  const markNotificationRead = async (notificationId: string) => {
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
  const markAllNotificationsRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true })
      })
      setNotifications([])
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }

  // Handle notification click - navigate to table
  const handleNotificationClick = (notification: TableNotification) => {
    const table = tables.find(t => t.id === notification.tableId)
    if (table) {
      setSelectedTable(table)
      setShowActionModal(true)
      setShowNotificationPanel(false)
    }
    markNotificationRead(notification.id)
  }

  // Handler for refresh button click
  const handleRefreshClick = useCallback(() => {
    loadTables(false)
  }, [loadTables])

  // Initialize audio on first click
  useEffect(() => {
    const handleClick = () => {
      initializeAudio()
      document.removeEventListener('click', handleClick)
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [initializeAudio])

  // Load tables and notifications from API on mount and set up polling
  useEffect(() => {
    loadTables()
    loadNotifications()
    
    // Poll for updates every 3 seconds for notifications, 5 seconds for tables
    const notificationInterval = setInterval(() => {
      loadNotifications()
    }, 3000)
    
    // Poll for updates every 5 seconds (only when no modal is open)
    const tableInterval = setInterval(() => {
      const anyModalOpen = showActionModal || showAddEditModal || showReservationModal || 
                           showOpenTableModal || showDeleteConfirm || showQRModal || showTransferModal
      if (!anyModalOpen) {
        loadTables(true) // silent refresh
      }
    }, 5000)
    
    return () => {
      clearInterval(notificationInterval)
      clearInterval(tableInterval)
    }
  }, [showActionModal, showAddEditModal, showReservationModal, showOpenTableModal, showDeleteConfirm, showQRModal, showTransferModal, loadTables, loadNotifications])

  const filteredTables = tables.filter(
    table => selectedZone === "all" || table.zone === selectedZone
  )

  const stats = {
    total: tables.length,
    available: tables.filter(t => t.status === "available").length,
    occupied: tables.filter(t => t.status === "occupied").length,
    reserved: tables.filter(t => t.status === "reserved").length,
  }

  // Handlers
  const handleTableClick = (table: Table) => {
    setSelectedTable(table)
    setShowActionModal(true)
  }

  const handleAddTable = () => {
    setEditMode(false)
    setTableForm({ name: "", seats: 4, zone: "indoor" })
    setShowAddEditModal(true)
  }

  const handleEditTable = () => {
    if (!selectedTable) return
    setEditMode(true)
    setTableForm({
      name: selectedTable.name,
      seats: selectedTable.seats,
      zone: selectedTable.zone,
    })
    setShowActionModal(false)
    setShowAddEditModal(true)
  }

  const handleSaveTable = async () => {
    if (!tableForm.name.trim()) return

    try {
      setIsLoading(true)
      
      // Get zone ID from zone name
      const zoneMap: Record<string, string> = {
        'indoor': 'ในร้าน',
        'outdoor': 'ระเบียง', 
        'vip': 'VIP'
      }
      
      // Fetch zones to get zoneId
      const zonesResponse = await fetch('/api/zones')
      const zones = await zonesResponse.json()
      const zone = zones.find((z: { name: string }) => z.name === zoneMap[tableForm.zone])
      
      if (editMode && selectedTable) {
        // Update existing table via API
        const response = await fetch(`/api/tables/${selectedTable.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: tableForm.name,
            seats: tableForm.seats,
            zoneId: zone?.id
          })
        })
        
        if (!response.ok) throw new Error('Failed to update table')
      } else {
        // Add new table via API
        const response = await fetch('/api/tables', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: tableForm.name,
            seats: tableForm.seats,
            zoneId: zone?.id,
            status: 'available'
          })
        })
        
        if (!response.ok) throw new Error('Failed to create table')
      }
      
      // Reload tables from API
      await loadTables()
      setShowAddEditModal(false)
    } catch (error) {
      console.error('Error saving table:', error)
      alert('เกิดข้อผิดพลาดในการบันทึกโต๊ะ')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteTable = async () => {
    if (!selectedTable) return
    
    try {
      setIsLoading(true)
      const response = await fetch(`/api/tables/${selectedTable.id}`, {
        method: 'DELETE'
      })
      
      if (!response.ok) throw new Error('Failed to delete table')
      
      await loadTables()
      setShowDeleteConfirm(false)
      setShowActionModal(false)
      setSelectedTable(null)
    } catch (error) {
      console.error('Error deleting table:', error)
      alert('เกิดข้อผิดพลาดในการลบโต๊ะ')
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenTable = () => {
    setOpenTableForm({ guests: 1 })
    setShowActionModal(false)
    setShowOpenTableModal(true)
  }

  const handleConfirmOpenTable = async () => {
    if (!selectedTable) return
    
    try {
      setIsLoading(true)
      
      // Create a new order for this table via API
      const orderResponse = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableId: selectedTable.id,
          orderType: 'dine_in',
          status: 'pending',
          subtotal: 0,
          total: 0,
          items: []
        })
      })
      
      if (!orderResponse.ok) throw new Error('Failed to create order')
      
      // Update table status to occupied
      const tableResponse = await fetch(`/api/tables/${selectedTable.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'occupied' })
      })
      
      if (!tableResponse.ok) throw new Error('Failed to update table status')
      
      setShowOpenTableModal(false)
      
      // Navigate to POS with table
      router.push(`/pos?table=${selectedTable.id}&tableName=${encodeURIComponent(selectedTable.name)}`)
    } catch (error) {
      console.error('Error opening table:', error)
      alert('เกิดข้อผิดพลาดในการเปิดโต๊ะ')
      setIsLoading(false)
    }
  }

  const handleMakeReservation = () => {
    setReservationForm({ name: "", phone: "", time: "", guests: 1, note: "" })
    setShowActionModal(false)
    setShowReservationModal(true)
  }

  const handleConfirmReservation = async () => {
    if (!selectedTable || !reservationForm.name.trim() || !reservationForm.time) return
    
    try {
      setIsLoading(true)
      
      // Update table status to reserved via API
      const response = await fetch(`/api/tables/${selectedTable.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: 'reserved',
          // Note: reservation data would need a separate model/field in database
        })
      })
      
      if (!response.ok) throw new Error('Failed to reserve table')
      
      await loadTables()
      setShowReservationModal(false)
    } catch (error) {
      console.error('Error reserving table:', error)
      alert('เกิดข้อผิดพลาดในการจองโต๊ะ')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancelReservation = async () => {
    if (!selectedTable) return
    
    try {
      setIsLoading(true)
      
      const response = await fetch(`/api/tables/${selectedTable.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'available' })
      })
      
      if (!response.ok) throw new Error('Failed to cancel reservation')
      
      await loadTables()
      setShowActionModal(false)
    } catch (error) {
      console.error('Error cancelling reservation:', error)
      alert('เกิดข้อผิดพลาดในการยกเลิกการจอง')
    } finally {
      setIsLoading(false)
    }
  }

  const handleStatusChange = async (status: TableStatus) => {
    if (!selectedTable) return
    
    try {
      setIsLoading(true)
      
      // If changing to available, close any pending orders
      if (status === 'available' && selectedTable.order?.orderId) {
        await fetch(`/api/orders/${selectedTable.order.orderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'cancelled' })
        })
      }
      
      const response = await fetch(`/api/tables/${selectedTable.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      
      if (!response.ok) throw new Error('Failed to update table status')
      
      await loadTables()
      setShowActionModal(false)
    } catch (error) {
      console.error('Error updating table status:', error)
      alert('เกิดข้อผิดพลาดในการเปลี่ยนสถานะโต๊ะ')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoToPos = () => {
    if (!selectedTable) return
    router.push(`/pos?table=${selectedTable.id}&tableName=${encodeURIComponent(selectedTable.name)}`)
  }

  const handleCheckout = () => {
    if (!selectedTable) return
    router.push(`/pos?table=${selectedTable.id}&tableName=${encodeURIComponent(selectedTable.name)}&checkout=true`)
  }

  const handleShowQR = () => {
    setShowActionModal(false)
    setShowQRModal(true)
  }

  const handleTransferTable = () => {
    setTransferTargetTable(null)
    setShowActionModal(false)
    setShowTransferModal(true)
  }

  const handleConfirmTransfer = async () => {
    if (!selectedTable || !transferTargetTable) return
    if (!selectedTable.order?.orderId) {
      alert('ไม่พบออเดอร์ที่ต้องการโอน')
      return
    }
    
    try {
      setIsTransferring(true)
      
      // Update order to new table
      const orderResponse = await fetch(`/api/orders/${selectedTable.order.orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableId: transferTargetTable.id
        })
      })
      
      if (!orderResponse.ok) throw new Error('Failed to transfer order')
      
      // Update source table status to available
      await fetch(`/api/tables/${selectedTable.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'available' })
      })
      
      // Update target table status to occupied
      await fetch(`/api/tables/${transferTargetTable.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'occupied' })
      })
      
      await loadTables()
      setShowTransferModal(false)
      setTransferTargetTable(null)
      
      alert(`โอนออเดอร์จาก ${selectedTable.name} ไป ${transferTargetTable.name} สำเร็จ!`)
    } catch (error) {
      console.error('Error transferring table:', error)
      alert('เกิดข้อผิดพลาดในการโอนโต๊ะ')
    } finally {
      setIsTransferring(false)
    }
  }

  // Get available tables for transfer (not the selected table, and either available or can be merged)
  const getTransferableTargets = () => {
    if (!selectedTable) return []
    return tables.filter(t => 
      t.id !== selectedTable.id && 
      (t.status === 'available' || t.status === 'occupied')
    )
  }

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
          {isRefreshing && (
            <span className="ml-3 text-xs bg-blue-500 px-2 py-1 rounded-full animate-pulse">
              กำลังอัพเดท...
            </span>
          )}
        </div>
        
        {/* Sound Toggle & Notification Button */}
        <div className="flex items-center gap-2">
          {/* Sound Toggle */}
          <button
            onClick={() => {
              setSoundEnabled(!soundEnabled)
              if (!soundEnabled) {
                initializeAudio()
                playNotificationSound()
              }
            }}
            className={`p-2 rounded-lg transition-colors ${
              soundEnabled 
                ? 'hover:bg-blue-500 text-white' 
                : 'bg-gray-500 hover:bg-gray-600 text-gray-300'
            }`}
            title={soundEnabled ? 'เสียงเปิดอยู่ - คลิกเพื่อปิด' : 'เสียงปิดอยู่ - คลิกเพื่อเปิด'}
          >
            {soundEnabled ? (
              <Volume2 className="h-5 w-5" />
            ) : (
              <VolumeX className="h-5 w-5" />
            )}
          </button>
          
          {/* Notification Button */}
          <div className="relative">
            <button
              onClick={() => setShowNotificationPanel(!showNotificationPanel)}
              className={`p-2 rounded-lg transition-colors relative ${
                notifications.length > 0 
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                  : 'hover:bg-blue-500'
              }`}
            >
              {notifications.length > 0 ? (
                <BellRing className="h-5 w-5" />
              ) : (
                <Bell className="h-5 w-5" />
              )}
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-yellow-400 text-red-800 text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              )}
            </button>

          {/* Notification Panel */}
          {showNotificationPanel && (
            <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-2xl border z-50 max-h-[80vh] overflow-hidden">
              <div className="p-3 bg-gray-50 border-b flex items-center justify-between">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  การแจ้งเตือน
                </h3>
                {notifications.length > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <CheckCheck className="h-3 w-3" />
                    อ่านทั้งหมด
                  </button>
                )}
              </div>
              
              <div className="overflow-y-auto max-h-[60vh]">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <Bell className="h-12 w-12 mx-auto mb-2 opacity-30" />
                    <p>ไม่มีการแจ้งเตือน</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        onClick={() => handleNotificationClick(notification)}
                        className="w-full p-3 hover:bg-gray-50 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-full ${
                            notification.type === 'CALL_STAFF' 
                              ? 'bg-orange-100 text-orange-600' 
                              : notification.type === 'REQUEST_BILL' 
                              ? 'bg-green-100 text-green-600'
                              : notification.type === 'FOOD_READY'
                              ? 'bg-emerald-100 text-emerald-600'
                              : 'bg-blue-100 text-blue-600'
                          }`}>
                            {notification.type === 'CALL_STAFF' ? (
                              <HandHelping className="h-4 w-4" />
                            ) : notification.type === 'REQUEST_BILL' ? (
                              <Receipt className="h-4 w-4" />
                            ) : (
                              <ShoppingCart className="h-4 w-4" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-800 text-sm">
                              {notification.type === 'CALL_STAFF' 
                                ? '🔔 เรียกพนักงาน' 
                                : notification.type === 'REQUEST_BILL' 
                                ? '💵 ขอเช็คบิล'
                                : notification.type === 'FOOD_READY'
                                ? '🍽️ อาหารพร้อมเสิร์ฟ'
                                : '🛒 ออเดอร์ใหม่'}
                            </p>
                            <p className="text-sm text-gray-600 truncate">
                              {notification.message}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {new Date(notification.createdAt).toLocaleTimeString('th-TH', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              markNotificationRead(notification.id)
                            }}
                            className="p-1 hover:bg-gray-200 rounded-full text-gray-400 hover:text-gray-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Menu */}
        {showMenu && (
          <div className="w-64 bg-white border-r shadow-lg flex flex-col">
            <nav className="flex-1 p-4 space-y-2">
              <Link href="/pos" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                <ShoppingCart className="h-5 w-5" />
                หน้าขาย
              </Link>
              <Link href="/pos/tables" className="flex items-center gap-3 px-4 py-3 bg-blue-50 text-blue-600 rounded-lg font-medium">
                <UtensilsCrossed className="h-5 w-5" />
                จัดการโต๊ะ
              </Link>
              <Link href="/delivery" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                <Truck className="h-5 w-5" />
                เดลิเวอรี่
              </Link>
              <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                <Home className="h-5 w-5" />
                แดชบอร์ด
              </Link>
              <Link href="/products" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                <Package className="h-5 w-5" />
                สินค้า
              </Link>
              <Link href="/reports" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                <FileText className="h-5 w-5" />
                รายงาน
              </Link>
              <Link href="/settings" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                <Settings className="h-5 w-5" />
                ตั้งค่า
              </Link>
            </nav>
            
            <div className="p-4 border-t">
              <Link href="/login" className="flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg">
                <LogOut className="h-5 w-5" />
                ออกจากระบบ
              </Link>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 overflow-auto p-6">
          {/* Page Title & Stats */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">จัดการโต๊ะ</h2>
              <p className="text-gray-500">จัดการโต๊ะและสถานะ</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleRefreshClick} variant="outline" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
              <PrintAllQRCodes tables={tables.map(t => ({ id: t.id, name: t.name }))} />
              <Button onClick={handleAddTable} className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                เพิ่มโต๊ะ
              </Button>
            </div>
          </div>

          {/* Stats Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-gray-500 text-sm">โต๊ะทั้งหมด</p>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border-l-4 border-green-500">
              <p className="text-gray-500 text-sm">ว่าง</p>
              <p className="text-2xl font-bold text-green-600">{stats.available}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border-l-4 border-red-500">
              <p className="text-gray-500 text-sm">มีลูกค้า</p>
              <p className="text-2xl font-bold text-red-600">{stats.occupied}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border-l-4 border-yellow-500">
              <p className="text-gray-500 text-sm">จองแล้ว</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.reserved}</p>
            </div>
          </div>

          {/* Zone Filter */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {ZONES.map((zone) => (
              <button
                key={zone.id}
                onClick={() => setSelectedZone(zone.id)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedZone === zone.id
                    ? `${zone.color} text-white`
                    : "bg-white text-gray-600 hover:bg-gray-50 shadow-sm"
                }`}
              >
                {zone.name}
              </button>
            ))}
          </div>

          {/* Tables Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredTables.map((table) => {
              const status = STATUS_CONFIG[table.status]
              const tableNotifications = notifications.filter(n => n.tableId === table.id)
              const hasCallStaff = tableNotifications.some(n => n.type === 'CALL_STAFF')
              const hasRequestBill = tableNotifications.some(n => n.type === 'REQUEST_BILL')
              const hasNewOrder = tableNotifications.some(n => n.type === 'NEW_ORDER')
              
              return (
                <button
                  key={table.id}
                  onClick={() => handleTableClick(table)}
                  className={`p-4 rounded-xl border-2 transition-all hover:shadow-lg text-left relative ${
                    status.bgLight
                  } ${status.borderColor} hover:scale-[1.02] ${
                    tableNotifications.length > 0 ? 'ring-2 ring-orange-400 ring-offset-2 animate-pulse' : ''
                  }`}
                >
                  {/* Notification badges */}
                  {tableNotifications.length > 0 && (
                    <div className="absolute -top-2 -right-2 flex gap-1">
                      {hasCallStaff && (
                        <span className="bg-orange-500 text-white p-1.5 rounded-full shadow-lg animate-bounce">
                          <HandHelping className="h-3 w-3" />
                        </span>
                      )}
                      {hasRequestBill && (
                        <span className="bg-green-500 text-white p-1.5 rounded-full shadow-lg animate-bounce">
                          <Receipt className="h-3 w-3" />
                        </span>
                      )}
                      {hasNewOrder && (
                        <span className="bg-blue-500 text-white p-1.5 rounded-full shadow-lg animate-bounce">
                          <ShoppingCart className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-gray-800">{table.name}</h3>
                    <span className={`h-3 w-3 rounded-full ${status.color}`} />
                  </div>
                  <p className="text-sm text-gray-500 mb-2">
                    <Users className="h-3 w-3 inline mr-1" />
                    {table.seats} ที่นั่ง
                  </p>
                  <span className={`text-xs font-medium ${status.textColor}`}>
                    {status.label}
                  </span>
                  
                  {/* Notification alert text */}
                  {tableNotifications.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-orange-300 bg-orange-50 -mx-4 -mb-4 px-4 pb-4 rounded-b-xl">
                      {hasCallStaff && (
                        <p className="text-xs font-bold text-orange-600 flex items-center gap-1">
                          <BellRing className="h-3 w-3" />
                          เรียกพนักงาน!
                        </p>
                      )}
                      {hasRequestBill && (
                        <p className="text-xs font-bold text-green-600 flex items-center gap-1">
                          <Receipt className="h-3 w-3" />
                          ขอเช็คบิล!
                        </p>
                      )}
                      {hasNewOrder && (
                        <p className="text-xs font-bold text-blue-600 flex items-center gap-1">
                          <ShoppingCart className="h-3 w-3" />
                          ออเดอร์ใหม่!
                        </p>
                      )}
                    </div>
                  )}
                  
                  {!tableNotifications.length && table.order && (
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-sm font-bold text-blue-600">
                        {formatCurrency(table.order.total)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {table.order.items} รายการ • เริ่ม {table.order.startTime}
                      </p>
                    </div>
                  )}
                  
                  {!tableNotifications.length && table.reservation && (
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-sm font-medium text-gray-700">
                        {table.reservation.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        เวลา {table.reservation.time} • {table.reservation.guests} คน
                      </p>
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Table Action Modal */}
      <Modal
        isOpen={showActionModal}
        onClose={() => setShowActionModal(false)}
        title={selectedTable?.name || "โต๊ะ"}
      >
        {selectedTable && (
          <div className="space-y-4">
            {/* Current Status Display */}
            <div className="text-center py-4 bg-gray-50 rounded-lg">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${STATUS_CONFIG[selectedTable.status].bgLight}`}>
                <span className={`h-2 w-2 rounded-full ${STATUS_CONFIG[selectedTable.status].color}`} />
                <span className={STATUS_CONFIG[selectedTable.status].textColor}>
                  {STATUS_CONFIG[selectedTable.status].label}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-2">
                <Users className="h-4 w-4 inline mr-1" />
                {selectedTable.seats} ที่นั่ง
              </p>
            </div>

            {/* Order Info */}
            {selectedTable.order && (
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">ยอดปัจจุบัน</span>
                  <span className="text-lg font-bold text-blue-600">
                    {formatCurrency(selectedTable.order.total)}
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {selectedTable.order.items} รายการ • เริ่มเวลา {selectedTable.order.startTime}
                </p>
              </div>
            )}

            {/* Reservation Info */}
            {selectedTable.reservation && (
              <div className="bg-yellow-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="h-4 w-4 text-yellow-600" />
                  <span className="font-medium text-yellow-800">ข้อมูลการจอง</span>
                </div>
                <div className="space-y-1 text-sm">
                  <p><User className="h-3 w-3 inline mr-1" /> {selectedTable.reservation.name}</p>
                  {selectedTable.reservation.phone && (
                    <p><Phone className="h-3 w-3 inline mr-1" /> {selectedTable.reservation.phone}</p>
                  )}
                  <p><Clock className="h-3 w-3 inline mr-1" /> เวลา {selectedTable.reservation.time}</p>
                  <p><Users className="h-3 w-3 inline mr-1" /> {selectedTable.reservation.guests} คน</p>
                  {selectedTable.reservation.note && (
                    <p className="text-gray-500 italic">หมายเหตุ: {selectedTable.reservation.note}</p>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons based on status */}
            <div className="space-y-2">
              {selectedTable.status === "available" && (
                <>
                  <Button onClick={handleOpenTable} className="w-full bg-green-600 hover:bg-green-700">
                    <Utensils className="h-4 w-4 mr-2" />
                    เปิดโต๊ะ (รับลูกค้า)
                  </Button>
                  <Button onClick={handleMakeReservation} variant="outline" className="w-full">
                    <Calendar className="h-4 w-4 mr-2" />
                    จองโต๊ะ
                  </Button>
                </>
              )}

              {selectedTable.status === "reserved" && (
                <>
                  <Button onClick={handleOpenTable} className="w-full bg-green-600 hover:bg-green-700">
                    <Utensils className="h-4 w-4 mr-2" />
                    ลูกค้ามาถึงแล้ว - เปิดโต๊ะ
                  </Button>
                  <Button onClick={handleCancelReservation} variant="outline" className="w-full text-red-600 border-red-300 hover:bg-red-50">
                    <X className="h-4 w-4 mr-2" />
                    ยกเลิกการจอง
                  </Button>
                </>
              )}

              {selectedTable.status === "occupied" && (
                <>
                  <Button onClick={handleGoToPos} className="w-full bg-blue-600 hover:bg-blue-700">
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    เพิ่มรายการ
                  </Button>
                  <Button onClick={handleCheckout} variant="outline" className="w-full text-green-600 border-green-300 hover:bg-green-50">
                    <Receipt className="h-4 w-4 mr-2" />
                    เช็คบิล / ชำระเงิน
                  </Button>
                  <Button onClick={handleTransferTable} variant="outline" className="w-full text-purple-600 border-purple-300 hover:bg-purple-50">
                    <ArrowLeftRight className="h-4 w-4 mr-2" />
                    โอนโต๊ะ / ย้ายโต๊ะ
                  </Button>
                  <Button onClick={() => handleStatusChange("cleaning")} variant="outline" className="w-full">
                    <Sparkles className="h-4 w-4 mr-2" />
                    ลูกค้าออก - ทำความสะอาด
                  </Button>
                </>
              )}

              {selectedTable.status === "cleaning" && (
                <Button onClick={() => handleStatusChange("available")} className="w-full bg-green-600 hover:bg-green-700">
                  <Check className="h-4 w-4 mr-2" />
                  ทำความสะอาดเสร็จ - พร้อมใช้งาน
                </Button>
              )}
            </div>

            {/* Quick Status Buttons */}
            <div className="pt-4 border-t">
              <p className="text-xs text-gray-500 mb-2">เปลี่ยนสถานะด่วน:</p>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => handleStatusChange("available")}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    selectedTable.status === "available"
                      ? "bg-green-500 text-white"
                      : "bg-green-100 text-green-700 hover:bg-green-200"
                  }`}
                >
                  ว่าง
                </button>
                <button
                  onClick={() => handleStatusChange("occupied")}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    selectedTable.status === "occupied"
                      ? "bg-red-500 text-white"
                      : "bg-red-100 text-red-700 hover:bg-red-200"
                  }`}
                >
                  มีลูกค้า
                </button>
                <button
                  onClick={() => handleStatusChange("reserved")}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    selectedTable.status === "reserved"
                      ? "bg-yellow-500 text-white"
                      : "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                  }`}
                >
                  จองแล้ว
                </button>
                <button
                  onClick={() => handleStatusChange("cleaning")}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    selectedTable.status === "cleaning"
                      ? "bg-gray-500 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  ทำความสะอาด
                </button>
              </div>
            </div>

            {/* Edit/Delete Buttons */}
            <div className="pt-4 border-t flex gap-2">
              <Button onClick={handleShowQR} variant="outline" className="flex-1">
                <QrCode className="h-4 w-4 mr-2" />
                QR Code สั่งอาหาร
              </Button>
              <Button onClick={handleEditTable} variant="outline">
                <Edit className="h-4 w-4" />
              </Button>
              <Button 
                onClick={() => setShowDeleteConfirm(true)} 
                variant="outline" 
                className="text-red-600 border-red-300 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add/Edit Table Modal */}
      <Modal
        isOpen={showAddEditModal}
        onClose={() => setShowAddEditModal(false)}
        title={editMode ? "แก้ไขโต๊ะ" : "เพิ่มโต๊ะใหม่"}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ชื่อโต๊ะ <span className="text-red-500">*</span>
            </label>
            <Input
              value={tableForm.name}
              onChange={(e) => setTableForm({ ...tableForm, name: e.target.value })}
              placeholder="เช่น โต๊ะ 1, VIP 1"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              จำนวนที่นั่ง
            </label>
            <Input
              type="number"
              value={tableForm.seats}
              onChange={(e) => setTableForm({ ...tableForm, seats: parseInt(e.target.value) || 1 })}
              min={1}
              max={50}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              โซน
            </label>
            <select
              value={tableForm.zone}
              onChange={(e) => setTableForm({ ...tableForm, zone: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="indoor">ภายใน</option>
              <option value="outdoor">ภายนอก</option>
              <option value="vip">VIP</option>
            </select>
          </div>
        </div>
        
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowAddEditModal(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleSaveTable}>
            <Check className="h-4 w-4 mr-2" />
            {editMode ? "บันทึก" : "เพิ่มโต๊ะ"}
          </Button>
        </ModalFooter>
      </Modal>

      {/* Reservation Modal */}
      <Modal
        isOpen={showReservationModal}
        onClose={() => setShowReservationModal(false)}
        title={`จองโต๊ะ - ${selectedTable?.name}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ชื่อผู้จอง <span className="text-red-500">*</span>
            </label>
            <Input
              value={reservationForm.name}
              onChange={(e) => setReservationForm({ ...reservationForm, name: e.target.value })}
              placeholder="ชื่อลูกค้า"
              leftIcon={<User className="h-4 w-4" />}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              เบอร์โทรศัพท์
            </label>
            <Input
              value={reservationForm.phone}
              onChange={(e) => setReservationForm({ ...reservationForm, phone: e.target.value })}
              placeholder="0xx-xxx-xxxx"
              leftIcon={<Phone className="h-4 w-4" />}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              เวลาที่จอง <span className="text-red-500">*</span>
            </label>
            <Input
              type="time"
              value={reservationForm.time}
              onChange={(e) => setReservationForm({ ...reservationForm, time: e.target.value })}
              leftIcon={<Clock className="h-4 w-4" />}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              จำนวนลูกค้า
            </label>
            <Input
              type="number"
              value={reservationForm.guests}
              onChange={(e) => setReservationForm({ ...reservationForm, guests: parseInt(e.target.value) || 1 })}
              min={1}
              max={selectedTable?.seats || 10}
              leftIcon={<Users className="h-4 w-4" />}
            />
            {selectedTable && (
              <p className="text-xs text-gray-500 mt-1">
                โต๊ะนี้มี {selectedTable.seats} ที่นั่ง
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              หมายเหตุ
            </label>
            <textarea
              value={reservationForm.note}
              onChange={(e) => setReservationForm({ ...reservationForm, note: e.target.value })}
              placeholder="หมายเหตุเพิ่มเติม (ไม่บังคับ)"
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={2}
            />
          </div>
        </div>
        
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowReservationModal(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleConfirmReservation} className="bg-yellow-500 hover:bg-yellow-600">
            <Calendar className="h-4 w-4 mr-2" />
            ยืนยันการจอง
          </Button>
        </ModalFooter>
      </Modal>

      {/* Open Table Modal */}
      <Modal
        isOpen={showOpenTableModal}
        onClose={() => setShowOpenTableModal(false)}
        title={`เปิดโต๊ะ - ${selectedTable?.name}`}
      >
        <div className="space-y-4">
          <div className="text-center py-4 bg-green-50 rounded-lg">
            <Utensils className="h-12 w-12 text-green-600 mx-auto mb-2" />
            <p className="text-green-800 font-medium">พร้อมรับลูกค้าแล้ว!</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              จำนวนลูกค้า
            </label>
            <Input
              type="number"
              value={openTableForm.guests}
              onChange={(e) => setOpenTableForm({ ...openTableForm, guests: parseInt(e.target.value) || 1 })}
              min={1}
              max={selectedTable?.seats || 10}
              leftIcon={<Users className="h-4 w-4" />}
            />
            {selectedTable && (
              <p className="text-xs text-gray-500 mt-1">
                โต๊ะนี้มี {selectedTable.seats} ที่นั่ง
              </p>
            )}
          </div>
        </div>
        
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowOpenTableModal(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleConfirmOpenTable} className="bg-green-600 hover:bg-green-700">
            <ArrowRight className="h-4 w-4 mr-2" />
            เปิดโต๊ะและไปหน้าขาย
          </Button>
        </ModalFooter>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="ยืนยันการลบโต๊ะ"
      >
        <div className="text-center py-4">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <p className="text-gray-700">
            คุณต้องการลบ <strong>{selectedTable?.name}</strong> ใช่หรือไม่?
          </p>
          <p className="text-sm text-gray-500 mt-2">
            การดำเนินการนี้ไม่สามารถย้อนกลับได้
          </p>
        </div>
        
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleDeleteTable} className="bg-red-600 hover:bg-red-700">
            <Trash2 className="h-4 w-4 mr-2" />
            ลบโต๊ะ
          </Button>
        </ModalFooter>
      </Modal>

      {/* QR Code Modal */}
      {selectedTable && (
        <TableQRModal
          isOpen={showQRModal}
          onClose={() => setShowQRModal(false)}
          tableId={selectedTable.id}
          tableName={selectedTable.name}
        />
      )}

      {/* Transfer Table Modal */}
      <Modal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        title={`โอนโต๊ะ - ${selectedTable?.name}`}
      >
        <div className="space-y-4">
          <div className="text-center py-4 bg-purple-50 rounded-lg">
            <ArrowLeftRight className="h-12 w-12 text-purple-600 mx-auto mb-2" />
            <p className="text-purple-800 font-medium">เลือกโต๊ะปลายทาง</p>
            {selectedTable?.order && (
              <p className="text-sm text-gray-600 mt-1">
                ยอด {formatCurrency(selectedTable.order.total)} ({selectedTable.order.items} รายการ)
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              เลือกโต๊ะที่ต้องการโอนไป
            </label>
            
            {getTransferableTargets().length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-lg">
                <AlertCircle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500">ไม่มีโต๊ะที่สามารถโอนได้</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                {getTransferableTargets().map((table) => {
                  const status = STATUS_CONFIG[table.status]
                  const isSelected = transferTargetTable?.id === table.id
                  return (
                    <button
                      key={table.id}
                      onClick={() => setTransferTargetTable(table)}
                      className={`p-3 rounded-lg border-2 text-left transition-all ${
                        isSelected
                          ? 'border-purple-500 bg-purple-50 ring-2 ring-purple-200'
                          : `${status.borderColor} ${status.bgLight} hover:shadow-md`
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-gray-800">{table.name}</span>
                        <span className={`h-2 w-2 rounded-full ${status.color}`} />
                      </div>
                      <p className="text-xs text-gray-500">
                        {table.seats} ที่นั่ง • {status.label}
                      </p>
                      {table.order && (
                        <p className="text-xs text-blue-600 mt-1">
                          มียอด {formatCurrency(table.order.total)}
                        </p>
                      )}
                      {isSelected && (
                        <div className="mt-2 flex items-center gap-1 text-purple-600">
                          <Check className="h-3 w-3" />
                          <span className="text-xs font-medium">เลือกแล้ว</span>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {transferTargetTable && (
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center justify-center gap-4">
                <div className="text-center">
                  <p className="font-bold text-gray-800">{selectedTable?.name}</p>
                  <p className="text-xs text-gray-500">ต้นทาง</p>
                </div>
                <ArrowRight className="h-6 w-6 text-blue-600" />
                <div className="text-center">
                  <p className="font-bold text-purple-600">{transferTargetTable.name}</p>
                  <p className="text-xs text-gray-500">ปลายทาง</p>
                </div>
              </div>
              {transferTargetTable.status === 'occupied' && (
                <p className="text-xs text-orange-600 text-center mt-2">
                  ⚠️ โต๊ะปลายทางมีออเดอร์อยู่แล้ว จะรวมออเดอร์เข้าด้วยกัน
                </p>
              )}
            </div>
          )}
        </div>
        
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowTransferModal(false)}>
            ยกเลิก
          </Button>
          <Button 
            onClick={handleConfirmTransfer} 
            className="bg-purple-600 hover:bg-purple-700"
            disabled={!transferTargetTable || isTransferring}
          >
            {isTransferring ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                กำลังโอน...
              </>
            ) : (
              <>
                <ArrowLeftRight className="h-4 w-4 mr-2" />
                ยืนยันโอนโต๊ะ
              </>
            )}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// Main export with RoleGuard
export default function TablesPage() {
  return (
    <RoleGuard permission="pos.tables" showAccessDenied>
      <TablesPageContent />
    </RoleGuard>
  )
}
