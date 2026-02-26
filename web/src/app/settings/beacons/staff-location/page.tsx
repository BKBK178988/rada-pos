"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { 
  ArrowLeft,
  Users,
  MapPin,
  RefreshCw,
  Loader2,
  AlertCircle,
  Wifi,
  WifiOff,
  Clock,
  Coffee,
  UserX,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { RoleGuard } from "@/components/role-guard"
import { StaffLocation } from "@/types/beacon"

interface StaffLocationWithDetails extends Omit<StaffLocation, 'user'> {
  user?: { id: string; name: string; role: string } | null
  zone?: { id: string; name: string; color?: string } | null
  beacon?: { id: string; name: string } | null
}

interface Zone {
  id: string
  name: string
  color?: string
}

export default function StaffLocationPage() {
  const [locations, setLocations] = useState<StaffLocationWithDetails[]>([])
  const [zones, setZones] = useState<Zone[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const fetchLocations = useCallback(async () => {
    try {
      const res = await fetch("/api/beacons/staff-location")
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      setLocations(data)
      setError(null)
    } catch (err) {
      setError("ไม่สามารถโหลดข้อมูลได้")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchZones = async () => {
    try {
      const res = await fetch("/api/zones")
      if (res.ok) {
        const data = await res.json()
        setZones(data)
      }
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    fetchLocations()
    fetchZones()
  }, [fetchLocations])

  // Auto refresh every 10 seconds
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      fetchLocations()
    }, 10000)

    return () => clearInterval(interval)
  }, [autoRefresh, fetchLocations])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <Wifi className="w-4 h-4 text-green-500" />
      case "idle":
        return <Clock className="w-4 h-4 text-yellow-500" />
      case "break":
        return <Coffee className="w-4 h-4 text-orange-500" />
      case "offline":
        return <WifiOff className="w-4 h-4 text-gray-400" />
      default:
        return <UserX className="w-4 h-4 text-gray-400" />
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "ออนไลน์"
      case "idle":
        return "ไม่มีกิจกรรม"
      case "break":
        return "พักเบรค"
      case "offline":
        return "ออฟไลน์"
      default:
        return status
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700"
      case "idle":
        return "bg-yellow-100 text-yellow-700"
      case "break":
        return "bg-orange-100 text-orange-700"
      case "offline":
        return "bg-gray-100 text-gray-700"
      default:
        return "bg-gray-100 text-gray-700"
    }
  }

  const formatLastUpdate = (date: Date) => {
    const d = new Date(date)
    const now = new Date()
    const diff = Math.floor((now.getTime() - d.getTime()) / 1000)

    if (diff < 60) return `${diff} วินาทีที่แล้ว`
    if (diff < 3600) return `${Math.floor(diff / 60)} นาทีที่แล้ว`
    if (diff < 86400) return `${Math.floor(diff / 3600)} ชั่วโมงที่แล้ว`
    return d.toLocaleDateString("th-TH")
  }

  // Group by zone
  const locationsByZone = zones.reduce((acc, zone) => {
    acc[zone.id] = locations.filter((loc) => loc.zoneId === zone.id)
    return acc
  }, {} as Record<string, StaffLocationWithDetails[]>)

  const unassignedLocations = locations.filter((loc) => !loc.zoneId)

  return (
    <RoleGuard permission="settings.view">
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link href="/settings/beacons">
                  <Button variant="ghost" size="sm">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    กลับ
                  </Button>
                </Link>
                <div className="flex items-center gap-2">
                  <Users className="w-6 h-6 text-blue-600" />
                  <h1 className="text-xl font-bold">ตำแหน่งพนักงาน</h1>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="w-4 h-4"
                  />
                  รีเฟรชอัตโนมัติ
                </label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchLocations}
                  disabled={loading}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                  รีเฟรช
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{locations.length}</div>
                  <div className="text-sm text-gray-500">พนักงานทั้งหมด</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Wifi className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {locations.filter((l) => l.status === "active").length}
                  </div>
                  <div className="text-sm text-gray-500">ออนไลน์</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Coffee className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {locations.filter((l) => l.status === "break").length}
                  </div>
                  <div className="text-sm text-gray-500">พักเบรค</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <WifiOff className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {locations.filter((l) => l.status === "offline").length}
                  </div>
                  <div className="text-sm text-gray-500">ออฟไลน์</div>
                </div>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          {/* Loading */}
          {loading && locations.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
          ) : locations.length === 0 ? (
            <div className="bg-white rounded-lg p-12 text-center shadow-sm border">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีข้อมูลตำแหน่ง</h3>
              <p className="text-gray-500">พนักงานจะปรากฏที่นี่เมื่อใช้งาน Mobile App</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* By Zone */}
              {zones.map((zone) => {
                const zoneLocations = locationsByZone[zone.id] || []
                if (zoneLocations.length === 0) return null

                return (
                  <div key={zone.id} className="bg-white rounded-lg shadow-sm border overflow-hidden">
                    <div
                      className="px-4 py-3 border-b flex items-center gap-2"
                      style={{ backgroundColor: zone.color ? `${zone.color}20` : "#f9fafb" }}
                    >
                      <MapPin className="w-4 h-4" style={{ color: zone.color || "#6b7280" }} />
                      <h3 className="font-medium">{zone.name}</h3>
                      <span className="text-sm text-gray-500">({zoneLocations.length} คน)</span>
                    </div>
                    <div className="divide-y">
                      {zoneLocations.map((loc) => (
                        <div key={loc.id} className="px-4 py-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                              <span className="text-blue-600 font-medium">
                                {loc.user?.name?.charAt(0) || "?"}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium">{loc.user?.name || "ไม่ทราบชื่อ"}</div>
                              <div className="text-sm text-gray-500">
                                {loc.user?.role === "admin"
                                  ? "ผู้ดูแลระบบ"
                                  : loc.user?.role === "manager"
                                  ? "ผู้จัดการ"
                                  : "พนักงาน"}
                                {loc.beacon && ` • ${loc.beacon.name}`}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right text-sm text-gray-500">
                              {formatLastUpdate(loc.lastUpdate)}
                            </div>
                            <div
                              className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 ${getStatusColor(
                                loc.status
                              )}`}
                            >
                              {getStatusIcon(loc.status)}
                              {getStatusLabel(loc.status)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}

              {/* Unassigned */}
              {unassignedLocations.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
                  <div className="px-4 py-3 border-b bg-gray-50 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <h3 className="font-medium text-gray-600">ไม่ระบุโซน</h3>
                    <span className="text-sm text-gray-500">({unassignedLocations.length} คน)</span>
                  </div>
                  <div className="divide-y">
                    {unassignedLocations.map((loc) => (
                      <div key={loc.id} className="px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <span className="text-gray-600 font-medium">
                              {loc.user?.name?.charAt(0) || "?"}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium">{loc.user?.name || "ไม่ทราบชื่อ"}</div>
                            <div className="text-sm text-gray-500">
                              {loc.user?.role === "admin"
                                ? "ผู้ดูแลระบบ"
                                : loc.user?.role === "manager"
                                ? "ผู้จัดการ"
                                : "พนักงาน"}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right text-sm text-gray-500">
                            {formatLastUpdate(loc.lastUpdate)}
                          </div>
                          <div
                            className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 ${getStatusColor(
                              loc.status
                            )}`}
                          >
                            {getStatusIcon(loc.status)}
                            {getStatusLabel(loc.status)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </RoleGuard>
  )
}
