"use client"

import { useEffect, useRef, useCallback, useState } from "react"
import { useDeliveryStore, usePendingOrdersCount } from "@/store/delivery-store"
import { DeliveryOrder, getPlatformInfo } from "@/types/delivery"

interface DeliveryNotificationProviderProps {
  children: React.ReactNode
}

// Hook for notification sound
export function useNotificationSound() {
  const audioContextRef = useRef<AudioContext | null>(null)
  
  const getAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    }
    
    // Resume if suspended (browser autoplay policy)
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume()
    }
    
    return audioContextRef.current
  }, [])
  
  const playSound = useCallback((frequency: number = 800, duration: number = 200) => {
    if (typeof window === 'undefined') return
    
    try {
      const audioContext = getAudioContext()
      if (!audioContext) return
      
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.value = frequency
      oscillator.type = 'sine'
      gainNode.gain.value = 0.5 // Increased volume
      
      // Add envelope for smoother sound
      gainNode.gain.setValueAtTime(0, audioContext.currentTime)
      gainNode.gain.linearRampToValueAtTime(0.5, audioContext.currentTime + 0.01)
      gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + duration / 1000)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + duration / 1000)
    } catch (error) {
      console.log('Could not play notification sound:', error)
    }
  }, [getAudioContext])
  
  const playNotificationSound = useCallback(() => {
    // Play a pleasant notification melody
    playSound(800, 150)
    setTimeout(() => playSound(1000, 150), 200)
    setTimeout(() => playSound(1200, 200), 400)
  }, [playSound])
  
  const playUrgentSound = useCallback(() => {
    // Play urgent notification for new orders
    playSound(1000, 100)
    setTimeout(() => playSound(1200, 100), 150)
    setTimeout(() => playSound(1000, 100), 300)
    setTimeout(() => playSound(1200, 100), 450)
    setTimeout(() => playSound(1400, 200), 600)
  }, [playSound])
  
  // Initialize audio context on first user interaction
  const initializeAudio = useCallback(() => {
    getAudioContext()
  }, [getAudioContext])
  
  return { playNotificationSound, playUrgentSound, initializeAudio }
}

// Hook for browser notifications
export function useBrowserNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission
    }
    return 'default'
  })
  
  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false
    
    const result = await Notification.requestPermission()
    setPermission(result)
    return result === 'granted'
  }, [])
  
  const showNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    if (permission !== 'granted') return
    
    try {
      const notification = new Notification(title, {
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        ...options,
      })
      
      // Auto close after 5 seconds
      setTimeout(() => notification.close(), 5000)
      
      return notification
    } catch (error) {
      console.log('Could not show notification:', error)
    }
  }, [permission])
  
  return { permission, requestPermission, showNotification }
}

// Main notification provider component
export function DeliveryNotificationProvider({ children }: DeliveryNotificationProviderProps) {
  const { orders, soundEnabled } = useDeliveryStore()
  const { playUrgentSound } = useNotificationSound()
  const { showNotification, requestPermission, permission } = useBrowserNotifications()
  const prevOrdersRef = useRef<DeliveryOrder[]>([])
  const lastNotificationTimeRef = useRef<number>(0)
  
  // Request notification permission on mount
  useEffect(() => {
    if (permission === 'default') {
      requestPermission()
    }
  }, [permission, requestPermission])
  
  // Watch for new orders
  useEffect(() => {
    const prevOrderIds = new Set(prevOrdersRef.current.map(o => o.id))
    const newOrders = orders.filter(o => !prevOrderIds.has(o.id) && o.status === 'pending')
    
    if (newOrders.length > 0) {
      const now = Date.now()
      // Prevent notification spam (min 2 seconds between notifications)
      if (now - lastNotificationTimeRef.current > 2000) {
        lastNotificationTimeRef.current = now
        
        // Play sound if enabled
        if (soundEnabled) {
          playUrgentSound()
        }
        
        // Show browser notification
        newOrders.forEach(order => {
          const platformInfo = getPlatformInfo(order.platform)
          showNotification(
            `🔔 ออเดอร์ใหม่จาก ${platformInfo?.displayName || order.platform}`,
            {
              body: `${order.platformOrderNumber} - ฿${order.total.toFixed(2)} (${order.items.length} รายการ)`,
              tag: order.id,
              requireInteraction: true,
            }
          )
        })
      }
    }
    
    prevOrdersRef.current = orders
  }, [orders, soundEnabled, playUrgentSound, showNotification])
  
  return <>{children}</>
}

// Toast notification component
interface ToastProps {
  order: DeliveryOrder
  onAccept: () => void
  onDismiss: () => void
}

export function NewOrderToast({ order, onAccept, onDismiss }: ToastProps) {
  const platformInfo = getPlatformInfo(order.platform)
  
  const bgColors: Record<string, string> = {
    lineman: 'bg-green-500',
    grab: 'bg-green-600',
    wongnai: 'bg-red-600',
    foodpanda: 'bg-pink-600',
    robinhood: 'bg-purple-700',
  }
  
  return (
    <div className="fixed bottom-4 right-4 max-w-sm bg-white rounded-xl shadow-2xl border-2 border-orange-400 overflow-hidden animate-slide-in-right z-50">
      <div className={`${bgColors[order.platform] || 'bg-gray-600'} text-white px-4 py-2 flex items-center justify-between`}>
        <span className="font-bold">🔔 ออเดอร์ใหม่!</span>
        <span className="text-sm opacity-90">{platformInfo?.displayName}</span>
      </div>
      
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-bold text-lg">{order.platformOrderNumber}</span>
          <span className="text-xl font-bold text-blue-600">฿{order.total.toFixed(2)}</span>
        </div>
        
        <div className="text-sm text-gray-600 mb-3">
          {order.items.slice(0, 2).map((item, idx) => (
            <div key={idx}>{item.quantity}x {item.name}</div>
          ))}
          {order.items.length > 2 && (
            <div className="text-gray-400">+{order.items.length - 2} รายการเพิ่มเติม</div>
          )}
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={onAccept}
            className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
          >
            ✓ รับออเดอร์
          </button>
          <button
            onClick={onDismiss}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors"
          >
            ดูทีหลัง
          </button>
        </div>
      </div>
    </div>
  )
}

// Hook to show toast notifications for new orders
export function useNewOrderToasts() {
  const { orders, updateOrderStatus } = useDeliveryStore()
  const [visibleToasts, setVisibleToasts] = useState<string[]>([])
  const shownOrdersRef = useRef<Set<string>>(new Set())
  
  // Watch for new pending orders
  useEffect(() => {
    const pendingOrders = orders.filter(o => o.status === 'pending')
    const newPendingIds = pendingOrders
      .filter(o => !shownOrdersRef.current.has(o.id))
      .map(o => o.id)
    
    if (newPendingIds.length > 0) {
      // Only show toast for the most recent order to avoid overwhelming
      const latestOrderId = newPendingIds[0]
      shownOrdersRef.current.add(latestOrderId)
      setVisibleToasts(prev => [latestOrderId, ...prev].slice(0, 3)) // Max 3 toasts
    }
    
    // Clean up accepted/completed orders from shown set
    const currentOrderIds = new Set(orders.map(o => o.id))
    shownOrdersRef.current.forEach(id => {
      if (!currentOrderIds.has(id)) {
        shownOrdersRef.current.delete(id)
      }
    })
  }, [orders])
  
  const dismissToast = useCallback((orderId: string) => {
    setVisibleToasts(prev => prev.filter(id => id !== orderId))
  }, [])
  
  const acceptOrder = useCallback((orderId: string) => {
    updateOrderStatus(orderId, 'accepted')
    dismissToast(orderId)
  }, [updateOrderStatus, dismissToast])
  
  const toastOrders = visibleToasts
    .map(id => orders.find(o => o.id === id))
    .filter((o): o is DeliveryOrder => o !== undefined && o.status === 'pending')
  
  return {
    toastOrders,
    dismissToast,
    acceptOrder,
  }
}

// Floating notification badge for use in header
export function DeliveryNotificationBadge() {
  const pendingCount = usePendingOrdersCount()
  
  if (pendingCount === 0) return null
  
  return (
    <div className="relative">
      <div className="absolute -top-1 -right-1 min-w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1 animate-pulse">
        {pendingCount}
      </div>
    </div>
  )
}
