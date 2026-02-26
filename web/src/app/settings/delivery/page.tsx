"use client"

import { useState } from "react"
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
  Truck,
  ArrowLeft,
  Check,
  Key,
  Store,
  Webhook,
  Volume2,
  Clock,
  Printer,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  Copy,
  UtensilsCrossed,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useDeliveryStore } from "@/store/delivery-store"
import { DeliveryPlatform, DELIVERY_PLATFORMS } from "@/types/delivery"

// Platform Card Component
const PlatformCard = ({ 
  platformId,
}: { 
  platformId: DeliveryPlatform
}) => {
  const { platforms, setPlatformEnabled, setPlatformConfig } = useDeliveryStore()
  const platform = platforms[platformId]
  const platformInfo = DELIVERY_PLATFORMS.find(p => p.id === platformId)!
  
  const [expanded, setExpanded] = useState(false)
  const [apiKey, setApiKey] = useState(platform.apiKey || '')
  const [merchantId, setMerchantId] = useState(platform.merchantId || '')
  const [storeId, setStoreId] = useState(platform.storeId || '')
  const [saved, setSaved] = useState(false)
  
  const bgColors: Record<DeliveryPlatform, string> = {
    lineman: 'bg-green-500',
    grab: 'bg-green-600',
    wongnai: 'bg-red-600',
    foodpanda: 'bg-pink-600',
    robinhood: 'bg-purple-700',
  }
  
  const handleSave = () => {
    setPlatformConfig(platformId, {
      apiKey,
      merchantId,
      storeId,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }
  
  const handleToggle = () => {
    setPlatformEnabled(platformId, !platform.enabled)
  }
  
  // Generate webhook URL (mock)
  const webhookUrl = `https://your-pos-domain.com/api/webhooks/${platformId}`
  
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }
  
  return (
    <div className={`bg-white rounded-xl shadow-sm border overflow-hidden transition-all ${
      platform.enabled ? 'border-green-300' : 'border-gray-200'
    }`}>
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 ${bgColors[platformId]} rounded-xl flex items-center justify-center text-white font-bold text-lg`}>
            {platformId === 'lineman' && 'LM'}
            {platformId === 'grab' && 'G'}
            {platformId === 'wongnai' && 'W'}
            {platformId === 'foodpanda' && 'FP'}
            {platformId === 'robinhood' && 'RH'}
          </div>
          <div>
            <h3 className="font-bold text-lg">{platformInfo.displayName}</h3>
            <p className="text-sm text-gray-500">
              {platform.enabled ? (
                <span className="text-green-600 flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" /> เปิดใช้งาน
                </span>
              ) : (
                <span className="text-gray-400">ปิดใช้งาน</span>
              )}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Toggle Switch */}
          <button
            onClick={handleToggle}
            className={`relative w-14 h-7 rounded-full transition-colors ${
              platform.enabled ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              platform.enabled ? 'translate-x-8' : 'translate-x-1'
            }`} />
          </button>
          
          {/* Expand Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'ย่อ' : 'ตั้งค่า'}
          </Button>
        </div>
      </div>
      
      {/* Expanded Settings */}
      {expanded && (
        <div className="border-t bg-gray-50 p-4 space-y-4">
          {/* API Configuration */}
          <div className="bg-white rounded-lg p-4 space-y-4">
            <h4 className="font-semibold flex items-center gap-2">
              <Key className="w-4 h-4" />
              การเชื่อมต่อ API
            </h4>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API Key
                </label>
                <Input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="กรอก API Key จาก Merchant Portal"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Merchant ID
                </label>
                <Input
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  placeholder="รหัสร้านค้าจากแพลตฟอร์ม"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Store ID (ถ้ามีหลายสาขา)
                </label>
                <Input
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  placeholder="รหัสสาขา (ไม่บังคับ)"
                />
              </div>
            </div>
          </div>
          
          {/* Webhook URL */}
          <div className="bg-white rounded-lg p-4 space-y-2">
            <h4 className="font-semibold flex items-center gap-2">
              <Webhook className="w-4 h-4" />
              Webhook URL
            </h4>
            <p className="text-sm text-gray-500">
              นำ URL นี้ไปตั้งค่าใน Merchant Portal ของ {platformInfo.displayName}
            </p>
            <div className="flex gap-2">
              <Input
                value={webhookUrl}
                readOnly
                className="bg-gray-50 font-mono text-sm"
              />
              <Button
                variant="outline"
                onClick={() => copyToClipboard(webhookUrl)}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Platform-specific options */}
          <div className="bg-white rounded-lg p-4 space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Settings className="w-4 h-4" />
              ตัวเลือกเพิ่มเติม
            </h4>
            
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <RefreshCw className="w-5 h-5 text-gray-400" />
                <div>
                  <div className="font-medium">รับออเดอร์อัตโนมัติ</div>
                  <div className="text-sm text-gray-500">รับออเดอร์ทันทีเมื่อเข้ามา</div>
                </div>
              </div>
              <button
                onClick={() => setPlatformConfig(platformId, { autoAccept: !platform.autoAccept })}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  platform.autoAccept ? 'bg-blue-500' : 'bg-gray-300'
                }`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  platform.autoAccept ? 'translate-x-7' : 'translate-x-1'
                }`} />
              </button>
            </div>
            
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <Printer className="w-5 h-5 text-gray-400" />
                <div>
                  <div className="font-medium">พิมพ์ใบสั่งอัตโนมัติ</div>
                  <div className="text-sm text-gray-500">พิมพ์ใบสั่งเมื่อรับออเดอร์</div>
                </div>
              </div>
              <button
                onClick={() => setPlatformConfig(platformId, { autoPrint: !platform.autoPrint })}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  platform.autoPrint ? 'bg-blue-500' : 'bg-gray-300'
                }`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  platform.autoPrint ? 'translate-x-7' : 'translate-x-1'
                }`} />
              </button>
            </div>
          </div>
          
          {/* Help Link */}
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5" />
              <div>
                <div className="font-medium text-blue-800">วิธีการเชื่อมต่อ {platformInfo.displayName}</div>
                <p className="text-sm text-blue-600 mt-1">
                  1. เข้าสู่ระบบ Merchant Portal ของ {platformInfo.displayName}<br />
                  2. ไปที่ตั้งค่า &gt; API Integration<br />
                  3. คัดลอก API Key และ Merchant ID มาใส่<br />
                  4. นำ Webhook URL ไปตั้งค่าใน Portal
                </p>
                <a 
                  href={`https://merchant.${platformId}.com`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline mt-2"
                >
                  ไปที่ Merchant Portal <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
          
          {/* Save Button */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setExpanded(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSave}>
              {saved ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  บันทึกแล้ว
                </>
              ) : (
                'บันทึกการตั้งค่า'
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function DeliverySettingsPage() {
  const [showMenu, setShowMenu] = useState(false)
  const { 
    soundEnabled, 
    autoAcceptAll, 
    defaultPrepTime,
    setSoundEnabled,
    setAutoAcceptAll,
    setDefaultPrepTime,
  } = useDeliveryStore()
  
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
            <p className="text-blue-200 text-sm">ตั้งค่าแพลตฟอร์ม Delivery</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
            <User className="h-4 w-4" />
          </div>
          <span className="text-sm">Admin</span>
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
              <Link href="/delivery" className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg">
                <Truck className="h-5 w-5" />
                Delivery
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
              <Link href="/settings" className="flex items-center gap-3 px-4 py-3 bg-blue-50 text-blue-600 rounded-lg font-medium">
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
          <div className="max-w-4xl mx-auto">
            {/* Back Link */}
            <Link 
              href="/delivery"
              className="inline-flex items-center gap-2 text-blue-600 hover:underline mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              กลับไปหน้า Delivery
            </Link>
            
            {/* Page Title */}
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
                <Truck className="w-8 h-8 text-blue-600" />
                ตั้งค่าแพลตฟอร์ม Delivery
              </h1>
              <p className="text-gray-500 mt-1">
                เชื่อมต่อร้านของคุณกับแพลตฟอร์มส่งอาหารชั้นนำ
              </p>
            </div>
            
            {/* Global Settings */}
            <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
              <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Settings className="w-5 h-5" />
                ตั้งค่าทั่วไป
              </h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b">
                  <div className="flex items-center gap-3">
                    <Volume2 className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="font-medium">เสียงแจ้งเตือน</div>
                      <div className="text-sm text-gray-500">เปิดเสียงเมื่อมีออเดอร์ใหม่</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      soundEnabled ? 'bg-blue-500' : 'bg-gray-300'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      soundEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
                
                <div className="flex items-center justify-between py-3 border-b">
                  <div className="flex items-center gap-3">
                    <RefreshCw className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="font-medium">รับออเดอร์อัตโนมัติ (ทุกแพลตฟอร์ม)</div>
                      <div className="text-sm text-gray-500">รับออเดอร์ทันทีโดยไม่ต้องกดยืนยัน</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setAutoAcceptAll(!autoAcceptAll)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      autoAcceptAll ? 'bg-blue-500' : 'bg-gray-300'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      autoAcceptAll ? 'translate-x-7' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
                
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="font-medium">เวลาเตรียมอาหารเริ่มต้น</div>
                      <div className="text-sm text-gray-500">เวลาที่แจ้งแพลตฟอร์มเมื่อรับออเดอร์</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={defaultPrepTime}
                      onChange={(e) => setDefaultPrepTime(parseInt(e.target.value) || 15)}
                      className="w-20 text-center"
                      min={5}
                      max={60}
                    />
                    <span className="text-gray-500">นาที</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Platform Cards */}
            <div className="space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <Store className="w-5 h-5" />
                แพลตฟอร์มที่รองรับ
              </h2>
              
              <PlatformCard platformId="lineman" />
              <PlatformCard platformId="grab" />
              <PlatformCard platformId="wongnai" />
              <PlatformCard platformId="foodpanda" />
              <PlatformCard platformId="robinhood" />
            </div>
            
            {/* Help Section */}
            <div className="mt-8 bg-linear-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
              <h3 className="font-bold text-lg mb-2">ต้องการความช่วยเหลือ?</h3>
              <p className="text-blue-100 mb-4">
                หากคุณยังไม่ได้เป็นพาร์ทเนอร์กับแพลตฟอร์มเหล่านี้ สามารถสมัครได้เลย
              </p>
              <div className="flex flex-wrap gap-2">
                <a 
                  href="https://partner.lineman.line.me/" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm transition-colors"
                >
                  สมัคร LINE MAN
                </a>
                <a 
                  href="https://www.grab.com/th/merchant/food/" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm transition-colors"
                >
                  สมัคร Grab Food
                </a>
                <a 
                  href="https://www.wongnai.com/merchant" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm transition-colors"
                >
                  สมัครวงใน
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
