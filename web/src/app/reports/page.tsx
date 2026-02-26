"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { 
  Home, 
  ShoppingCart, 
  Package, 
  FileText, 
  Settings, 
  LogOut,
  UtensilsCrossed,
  Menu,
  Calendar,
  Download,
  TrendingUp,
  DollarSign,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Banknote,
  CreditCard,
  QrCode,
  Truck,
  Loader2,
  Landmark,
  CalendarDays,
} from "lucide-react"
import { RoleGuard } from "@/components/role-guard"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/utils"

interface DailySale {
  date: string
  sales: number
  orders: number
  avgOrder: number
}

interface TopProduct {
  rank: number
  name: string
  quantity: number
  revenue: number
}

interface PaymentSummary {
  method: string
  amount: number
  percent: number
  color: string
}

interface HourlyData {
  hour: string
  sales: number
}

interface MonthlySale {
  month: string
  sales: number
  orders: number
  avgOrder: number
}

interface ReportSummary {
  totalSales: number
  totalOrders: number
  avgDailySales: number
  avgOrderValue: number
  salesGrowth: number
  ordersGrowth: number
}

function ReportsPageContent() {
  // Role checking is handled by RoleGuard wrapper
  
  const [showMenu, setShowMenu] = useState(false)
  const [reportType, setReportType] = useState<"daily" | "products" | "payments" | "hourly" | "yearly">("daily")
  const [dateRange, setDateRange] = useState("week")
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [availableYears, setAvailableYears] = useState<number[]>([])
  const [loading, setLoading] = useState(true)
  
  const [summary, setSummary] = useState<ReportSummary>({
    totalSales: 0,
    totalOrders: 0,
    avgDailySales: 0,
    avgOrderValue: 0,
    salesGrowth: 0,
    ordersGrowth: 0,
  })
  const [dailySales, setDailySales] = useState<DailySale[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  const [paymentSummary, setPaymentSummary] = useState<PaymentSummary[]>([])
  const [hourlyData, setHourlyData] = useState<HourlyData[]>([])
  const [monthlySales, setMonthlySales] = useState<MonthlySale[]>([])

  const fetchReports = async () => {
    try {
      setLoading(true)
      const rangeParam = reportType === "yearly" ? "year" : dateRange
      const yearParam = reportType === "yearly" ? `&year=${selectedYear}` : ""
      const res = await fetch(`/api/reports?range=${rangeParam}${yearParam}`)
      if (res.ok) {
        const data = await res.json()
        setSummary(data.summary)
        setDailySales(data.dailySales || [])
        setTopProducts(data.topProducts || [])
        setPaymentSummary(data.paymentSummary || [])
        setHourlyData(data.hourlyData || [])
        setMonthlySales(data.monthlySales || [])
        if (data.availableYears?.length > 0) {
          setAvailableYears(data.availableYears)
        }
      }
    } catch (error) {
      console.error('Error fetching reports:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReports()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange, reportType, selectedYear])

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
        <Button variant="outline" className="text-white border-white hover:bg-blue-500">
          <Download className="h-4 w-4 mr-2" />
          ส่งออก Excel
        </Button>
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
              <Link href="/reports" className="flex items-center gap-3 px-4 py-3 bg-blue-50 text-blue-600 rounded-lg font-medium">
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
          {/* Page Title */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">รายงาน</h2>
              <p className="text-gray-500">วิเคราะห์ยอดขายและประสิทธิภาพ</p>
            </div>
            <div className="flex gap-2">
              {reportType === "yearly" ? (
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="px-4 py-2 border rounded-lg text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {availableYears.length > 0 ? availableYears.map(y => (
                    <option key={y} value={y}>ปี {y + 543}</option>
                  )) : (
                    <>
                      <option value={new Date().getFullYear()}>ปี {new Date().getFullYear() + 543}</option>
                      <option value={new Date().getFullYear() - 1}>ปี {new Date().getFullYear() + 542}</option>
                      <option value={new Date().getFullYear() - 2}>ปี {new Date().getFullYear() + 541}</option>
                    </>
                  )}
                </select>
              ) : (
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="px-4 py-2 border rounded-lg text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="today">วันนี้</option>
                  <option value="week">7 วันล่าสุด</option>
                  <option value="month">30 วันล่าสุด</option>
                  <option value="quarter">ไตรมาสนี้</option>
                </select>
              )}
            </div>
          </div>

          {/* Summary Cards */}
          {loading ? (
            <div className="flex items-center justify-center h-32 mb-6">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="h-10 w-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-5 w-5 text-green-600" />
                </div>
                <div className={`flex items-center gap-1 text-sm ${summary.salesGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {summary.salesGrowth >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  {Math.abs(summary.salesGrowth)}%
                </div>
              </div>
              <p className="text-gray-500 text-sm">ยอดขายรวม</p>
              <p className="text-2xl font-bold text-gray-800">{formatCurrency(summary.totalSales)}</p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <ShoppingCart className="h-5 w-5 text-blue-600" />
                </div>
                <div className={`flex items-center gap-1 text-sm ${summary.ordersGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {summary.ordersGrowth >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  {Math.abs(summary.ordersGrowth)}%
                </div>
              </div>
              <p className="text-gray-500 text-sm">จำนวนออเดอร์</p>
              <p className="text-2xl font-bold text-gray-800">{summary.totalOrders} รายการ</p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="h-10 w-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                </div>
              </div>
              <p className="text-gray-500 text-sm">ยอดเฉลี่ย/วัน</p>
              <p className="text-2xl font-bold text-gray-800">{formatCurrency(summary.avgDailySales)}</p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-orange-600" />
                </div>
              </div>
              <p className="text-gray-500 text-sm">ยอดเฉลี่ย/บิล</p>
              <p className="text-2xl font-bold text-gray-800">{formatCurrency(summary.avgOrderValue)}</p>
            </div>
          </div>
          )}

          {/* Report Tabs */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {[
              { id: "daily", label: "ยอดขายรายวัน", icon: Calendar },
              { id: "yearly", label: "สรุปรายปี", icon: CalendarDays },
              { id: "products", label: "สินค้าขายดี", icon: Package },
              { id: "payments", label: "ช่องทางชำระเงิน", icon: CreditCard },
              { id: "hourly", label: "ยอดขายรายชั่วโมง", icon: BarChart3 },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setReportType(tab.id as typeof reportType)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  reportType === tab.id
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Report Content */}
          {reportType === "daily" && (
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b">
                <h3 className="font-semibold text-gray-800">ยอดขายรายวัน</h3>
              </div>
              {dailySales.length > 0 ? (
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">วันที่</th>
                    <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">ยอดขาย</th>
                    <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">จำนวนออเดอร์</th>
                    <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">ยอดเฉลี่ย/บิล</th>
                    <th className="text-center px-4 py-3 text-sm font-medium text-gray-600">เทรนด์</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {dailySales.map((day, index) => {
                    const prevDay = dailySales[index + 1]
                    const trend = prevDay && prevDay.sales > 0 ? ((day.sales - prevDay.sales) / prevDay.sales) * 100 : 0
                    return (
                      <tr key={day.date} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-800">{day.date}</td>
                        <td className="px-4 py-3 text-right text-gray-800">{formatCurrency(day.sales)}</td>
                        <td className="px-4 py-3 text-right text-gray-600">{day.orders}</td>
                        <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(day.avgOrder)}</td>
                        <td className="px-4 py-3 text-center">
                          {trend !== 0 && (
                            <span className={`inline-flex items-center gap-1 text-sm ${
                              trend > 0 ? "text-green-600" : "text-red-600"
                            }`}>
                              {trend > 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                              {Math.abs(trend).toFixed(1)}%
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              ) : (
                <div className="p-8 text-center text-gray-500">ยังไม่มีข้อมูลยอดขาย</div>
              )}
            </div>
          )}

          {reportType === "products" && (
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b">
                <h3 className="font-semibold text-gray-800">สินค้าขายดี Top 10</h3>
              </div>
              {topProducts.length > 0 ? (
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-center px-4 py-3 text-sm font-medium text-gray-600 w-16">อันดับ</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">สินค้า</th>
                    <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">จำนวนขาย</th>
                    <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">รายได้</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-600 w-40">สัดส่วน</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {topProducts.map((product) => {
                    const maxRevenue = topProducts[0]?.revenue || 1
                    const percent = (product.revenue / maxRevenue) * 100
                    return (
                      <tr key={product.rank} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center justify-center h-8 w-8 rounded-full font-semibold ${
                            product.rank <= 3 
                              ? "bg-yellow-100 text-yellow-700" 
                              : "bg-gray-100 text-gray-600"
                          }`}>
                            {product.rank}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-800">{product.name}</td>
                        <td className="px-4 py-3 text-right text-gray-600">{product.quantity}</td>
                        <td className="px-4 py-3 text-right text-gray-800">{formatCurrency(product.revenue)}</td>
                        <td className="px-4 py-3">
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              ) : (
                <div className="p-8 text-center text-gray-500">ยังไม่มีข้อมูลสินค้าขายดี</div>
              )}
            </div>
          )}

          {reportType === "payments" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="font-semibold text-gray-800 mb-6">สรุปช่องทางการชำระเงิน</h3>
                <div className="space-y-4">
                  {paymentSummary.length > 0 ? paymentSummary.map((payment) => {
                    const PaymentIcon = payment.method === 'เงินสด' ? Banknote : 
                                        payment.method.includes('บัตร') ? CreditCard : 
                                        payment.method === 'โอนเงิน' ? Landmark : QrCode;
                    return (
                    <div key={payment.method}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className={`h-10 w-10 ${payment.color} rounded-lg flex items-center justify-center`}>
                            <PaymentIcon className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{payment.method}</p>
                            <p className="text-sm text-gray-500">{payment.percent}%</p>
                          </div>
                        </div>
                        <p className="font-semibold text-gray-800">{formatCurrency(payment.amount)}</p>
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
                    <p className="text-center text-gray-500 py-4">ยังไม่มีข้อมูลการชำระเงิน</p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="font-semibold text-gray-800 mb-6">สัดส่วนการชำระเงิน</h3>
                <div className="flex items-center justify-center">
                  <div className="relative h-48 w-48">
                    <svg className="h-full w-full" viewBox="0 0 100 100">
                      {/* Pie chart - dynamic */}
                      {paymentSummary.length > 0 && (() => {
                        const circumference = 2 * Math.PI * 40;
                        let offset = 0;
                        return paymentSummary.map((payment) => {
                          const dashLength = (payment.percent / 100) * circumference;
                          const currentOffset = offset;
                          offset += dashLength;
                          const strokeColor = payment.color === 'bg-green-500' ? '#22c55e' : 
                                            payment.color === 'bg-blue-500' ? '#3b82f6' : 
                                            payment.color === 'bg-cyan-500' ? '#06b6d4' : '#a855f7';
                          return (
                            <circle
                              key={payment.method}
                              cx="50"
                              cy="50"
                              r="40"
                              fill="transparent"
                              stroke={strokeColor}
                              strokeWidth="20"
                              strokeDasharray={`${dashLength} ${circumference}`}
                              strokeDashoffset={-currentOffset}
                              transform="rotate(-90 50 50)"
                            />
                          );
                        });
                      })()}
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-gray-800">{formatCurrency(summary.totalSales)}</p>
                        <p className="text-sm text-gray-500">ยอดรวม</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-center gap-6 mt-6">
                  {paymentSummary.map((payment) => (
                    <div key={payment.method} className="flex items-center gap-2">
                      <span className={`h-3 w-3 ${payment.color} rounded-full`} />
                      <span className="text-sm text-gray-600">{payment.method}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {reportType === "hourly" && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="font-semibold text-gray-800 mb-6">ยอดขายรายชั่วโมง (วันนี้)</h3>
              {hourlyData.some(d => d.sales > 0) ? (
              <div className="flex items-end gap-2 h-64">
                {hourlyData.map((data) => {
                  const maxSales = Math.max(...hourlyData.map(d => d.sales)) || 1
                  const height = maxSales > 0 ? (data.sales / maxSales) * 100 : 0
                  return (
                    <div key={data.hour} className="flex-1 flex flex-col items-center">
                      <div 
                        className="w-full bg-blue-500 rounded-t-lg transition-all hover:bg-blue-600 relative group"
                        style={{ height: `${height}%`, minHeight: data.sales > 0 ? '4px' : '0' }}
                      >
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          {formatCurrency(data.sales)}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">{data.hour}</p>
                    </div>
                  )
                })}
              </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-500">
                  ยังไม่มียอดขายวันนี้
                </div>
              )}
            </div>
          )}

          {reportType === "yearly" && (
            <div className="space-y-6">
              {/* Monthly Sales Table */}
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b">
                  <h3 className="font-semibold text-gray-800">ยอดขายรายเดือน ปี {selectedYear + 543}</h3>
                </div>
                {monthlySales.length > 0 ? (
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">เดือน</th>
                      <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">ยอดขาย</th>
                      <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">จำนวนออเดอร์</th>
                      <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">ยอดเฉลี่ย/บิล</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-600 w-40">สัดส่วน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {monthlySales.map((month) => {
                      const maxSales = Math.max(...monthlySales.map(m => m.sales)) || 1
                      const percent = (month.sales / maxSales) * 100
                      return (
                        <tr key={month.month} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-800">{month.month}</td>
                          <td className="px-4 py-3 text-right text-gray-800">{formatCurrency(month.sales)}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{month.orders}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(month.avgOrder)}</td>
                          <td className="px-4 py-3">
                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-green-500 rounded-full"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                  <tfoot className="bg-gray-50 border-t">
                    <tr>
                      <td className="px-4 py-3 font-bold text-gray-800">รวมทั้งปี</td>
                      <td className="px-4 py-3 text-right font-bold text-green-600">
                        {formatCurrency(monthlySales.reduce((sum, m) => sum + m.sales, 0))}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-gray-800">
                        {monthlySales.reduce((sum, m) => sum + m.orders, 0)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-gray-800">
                        {formatCurrency(summary.avgOrderValue)}
                      </td>
                      <td className="px-4 py-3"></td>
                    </tr>
                  </tfoot>
                </table>
                ) : (
                  <div className="p-8 text-center text-gray-500">ยังไม่มีข้อมูลสำหรับปีนี้</div>
                )}
              </div>

              {/* Monthly Bar Chart */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="font-semibold text-gray-800 mb-6">กราฟยอดขายรายเดือน</h3>
                {monthlySales.some(d => d.sales > 0) ? (
                <div className="flex items-end gap-3 h-64">
                  {monthlySales.map((data, index) => {
                    const maxSales = Math.max(...monthlySales.map(d => d.sales)) || 1
                    const height = maxSales > 0 ? (data.sales / maxSales) * 100 : 0
                    const monthShort = data.month.split(' ')[0]
                    return (
                      <div key={index} className="flex-1 flex flex-col items-center">
                        <div 
                          className="w-full bg-green-500 rounded-t-lg transition-all hover:bg-green-600 relative group"
                          style={{ height: `${height}%`, minHeight: data.sales > 0 ? '4px' : '0' }}
                        >
                          <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                            {formatCurrency(data.sales)}
                            <br />
                            <span className="text-gray-300">{data.orders} ออเดอร์</span>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">{monthShort}</p>
                      </div>
                    )
                  })}
                </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-500">
                    ยังไม่มีข้อมูลสำหรับปีนี้
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Main export with RoleGuard
export default function ReportsPage() {
  return (
    <RoleGuard permission="reports.view" showAccessDenied>
      <ReportsPageContent />
    </RoleGuard>
  )
}
