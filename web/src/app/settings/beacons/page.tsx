"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { 
  Plus,
  Edit,
  Trash2,
  Bluetooth,
  MapPin,
  Radio,
  Battery,
  Signal,
  CheckCircle,
  Megaphone,
  ArrowLeft,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal, ModalFooter } from "@/components/ui/modal"
import { RoleGuard } from "@/components/role-guard"
import { Beacon, BeaconType, TriggerType, DiscountType } from "@/types/beacon"

interface Zone {
  id: string;
  name: string;
  color?: string;
}

interface Table {
  id: string;
  name: string;
  zoneId?: string;
}

export default function BeaconSettingsPage() {
  // State
  const [beacons, setBeacons] = useState<Beacon[]>([])
  const [zones, setZones] = useState<Zone[]>([])
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Filter state
  const [searchTerm, setSearchTerm] = useState("")
  const [filterZone, setFilterZone] = useState<string>("")
  const [filterType, setFilterType] = useState<string>("")
  const [filterActive, setFilterActive] = useState<string>("")
  
  // Modal state
  const [showBeaconModal, setShowBeaconModal] = useState(false)
  const [showPromotionModal, setShowPromotionModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [editingBeacon, setEditingBeacon] = useState<Beacon | null>(null)
  const [deletingBeacon, setDeletingBeacon] = useState<Beacon | null>(null)
  
  // Form state
  const [beaconForm, setBeaconForm] = useState({
    name: "",
    type: "ibeacon" as BeaconType,
    uuid: "",
    major: "",
    minor: "",
    namespaceId: "",
    instanceId: "",
    eddystoneUrl: "",
    zoneId: "",
    tableId: "",
    locationDesc: "",
    txPower: "-59",
    interval: "100",
    isActive: true,
  })
  
  const [promotionForm, setPromotionForm] = useState({
    beaconId: "",
    title: "",
    titleEn: "",
    message: "",
    messageEn: "",
    triggerType: "enter" as TriggerType,
    triggerDistance: "2.0",
    dwellTime: "",
    discountType: "" as DiscountType | "",
    discountValue: "",
    startDate: "",
    endDate: "",
    startTime: "",
    endTime: "",
    maxTriggerPerDay: "1",
    isActive: true,
    priority: "0",
  })
  
  const [saving, setSaving] = useState(false)
  
  // Fetch data
  useEffect(() => {
    fetchBeacons()
    fetchZones()
    fetchTables()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  
  const fetchBeacons = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filterZone) params.set("zoneId", filterZone)
      if (filterType) params.set("type", filterType)
      if (filterActive) params.set("isActive", filterActive)
      
      const res = await fetch(`/api/beacons?${params}`)
      if (!res.ok) throw new Error("Failed to fetch beacons")
      const data = await res.json()
      setBeacons(data)
      setError(null)
    } catch (err) {
      setError("ไม่สามารถโหลดข้อมูล Beacon ได้")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }
  
  const fetchZones = async () => {
    try {
      const res = await fetch("/api/zones")
      if (res.ok) {
        const data = await res.json()
        setZones(data)
      }
    } catch (err) {
      console.error("Failed to fetch zones:", err)
    }
  }
  
  const fetchTables = async () => {
    try {
      const res = await fetch("/api/tables")
      if (res.ok) {
        const data = await res.json()
        setTables(data)
      }
    } catch (err) {
      console.error("Failed to fetch tables:", err)
    }
  }
  
  // Filter beacons
  const filteredBeacons = beacons.filter((beacon) => {
    if (searchTerm) {
      const search = searchTerm.toLowerCase()
      if (
        !beacon.name.toLowerCase().includes(search) &&
        !beacon.uuid?.toLowerCase().includes(search) &&
        !beacon.namespaceId?.toLowerCase().includes(search)
      ) {
        return false
      }
    }
    return true
  })
  
  // Handle beacon form
  const handleOpenBeaconModal = (beacon?: Beacon) => {
    if (beacon) {
      setEditingBeacon(beacon)
      setBeaconForm({
        name: beacon.name,
        type: beacon.type as BeaconType,
        uuid: beacon.uuid || "",
        major: beacon.major?.toString() || "",
        minor: beacon.minor?.toString() || "",
        namespaceId: beacon.namespaceId || "",
        instanceId: beacon.instanceId || "",
        eddystoneUrl: beacon.eddystoneUrl || "",
        zoneId: beacon.zoneId || "",
        tableId: beacon.tableId || "",
        locationDesc: beacon.locationDesc || "",
        txPower: beacon.txPower?.toString() || "-59",
        interval: beacon.interval?.toString() || "100",
        isActive: beacon.isActive,
      })
    } else {
      setEditingBeacon(null)
      setBeaconForm({
        name: "",
        type: "ibeacon",
        uuid: "",
        major: "",
        minor: "",
        namespaceId: "",
        instanceId: "",
        eddystoneUrl: "",
        zoneId: "",
        tableId: "",
        locationDesc: "",
        txPower: "-59",
        interval: "100",
        isActive: true,
      })
    }
    setShowBeaconModal(true)
  }
  
  const handleSaveBeacon = async () => {
    try {
      setSaving(true)
      
      const data = {
        name: beaconForm.name,
        type: beaconForm.type,
        uuid: beaconForm.uuid || null,
        major: beaconForm.major ? parseInt(beaconForm.major) : null,
        minor: beaconForm.minor ? parseInt(beaconForm.minor) : null,
        namespaceId: beaconForm.namespaceId || null,
        instanceId: beaconForm.instanceId || null,
        eddystoneUrl: beaconForm.eddystoneUrl || null,
        zoneId: beaconForm.zoneId || null,
        tableId: beaconForm.tableId || null,
        locationDesc: beaconForm.locationDesc || null,
        txPower: parseInt(beaconForm.txPower),
        interval: parseInt(beaconForm.interval),
        isActive: beaconForm.isActive,
      }
      
      const url = editingBeacon ? `/api/beacons/${editingBeacon.id}` : "/api/beacons"
      const method = editingBeacon ? "PUT" : "POST"
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to save beacon")
      }
      
      setShowBeaconModal(false)
      fetchBeacons()
    } catch (err) {
      alert(err instanceof Error ? err.message : "เกิดข้อผิดพลาด")
    } finally {
      setSaving(false)
    }
  }
  
  const handleDeleteBeacon = async () => {
    if (!deletingBeacon) return
    
    try {
      setSaving(true)
      const res = await fetch(`/api/beacons/${deletingBeacon.id}`, {
        method: "DELETE",
      })
      
      if (!res.ok) throw new Error("Failed to delete beacon")
      
      setShowDeleteModal(false)
      setDeletingBeacon(null)
      fetchBeacons()
    } catch (err) {
      alert("ไม่สามารถลบ Beacon ได้")
      console.error(err)
    } finally {
      setSaving(false)
    }
  }
  
  // Handle promotion modal
  const handleOpenPromotionModal = (beacon: Beacon) => {
    setPromotionForm({
      beaconId: beacon.id,
      title: "",
      titleEn: "",
      message: "",
      messageEn: "",
      triggerType: "enter",
      triggerDistance: "2.0",
      dwellTime: "",
      discountType: "",
      discountValue: "",
      startDate: "",
      endDate: "",
      startTime: "",
      endTime: "",
      maxTriggerPerDay: "1",
      isActive: true,
      priority: "0",
    })
    setShowPromotionModal(true)
  }
  
  const handleSavePromotion = async () => {
    try {
      setSaving(true)
      
      const data = {
        beaconId: promotionForm.beaconId,
        title: promotionForm.title,
        titleEn: promotionForm.titleEn || null,
        message: promotionForm.message || null,
        messageEn: promotionForm.messageEn || null,
        triggerType: promotionForm.triggerType,
        triggerDistance: parseFloat(promotionForm.triggerDistance),
        dwellTime: promotionForm.dwellTime ? parseInt(promotionForm.dwellTime) : null,
        discountType: promotionForm.discountType || null,
        discountValue: promotionForm.discountValue ? parseFloat(promotionForm.discountValue) : null,
        startDate: promotionForm.startDate || null,
        endDate: promotionForm.endDate || null,
        startTime: promotionForm.startTime || null,
        endTime: promotionForm.endTime || null,
        maxTriggerPerDay: parseInt(promotionForm.maxTriggerPerDay),
        isActive: promotionForm.isActive,
        priority: parseInt(promotionForm.priority),
      }
      
      const res = await fetch("/api/beacons/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to save promotion")
      }
      
      setShowPromotionModal(false)
      fetchBeacons()
    } catch (err) {
      alert(err instanceof Error ? err.message : "เกิดข้อผิดพลาด")
    } finally {
      setSaving(false)
    }
  }
  
  // Helper functions
  const getBeaconTypeLabel = (type: string) => {
    switch (type) {
      case "ibeacon": return "iBeacon"
      case "eddystone": return "Eddystone"
      case "both": return "Both"
      default: return type
    }
  }
  
  const getBeaconIdentifier = (beacon: Beacon) => {
    if (beacon.type === "ibeacon" || beacon.type === "both") {
      if (beacon.uuid) {
        return `${beacon.uuid.slice(0, 8)}...${beacon.major || 0}:${beacon.minor || 0}`
      }
    }
    if (beacon.type === "eddystone" || beacon.type === "both") {
      if (beacon.namespaceId) {
        return `${beacon.namespaceId.slice(0, 8)}...${beacon.instanceId || ""}`
      }
    }
    return "-"
  }
  
  return (
    <RoleGuard permission="settings.edit">
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link href="/settings">
                  <Button variant="ghost" size="sm">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    กลับ
                  </Button>
                </Link>
                <div className="flex items-center gap-2">
                  <Bluetooth className="w-6 h-6 text-blue-600" />
                  <h1 className="text-xl font-bold">จัดการ Beacon</h1>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => fetchBeacons()}
                  disabled={loading}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                  รีเฟรช
                </Button>
                <Button onClick={() => handleOpenBeaconModal()}>
                  <Plus className="w-4 h-4 mr-2" />
                  เพิ่ม Beacon
                </Button>
              </div>
            </div>
          </div>
        </div>
        
        {/* Content */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Bluetooth className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{beacons.length}</div>
                  <div className="text-sm text-gray-500">Beacons ทั้งหมด</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {beacons.filter((b) => b.isActive).length}
                  </div>
                  <div className="text-sm text-gray-500">ใช้งานอยู่</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Radio className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {beacons.filter((b) => b.type === "ibeacon").length} / {beacons.filter((b) => b.type === "eddystone").length}
                  </div>
                  <div className="text-sm text-gray-500">iBeacon / Eddystone</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Megaphone className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {beacons.reduce((acc, b) => acc + ((b as unknown as { _count?: { promotions: number } })._count?.promotions || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-500">โปรโมชั่นทั้งหมด</div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Filters */}
          <div className="bg-white rounded-lg p-4 shadow-sm border mb-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-50">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="ค้นหา Beacon..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <select
                value={filterZone}
                onChange={(e) => {
                  setFilterZone(e.target.value)
                  setTimeout(fetchBeacons, 0)
                }}
                className="px-3 py-2 border rounded-lg"
              >
                <option value="">ทุกโซน</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>{zone.name}</option>
                ))}
              </select>
              <select
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value)
                  setTimeout(fetchBeacons, 0)
                }}
                className="px-3 py-2 border rounded-lg"
              >
                <option value="">ทุกประเภท</option>
                <option value="ibeacon">iBeacon</option>
                <option value="eddystone">Eddystone</option>
                <option value="both">Both</option>
              </select>
              <select
                value={filterActive}
                onChange={(e) => {
                  setFilterActive(e.target.value)
                  setTimeout(fetchBeacons, 0)
                }}
                className="px-3 py-2 border rounded-lg"
              >
                <option value="">ทุกสถานะ</option>
                <option value="true">ใช้งานอยู่</option>
                <option value="false">ปิดใช้งาน</option>
              </select>
            </div>
          </div>
          
          {/* Error message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}
          
          {/* Beacons List */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
          ) : filteredBeacons.length === 0 ? (
            <div className="bg-white rounded-lg p-12 text-center shadow-sm border">
              <Bluetooth className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มี Beacon</h3>
              <p className="text-gray-500 mb-4">เริ่มเพิ่ม Beacon เพื่อใช้งานฟีเจอร์ต่างๆ</p>
              <Button onClick={() => handleOpenBeaconModal()}>
                <Plus className="w-4 h-4 mr-2" />
                เพิ่ม Beacon
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBeacons.map((beacon) => (
                <div
                  key={beacon.id}
                  className={`bg-white rounded-lg shadow-sm border p-4 ${
                    !beacon.isActive ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        beacon.type === "ibeacon" 
                          ? "bg-blue-100" 
                          : beacon.type === "eddystone"
                          ? "bg-orange-100"
                          : "bg-purple-100"
                      }`}>
                        <Bluetooth className={`w-5 h-5 ${
                          beacon.type === "ibeacon" 
                            ? "text-blue-600" 
                            : beacon.type === "eddystone"
                            ? "text-orange-600"
                            : "text-purple-600"
                        }`} />
                      </div>
                      <div>
                        <h3 className="font-medium">{beacon.name}</h3>
                        <div className="text-xs text-gray-500">
                          {getBeaconTypeLabel(beacon.type)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {beacon.isActive ? (
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
                          ใช้งาน
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full">
                          ปิด
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm mb-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Signal className="w-4 h-4" />
                      <span className="font-mono text-xs">{getBeaconIdentifier(beacon)}</span>
                    </div>
                    {beacon.zone && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="w-4 h-4" />
                        <span>{beacon.zone.name}</span>
                        {beacon.table && <span className="text-gray-400">/ {beacon.table.name}</span>}
                      </div>
                    )}
                    {beacon.batteryLevel !== undefined && beacon.batteryLevel !== null && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Battery className="w-4 h-4" />
                        <span>{beacon.batteryLevel}%</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 pt-3 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleOpenBeaconModal(beacon)}
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      แก้ไข
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleOpenPromotionModal(beacon)}
                    >
                      <Megaphone className="w-4 h-4 mr-1" />
                      โปรโมชั่น
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => {
                        setDeletingBeacon(beacon)
                        setShowDeleteModal(true)
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Beacon Modal */}
        <Modal
          isOpen={showBeaconModal}
          onClose={() => setShowBeaconModal(false)}
          title={editingBeacon ? "แก้ไข Beacon" : "เพิ่ม Beacon ใหม่"}
          size="lg"
        >
          <div className="space-y-4">
            {/* Basic Info */}
            <div>
              <label className="block text-sm font-medium mb-1">ชื่อ Beacon *</label>
              <Input
                value={beaconForm.name}
                onChange={(e) => setBeaconForm({ ...beaconForm, name: e.target.value })}
                placeholder="เช่น Beacon โต๊ะ 1"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">ประเภท *</label>
              <select
                value={beaconForm.type}
                onChange={(e) => setBeaconForm({ ...beaconForm, type: e.target.value as BeaconType })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="ibeacon">iBeacon (Apple)</option>
                <option value="eddystone">Eddystone (Google)</option>
                <option value="both">Both (รองรับทั้งสอง)</option>
              </select>
            </div>
            
            {/* iBeacon settings */}
            {(beaconForm.type === "ibeacon" || beaconForm.type === "both") && (
              <div className="bg-blue-50 p-4 rounded-lg space-y-3">
                <h4 className="font-medium text-blue-800 flex items-center gap-2">
                  <Bluetooth className="w-4 h-4" />
                  iBeacon Settings
                </h4>
                <div>
                  <label className="block text-sm font-medium mb-1">Proximity UUID *</label>
                  <Input
                    value={beaconForm.uuid}
                    onChange={(e) => setBeaconForm({ ...beaconForm, uuid: e.target.value })}
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    className="font-mono text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Major</label>
                    <Input
                      type="number"
                      value={beaconForm.major}
                      onChange={(e) => setBeaconForm({ ...beaconForm, major: e.target.value })}
                      placeholder="0-65535"
                      min="0"
                      max="65535"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Minor</label>
                    <Input
                      type="number"
                      value={beaconForm.minor}
                      onChange={(e) => setBeaconForm({ ...beaconForm, minor: e.target.value })}
                      placeholder="0-65535"
                      min="0"
                      max="65535"
                    />
                  </div>
                </div>
              </div>
            )}
            
            {/* Eddystone settings */}
            {(beaconForm.type === "eddystone" || beaconForm.type === "both") && (
              <div className="bg-orange-50 p-4 rounded-lg space-y-3">
                <h4 className="font-medium text-orange-800 flex items-center gap-2">
                  <Radio className="w-4 h-4" />
                  Eddystone Settings
                </h4>
                <div>
                  <label className="block text-sm font-medium mb-1">Namespace ID</label>
                  <Input
                    value={beaconForm.namespaceId}
                    onChange={(e) => setBeaconForm({ ...beaconForm, namespaceId: e.target.value })}
                    placeholder="10 bytes (20 hex chars)"
                    className="font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Instance ID</label>
                  <Input
                    value={beaconForm.instanceId}
                    onChange={(e) => setBeaconForm({ ...beaconForm, instanceId: e.target.value })}
                    placeholder="6 bytes (12 hex chars)"
                    className="font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Eddystone-URL</label>
                  <Input
                    value={beaconForm.eddystoneUrl}
                    onChange={(e) => setBeaconForm({ ...beaconForm, eddystoneUrl: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
              </div>
            )}
            
            {/* Location */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">โซน</label>
                <select
                  value={beaconForm.zoneId}
                  onChange={(e) => setBeaconForm({ ...beaconForm, zoneId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">-- ไม่ระบุ --</option>
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>{zone.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">โต๊ะ</label>
                <select
                  value={beaconForm.tableId}
                  onChange={(e) => setBeaconForm({ ...beaconForm, tableId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">-- ไม่ระบุ --</option>
                  {tables
                    .filter((t) => !beaconForm.zoneId || t.zoneId === beaconForm.zoneId)
                    .map((table) => (
                      <option key={table.id} value={table.id}>{table.name}</option>
                    ))}
                </select>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">คำอธิบายตำแหน่ง</label>
              <Input
                value={beaconForm.locationDesc}
                onChange={(e) => setBeaconForm({ ...beaconForm, locationDesc: e.target.value })}
                placeholder="เช่น ติดผนังด้านซ้าย, ใต้โต๊ะ"
              />
            </div>
            
            {/* Advanced */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">TX Power (dBm)</label>
                <Input
                  type="number"
                  value={beaconForm.txPower}
                  onChange={(e) => setBeaconForm({ ...beaconForm, txPower: e.target.value })}
                  placeholder="-59"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Interval (ms)</label>
                <Input
                  type="number"
                  value={beaconForm.interval}
                  onChange={(e) => setBeaconForm({ ...beaconForm, interval: e.target.value })}
                  placeholder="100"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={beaconForm.isActive}
                onChange={(e) => setBeaconForm({ ...beaconForm, isActive: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="isActive" className="text-sm">เปิดใช้งาน</label>
            </div>
          </div>
          
          <ModalFooter>
            <Button variant="outline" onClick={() => setShowBeaconModal(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSaveBeacon} disabled={saving || !beaconForm.name}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {editingBeacon ? "บันทึก" : "เพิ่ม"}
            </Button>
          </ModalFooter>
        </Modal>
        
        {/* Promotion Modal */}
        <Modal
          isOpen={showPromotionModal}
          onClose={() => setShowPromotionModal(false)}
          title="เพิ่มโปรโมชั่น"
          size="lg"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">ชื่อโปรโมชั่น *</label>
              <Input
                value={promotionForm.title}
                onChange={(e) => setPromotionForm({ ...promotionForm, title: e.target.value })}
                placeholder="เช่น ส่วนลด 10% สำหรับลูกค้าใหม่"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">ข้อความ</label>
              <textarea
                value={promotionForm.message}
                onChange={(e) => setPromotionForm({ ...promotionForm, message: e.target.value })}
                placeholder="รายละเอียดโปรโมชั่น..."
                className="w-full px-3 py-2 border rounded-lg"
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Trigger Type</label>
                <select
                  value={promotionForm.triggerType}
                  onChange={(e) => setPromotionForm({ ...promotionForm, triggerType: e.target.value as TriggerType })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="enter">เมื่อเข้ามาในพื้นที่</option>
                  <option value="dwell">เมื่ออยู่นานพอ</option>
                  <option value="near">เมื่ออยู่ใกล้ (&lt; 1m)</option>
                  <option value="immediate">เมื่ออยู่ใกล้มาก (&lt; 0.5m)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">ระยะทาง Trigger (เมตร)</label>
                <Input
                  type="number"
                  step="0.1"
                  value={promotionForm.triggerDistance}
                  onChange={(e) => setPromotionForm({ ...promotionForm, triggerDistance: e.target.value })}
                />
              </div>
            </div>
            
            {promotionForm.triggerType === "dwell" && (
              <div>
                <label className="block text-sm font-medium mb-1">Dwell Time (วินาที)</label>
                <Input
                  type="number"
                  value={promotionForm.dwellTime}
                  onChange={(e) => setPromotionForm({ ...promotionForm, dwellTime: e.target.value })}
                  placeholder="30"
                />
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">ประเภทส่วนลด</label>
                <select
                  value={promotionForm.discountType}
                  onChange={(e) => setPromotionForm({ ...promotionForm, discountType: e.target.value as DiscountType | "" })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">ไม่มี</option>
                  <option value="percent">เปอร์เซ็นต์</option>
                  <option value="fixed">จำนวนเงิน</option>
                  <option value="freeItem">ของแถม</option>
                </select>
              </div>
              {promotionForm.discountType && promotionForm.discountType !== "freeItem" && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {promotionForm.discountType === "percent" ? "เปอร์เซ็นต์" : "จำนวน (บาท)"}
                  </label>
                  <Input
                    type="number"
                    value={promotionForm.discountValue}
                    onChange={(e) => setPromotionForm({ ...promotionForm, discountValue: e.target.value })}
                  />
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">วันที่เริ่ม</label>
                <Input
                  type="date"
                  value={promotionForm.startDate}
                  onChange={(e) => setPromotionForm({ ...promotionForm, startDate: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">วันที่สิ้นสุด</label>
                <Input
                  type="date"
                  value={promotionForm.endDate}
                  onChange={(e) => setPromotionForm({ ...promotionForm, endDate: e.target.value })}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">เวลาเริ่ม</label>
                <Input
                  type="time"
                  value={promotionForm.startTime}
                  onChange={(e) => setPromotionForm({ ...promotionForm, startTime: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">เวลาสิ้นสุด</label>
                <Input
                  type="time"
                  value={promotionForm.endTime}
                  onChange={(e) => setPromotionForm({ ...promotionForm, endTime: e.target.value })}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">จำกัดการส่งต่อลูกค้าต่อวัน</label>
              <Input
                type="number"
                value={promotionForm.maxTriggerPerDay}
                onChange={(e) => setPromotionForm({ ...promotionForm, maxTriggerPerDay: e.target.value })}
                min="1"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="promoActive"
                checked={promotionForm.isActive}
                onChange={(e) => setPromotionForm({ ...promotionForm, isActive: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="promoActive" className="text-sm">เปิดใช้งาน</label>
            </div>
          </div>
          
          <ModalFooter>
            <Button variant="outline" onClick={() => setShowPromotionModal(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSavePromotion} disabled={saving || !promotionForm.title}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              เพิ่มโปรโมชั่น
            </Button>
          </ModalFooter>
        </Modal>
        
        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false)
            setDeletingBeacon(null)
          }}
          title="ยืนยันการลบ"
        >
          <p className="text-gray-600">
            คุณต้องการลบ Beacon &quot;{deletingBeacon?.name}&quot; ใช่หรือไม่?
          </p>
          <p className="text-sm text-red-500 mt-2">
            การลบจะลบโปรโมชั่นและ events ที่เกี่ยวข้องทั้งหมดด้วย
          </p>
          
          <ModalFooter>
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              ยกเลิก
            </Button>
            <Button variant="destructive" onClick={handleDeleteBeacon} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              ลบ
            </Button>
          </ModalFooter>
        </Modal>
      </div>
    </RoleGuard>
  )
}
