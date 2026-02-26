import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { 
  DeliveryOrder, 
  DeliveryPlatform, 
  DeliveryPlatformConfig,
  DeliveryOrderStatus,
  DELIVERY_PLATFORMS
} from '@/types/delivery'

interface DeliveryPlatformSettings {
  lineman: DeliveryPlatformConfig
  grab: DeliveryPlatformConfig
  wongnai: DeliveryPlatformConfig
  foodpanda: DeliveryPlatformConfig
  robinhood: DeliveryPlatformConfig
}

interface DeliveryState {
  // Platform settings
  platforms: DeliveryPlatformSettings
  
  // Active orders
  orders: DeliveryOrder[]
  
  // Notification settings
  soundEnabled: boolean
  autoAcceptAll: boolean
  defaultPrepTime: number // minutes
  
  // Actions - Platform
  setPlatformEnabled: (platform: DeliveryPlatform, enabled: boolean) => void
  setPlatformConfig: (platform: DeliveryPlatform, config: Partial<DeliveryPlatformConfig>) => void
  
  // Actions - Orders
  addOrder: (order: DeliveryOrder) => void
  updateOrderStatus: (orderId: string, status: DeliveryOrderStatus) => void
  updateOrderPayment: (orderId: string, isPaid: boolean) => void
  removeOrder: (orderId: string) => void
  clearCompletedOrders: () => void
  
  // Actions - Settings
  setSoundEnabled: (enabled: boolean) => void
  setAutoAcceptAll: (enabled: boolean) => void
  setDefaultPrepTime: (minutes: number) => void
}

// Create default platform configs
const createDefaultPlatformConfig = (platformId: DeliveryPlatform): DeliveryPlatformConfig => {
  const platformInfo = DELIVERY_PLATFORMS.find(p => p.id === platformId)!
  return {
    ...platformInfo,
    enabled: false,
    autoAccept: false,
    autoPrint: true,
    apiKey: '',
    merchantId: '',
    storeId: '',
    webhookUrl: '',
  }
}

const defaultPlatforms: DeliveryPlatformSettings = {
  lineman: createDefaultPlatformConfig('lineman'),
  grab: createDefaultPlatformConfig('grab'),
  wongnai: createDefaultPlatformConfig('wongnai'),
  foodpanda: createDefaultPlatformConfig('foodpanda'),
  robinhood: createDefaultPlatformConfig('robinhood'),
}

export const useDeliveryStore = create<DeliveryState>()(
  persist(
    (set) => ({
      platforms: defaultPlatforms,
      orders: [],
      soundEnabled: true,
      autoAcceptAll: false,
      defaultPrepTime: 15,

      setPlatformEnabled: (platform, enabled) =>
        set((state) => ({
          platforms: {
            ...state.platforms,
            [platform]: {
              ...state.platforms[platform],
              enabled,
            },
          },
        })),

      setPlatformConfig: (platform, config) =>
        set((state) => ({
          platforms: {
            ...state.platforms,
            [platform]: {
              ...state.platforms[platform],
              ...config,
            },
          },
        })),

      addOrder: (order) =>
        set((state) => ({
          orders: [order, ...state.orders],
        })),

      updateOrderStatus: (orderId, status) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status,
                  ...(status === 'accepted' && { acceptedAt: new Date() }),
                  ...(status === 'preparing' && { preparingAt: new Date() }),
                  ...(status === 'ready' && { readyAt: new Date() }),
                  ...(status === 'picked_up' && { pickedUpAt: new Date() }),
                  ...(status === 'completed' && { completedAt: new Date() }),
                  ...(status === 'cancelled' && { cancelledAt: new Date() }),
                }
              : order
          ),
        })),

      updateOrderPayment: (orderId, isPaid) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  isPaid,
                }
              : order
          ),
        })),

      removeOrder: (orderId) =>
        set((state) => ({
          orders: state.orders.filter((order) => order.id !== orderId),
        })),

      clearCompletedOrders: () =>
        set((state) => ({
          orders: state.orders.filter(
            (order) => order.status !== 'completed' && order.status !== 'cancelled'
          ),
        })),

      setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
      setAutoAcceptAll: (enabled) => set({ autoAcceptAll: enabled }),
      setDefaultPrepTime: (minutes) => set({ defaultPrepTime: minutes }),
    }),
    {
      name: 'rada-pos-delivery',
    }
  )
)

// Helper hook to get pending orders count
export const usePendingOrdersCount = () => {
  const orders = useDeliveryStore((state) => state.orders)
  return orders.filter((o) => o.status === 'pending').length
}

// Helper hook to get orders by platform
export const useOrdersByPlatform = (platform: DeliveryPlatform) => {
  const orders = useDeliveryStore((state) => state.orders)
  return orders.filter((o) => o.platform === platform)
}

// Helper hook to get active orders (not completed or cancelled)
export const useActiveOrders = () => {
  const orders = useDeliveryStore((state) => state.orders)
  return orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled')
}
