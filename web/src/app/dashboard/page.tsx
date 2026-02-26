"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { 
  ShoppingCart, 
  Menu,
  DollarSign,
  Users,
  Clock,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Banknote,
  CreditCard,
  QrCode,
  BarChart3,
  Loader2,
  Landmark,
} from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { Sidebar, useSidebar } from "@/components/sidebar"
import { RoleGuard } from "@/components/role-guard"
import { ROLE_INFO, UserRole } from "@/lib/roles"
import { useUserStore } from "@/store/user-store"

interface DashboardStats {
  totalSales: number
  totalOrders: number
  averageOrder: number
  totalCustomers: number
  salesGrowth: number
  ordersGrowth: number
}

interface RecentOrder {
  id: string
  time: string
  amount: number
  items: number
  paymentMethod: string
  status: string
}

interface PaymentBreakdown {
  method: string
  amount: number
  percent: number
  color: string
}

interface TopProduct {
  name: string
  sold: number
  revenue: number
}

export default function DashboardPage() {
  const sidebar = useSidebar()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats>({
    totalSales: 0,
    totalOrders: 0,
    averageOrder: 0,
    totalCustomers: 0,
    salesGrowth: 0,
    ordersGrowth: 0,
  })
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([])
  const [paymentBreakdown, setPaymentBreakdown] = useState<PaymentBreakdown[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  
  const { roles } = useUserStore()
  const userRole = (roles[0] as UserRole) || 'cashier'
  const roleInfo = ROLE_INFO[userRole] || { label: 'ผู้ใช้', color: 'gray' }

  // Fetch dashboard data
  const fetchDashboard = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/dashboard')
      if (res.ok) {
        const data = await res.json()
        setStats(data.stats)
        setRecentOrders(data.recentOrders || [])
        setPaymentBreakdown(data.paymentBreakdown || [])
        setTopProducts(data.topProducts || [])
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
    // Refresh every 30 seconds
    const interval = setInterval(fetchDashboard, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <RoleGuard permission="dashboard.view" showAccessDenied>
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Sidebar */}
      <Sidebar isOpen={sidebar.isOpen} onClose={sidebar.close} />
      
      {/* Header */}
      <header className="h-14 bg-blue-600 text-white flex items-center justify-between px-4 shadow-lg">
        <div className="flex items-center gap-4">
          <button
            onClick={sidebar.toggle}
            className="p-2 hover:bg-blue-500 rounded-lg transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold">Rada POS</h1>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Role Badge */}
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${
            userRole === 'admin' ? 'bg-red-500' : 
            userRole === 'manager' ? 'bg-purple-500' : 'bg-blue-500'
          }`}>
            {roleInfo.label}
          </div>
          <div className="flex items-center gap-2 bg-blue-500 px-3 py-1 rounded-lg">
            <Clock className="h-4 w-4" />
            <span className="text-sm font-medium">
              {currentTime.toLocaleTimeString('th-TH')}
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Content */}
        <div className="flex-1 overflow-auto p-6">
          {/* Page Title */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-800">แดชบอร์ด</h2>
            <p className="text-gray-500">ภาพรวมยอดขายวันนี้ {currentTime.toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>

          {/* Stats Cards */}
          {loading ? (
            <div className="flex items-center justify-center h-32 mb-6">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {/* Total Sales */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
                <div className={`flex items-center gap-1 text-sm ${stats.salesGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stats.salesGrowth >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  {Math.abs(stats.salesGrowth)}%
                </div>
              </div>
              <h3 className="text-gray-500 text-sm mb-1">ยอดขายวันนี้</h3>
              <p className="text-2xl font-bold text-gray-800">{formatCurrency(stats.totalSales)}</p>
            </div>

            {/* Total Orders */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <ShoppingCart className="h-6 w-6 text-blue-600" />
                </div>
                <div className={`flex items-center gap-1 text-sm ${stats.ordersGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stats.ordersGrowth >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  {Math.abs(stats.ordersGrowth)}%
                </div>
              </div>
              <h3 className="text-gray-500 text-sm mb-1">จำนวนออเดอร์</h3>
              <p className="text-2xl font-bold text-gray-800">{stats.totalOrders} รายการ</p>
            </div>

            {/* Average Order */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <BarChart3 className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <h3 className="text-gray-500 text-sm mb-1">ยอดเฉลี่ย/บิล</h3>
              <p className="text-2xl font-bold text-gray-800">{formatCurrency(stats.averageOrder)}</p>
            </div>

            {/* Total Customers */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 bg-orange-100 rounded-xl flex items-center justify-center">
                  <Users className="h-6 w-6 text-orange-600" />
                </div>
              </div>
              <h3 className="text-gray-500 text-sm mb-1">จำนวนลูกค้า</h3>
              <p className="text-2xl font-bold text-gray-800">{stats.totalCustomers} คน</p>
            </div>
          </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Orders */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm">
              <div className="p-4 border-b flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">รายการขายล่าสุด</h3>
                <Link href="/reports" className="text-blue-600 text-sm flex items-center gap-1 hover:underline">
                  ดูทั้งหมด <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="divide-y">
                {recentOrders.length > 0 ? recentOrders.map((order) => (
                  <div key={order.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center">
                        {order.paymentMethod === 'cash' && <Banknote className="h-5 w-5 text-green-600" />}
                        {order.paymentMethod === 'card' && <CreditCard className="h-5 w-5 text-blue-600" />}
                        {order.paymentMethod === 'qr' && <QrCode className="h-5 w-5 text-purple-600" />}
                        {order.paymentMethod === 'transfer' && <Landmark className="h-5 w-5 text-cyan-600" />}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{order.id}</p>
                        <p className="text-sm text-gray-500">{order.items} รายการ • {order.time}</p>
                      </div>
                    </div>
                    <p className="font-semibold text-gray-800">{formatCurrency(order.amount)}</p>
                  </div>
                )) : (
                  <div className="p-8 text-center text-gray-500">
                    ยังไม่มีรายการขายวันนี้
                  </div>
                )}
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Payment Breakdown */}
              <div className="bg-white rounded-xl shadow-sm">
                <div className="p-4 border-b">
                  <h3 className="font-semibold text-gray-800">ช่องทางการชำระเงิน</h3>
                </div>
                <div className="p-4 space-y-4">
                  {paymentBreakdown.length > 0 ? paymentBreakdown.map((payment) => {
                    const PaymentIcon = payment.method === 'เงินสด' ? Banknote : 
                                        payment.method === 'บัตรเครดิต' ? CreditCard : 
                                        payment.method === 'โอนเงิน' ? Landmark : QrCode;
                    return (
                    <div key={payment.method}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <PaymentIcon className="h-4 w-4 text-gray-500" />
                          <span className="text-sm text-gray-600">{payment.method}</span>
                        </div>
                        <span className="text-sm font-medium">{formatCurrency(payment.amount)}</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${payment.color} rounded-full`}
                          style={{ width: `${payment.percent}%` }}
                        />
                      </div>
                    </div>
                    )
                  }) : (
                    <p className="text-center text-gray-500 py-4">ยังไม่มียอดชำระวันนี้</p>
                  )}
                </div>
              </div>

              {/* Top Products */}
              <div className="bg-white rounded-xl shadow-sm">
                <div className="p-4 border-b">
                  <h3 className="font-semibold text-gray-800">สินค้าขายดี</h3>
                </div>
                <div className="divide-y">
                  {topProducts.length > 0 ? topProducts.map((product, index) => (
                    <div key={product.name} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center font-semibold text-sm">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{product.name}</p>
                          <p className="text-sm text-gray-500">ขายได้ {product.sold} ชิ้น</p>
                        </div>
                      </div>
                      <p className="text-sm font-medium text-gray-600">{formatCurrency(product.revenue)}</p>
                    </div>
                  )) : (
                    <div className="p-4 text-center text-gray-500">
                      ยังไม่มีสินค้าขายวันนี้
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </RoleGuard>
  )
}
