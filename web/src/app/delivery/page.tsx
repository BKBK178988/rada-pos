"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import {
  ShoppingCart,
  Home,
  Package,
  FileText,
  Settings,
  LogOut,
  Menu,
  User,
  Bell,
  Check,
  X,
  ChefHat,
  Truck,
  Phone,
  MapPin,
  RefreshCw,
  Volume2,
  VolumeX,
  Play,
  Pause,
  UtensilsCrossed,
  Bike,
  AlertCircle,
  Plus,
  Printer,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Modal } from "@/components/ui/modal"
import { RoleGuard } from "@/components/role-guard"
import { useDeliveryStore, usePendingOrdersCount } from "@/store/delivery-store"
import {
  DeliveryOrder,
  DeliveryOrderStatus,
  DeliveryPlatform,
  DELIVERY_STATUS_MAP,
  getPlatformInfo,
  generateMockDeliveryOrder,
} from "@/types/delivery"

// Platform logo components
const PlatformLogo = ({ platform, size = 'md' }: { platform: DeliveryPlatform; size?: 'sm' | 'md' | 'lg' }) => {
  const sizeClass = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base',
  }[size]
  
  const info = getPlatformInfo(platform)
  
  const bgColors: Record<DeliveryPlatform, string> = {
    lineman: 'bg-green-500',
    grab: 'bg-green-600',
    wongnai: 'bg-red-600',
    foodpanda: 'bg-pink-600',
    robinhood: 'bg-purple-700',
  }
  
  return (
    <div 
      className={`${sizeClass} ${bgColors[platform]} rounded-lg flex items-center justify-center text-white font-bold`}
      title={info?.displayName}
    >
      {platform === 'lineman' && 'LM'}
      {platform === 'grab' && 'G'}
      {platform === 'wongnai' && 'W'}
      {platform === 'foodpanda' && 'FP'}
      {platform === 'robinhood' && 'RH'}
    </div>
  )
}

// Order Card Component
const OrderCard = ({ 
  order, 
  onAccept, 
  onUpdateStatus, 
  onCancel,
  onViewDetails,
}: { 
  order: DeliveryOrder
  onAccept: () => void
  onUpdateStatus: (status: DeliveryOrderStatus) => void
  onCancel: () => void
  onViewDetails: () => void
}) => {
  const statusInfo = DELIVERY_STATUS_MAP[order.status]
  const platformInfo = getPlatformInfo(order.platform)
  
  // Calculate time since order
  const timeSinceOrder = () => {
    const now = new Date()
    const orderTime = new Date(order.createdAt)
    const diffMs = now.getTime() - orderTime.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    if (diffMins < 1) return 'เมื่อสักครู่'
    if (diffMins < 60) return `${diffMins} นาทีที่แล้ว`
    const diffHours = Math.floor(diffMins / 60)
    return `${diffHours} ชม. ${diffMins % 60} นาทีที่แล้ว`
  }

  return (
    <div 
      className={`bg-white rounded-xl shadow-sm border-2 overflow-hidden transition-all hover:shadow-md ${
        order.status === 'pending' ? 'border-orange-400 animate-pulse-border' : 'border-gray-200'
      }`}
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b">
        <div className="flex items-center gap-3">
          <PlatformLogo platform={order.platform} />
          <div>
            <div className="font-bold text-lg">{order.platformOrderNumber}</div>
            <div className="text-sm text-gray-500">{platformInfo?.displayName}</div>
          </div>
        </div>
        <div className="text-right">
          <Badge className={`${statusInfo.bgColor} ${statusInfo.color}`}>
            {statusInfo.label}
          </Badge>
          <div className="text-xs text-gray-400 mt-1">{timeSinceOrder()}</div>
        </div>
      </div>

      {/* Items */}
      <div className="p-4 border-b">
        <div className="space-y-2">
          {order.items.slice(0, 3).map((item, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <span>
                <span className="font-medium">{item.quantity}x</span> {item.name}
                {item.note && <span className="text-gray-400 text-xs ml-1">({item.note})</span>}
              </span>
              <span className="text-gray-600">฿{item.total}</span>
            </div>
          ))}
          {order.items.length > 3 && (
            <div className="text-sm text-gray-400">
              +{order.items.length - 3} รายการเพิ่มเติม
            </div>
          )}
        </div>
        {order.note && (
          <div className="mt-2 p-2 bg-yellow-50 rounded text-sm text-yellow-800">
            📝 {order.note}
          </div>
        )}
      </div>

      {/* Footer - Total & Actions */}
      <div className="p-4 bg-gray-50">
        <div className="flex justify-between items-center mb-3">
          <span className="text-gray-600">ยอดรวม</span>
          <span className="text-xl font-bold text-blue-600">฿{order.total.toFixed(2)}</span>
        </div>
        
        {/* Action Buttons based on status */}
        <div className="flex gap-2">
          {order.status === 'pending' && (
            <>
              <Button 
                onClick={onAccept}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <Check className="w-4 h-4 mr-1" />
                รับออเดอร์
              </Button>
              <Button 
                onClick={onCancel}
                variant="outline" 
                className="text-red-600 border-red-300 hover:bg-red-50"
              >
                <X className="w-4 h-4" />
              </Button>
            </>
          )}
          
          {order.status === 'accepted' && (
            <Button 
              onClick={() => onUpdateStatus('preparing')}
              className="flex-1 bg-yellow-500 hover:bg-yellow-600"
            >
              <ChefHat className="w-4 h-4 mr-1" />
              เริ่มเตรียม
            </Button>
          )}
          
          {order.status === 'preparing' && (
            <Button 
              onClick={() => onUpdateStatus('ready')}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <Package className="w-4 h-4 mr-1" />
              พร้อมส่ง
            </Button>
          )}
          
          {order.status === 'ready' && (
            <Button 
              onClick={() => onUpdateStatus('picked_up')}
              className="flex-1 bg-purple-600 hover:bg-purple-700"
            >
              <Bike className="w-4 h-4 mr-1" />
              ไรเดอร์รับแล้ว
            </Button>
          )}
          
          {order.status === 'picked_up' && (
            <Button 
              onClick={() => onUpdateStatus('completed')}
              className="flex-1 bg-gray-600 hover:bg-gray-700"
            >
              <Check className="w-4 h-4 mr-1" />
              เสร็จสิ้น
            </Button>
          )}
          
          <Button 
            onClick={onViewDetails}
            variant="outline"
          >
            ดูรายละเอียด
          </Button>
        </div>
      </div>
    </div>
  )
}

// Order Detail Modal
const OrderDetailModal = ({ 
  order, 
  isOpen, 
  onClose,
  onUpdateStatus,
  onUpdatePayment,
  onCancel,
}: { 
  order: DeliveryOrder | null
  isOpen: boolean
  onClose: () => void
  onUpdateStatus: (status: DeliveryOrderStatus) => void
  onUpdatePayment: (isPaid: boolean) => void
  onCancel: () => void
}) => {
  // Print function
  const handlePrint = () => {
    if (!order) return
    
    const printWindow = window.open('', '_blank', 'width=400,height=600')
    if (!printWindow) return
    
    const platformInfo = getPlatformInfo(order.platform)
    const statusInfo = DELIVERY_STATUS_MAP[order.status]
    
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>ออเดอร์ ${order.platformOrderNumber}</title>
        <meta charset="utf-8">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: 'Sarabun', sans-serif; 
            padding: 20px; 
            max-width: 400px; 
            margin: 0 auto;
            font-size: 14px;
            line-height: 1.5;
          }
          .header { 
            text-align: center; 
            border-bottom: 2px dashed #333; 
            padding-bottom: 15px; 
            margin-bottom: 15px; 
          }
          .platform { 
            display: inline-block;
            background: ${order.platform === 'lineman' ? '#22c55e' : order.platform === 'grab' ? '#16a34a' : order.platform === 'foodpanda' ? '#db2777' : order.platform === 'robinhood' ? '#7c3aed' : '#dc2626'};
            color: white;
            padding: 8px 16px;
            border-radius: 8px;
            font-weight: bold;
            font-size: 16px;
            margin-bottom: 10px;
          }
          .order-number { font-size: 20px; font-weight: bold; margin: 10px 0; }
          .status { 
            display: inline-block;
            background: #e5e7eb;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 13px;
          }
          .section { 
            margin: 15px 0; 
            padding: 12px;
            background: #f9fafb;
            border-radius: 8px;
          }
          .section-title { 
            font-weight: bold; 
            margin-bottom: 8px;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .customer-info p { margin: 4px 0; }
          .items-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          .items-table th { text-align: left; padding: 8px; background: #e5e7eb; }
          .items-table td { padding: 8px; border-bottom: 1px solid #e5e7eb; }
          .item-options { font-size: 12px; color: #6b7280; }
          .item-note { font-size: 12px; color: #ea580c; }
          .summary { 
            background: #dbeafe; 
            padding: 15px; 
            border-radius: 8px; 
            margin-top: 15px;
          }
          .summary-row { display: flex; justify-content: space-between; margin: 5px 0; }
          .total-row { 
            font-size: 18px; 
            font-weight: bold; 
            border-top: 1px solid #93c5fd;
            padding-top: 10px;
            margin-top: 10px;
          }
          .payment-status {
            display: inline-block;
            background: ${order.isPaid ? '#22c55e' : '#f59e0b'};
            color: white;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            margin-top: 8px;
          }
          .note { 
            background: #fef3c7; 
            border: 1px solid #f59e0b;
            padding: 10px; 
            border-radius: 8px;
            margin-top: 15px;
          }
          .note-title { font-weight: bold; color: #92400e; }
          .footer { 
            text-align: center; 
            margin-top: 20px; 
            padding-top: 15px;
            border-top: 2px dashed #333;
            font-size: 12px;
            color: #6b7280;
          }
          @media print {
            body { padding: 10px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="platform">${platformInfo?.displayName || order.platform}</div>
          <div class="order-number">ออเดอร์ #${order.platformOrderNumber.replace(/[^0-9]/g, '')}</div>
          <div class="status">${statusInfo.label}</div>
        </div>
        
        <div class="section">
          <div class="section-title">👤 ข้อมูลลูกค้า</div>
          <div class="customer-info">
            <p><strong>ชื่อ:</strong> ${order.customer.name}</p>
            <p><strong>โทร:</strong> ${order.customer.phone}</p>
            ${order.customer.address ? `<p><strong>ที่อยู่:</strong> ${order.customer.address}</p>` : '<p><em>(แสดงหลังรับออเดอร์)</em></p>'}
          </div>
        </div>
        
        <div class="section">
          <div class="section-title">🛒 รายการสินค้า (${order.items.length} รายการ)</div>
          <table class="items-table">
            <thead>
              <tr>
                <th>รายการ</th>
                <th style="text-align: right;">ราคา</th>
              </tr>
            </thead>
            <tbody>
              ${order.items.map(item => `
                <tr>
                  <td>
                    <strong>${item.quantity}x</strong> ${item.name}
                    ${item.options && item.options.length > 0 ? `<div class="item-options">${item.options.map(opt => `• ${opt.name}: ${opt.value}`).join(' ')}</div>` : ''}
                    ${item.note ? `<div class="item-note">หมายเหตุ: ${item.note}</div>` : ''}
                  </td>
                  <td style="text-align: right;">฿${item.total}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        
        <div class="summary">
          <div class="summary-row">
            <span>ยอดรวมสินค้า</span>
            <span>฿${order.subtotal.toFixed(2)}</span>
          </div>
          ${order.discount > 0 ? `
            <div class="summary-row" style="color: #16a34a;">
              <span>ส่วนลด</span>
              <span>-฿${order.discount.toFixed(2)}</span>
            </div>
          ` : ''}
          <div class="summary-row total-row">
            <span>ยอดสุทธิ</span>
            <span style="color: #2563eb;">฿${order.total.toFixed(2)}</span>
          </div>
          <div style="text-align: center;">
            <span class="payment-status">
              ${order.isPaid ? '✓ ชำระแล้ว' : 'รอชำระเงินปลายทาง'}
            </span>
            <div style="font-size: 12px; color: #6b7280; margin-top: 5px;">
              (${order.paymentMethod === 'online' ? 'ชำระออนไลน์' : 'เก็บเงินปลายทาง'})
            </div>
          </div>
        </div>
        
        ${order.note ? `
          <div class="note">
            <div class="note-title">📝 หมายเหตุจากลูกค้า</div>
            <div>${order.note}</div>
          </div>
        ` : ''}
        
        <div class="footer">
          <p>พิมพ์เมื่อ: ${new Date().toLocaleString('th-TH')}</p>
          <p>Rada POS - Delivery Management</p>
        </div>
        
        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
      </html>
    `
    
    printWindow.document.write(printContent)
    printWindow.document.close()
  }
  
  if (!order) return null
  
  const statusInfo = DELIVERY_STATUS_MAP[order.status]
  const platformInfo = getPlatformInfo(order.platform)
  
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`ออเดอร์ ${order.platformOrderNumber}`}>
      <div className="space-y-4">
        {/* Platform & Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <PlatformLogo platform={order.platform} size="lg" />
            <div>
              <div className="font-bold text-xl">{platformInfo?.displayName}</div>
              <div className="text-gray-500">{order.platformOrderId}</div>
            </div>
          </div>
          <Badge className={`${statusInfo.bgColor} ${statusInfo.color} text-base px-4 py-2`}>
            {statusInfo.label}
          </Badge>
        </div>
        
        {/* Customer Info */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="font-semibold mb-2 flex items-center gap-2">
            <User className="w-4 h-4" />
            ข้อมูลลูกค้า
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-gray-500">ชื่อ:</span>
              <span className="font-medium">{order.customer.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-gray-400" />
              <span>{order.customer.phone}</span>
            </div>
            {order.customer.address && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                <span>{order.customer.address}</span>
              </div>
            )}
          </div>
        </div>
        
        {/* Order Items */}
        <div className="border rounded-lg">
          <div className="p-3 bg-gray-50 border-b font-semibold">
            รายการสินค้า ({order.items.length} รายการ)
          </div>
          <div className="divide-y">
            {order.items.map((item, idx) => (
              <div key={idx} className="p-3">
                <div className="flex justify-between">
                  <div>
                    <span className="font-medium">{item.quantity}x </span>
                    {item.name}
                  </div>
                  <span className="font-medium">฿{item.total}</span>
                </div>
                {item.options && item.options.length > 0 && (
                  <div className="text-sm text-gray-500 mt-1">
                    {item.options.map((opt, i) => (
                      <span key={i}>• {opt.name}: {opt.value} </span>
                    ))}
                  </div>
                )}
                {item.note && (
                  <div className="text-sm text-orange-600 mt-1">
                    หมายเหตุ: {item.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        
        {/* Order Summary */}
        <div className="bg-blue-50 rounded-lg p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span>ยอดรวมสินค้า</span>
            <span>฿{order.subtotal.toFixed(2)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>ส่วนลด</span>
              <span>-฿{order.discount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold border-t pt-2">
            <span>ยอดสุทธิ</span>
            <span className="text-blue-600">฿{order.total.toFixed(2)}</span>
          </div>
          
          {/* Payment Status Toggle */}
          <div className="border-t pt-3 mt-2">
            <div className="text-sm text-gray-600 mb-2">สถานะการชำระเงิน:</div>
            <div className="flex gap-2">
              <button
                onClick={() => onUpdatePayment(true)}
                className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all ${
                  order.isPaid 
                    ? 'bg-green-500 text-white shadow-md' 
                    : 'bg-white border border-gray-300 text-gray-600 hover:border-green-400 hover:text-green-600'
                }`}
              >
                <Check className={`w-4 h-4 inline mr-1 ${order.isPaid ? '' : 'opacity-50'}`} />
                ชำระแล้ว
              </button>
              <button
                onClick={() => onUpdatePayment(false)}
                className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all ${
                  !order.isPaid 
                    ? 'bg-orange-500 text-white shadow-md' 
                    : 'bg-white border border-gray-300 text-gray-600 hover:border-orange-400 hover:text-orange-600'
                }`}
              >
                <AlertCircle className={`w-4 h-4 inline mr-1 ${!order.isPaid ? '' : 'opacity-50'}`} />
                ยังไม่ชำระ
              </button>
            </div>
            <div className="text-xs text-gray-500 mt-2 text-center">
              ({order.paymentMethod === 'online' ? 'ชำระออนไลน์' : 'เก็บเงินปลายทาง'})
            </div>
          </div>
        </div>
        
        {/* Note */}
        {order.note && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="font-semibold text-yellow-800 mb-1">📝 หมายเหตุจากลูกค้า</div>
            <div className="text-yellow-700">{order.note}</div>
          </div>
        )}
        
        {/* Action Buttons */}
        <div className="flex gap-2 pt-4 border-t">
          {order.status === 'pending' && (
            <>
              <Button 
                onClick={() => { onUpdateStatus('accepted'); onClose(); }}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <Check className="w-4 h-4 mr-2" />
                รับออเดอร์
              </Button>
              <Button 
                onClick={() => { onCancel(); onClose(); }}
                variant="outline" 
                className="text-red-600 border-red-300 hover:bg-red-50"
              >
                <X className="w-4 h-4 mr-2" />
                ปฏิเสธ
              </Button>
            </>
          )}
          
          {order.status === 'accepted' && (
            <Button 
              onClick={() => { onUpdateStatus('preparing'); onClose(); }}
              className="flex-1 bg-yellow-500 hover:bg-yellow-600"
            >
              <ChefHat className="w-4 h-4 mr-2" />
              เริ่มเตรียมอาหาร
            </Button>
          )}
          
          {order.status === 'preparing' && (
            <Button 
              onClick={() => { onUpdateStatus('ready'); onClose(); }}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <Package className="w-4 h-4 mr-2" />
              อาหารพร้อมส่ง
            </Button>
          )}
          
          {order.status === 'ready' && (
            <Button 
              onClick={() => { onUpdateStatus('picked_up'); onClose(); }}
              className="flex-1 bg-purple-600 hover:bg-purple-700"
            >
              <Bike className="w-4 h-4 mr-2" />
              ไรเดอร์รับอาหารแล้ว
            </Button>
          )}
          
          {order.status === 'picked_up' && (
            <Button 
              onClick={() => { onUpdateStatus('completed'); onClose(); }}
              className="flex-1 bg-gray-600 hover:bg-gray-700"
            >
              <Check className="w-4 h-4 mr-2" />
              ออเดอร์เสร็จสิ้น
            </Button>
          )}
          
          <Button 
            variant="outline" 
            onClick={handlePrint}
            className="text-blue-600 border-blue-300 hover:bg-blue-50"
          >
            <Printer className="w-4 h-4 mr-2" />
            พิมพ์
          </Button>
          
          <Button variant="outline" onClick={onClose}>
            ปิด
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function DeliveryPageContent() {
  const [showMenu, setShowMenu] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<DeliveryOrder | null>(null)
  const [showOrderDetail, setShowOrderDetail] = useState(false)
  const [filterPlatform, setFilterPlatform] = useState<DeliveryPlatform | 'all'>('all')
  const [filterStatus, setFilterStatus] = useState<DeliveryOrderStatus | 'active' | 'all'>('active')
  const [isSimulating, setIsSimulating] = useState(false)
  
  const { 
    platforms, 
    orders, 
    soundEnabled,
    addOrder, 
    updateOrderStatus,
    updateOrderPayment,
    setSoundEnabled,
    clearCompletedOrders,
  } = useDeliveryStore()
  
  const pendingCount = usePendingOrdersCount()
  
  // Filter orders
  const filteredOrders = orders.filter(order => {
    if (filterPlatform !== 'all' && order.platform !== filterPlatform) return false
    if (filterStatus === 'active') return order.status !== 'completed' && order.status !== 'cancelled'
    if (filterStatus !== 'all' && order.status !== filterStatus) return false
    return true
  })
  
  // Get enabled platforms
  const enabledPlatforms = Object.values(platforms).filter(p => p.enabled)
  
  // Play notification sound
  const playNotificationSound = useCallback(() => {
    if (soundEnabled && typeof window !== 'undefined') {
      // Simple beep sound using Web Audio API
      try {
        const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()
        
        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)
        
        oscillator.frequency.value = 800
        oscillator.type = 'sine'
        gainNode.gain.value = 0.3
        
        oscillator.start()
        setTimeout(() => {
          oscillator.stop()
          audioContext.close()
        }, 200)
        
        // Play again after short delay
        setTimeout(() => {
          const audioContext2 = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
          const oscillator2 = audioContext2.createOscillator()
          const gainNode2 = audioContext2.createGain()
          
          oscillator2.connect(gainNode2)
          gainNode2.connect(audioContext2.destination)
          
          oscillator2.frequency.value = 1000
          oscillator2.type = 'sine'
          gainNode2.gain.value = 0.3
          
          oscillator2.start()
          setTimeout(() => {
            oscillator2.stop()
            audioContext2.close()
          }, 200)
        }, 250)
      } catch {
        console.log('Could not play notification sound')
      }
    }
  }, [soundEnabled])
  
  // Simulate incoming orders (for demo)
  useEffect(() => {
    if (!isSimulating) return
    
    const interval = setInterval(() => {
      const enabledPlatformIds = Object.entries(platforms)
        .filter(([, config]) => config.enabled)
        .map(([id]) => id as DeliveryPlatform)
      
      if (enabledPlatformIds.length === 0) return
      
      const randomPlatform = enabledPlatformIds[Math.floor(Math.random() * enabledPlatformIds.length)]
      const mockOrder = generateMockDeliveryOrder(randomPlatform)
      
      addOrder(mockOrder)
      playNotificationSound()
    }, 15000) // New order every 15 seconds
    
    return () => clearInterval(interval)
  }, [isSimulating, platforms, addOrder, playNotificationSound])
  
  // Handle order actions
  const handleAcceptOrder = (orderId: string) => {
    updateOrderStatus(orderId, 'accepted')
  }
  
  const handleUpdateStatus = (orderId: string, status: DeliveryOrderStatus) => {
    updateOrderStatus(orderId, status)
  }
  
  const handleCancelOrder = (orderId: string) => {
    updateOrderStatus(orderId, 'cancelled')
  }
  
  // Add test order
  const handleAddTestOrder = (platform: DeliveryPlatform) => {
    const mockOrder = generateMockDeliveryOrder(platform)
    addOrder(mockOrder)
    playNotificationSound()
  }
  
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-blue-600 text-white p-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-4">
          <button
            className="p-2 hover:bg-blue-500 rounded-lg transition-colors"
            onClick={() => setShowMenu(!showMenu)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold">Rada POS</h1>
            <p className="text-blue-200 text-sm">จัดการออเดอร์ Delivery</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Pending Orders Badge */}
          {pendingCount > 0 && (
            <Badge className="bg-red-500 text-white animate-pulse px-3 py-1">
              <Bell className="w-4 h-4 mr-1" />
              {pendingCount} รอรับ
            </Badge>
          )}
          
          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 hover:bg-blue-500 rounded-lg transition-colors"
            title={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          
          {/* Simulation Toggle */}
          <button
            onClick={() => setIsSimulating(!isSimulating)}
            className={`p-2 rounded-lg transition-colors ${
              isSimulating ? 'bg-green-500 hover:bg-green-400' : 'hover:bg-blue-500'
            }`}
            title={isSimulating ? 'หยุดจำลองออเดอร์' : 'จำลองออเดอร์เข้า'}
          >
            {isSimulating ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
              <User className="h-4 w-4" />
            </div>
            <span className="text-sm">Admin</span>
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
              <Link href="/pos/tables" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                <UtensilsCrossed className="h-5 w-5" />
                จัดการโต๊ะ
              </Link>
              <Link href="/delivery" className="flex items-center gap-3 px-4 py-3 bg-blue-50 text-blue-600 rounded-lg font-medium">
                <Truck className="h-5 w-5" />
                Delivery
                {pendingCount > 0 && (
                  <Badge className="bg-red-500 text-white ml-auto">{pendingCount}</Badge>
                )}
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
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Platform Status Bar */}
          <div className="bg-white border-b p-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4">
                <h2 className="font-semibold text-gray-700">แพลตฟอร์มที่เชื่อมต่อ:</h2>
                {enabledPlatforms.length > 0 ? (
                  <div className="flex gap-2">
                    {enabledPlatforms.map(platform => (
                      <div 
                        key={platform.id}
                        className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-full"
                      >
                        <PlatformLogo platform={platform.id} size="sm" />
                        <span className="text-sm font-medium text-green-700">{platform.displayName}</span>
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-orange-600">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm">ยังไม่ได้เปิดใช้งานแพลตฟอร์มใดๆ</span>
                    <Link href="/settings/delivery" className="text-blue-600 underline text-sm">
                      ตั้งค่าเลย
                    </Link>
                  </div>
                )}
              </div>
              
              {/* Add Test Order Buttons */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">ทดสอบ:</span>
                {(['lineman', 'grab', 'wongnai'] as DeliveryPlatform[]).map(platform => (
                  <button
                    key={platform}
                    onClick={() => handleAddTestOrder(platform)}
                    className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                    title={`เพิ่มออเดอร์ทดสอบ ${platform}`}
                  >
                    <PlatformLogo platform={platform} size="sm" />
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          {/* Filters */}
          <div className="bg-white border-b p-4 flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">แพลตฟอร์ม:</span>
              <select
                value={filterPlatform}
                onChange={(e) => setFilterPlatform(e.target.value as DeliveryPlatform | 'all')}
                className="px-3 py-1.5 border rounded-lg text-sm"
              >
                <option value="all">ทั้งหมด</option>
                <option value="lineman">LINE MAN</option>
                <option value="grab">Grab Food</option>
                <option value="wongnai">วงใน</option>
                <option value="foodpanda">foodpanda</option>
                <option value="robinhood">Robinhood</option>
              </select>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">สถานะ:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as DeliveryOrderStatus | 'active' | 'all')}
                className="px-3 py-1.5 border rounded-lg text-sm"
              >
                <option value="active">กำลังดำเนินการ</option>
                <option value="all">ทั้งหมด</option>
                <option value="pending">รอรับออเดอร์</option>
                <option value="accepted">รับแล้ว</option>
                <option value="preparing">กำลังเตรียม</option>
                <option value="ready">พร้อมส่ง</option>
                <option value="picked_up">ไรเดอร์รับแล้ว</option>
                <option value="completed">เสร็จสิ้น</option>
                <option value="cancelled">ยกเลิก</option>
              </select>
            </div>
            
            <div className="flex items-center gap-4 ml-auto">
              <span className="text-sm text-gray-500">
                แสดง {filteredOrders.length} จาก {orders.length} ออเดอร์
              </span>
              {orders.some(o => o.status === 'completed' || o.status === 'cancelled') && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={clearCompletedOrders}
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  ล้างออเดอร์เสร็จ
                </Button>
              )}
            </div>
          </div>

          {/* Orders Grid */}
          <div className="flex-1 overflow-auto p-4">
            {filteredOrders.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredOrders.map(order => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onAccept={() => handleAcceptOrder(order.id)}
                    onUpdateStatus={(status) => handleUpdateStatus(order.id, status)}
                    onCancel={() => handleCancelOrder(order.id)}
                    onViewDetails={() => {
                      setSelectedOrder(order)
                      setShowOrderDetail(true)
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <Truck className="w-16 h-16 text-gray-300 mb-4" />
                <p className="text-lg font-medium">ไม่มีออเดอร์</p>
                <p className="text-sm">
                  {enabledPlatforms.length === 0 
                    ? 'เปิดใช้งานแพลตฟอร์มในการตั้งค่าเพื่อเริ่มรับออเดอร์'
                    : 'รอออเดอร์เข้ามา หรือกดปุ่มทดสอบเพื่อเพิ่มออเดอร์ทดสอบ'
                  }
                </p>
                {enabledPlatforms.length === 0 && (
                  <Link href="/settings/delivery">
                    <Button className="mt-4">
                      <Plus className="w-4 h-4 mr-2" />
                      ตั้งค่าแพลตฟอร์ม
                    </Button>
                  </Link>
                )}
              </div>
            )}
          </div>
          
          {/* Stats Bar */}
          <div className="bg-white border-t p-4 flex items-center justify-between">
            <div className="flex gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-500">{orders.filter(o => o.status === 'pending').length}</div>
                <div className="text-xs text-gray-500">รอรับ</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-500">{orders.filter(o => o.status === 'preparing').length}</div>
                <div className="text-xs text-gray-500">กำลังเตรียม</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-500">{orders.filter(o => o.status === 'ready').length}</div>
                <div className="text-xs text-gray-500">พร้อมส่ง</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-500">{orders.filter(o => o.status === 'picked_up').length}</div>
                <div className="text-xs text-gray-500">ไรเดอร์รับแล้ว</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-500">{orders.filter(o => o.status === 'completed').length}</div>
                <div className="text-xs text-gray-500">เสร็จสิ้น</div>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-sm text-gray-500">ยอดขายวันนี้ (Delivery)</div>
              <div className="text-2xl font-bold text-blue-600">
                ฿{orders
                  .filter(o => o.status === 'completed')
                  .reduce((sum, o) => sum + o.total, 0)
                  .toLocaleString('th-TH', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Order Detail Modal */}
      <OrderDetailModal
        order={selectedOrder}
        isOpen={showOrderDetail}
        onClose={() => {
          setShowOrderDetail(false)
          setSelectedOrder(null)
        }}
        onUpdateStatus={(status) => {
          if (selectedOrder) {
            handleUpdateStatus(selectedOrder.id, status)
          }
        }}
        onUpdatePayment={(isPaid) => {
          if (selectedOrder) {
            updateOrderPayment(selectedOrder.id, isPaid)
            // Update local selectedOrder state to reflect change
            setSelectedOrder({ ...selectedOrder, isPaid })
          }
        }}
        onCancel={() => {
          if (selectedOrder) {
            handleCancelOrder(selectedOrder.id)
          }
        }}
      />
      
      {/* CSS for pulse border animation */}
      <style jsx global>{`
        @keyframes pulse-border {
          0%, 100% {
            border-color: rgb(251 146 60);
          }
          50% {
            border-color: rgb(249 115 22);
          }
        }
        .animate-pulse-border {
          animation: pulse-border 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  )
}

// Main export with RoleGuard
export default function DeliveryPage() {
  return (
    <RoleGuard permission="delivery.access" showAccessDenied>
      <DeliveryPageContent />
    </RoleGuard>
  )
}
