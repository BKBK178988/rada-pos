"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import { useUserStore } from "@/store/user-store"
import { hasPermission, Permission } from "@/lib/roles"
import {
  ChefHat,
  Bell,
  Clock,
  CheckCircle2,
  RefreshCw,
  Home,
  Wifi,
} from "lucide-react"

// ─── Types ───────────────────────────────────────────────────────────────────

interface KitchenOrderItem {
  id: string
  name: string
  quantity: number
  note?: string | null
  status: string
  createdAt: string
}

interface KitchenOrder {
  id: string
  orderNumber: string
  status: string
  orderType: string
  note?: string | null
  createdAt: string
  table?: { id: string; name: string } | null
  items: KitchenOrderItem[]
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getItemStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return "bg-yellow-900/60 text-yellow-300 border-yellow-600"
    case "preparing":
      return "bg-orange-900/60 text-orange-300 border-orange-600"
    case "ready":
      return "bg-green-900/60 text-green-300 border-green-600"
    default:
      return "bg-gray-800 text-gray-400 border-gray-600"
  }
}

function getItemStatusLabel(status: string) {
  switch (status) {
    case "pending":    return "รอทำ"
    case "preparing":  return "กำลังทำ"
    case "ready":      return "เสร็จแล้ว"
    case "served":     return "เสิร์ฟแล้ว"
    default:           return status
  }
}

function getOrderStatusLabel(status: string) {
  switch (status) {
    case "pending":    return "รอยืนยัน"
    case "confirmed":  return "ยืนยันแล้ว"
    case "preparing":  return "กำลังทำ"
    case "ready":      return "พร้อมเสิร์ฟ"
    default:           return status
  }
}

// ─── Elapsed Timer ────────────────────────────────────────────────────────────

function ElapsedTimer({ createdAt }: { createdAt: string }) {
  const [display, setDisplay] = useState("0:00")
  const [isUrgent, setIsUrgent] = useState(false)

  useEffect(() => {
    const tick = () => {
      const diffMs = Date.now() - new Date(createdAt).getTime()
      const totalSecs = Math.floor(diffMs / 1000)
      const mins = Math.floor(totalSecs / 60)
      const secs = totalSecs % 60
      setDisplay(`${mins}:${secs.toString().padStart(2, "0")}`)
      setIsUrgent(mins >= 15)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [createdAt])

  return (
    <span
      className={`flex items-center gap-1 font-mono text-sm ${
        isUrgent ? "text-red-400 font-bold animate-pulse" : "text-gray-400"
      }`}
    >
      <Clock className="h-3.5 w-3.5" />
      {display}
    </span>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function KitchenPage() {
  const router = useRouter()
  const { permissions } = useUserStore()
  const userPermissions = permissions as Permission[]

  const [orders, setOrders] = useState<KitchenOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [processing, setProcessing] = useState<string | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [connectionOk, setConnectionOk] = useState(true)
  const prevOrderIdsRef = useRef<Set<string>>(new Set())
  const initializedRef = useRef(false)

  // ── Permission guard ──────────────────────────────────────────────────────
  useEffect(() => {
    const canAccess =
      hasPermission(userPermissions, "kitchen.access") ||
      hasPermission(userPermissions, "pos.access")
    if (userPermissions.length > 0 && !canAccess) {
      router.push("/login")
    }
  }, [userPermissions, router])

  // ── Clock ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  // ── Alert sound (Web Audio API) ───────────────────────────────────────────
  const playAlert = useCallback(() => {
    try {
      type AudioCtxClass = typeof AudioContext
      const AudioCtxCtor: AudioCtxClass =
        window.AudioContext ||
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).webkitAudioContext
      const ctx = new AudioCtxCtor()
      const playBeep = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.frequency.value = freq
        gain.gain.setValueAtTime(0.25, ctx.currentTime + start)
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration)
        osc.start(ctx.currentTime + start)
        osc.stop(ctx.currentTime + start + duration)
      }
      playBeep(880, 0, 0.15)
      playBeep(1100, 0.18, 0.15)
    } catch (_) {
      // Ignore – sound is optional
    }
  }, [])

  // ── Fetch orders ──────────────────────────────────────────────────────────
  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/kitchen", { cache: "no-store" })
      if (res.ok) {
        const data = await res.json()
        const newOrders: KitchenOrder[] = data.orders || []
        const newIds = new Set(newOrders.map((o) => o.id))

        // Play alert only after first load, when genuinely new orders arrive
        if (initializedRef.current) {
          const hasNew = newOrders.some((o) => !prevOrderIdsRef.current.has(o.id))
          if (hasNew) playAlert()
        } else {
          initializedRef.current = true
        }

        prevOrderIdsRef.current = newIds
        setOrders(newOrders)
        setLastUpdated(new Date())
        setConnectionOk(true)
      } else {
        setConnectionOk(false)
      }
    } catch {
      setConnectionOk(false)
    } finally {
      setLoading(false)
    }
  }, [playAlert])

  // ── Auto-poll every 4 s ───────────────────────────────────────────────────
  useEffect(() => {
    fetchOrders()
    const id = setInterval(fetchOrders, 4000)
    return () => clearInterval(id)
  }, [fetchOrders])

  // ── Kitchen action helper ─────────────────────────────────────────────────
  const kitchenAction = useCallback(
    async (orderId: string, action: string, extra: Record<string, string> = {}) => {
      const key = `${orderId}:${action}:${extra.itemId ?? ""}`
      setProcessing(key)
      try {
        await fetch(`/api/kitchen/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...extra }),
        })
        await fetchOrders()
      } finally {
        setProcessing(null)
      }
    },
    [fetchOrders]
  )

  const busy = (orderId: string, action: string, itemId?: string) =>
    processing === `${orderId}:${action}:${itemId ?? ""}`

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="flex items-center gap-3 text-white text-xl">
          <RefreshCw className="h-6 w-6 animate-spin text-orange-400" />
          กำลังโหลดข้อมูลครัว...
        </div>
      </div>
    )
  }

  // ── Page ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col select-none">
      {/* ─── Header ─────────────────────────────────────────────────────────── */}
      <header className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/dashboard")}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            title="กลับหน้าหลัก"
          >
            <Home className="h-5 w-5 text-gray-400" />
          </button>
          <ChefHat className="h-7 w-7 text-orange-400" />
          <h1 className="text-xl font-bold">หน้าจอครัว</h1>
          <span className="px-2 py-0.5 bg-orange-500/20 text-orange-300 text-xs rounded-full border border-orange-500/30 font-medium">
            KDS
          </span>
        </div>

        <div className="flex items-center gap-4 text-sm">
          {/* Active order count */}
          <div className="flex items-center gap-1.5 bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-700">
            <Bell className="h-4 w-4 text-yellow-400" />
            <span className="font-bold text-yellow-400 text-base">{orders.length}</span>
            <span className="text-gray-400 text-xs">ออเดอร์</span>
          </div>

          {/* Connection indicator */}
          <div className="flex items-center gap-1.5">
            <Wifi
              className={`h-4 w-4 ${connectionOk ? "text-green-400" : "text-red-400"}`}
            />
            {lastUpdated && (
              <span className="font-mono text-gray-400 text-xs">
                อัปเดต {lastUpdated.toLocaleTimeString("th-TH")}
              </span>
            )}
          </div>

          {/* Clock */}
          <span className="font-mono text-lg text-gray-200 bg-gray-800 px-3 py-1 rounded-lg border border-gray-700">
            {currentTime.toLocaleTimeString("th-TH", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </span>
        </div>
      </header>

      {/* ─── Content ────────────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-auto p-4">
        {orders.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-center">
            <CheckCircle2 className="h-20 w-20 text-green-500/60" />
            <p className="text-2xl text-gray-400 font-semibold">ไม่มีออเดอร์ค้างอยู่</p>
            <p className="text-gray-600 text-sm">ระบบจะอัปเดตอัตโนมัติทุก 4 วินาที</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {orders.map((order) => {
              const activeItems = order.items.filter((i) => i.status !== "cancelled")
              const allPending = activeItems.every((i) => i.status === "pending")
              const allReady =
                activeItems.length > 0 && activeItems.every((i) => i.status === "ready")
              const anyPreparing = activeItems.some((i) => i.status === "preparing")
              const isReadyState = order.status === "ready" || allReady

              const tableName =
                order.table?.name ||
                (order.orderType === "takeaway" ? "ซื้อกลับ" : order.orderNumber)

              // Card accent color
              const cardClass = isReadyState
                ? "border-green-500 shadow-green-900/30"
                : anyPreparing
                ? "border-orange-500 shadow-orange-900/30"
                : "border-yellow-500 shadow-yellow-900/30"

              const headerClass = isReadyState
                ? "bg-green-900/30 border-green-800/50"
                : anyPreparing
                ? "bg-orange-900/30 border-orange-800/50"
                : "bg-yellow-900/20 border-yellow-800/40"

              const statusBadgeClass = isReadyState
                ? "bg-green-800/80 text-green-300 border-green-600"
                : anyPreparing
                ? "bg-orange-800/80 text-orange-300 border-orange-600"
                : "bg-yellow-800/80 text-yellow-300 border-yellow-600"

              return (
                <div
                  key={order.id}
                  className={`border-2 rounded-2xl shadow-lg flex flex-col overflow-hidden bg-gray-900 ${cardClass}`}
                >
                  {/* Card header */}
                  <div className={`px-4 py-3 border-b ${headerClass} flex items-start justify-between gap-2`}>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-lg leading-tight">
                          {order.orderType === "takeaway" ? "🥡" : "🍽️"} {tableName}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusBadgeClass}`}
                        >
                          {getOrderStatusLabel(order.status)}
                        </span>
                      </div>
                      <p className="text-gray-500 text-xs mt-0.5">#{order.orderNumber}</p>
                    </div>
                    <ElapsedTimer createdAt={order.createdAt} />
                  </div>

                  {/* Items list */}
                  <div className="flex-1 p-3 space-y-2">
                    {activeItems.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-start gap-2 p-2.5 rounded-xl border transition-all ${
                          item.status === "ready"
                            ? "bg-green-950/40 border-green-800/30 opacity-60"
                            : item.status === "preparing"
                            ? "bg-orange-950/40 border-orange-700/50"
                            : "bg-gray-800/60 border-gray-700/50"
                        }`}
                      >
                        {/* Quantity bubble */}
                        <span
                          className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                            item.status === "ready"
                              ? "bg-green-700 text-green-100"
                              : item.status === "preparing"
                              ? "bg-orange-600 text-orange-100"
                              : "bg-gray-600 text-gray-200"
                          }`}
                        >
                          {item.quantity}
                        </span>

                        {/* Name / note */}
                        <div className="flex-1 min-w-0">
                          <p
                            className={`font-semibold text-sm leading-tight ${
                              item.status === "ready"
                                ? "line-through text-gray-500"
                                : "text-white"
                            }`}
                          >
                            {item.name}
                          </p>
                          {item.note && (
                            <p className="text-xs text-yellow-400 mt-0.5">📝 {item.note}</p>
                          )}
                        </div>

                        {/* Status badge */}
                        <span
                          className={`shrink-0 text-xs px-1.5 py-0.5 rounded border ${getItemStatusBadge(item.status)}`}
                        >
                          {getItemStatusLabel(item.status)}
                        </span>

                        {/* Item action buttons */}
                        {item.status === "pending" && (
                          <button
                            onClick={() =>
                              kitchenAction(order.id, "start_item", { itemId: item.id })
                            }
                            disabled={busy(order.id, "start_item", item.id)}
                            className="shrink-0 text-xs px-2 py-1 bg-orange-600 hover:bg-orange-500 active:scale-95 text-white rounded-lg border border-orange-500 disabled:opacity-40 transition-all font-medium"
                          >
                            {busy(order.id, "start_item", item.id) ? "..." : "เริ่มทำ"}
                          </button>
                        )}
                        {item.status === "preparing" && (
                          <button
                            onClick={() =>
                              kitchenAction(order.id, "complete_item", { itemId: item.id })
                            }
                            disabled={busy(order.id, "complete_item", item.id)}
                            className="shrink-0 text-xs px-2 py-1 bg-green-600 hover:bg-green-500 active:scale-95 text-white rounded-lg border border-green-500 disabled:opacity-40 transition-all font-medium"
                          >
                            {busy(order.id, "complete_item", item.id) ? "..." : "เสร็จ"}
                          </button>
                        )}
                      </div>
                    ))}

                    {/* Order note */}
                    {order.note && (
                      <p className="mt-1 text-xs text-yellow-300 bg-yellow-900/20 border border-yellow-700/30 rounded-lg px-3 py-1.5">
                        📌 หมายเหตุ: {order.note}
                      </p>
                    )}
                  </div>

                  {/* Card action footer */}
                  <div className="p-3 pt-0 space-y-2">
                    {/* Accept all: shown when order is pending/confirmed and all items still pending */}
                    {(order.status === "pending" || order.status === "confirmed") &&
                      allPending && (
                        <button
                          onClick={() => kitchenAction(order.id, "start_order")}
                          disabled={busy(order.id, "start_order")}
                          className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white font-bold rounded-xl disabled:opacity-40 transition-all text-sm shadow-lg"
                        >
                          {busy(order.id, "start_order") ? "..." : "🔥 รับออเดอร์ / เริ่มทำทั้งหมด"}
                        </button>
                      )}

                    {/* Complete all: shown while still preparing */}
                    {order.status === "preparing" && anyPreparing && !allReady && (
                      <button
                        onClick={() => kitchenAction(order.id, "complete_order")}
                        disabled={busy(order.id, "complete_order")}
                        className="w-full py-2.5 bg-green-700 hover:bg-green-600 active:scale-[0.98] text-white font-bold rounded-xl disabled:opacity-40 transition-all text-sm"
                      >
                        {busy(order.id, "complete_order") ? "..." : "✅ เสร็จทั้งหมด"}
                      </button>
                    )}

                    {/* Notify server: shown when all items are ready */}
                    {isReadyState && (
                      <button
                        onClick={() =>
                          kitchenAction(order.id, "notify_ready", { tableName })
                        }
                        disabled={busy(order.id, "notify_ready")}
                        className="w-full py-3 bg-green-500 hover:bg-green-400 active:scale-[0.98] text-white font-extrabold rounded-xl disabled:opacity-40 transition-all text-sm shadow-xl shadow-green-900/50 animate-pulse ring-2 ring-green-400/30"
                      >
                        {busy(order.id, "notify_ready") ? "กำลังแจ้ง..." : "🔔 แจ้งพนักงานเสิร์ฟ"}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* Status bar */}
      <footer className="bg-gray-900 border-t border-gray-800 px-4 py-2 flex items-center justify-between text-xs text-gray-600 shrink-0">
        <span>Rada POS — Kitchen Display System</span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block" />
          อัปเดตทุก 4 วินาที
        </span>
      </footer>
    </div>
  )
}
