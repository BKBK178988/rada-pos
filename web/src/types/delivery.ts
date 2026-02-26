// Delivery Platform Types

export type DeliveryPlatform = 'lineman' | 'grab' | 'wongnai' | 'foodpanda' | 'robinhood'

export interface DeliveryPlatformConfig {
  id: DeliveryPlatform
  name: string
  displayName: string
  icon: string
  color: string
  enabled: boolean
  apiKey?: string
  merchantId?: string
  storeId?: string
  webhookUrl?: string
  autoAccept: boolean
  autoPrint: boolean
}

export interface DeliveryOrder {
  id: string
  platform: DeliveryPlatform
  platformOrderId: string
  platformOrderNumber: string
  status: DeliveryOrderStatus
  customer: DeliveryCustomer
  items: DeliveryOrderItem[]
  subtotal: number
  deliveryFee: number
  discount: number
  total: number
  paymentMethod: 'online' | 'cod' // Cash on Delivery
  isPaid: boolean
  note?: string
  createdAt: Date
  acceptedAt?: Date
  preparingAt?: Date
  readyAt?: Date
  pickedUpAt?: Date
  completedAt?: Date
  cancelledAt?: Date
  cancelReason?: string
  estimatedPrepTime?: number // in minutes
  driver?: DeliveryDriver
}

export type DeliveryOrderStatus = 
  | 'pending'      // รอรับออเดอร์
  | 'accepted'     // รับออเดอร์แล้ว
  | 'preparing'    // กำลังเตรียม
  | 'ready'        // พร้อมส่ง
  | 'picked_up'    // ไรเดอร์รับแล้ว
  | 'completed'    // เสร็จสิ้น
  | 'cancelled'    // ยกเลิก

export interface DeliveryCustomer {
  name: string
  phone: string
  address?: string
  note?: string
}

export interface DeliveryOrderItem {
  id: string
  productId?: string
  name: string
  quantity: number
  price: number
  total: number
  note?: string
  options?: DeliveryItemOption[]
}

export interface DeliveryItemOption {
  name: string
  value: string
  price: number
}

export interface DeliveryDriver {
  name: string
  phone: string
  vehiclePlate?: string
  photoUrl?: string
}

// Platform specific configurations
export const DELIVERY_PLATFORMS: Omit<DeliveryPlatformConfig, 'enabled' | 'autoAccept' | 'autoPrint'>[] = [
  {
    id: 'lineman',
    name: 'LINE MAN',
    displayName: 'LINE MAN',
    icon: '🟢',
    color: '#00B900',
  },
  {
    id: 'grab',
    name: 'Grab Food',
    displayName: 'Grab Food',
    icon: '🟢',
    color: '#00B14F',
  },
  {
    id: 'wongnai',
    name: 'วงใน',
    displayName: 'Wongnai (วงใน)',
    icon: '🔴',
    color: '#E31837',
  },
  {
    id: 'foodpanda',
    name: 'foodpanda',
    displayName: 'foodpanda',
    icon: '🩷',
    color: '#D70F64',
  },
  {
    id: 'robinhood',
    name: 'Robinhood',
    displayName: 'Robinhood',
    icon: '🟣',
    color: '#6B21A8',
  },
]

// Status display mapping
export const DELIVERY_STATUS_MAP: Record<DeliveryOrderStatus, { label: string; color: string; bgColor: string }> = {
  pending: { label: 'รอรับออเดอร์', color: 'text-orange-700', bgColor: 'bg-orange-100' },
  accepted: { label: 'รับออเดอร์แล้ว', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  preparing: { label: 'กำลังเตรียม', color: 'text-yellow-700', bgColor: 'bg-yellow-100' },
  ready: { label: 'พร้อมส่ง', color: 'text-green-700', bgColor: 'bg-green-100' },
  picked_up: { label: 'ไรเดอร์รับแล้ว', color: 'text-purple-700', bgColor: 'bg-purple-100' },
  completed: { label: 'เสร็จสิ้น', color: 'text-gray-700', bgColor: 'bg-gray-100' },
  cancelled: { label: 'ยกเลิก', color: 'text-red-700', bgColor: 'bg-red-100' },
}

// Helper to get platform by id
export function getPlatformInfo(platformId: DeliveryPlatform) {
  return DELIVERY_PLATFORMS.find(p => p.id === platformId)
}

// Generate mock order for testing
export function generateMockDeliveryOrder(platform: DeliveryPlatform): DeliveryOrder {
  const now = new Date()
  const orderId = `${platform.toUpperCase()}-${Date.now()}`
  
  return {
    id: orderId,
    platform,
    platformOrderId: `PO-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
    platformOrderNumber: `#${Math.floor(1000 + Math.random() * 9000)}`,
    status: 'pending',
    customer: {
      name: 'ลูกค้าทดสอบ',
      phone: '08x-xxx-xxxx',
      address: 'ที่อยู่จัดส่ง (แสดงหลังรับออเดอร์)',
    },
    items: [
      {
        id: `item-${Date.now()}-1`,
        name: 'กาแฟร้อน',
        quantity: 2,
        price: 45,
        total: 90,
        options: [
          { name: 'ความหวาน', value: 'หวานน้อย', price: 0 },
        ],
      },
      {
        id: `item-${Date.now()}-2`,
        name: 'ข้าวผัดกุ้ง',
        quantity: 1,
        price: 85,
        total: 85,
        note: 'ไม่ใส่ผัก',
      },
    ],
    subtotal: 175,
    deliveryFee: 0, // ค่าส่งถูกเก็บโดยแพลตฟอร์ม
    discount: 0,
    total: 175,
    paymentMethod: 'online',
    isPaid: true,
    createdAt: now,
    estimatedPrepTime: 15,
  }
}
