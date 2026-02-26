"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useSettingsStore, THAI_BANKS, CARD_NETWORKS } from "@/store/settings-store"
import { useUserStore } from "@/store/user-store"
import { ROLE_INFO, UserRole } from "@/lib/roles"
import { useBTPrinter } from "@/hooks/useBTPrinter"
import { 
  Home, 
  ShoppingCart, 
  Package, 
  FileText, 
  Settings, 
  LogOut,
  UtensilsCrossed,
  Menu,
  Store,
  User,
  CreditCard,
  Printer,
  Bell,
  Shield,
  Database,
  Globe,
  Palette,
  ChevronRight,
  Check,
  Utensils,
  ShoppingBag,
  Scissors,
  Plus,
  Edit,
  Trash2,
  Download,
  Upload,
  Sun,
  Moon,
  Monitor,
  Save,
  AlertCircle,
  CheckCircle,
  X,
  Truck,
  Loader2,
  ImageIcon,
  Megaphone,
  Landmark,
  QrCode,
  Wifi,
  ExternalLink,
  Bluetooth,
  BluetoothConnected,
  BluetoothOff,
  BluetoothSearching,
  Users,
  Lock,
  Eye,
  EyeOff,
  Info,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal, ModalFooter } from "@/components/ui/modal"
import { RoleGuard } from "@/components/role-guard"

// Business types organized by category
const BUSINESS_TYPES = {
  restaurant: {
    name: "ร้านอาหาร/เครื่องดื่ม",
    icon: Utensils,
    types: [
      { id: "cafe", name: "ร้านกาแฟ/คาเฟ่", icon: "☕", description: "ร้านกาแฟ เครื่องดื่ม ของว่าง" },
      { id: "quick-service", name: "Quick Service", icon: "🍔", description: "ร้านอาหารจานด่วน" },
      { id: "full-service", name: "Full Service Restaurant", icon: "🍽️", description: "ร้านอาหารแบบนั่งทาน" },
      { id: "bbq", name: "ร้านปิ้งย่าง/ชาบู", icon: "🥩", description: "ปิ้งย่าง หมูกระทะ ชาบู" },
      { id: "buffet", name: "Buffet", icon: "🍱", description: "ร้านบุฟเฟ่ต์" },
      { id: "franchise", name: "Franchise", icon: "🏪", description: "ร้านอาหารแฟรนไชส์" },
      { id: "bakery", name: "ร้านเบเกอรี่", icon: "🥐", description: "เบเกอรี่ ขนมปัง เค้ก" },
      { id: "icecream", name: "ร้านไอศกรีม", icon: "🍦", description: "ไอศกรีม เครื่องดื่มเย็น" },
      { id: "fastfood", name: "ร้านฟาสฟู้ด", icon: "🍟", description: "อาหารจานด่วน ทานเร็ว" },
      { id: "japanese", name: "ร้านอาหารญี่ปุ่น", icon: "🍣", description: "อาหารญี่ปุ่น ซูชิ ราเม็ง" },
      { id: "thai", name: "ร้านอาหารไทย", icon: "🍜", description: "อาหารไทยทั่วไป" },
      { id: "noodle", name: "ร้านก๋วยเตี๋ยว", icon: "🍲", description: "ก๋วยเตี๋ยว เกาเหลา" },
      { id: "bar", name: "ผับ/บาร์", icon: "🍺", description: "บาร์ ผับ ไวน์บาร์" },
      { id: "dessert", name: "ร้านขนมหวาน", icon: "🍰", description: "ขนมหวาน เค้ก ทาร์ต" },
      { id: "bubble-tea", name: "ร้านชานม/บิงซู", icon: "🧋", description: "ชานมไข่มุก บิงซู" },
      { id: "food-court", name: "ศูนย์อาหาร", icon: "🏬", description: "ฟู้ดคอร์ท โรงอาหาร" },
    ]
  },
  retail: {
    name: "ค้าปลีก/ขายสินค้า",
    icon: ShoppingBag,
    types: [
      { id: "convenience", name: "ร้านสะดวกซื้อ", icon: "🏪", description: "ร้านสะดวกซื้อ มินิมาร์ท" },
      { id: "grocery", name: "ร้านขายของชำ", icon: "🛒", description: "ร้านโชห่วย ของชำ" },
      { id: "pet-shop", name: "ร้านสัตว์เลี้ยง", icon: "🐕", description: "อาหารสัตว์ อุปกรณ์สัตว์เลี้ยง" },
      { id: "plant-shop", name: "ร้านต้นไม้", icon: "🌿", description: "ต้นไม้ อุปกรณ์จัดสวน" },
      { id: "hardware", name: "ร้านวัสดุก่อสร้าง", icon: "🔧", description: "วัสดุก่อสร้าง เครื่องมือช่าง" },
      { id: "car-wash", name: "ร้านล้างรถ", icon: "🚗", description: "ล้างรถ เคลือบสี" },
      { id: "butcher", name: "ร้านขายเนื้อสัตว์", icon: "🥩", description: "เนื้อสด อาหารทะเล" },
      { id: "supplement", name: "ร้านอาหารเสริม", icon: "💊", description: "วิตามิน อาหารเสริม" },
      { id: "florist", name: "ร้านดอกไม้", icon: "💐", description: "ดอกไม้ ช่อดอกไม้" },
      { id: "clothing", name: "ร้านเสื้อผ้า", icon: "👕", description: "เสื้อผ้า แฟชั่น" },
      { id: "fruit", name: "ร้านขายผลไม้", icon: "🍎", description: "ผลไม้สด ผลไม้ตามฤดู" },
      { id: "wholesale", name: "ร้านค้าส่ง", icon: "📦", description: "ค้าส่ง ขายส่ง" },
      { id: "cosmetic", name: "ร้านเครื่องสำอาง", icon: "💄", description: "เครื่องสำอาง สกินแคร์" },
      { id: "pharmacy", name: "ร้านขายยา", icon: "💊", description: "ยา เวชภัณฑ์" },
      { id: "electronics", name: "ร้านอิเล็กทรอนิกส์", icon: "📱", description: "มือถือ อุปกรณ์ไอที" },
      { id: "stationery", name: "ร้านเครื่องเขียน", icon: "✏️", description: "เครื่องเขียน อุปกรณ์สำนักงาน" },
      { id: "jewelry", name: "ร้านเครื่องประดับ", icon: "💍", description: "เครื่องประดับ อัญมณี" },
      { id: "optical", name: "ร้านแว่นตา", icon: "👓", description: "แว่นตา คอนแทคเลนส์" },
    ]
  },
  service: {
    name: "บริการ",
    icon: Scissors,
    types: [
      { id: "hotel", name: "โรงแรม/รีสอร์ท", icon: "🏨", description: "โรงแรม รีสอร์ท ที่พัก" },
      { id: "hostel", name: "Hostel", icon: "🛏️", description: "โฮสเทล เกสต์เฮาส์" },
      { id: "dormitory", name: "หอพัก/อพาร์ทเม้นท์", icon: "🏢", description: "หอพัก อพาร์ทเม้นท์ ห้องเช่า" },
      { id: "hair-salon", name: "ร้านตัดผม", icon: "💇", description: "ร้านตัดผม ทำผม" },
      { id: "nail-salon", name: "ร้านทำเล็บ", icon: "💅", description: "ทำเล็บ เพ้นท์เล็บ" },
      { id: "beauty-salon", name: "ร้านเสริมสวย", icon: "💄", description: "เสริมสวย สปา" },
      { id: "massage", name: "สถานนวดแผนไทย", icon: "💆", description: "นวดไทย สปา" },
      { id: "tutoring", name: "สถาบันสอนพิเศษ", icon: "📚", description: "สอนพิเศษ ติวเตอร์" },
      { id: "car-inspection", name: "ศูนย์ตรวจสภาพรถยนต์", icon: "🚙", description: "ตรวจสภาพรถ ตรอ." },
      { id: "gym", name: "ฟิตเนส/ยิม", icon: "🏋️", description: "ฟิตเนส ออกกำลังกาย" },
      { id: "laundry", name: "ร้านซักรีด", icon: "👕", description: "ซักรีด ซักแห้ง" },
      { id: "clinic", name: "คลินิก", icon: "🏥", description: "คลินิกแพทย์ คลินิกความงาม" },
      { id: "dental", name: "คลินิกทันตกรรม", icon: "🦷", description: "ทันตกรรม ทำฟัน" },
      { id: "pet-grooming", name: "อาบน้ำตัดขนสัตว์", icon: "🐩", description: "อาบน้ำสัตว์ ตัดขน" },
      { id: "car-service", name: "อู่ซ่อมรถ", icon: "🔧", description: "ซ่อมรถ บำรุงรักษา" },
      { id: "printing", name: "ร้านปริ้นท์/ถ่ายเอกสาร", icon: "🖨️", description: "ปริ้นท์ ถ่ายเอกสาร" },
    ]
  }
}

// Settings sections
const SETTINGS_SECTIONS = [
  { id: "business", name: "ข้อมูลร้าน", icon: Store, description: "ตั้งค่าข้อมูลร้านและประเภทธุรกิจ", adminOnly: false },
  { id: "users", name: "จัดการผู้ใช้", icon: Users, description: "เพิ่ม แก้ไข สิทธิ์ผู้ใช้งาน", adminOnly: true },
  { id: "payment", name: "การชำระเงิน", icon: CreditCard, description: "ตั้งค่าช่องทางรับชำระเงิน", adminOnly: false },
  { id: "bank", name: "บัญชีธนาคาร", icon: Landmark, description: "ตั้งค่าบัญชีธนาคารสำหรับรับชำระเงิน", adminOnly: false },
  { id: "receipt", name: "ใบเสร็จ", icon: FileText, description: "ตั้งค่าแสดงข้อมูลบนใบเสร็จ", adminOnly: false },
  { id: "promotion", name: "โปรโมชั่น", icon: Megaphone, description: "จัดการโปรโมชั่นสำหรับลูกค้า", adminOnly: false },
  { id: "network", name: "เครือข่าย/QR Code", icon: Globe, description: "ตั้งค่า URL สำหรับลูกค้าสแกน QR", adminOnly: false },
  { id: "printer", name: "เครื่องพิมพ์", icon: Printer, description: "ตั้งค่าเครื่องพิมพ์ใบเสร็จ", adminOnly: false },
  { id: "notification", name: "การแจ้งเตือน", icon: Bell, description: "ตั้งค่าการแจ้งเตือน", adminOnly: false },
  { id: "beacon", name: "Beacon", icon: Wifi, description: "จัดการ Beacon ตรวจจับลูกค้า/พนักงาน", adminOnly: true, href: "/settings/beacons" },
  { id: "security", name: "ความปลอดภัย", icon: Shield, description: "รหัสผ่าน สิทธิ์การเข้าถึง", adminOnly: true },
  { id: "backup", name: "สำรองข้อมูล", icon: Database, description: "สำรองและกู้คืนข้อมูล", adminOnly: true },
  { id: "language", name: "ภาษา", icon: Globe, description: "เปลี่ยนภาษาการใช้งาน", adminOnly: false },
  { id: "theme", name: "ธีม", icon: Palette, description: "ปรับแต่งหน้าตา", adminOnly: false },
]

// User interface from database
interface UserData {
  id: string
  username: string
  name: string
  role: string
  isActive: boolean
  createdAt: string
}

// Toggle Switch Component
function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input 
        type="checkbox" 
        className="sr-only peer" 
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
    </label>
  )
}

function SettingsPageContent() {
  const btPrinter = useBTPrinter()
  const [showMenu, setShowMenu] = useState(false)
  const [activeSection, setActiveSection] = useState("business")
  const [showBusinessTypeModal, setShowBusinessTypeModal] = useState(false)
  const [businessCategory, setBusinessCategory] = useState<keyof typeof BUSINESS_TYPES>("restaurant")
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  
  // Get settings from store
  const {
    businessInfo,
    paymentSettings,
    printerSettings,
    notificationSettings,
    securitySettings,
    themeSettings,
    receiptSettings,
    promotionSettings,
    bankSettings,
    networkSettings,
    language,
    setBusinessInfo,
    setPaymentSettings,
    setPrinterSettings,
    setNotificationSettings,
    setSecuritySettings,
    setThemeSettings,
    setReceiptSettings,
    setPromotionSettings,
    setBankSettings,
    setNetworkSettings,
    setLanguage,
  } = useSettingsStore()

  // Local state for form inputs - initialized from store
  const [localBusinessInfo, setLocalBusinessInfo] = useState(businessInfo)
  const [localPaymentSettings, setLocalPaymentSettings] = useState(paymentSettings)
  const [localPrinterSettings, setLocalPrinterSettings] = useState(printerSettings)
  const [localNotificationSettings, setLocalNotificationSettings] = useState(notificationSettings)
  const [localSecuritySettings, setLocalSecuritySettings] = useState(securitySettings)
  const [localThemeSettings, setLocalThemeSettings] = useState(themeSettings)
  const [localReceiptSettings, setLocalReceiptSettings] = useState(receiptSettings)
  const [localPromotionSettings, setLocalPromotionSettings] = useState(promotionSettings)
  const [localBankSettings, setLocalBankSettings] = useState(bankSettings)
  const [localNetworkSettings, setLocalNetworkSettings] = useState(networkSettings)
  const [showBankModal, setShowBankModal] = useState(false)
  const [editingBank, setEditingBank] = useState<typeof bankSettings.accounts[0] | null>(null)
  const [bankForm, setBankForm] = useState({ bankCode: '', accountNumber: '', accountName: '', qrCodeImage: '' })
  const [isUploadingQR, setIsUploadingQR] = useState(false)
  const [localLanguage, setLocalLanguage] = useState(language)

  // Sync local state with store when store hydrates (for persistence)
  useEffect(() => {
    setLocalBusinessInfo(businessInfo)
  }, [businessInfo])

  useEffect(() => {
    setLocalPaymentSettings(paymentSettings)
  }, [paymentSettings])

  useEffect(() => {
    setLocalPrinterSettings(printerSettings)
  }, [printerSettings])

  useEffect(() => {
    setLocalNotificationSettings(notificationSettings)
  }, [notificationSettings])

  useEffect(() => {
    setLocalSecuritySettings(securitySettings)
  }, [securitySettings])

  useEffect(() => {
    setLocalLanguage(language)
  }, [language])

  useEffect(() => {
    setLocalThemeSettings(themeSettings)
  }, [themeSettings])

  useEffect(() => {
    setLocalReceiptSettings(receiptSettings)
  }, [receiptSettings])

  useEffect(() => {
    setLocalPromotionSettings(promotionSettings)
  }, [promotionSettings])

  useEffect(() => {
    setLocalBankSettings(bankSettings)
  }, [bankSettings])

  useEffect(() => {
    setLocalNetworkSettings(networkSettings)
  }, [networkSettings])

  // Users from database
  const [users, setUsers] = useState<UserData[]>([])
  const [usersLoading, setUsersLoading] = useState(true)
  const [showUserModal, setShowUserModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserData | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [userForm, setUserForm] = useState({ 
    username: "",
    name: "", 
    role: "cashier" as UserRole, 
    password: "",
    pin: "",
    isActive: true,
  })
  const [userError, setUserError] = useState("")
  
  // Get current user role
  const { roles: currentUserRoles } = useUserStore()
  const isAdmin = currentUserRoles.includes('admin')
  
  // Fetch users from database
  const fetchUsers = async () => {
    try {
      setUsersLoading(true)
      const res = await fetch('/api/users')
      if (res.ok) {
        const data = await res.json()
        setUsers(data)
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setUsersLoading(false)
    }
  }
  
  useEffect(() => {
    if (activeSection === 'users' && isAdmin) {
      fetchUsers()
    }
  }, [activeSection, isAdmin])

  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [passwordForm, setPasswordForm] = useState({ current: "", new: "", confirm: "" })
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)

  // Handle logo upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setSaveMessage({ type: 'error', text: 'กรุณาเลือกไฟล์รูปภาพเท่านั้น' })
      setTimeout(() => setSaveMessage(null), 3000)
      return
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setSaveMessage({ type: 'error', text: 'ขนาดไฟล์ต้องไม่เกิน 2MB' })
      setTimeout(() => setSaveMessage(null), 3000)
      return
    }

    setIsUploadingLogo(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('type', 'logo')

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        const data = await response.json()
        setLocalBusinessInfo(prev => ({ ...prev, logo: data.url }))
        setSaveMessage({ type: 'success', text: 'อัปโหลดโลโก้สำเร็จ!' })
      } else {
        setSaveMessage({ type: 'error', text: 'อัปโหลดล้มเหลว กรุณาลองใหม่' })
      }
    } catch (error) {
      console.error('Upload error:', error)
      setSaveMessage({ type: 'error', text: 'เกิดข้อผิดพลาดในการอัปโหลด' })
    } finally {
      setIsUploadingLogo(false)
      setTimeout(() => setSaveMessage(null), 3000)
    }
  }

  const handleRemoveLogo = () => {
    setLocalBusinessInfo(prev => ({ ...prev, logo: '' }))
  }

  // Helper function to save to API
  const saveToAPI = async (key: string, value: unknown, category: string) => {
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value, category })
      })
      return response.ok
    } catch (error) {
      console.error('Error saving to API:', error)
      return false
    }
  }

  const getSelectedBusinessTypeName = () => {
    for (const category of Object.values(BUSINESS_TYPES)) {
      const found = category.types.find(t => t.id === localBusinessInfo.businessType)
      if (found) return found.name
    }
    return "เลือกประเภทธุรกิจ"
  }

  const getSelectedBusinessTypeIcon = () => {
    for (const category of Object.values(BUSINESS_TYPES)) {
      const found = category.types.find(t => t.id === localBusinessInfo.businessType)
      if (found) return found.icon
    }
    return "🏪"
  }

  const handleSaveBusinessInfo = async () => {
    setIsSaving(true)
    setBusinessInfo(localBusinessInfo)
    const success = await saveToAPI('businessInfo', localBusinessInfo, 'business')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกข้อมูลร้านสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSavePaymentSettings = async () => {
    setIsSaving(true)
    setPaymentSettings(localPaymentSettings)
    const success = await saveToAPI('paymentSettings', localPaymentSettings, 'payment')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าชำระเงินสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSavePrinterSettings = async () => {
    setIsSaving(true)
    setPrinterSettings(localPrinterSettings)
    const success = await saveToAPI('printerSettings', localPrinterSettings, 'printer')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าเครื่องพิมพ์สำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSaveNotificationSettings = async () => {
    setIsSaving(true)
    setNotificationSettings(localNotificationSettings)
    const success = await saveToAPI('notificationSettings', localNotificationSettings, 'notification')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าแจ้งเตือนสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSaveSecuritySettings = async () => {
    setIsSaving(true)
    setSecuritySettings(localSecuritySettings)
    const success = await saveToAPI('securitySettings', localSecuritySettings, 'security')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าความปลอดภัยสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSaveThemeSettings = async () => {
    setIsSaving(true)
    setThemeSettings(localThemeSettings)
    const success = await saveToAPI('themeSettings', localThemeSettings, 'theme')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าธีมสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSaveReceiptSettings = async () => {
    setIsSaving(true)
    setReceiptSettings(localReceiptSettings)
    const success = await saveToAPI('receiptSettings', localReceiptSettings, 'receipt')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าใบเสร็จสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSavePromotionSettings = async () => {
    setIsSaving(true)
    setPromotionSettings(localPromotionSettings)
    const success = await saveToAPI('promotionSettings', localPromotionSettings, 'promotion')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าโปรโมชั่นสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSaveBankSettings = async () => {
    setIsSaving(true)
    setBankSettings(localBankSettings)
    const success = await saveToAPI('bankSettings', localBankSettings, 'bank')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าบัญชีธนาคารสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleSaveNetworkSettings = async () => {
    setIsSaving(true)
    setNetworkSettings(localNetworkSettings)
    const success = await saveToAPI('networkSettings', localNetworkSettings, 'network')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าเครือข่ายสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleAddBankAccount = () => {
    setEditingBank(null)
    setBankForm({ bankCode: THAI_BANKS[0].code, accountNumber: '', accountName: '', qrCodeImage: '' })
    setShowBankModal(true)
  }

  const handleEditBankAccount = (account: typeof bankSettings.accounts[0]) => {
    setEditingBank(account)
    setBankForm({ 
      bankCode: account.bankCode, 
      accountNumber: account.accountNumber, 
      accountName: account.accountName,
      qrCodeImage: account.qrCodeImage || ''
    })
    setShowBankModal(true)
  }

  // Handle QR Code image upload
  const handleQRCodeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('กรุณาเลือกไฟล์รูปภาพ')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('ขนาดไฟล์ต้องไม่เกิน 5MB')
      return
    }

    setIsUploadingQR(true)
    try {
      // Convert to base64
      const reader = new FileReader()
      reader.onloadend = () => {
        const base64 = reader.result as string
        setBankForm(prev => ({ ...prev, qrCodeImage: base64 }))
        setIsUploadingQR(false)
      }
      reader.onerror = () => {
        alert('เกิดข้อผิดพลาดในการอ่านไฟล์')
        setIsUploadingQR(false)
      }
      reader.readAsDataURL(file)
    } catch (error) {
      console.error('Error uploading QR code:', error)
      alert('เกิดข้อผิดพลาดในการอัปโหลด')
      setIsUploadingQR(false)
    }
  }

  const handleRemoveQRCode = () => {
    setBankForm(prev => ({ ...prev, qrCodeImage: '' }))
  }

  const handleSaveBankAccount = () => {
    if (editingBank) {
      setLocalBankSettings(prev => ({
        ...prev,
        accounts: prev.accounts.map(acc => 
          acc.id === editingBank.id 
            ? { 
                ...acc, 
                bankCode: bankForm.bankCode,
                bankName: THAI_BANKS.find(b => b.code === bankForm.bankCode)?.name || bankForm.bankCode,
                accountNumber: bankForm.accountNumber, 
                accountName: bankForm.accountName,
                qrCodeImage: bankForm.qrCodeImage || undefined
              }
            : acc
        )
      }))
    } else {
      const newAccount = {
        id: Date.now().toString(),
        bankCode: bankForm.bankCode,
        bankName: THAI_BANKS.find(b => b.code === bankForm.bankCode)?.name || bankForm.bankCode,
        accountNumber: bankForm.accountNumber,
        accountName: bankForm.accountName,
        qrCodeImage: bankForm.qrCodeImage || undefined,
        isActive: true,
        isDefault: localBankSettings.accounts.length === 0,
      }
      setLocalBankSettings(prev => ({ ...prev, accounts: [...prev.accounts, newAccount] }))
    }
    setShowBankModal(false)
  }

  const handleDeleteBankAccount = (id: string) => {
    setLocalBankSettings(prev => ({ 
      ...prev, 
      accounts: prev.accounts.filter(acc => acc.id !== id) 
    }))
  }

  const handleSetDefaultBank = (id: string) => {
    setLocalBankSettings(prev => ({
      ...prev,
      accounts: prev.accounts.map(acc => ({ ...acc, isDefault: acc.id === id }))
    }))
  }

  const handleToggleCard = (cardCode: string) => {
    setLocalBankSettings(prev => ({
      ...prev,
      acceptedCards: prev.acceptedCards.includes(cardCode)
        ? prev.acceptedCards.filter(c => c !== cardCode)
        : [...prev.acceptedCards, cardCode]
    }))
  }

  const handleSaveLanguage = async () => {
    setIsSaving(true)
    setLanguage(localLanguage)
    const success = await saveToAPI('language', localLanguage, 'general')
    setIsSaving(false)
    setSaveMessage({ type: success ? "success" : "error", text: success ? "บันทึกการตั้งค่าภาษาสำเร็จ!" : "เกิดข้อผิดพลาด" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleAddUser = () => {
    setEditingUser(null)
    setUserForm({ username: "", name: "", role: "cashier", password: "", pin: "", isActive: true })
    setUserError("")
    setShowUserModal(true)
  }

  const handleEditUser = (user: UserData) => {
    setEditingUser(user)
    setUserForm({ 
      username: user.username, 
      name: user.name, 
      role: user.role as UserRole, 
      password: "", 
      pin: "",
      isActive: user.isActive 
    })
    setUserError("")
    setShowUserModal(true)
  }

  const handleSaveUser = async () => {
    if (!userForm.username.trim() || !userForm.name.trim()) {
      setUserError("กรุณากรอกข้อมูลให้ครบ")
      return
    }
    
    if (!editingUser && !userForm.password.trim()) {
      setUserError("กรุณากรอกรหัสผ่าน")
      return
    }
    
    setIsSaving(true)
    setUserError("")
    
    try {
      const body: Record<string, unknown> = {
        username: userForm.username,
        name: userForm.name,
        role: userForm.role,
        isActive: userForm.isActive,
      }
      
      if (userForm.password) {
        body.password = userForm.password
      }
      if (userForm.pin) {
        body.pin = userForm.pin
      }
      
      const res = await fetch(
        editingUser ? `/api/users/${editingUser.id}` : '/api/users',
        {
          method: editingUser ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      )
      
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'เกิดข้อผิดพลาด')
      }
      
      await fetchUsers()
      setShowUserModal(false)
      setSaveMessage({ type: "success", text: editingUser ? "แก้ไขผู้ใช้สำเร็จ!" : "เพิ่มผู้ใช้สำเร็จ!" })
    } catch (error) {
      setUserError(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด')
    } finally {
      setIsSaving(false)
      setTimeout(() => setSaveMessage(null), 3000)
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('ต้องการลบผู้ใช้นี้ใช่หรือไม่?')) return
    
    try {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' })
      if (res.ok) {
        await fetchUsers()
        setSaveMessage({ type: "success", text: "ลบผู้ใช้สำเร็จ!" })
      }
    } catch (error) {
      console.error('Error deleting user:', error)
    }
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleChangePassword = () => {
    if (passwordForm.new !== passwordForm.confirm) {
      setSaveMessage({ type: "error", text: "รหัสผ่านใหม่ไม่ตรงกัน!" })
      setTimeout(() => setSaveMessage(null), 3000)
      return
    }
    setShowPasswordModal(false)
    setPasswordForm({ current: "", new: "", confirm: "" })
    setSaveMessage({ type: "success", text: "เปลี่ยนรหัสผ่านสำเร็จ!" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  const handleBackup = () => {
    const data = {
      businessInfo,
      users,
      paymentSettings,
      printerSettings,
      notificationSettings,
      securitySettings,
      themeSettings,
      language,
      exportDate: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `rada-pos-backup-${new Date().toISOString().split("T")[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    setSaveMessage({ type: "success", text: "สำรองข้อมูลสำเร็จ!" })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Save Message Toast */}
      {saveMessage && (
        <div className={`fixed top-20 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-2 px-6 py-4 rounded-xl shadow-2xl animate-bounce ${
          saveMessage.type === "success" ? "bg-green-500 text-white" : "bg-red-500 text-white"
        }`}>
          {saveMessage.type === "success" ? <CheckCircle className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
          <span className="font-medium text-lg">{saveMessage.text}</span>
          <button onClick={() => setSaveMessage(null)} className="ml-4 hover:bg-white/20 p-1 rounded">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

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
        <div className="flex-1 flex overflow-hidden">
          {/* Settings Sidebar */}
          <div className="w-64 bg-white border-r p-4 overflow-auto">
            <h2 className="text-lg font-bold text-gray-800 mb-4">ตั้งค่า</h2>
            <nav className="space-y-1">
              {SETTINGS_SECTIONS.map((section) => {
                if ('href' in section && section.href) {
                  return (
                    <Link
                      key={section.id}
                      href={section.href}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
                    >
                      <section.icon className="h-5 w-5" />
                      <span className="font-medium">{section.name}</span>
                      <ExternalLink className="h-3 w-3 ml-auto opacity-50" />
                    </Link>
                  )
                }
                return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === section.id
                      ? "bg-blue-50 text-blue-600"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <section.icon className="h-5 w-5" />
                  <span className="font-medium">{section.name}</span>
                </button>
                )
              })}
            </nav>
          </div>

          {/* Settings Content */}
          <div className="flex-1 overflow-auto p-6">
            {/* Business Settings */}
            {activeSection === "business" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">ข้อมูลร้าน</h3>
                <p className="text-gray-500 mb-6">ตั้งค่าข้อมูลพื้นฐานของร้านค้า</p>

                {/* Business Type Selection */}
                <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">ประเภทธุรกิจ</label>
                  <button
                    onClick={() => setShowBusinessTypeModal(true)}
                    className="w-full flex items-center justify-between px-4 py-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-3xl">{getSelectedBusinessTypeIcon()}</span>
                      <div className="text-left">
                        <p className="font-medium text-gray-800">{getSelectedBusinessTypeName()}</p>
                        <p className="text-sm text-gray-500">คลิกเพื่อเปลี่ยนประเภทธุรกิจ</p>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400" />
                  </button>
                </div>

                {/* Business Info Form */}
                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  {/* Logo Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">โลโก้ร้าน</label>
                    <div className="flex items-center gap-4">
                      {localBusinessInfo.logo ? (
                        <div className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={localBusinessInfo.logo}
                            alt="โลโก้ร้าน"
                            className="w-24 h-24 object-contain border rounded-lg bg-gray-50"
                          />
                          <button
                            onClick={handleRemoveLogo}
                            className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                          <ImageIcon className="h-8 w-8 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                            disabled={isUploadingLogo}
                          />
                          <div className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-gray-50 transition-colors w-fit">
                            {isUploadingLogo ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span className="text-sm">กำลังอัปโหลด...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="h-4 w-4" />
                                <span className="text-sm">เลือกรูปภาพ</span>
                              </>
                            )}
                          </div>
                        </label>
                        <p className="text-xs text-gray-500 mt-1">รองรับ JPG, PNG, GIF ขนาดไม่เกิน 2MB</p>
                        <p className="text-xs text-gray-500">โลโก้จะแสดงบนใบเสร็จ</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อร้าน</label>
                    <Input
                      value={localBusinessInfo.name}
                      onChange={(e) => setLocalBusinessInfo(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="กรอกชื่อร้าน"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">สาขา</label>
                    <Input
                      value={localBusinessInfo.branch}
                      onChange={(e) => setLocalBusinessInfo(prev => ({ ...prev, branch: e.target.value }))}
                      placeholder="กรอกชื่อสาขา"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">เบอร์โทรศัพท์</label>
                    <Input
                      value={localBusinessInfo.phone}
                      onChange={(e) => setLocalBusinessInfo(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="กรอกเบอร์โทรศัพท์"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ที่อยู่</label>
                    <textarea
                      value={localBusinessInfo.address}
                      onChange={(e) => setLocalBusinessInfo(prev => ({ ...prev, address: e.target.value }))}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      rows={3}
                      placeholder="กรอกที่อยู่"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">เลขประจำตัวผู้เสียภาษี</label>
                    <Input
                      value={localBusinessInfo.taxId}
                      onChange={(e) => setLocalBusinessInfo(prev => ({ ...prev, taxId: e.target.value }))}
                      placeholder="กรอกเลข 13 หลัก"
                    />
                  </div>

                  <div className="pt-4">
                    <Button className="w-full" onClick={handleSaveBusinessInfo}>
                      <Save className="h-4 w-4 mr-2" />
                      บันทึกข้อมูล
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* User Management */}
            {activeSection === "users" && (
              <div className="max-w-4xl">
                {/* Access Denied for non-admin */}
                {!isAdmin ? (
                  <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Lock className="h-8 w-8 text-red-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">ไม่มีสิทธิ์เข้าถึง</h3>
                    <p className="text-gray-500">เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถจัดการผู้ใช้ได้</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">จัดการผู้ใช้</h3>
                        <p className="text-gray-500">เพิ่ม แก้ไข และกำหนดสิทธิ์ผู้ใช้งาน</p>
                      </div>
                      <Button onClick={handleAddUser}>
                        <Plus className="h-4 w-4 mr-2" />
                        เพิ่มผู้ใช้
                      </Button>
                    </div>

                    {/* Role Permissions Info */}
                    <div className="bg-linear-to-r from-blue-50 to-purple-50 rounded-xl p-6 mb-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Info className="h-5 w-5 text-blue-600" />
                        <h4 className="font-semibold text-gray-800">สิทธิ์ของแต่ละบทบาท</h4>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Admin */}
                        <div className="bg-white rounded-lg p-4 border-2 border-red-200">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
                              <Shield className="h-4 w-4 text-red-600" />
                            </div>
                            <span className="font-semibold text-red-700">Admin</span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{ROLE_INFO.admin.description}</p>
                          <ul className="text-xs text-gray-500 space-y-1">
                            <li>✓ เข้าถึงทุกฟังก์ชัน</li>
                            <li>✓ จัดการผู้ใช้</li>
                            <li>✓ ตั้งค่าระบบ</li>
                            <li>✓ ดูรายงานการเงิน</li>
                          </ul>
                        </div>
                        
                        {/* Manager */}
                        <div className="bg-white rounded-lg p-4 border-2 border-purple-200">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="h-8 w-8 bg-purple-100 rounded-full flex items-center justify-center">
                              <User className="h-4 w-4 text-purple-600" />
                            </div>
                            <span className="font-semibold text-purple-700">Manager</span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{ROLE_INFO.manager.description}</p>
                          <ul className="text-xs text-gray-500 space-y-1">
                            <li>✓ หน้าขาย/จัดการโต๊ะ</li>
                            <li>✓ จัดการสินค้า</li>
                            <li>✓ ดูรายงาน</li>
                            <li>✗ จัดการผู้ใช้</li>
                          </ul>
                        </div>
                        
                        {/* Cashier */}
                        <div className="bg-white rounded-lg p-4 border-2 border-blue-200">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <User className="h-4 w-4 text-blue-600" />
                            </div>
                            <span className="font-semibold text-blue-700">Cashier</span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{ROLE_INFO.cashier.description}</p>
                          <ul className="text-xs text-gray-500 space-y-1">
                            <li>✓ หน้าขาย/จัดการโต๊ะ</li>
                            <li>✓ ดูสินค้า</li>
                            <li>✗ จัดการสินค้า</li>
                            <li>✗ ดูรายงาน</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Users List */}
                    {usersLoading ? (
                      <div className="flex items-center justify-center h-32">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                      </div>
                    ) : (
                      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-gray-50 border-b">
                            <tr>
                              <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">ชื่อผู้ใช้</th>
                              <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">ชื่อ-นามสกุล</th>
                              <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">บทบาท</th>
                              <th className="text-center px-4 py-3 text-sm font-medium text-gray-600">สถานะ</th>
                              <th className="text-center px-4 py-3 text-sm font-medium text-gray-600">จัดการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {users.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                                  ยังไม่มีผู้ใช้ในระบบ
                                </td>
                              </tr>
                            ) : (
                              users.map((user) => (
                                <tr key={user.id} className="hover:bg-gray-50">
                                  <td className="px-4 py-3 text-gray-600">@{user.username}</td>
                                  <td className="px-4 py-3 font-medium text-gray-800">{user.name}</td>
                                  <td className="px-4 py-3">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                      user.role === "admin" 
                                        ? "bg-red-100 text-red-700" 
                                        : user.role === "manager"
                                        ? "bg-purple-100 text-purple-700"
                                        : "bg-blue-100 text-blue-700"
                                    }`}>
                                      {ROLE_INFO[user.role as UserRole]?.label || user.role}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                      user.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                                    }`}>
                                      {user.isActive ? "ใช้งาน" : "ปิดใช้งาน"}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="flex items-center justify-center gap-2">
                                      <button
                                        onClick={() => handleEditUser(user)}
                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                                        title="แก้ไข"
                                      >
                                        <Edit className="h-4 w-4" />
                                      </button>
                                      {user.role !== "admin" && (
                                        <button
                                          onClick={() => handleDeleteUser(user.id)}
                                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                          title="ลบ"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Payment Settings */}
            {activeSection === "payment" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">การชำระเงิน</h3>
                <p className="text-gray-500 mb-6">ตั้งค่าช่องทางรับชำระเงิน</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">💵</span>
                      <div>
                        <p className="font-medium">เงินสด</p>
                        <p className="text-sm text-gray-500">รับชำระด้วยเงินสด</p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={localPaymentSettings.cash}
                      onChange={(checked) => setLocalPaymentSettings(prev => ({ ...prev, cash: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">💳</span>
                      <div>
                        <p className="font-medium">บัตรเครดิต/เดบิต</p>
                        <p className="text-sm text-gray-500">รับชำระด้วยบัตร</p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={localPaymentSettings.card}
                      onChange={(checked) => setLocalPaymentSettings(prev => ({ ...prev, card: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">📱</span>
                      <div>
                        <p className="font-medium">QR Code พร้อมเพย์</p>
                        <p className="text-sm text-gray-500">รับชำระผ่าน QR</p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={localPaymentSettings.promptpay}
                      onChange={(checked) => setLocalPaymentSettings(prev => ({ ...prev, promptpay: checked }))}
                    />
                  </div>

                  {localPaymentSettings.promptpay && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <label className="block text-sm font-medium text-gray-700 mb-2">หมายเลข PromptPay</label>
                      <Input
                        value={localPaymentSettings.promptpayId}
                        onChange={(e) => setLocalPaymentSettings(prev => ({ ...prev, promptpayId: e.target.value }))}
                        placeholder="กรอกเบอร์โทรหรือเลขบัตรประชาชน"
                      />
                    </div>
                  )}

                  <div className="pt-4">
                    <Button className="w-full" onClick={handleSavePaymentSettings}>
                      <Save className="h-4 w-4 mr-2" />
                      บันทึกการตั้งค่า
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Bank Settings */}
            {activeSection === "bank" && (
              <div className="max-w-3xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">บัญชีธนาคาร</h3>
                <p className="text-gray-500 mb-6">ตั้งค่าบัญชีธนาคารสำหรับรับชำระเงิน</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-6">
                  {/* Enable Bank Transfer */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">เปิดใช้งานโอนเงินผ่านธนาคาร</p>
                      <p className="text-sm text-gray-500">รับชำระเงินผ่านการโอนเงินธนาคาร</p>
                    </div>
                    <ToggleSwitch
                      checked={localBankSettings.enabled}
                      onChange={(checked) => setLocalBankSettings(prev => ({ ...prev, enabled: checked }))}
                    />
                  </div>

                  {/* Show on Receipt */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">แสดงบัญชีธนาคารบนใบเสร็จ</p>
                      <p className="text-sm text-gray-500">แสดงข้อมูลบัญชีธนาคารสำหรับลูกค้าโอนเงิน</p>
                    </div>
                    <ToggleSwitch
                      checked={localBankSettings.showOnReceipt}
                      onChange={(checked) => setLocalBankSettings(prev => ({ ...prev, showOnReceipt: checked }))}
                    />
                  </div>

                  {/* Accepted Card Networks */}
                  <div className="p-4 border rounded-lg">
                    <p className="font-medium mb-3">บัตรที่รับชำระ</p>
                    <div className="flex flex-wrap gap-3">
                      {CARD_NETWORKS.map((card) => (
                        <button
                          key={card.code}
                          onClick={() => handleToggleCard(card.code)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-all ${
                            localBankSettings.acceptedCards.includes(card.code)
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: card.color }}
                          />
                          <span className="font-medium">{card.name}</span>
                          {localBankSettings.acceptedCards.includes(card.code) && (
                            <Check className="h-4 w-4 text-blue-600" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bank Accounts List */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <p className="font-medium">บัญชีธนาคาร</p>
                      <Button onClick={handleAddBankAccount} size="sm">
                        <Plus className="h-4 w-4 mr-1" />
                        เพิ่มบัญชี
                      </Button>
                    </div>

                    {localBankSettings.accounts.length === 0 ? (
                      <div className="text-center py-8 bg-gray-50 rounded-lg">
                        <Landmark className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                        <p className="text-gray-500">ยังไม่มีบัญชีธนาคาร</p>
                        <p className="text-sm text-gray-400">กดปุ่ม &quot;เพิ่มบัญชี&quot; เพื่อเพิ่มบัญชีธนาคาร</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {localBankSettings.accounts.map((account) => {
                          const bank = THAI_BANKS.find(b => b.code === account.bankCode)
                          return (
                            <div 
                              key={account.id} 
                              className={`p-4 border rounded-lg ${account.isDefault ? 'border-blue-500 bg-blue-50' : ''}`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div 
                                    className="w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-bold"
                                    style={{ backgroundColor: bank?.color || '#666' }}
                                  >
                                    {account.bankCode.substring(0, 2)}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <p className="font-medium">{bank?.name || account.bankName}</p>
                                      {account.qrCodeImage && (
                                        <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                                          <QrCode className="h-3 w-3" />
                                          QR
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-sm text-gray-500">{account.accountNumber}</p>
                                    <p className="text-sm text-gray-500">{account.accountName}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {account.isDefault ? (
                                    <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded-full">บัญชีหลัก</span>
                                  ) : (
                                    <button
                                      onClick={() => handleSetDefaultBank(account.id)}
                                      className="text-xs text-blue-600 hover:underline"
                                    >
                                      ตั้งเป็นหลัก
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleEditBankAccount(account)}
                                    className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteBankAccount(account.id)}
                                    className="p-2 text-red-600 hover:bg-red-100 rounded-lg"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t">
                    <Button className="w-full" onClick={handleSaveBankSettings} disabled={isSaving}>
                      {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                      บันทึกการตั้งค่า
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Receipt Settings */}
            {activeSection === "receipt" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">ตั้งค่าใบเสร็จ</h3>
                <p className="text-gray-500 mb-6">กำหนดข้อมูลที่จะแสดงบนใบเสร็จ</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  {/* Show VAT Toggle */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">แสดง VAT บนใบเสร็จ</p>
                      <p className="text-sm text-gray-500">แสดงยอด VAT 7% แยกต่างหากบนใบเสร็จ</p>
                    </div>
                    <ToggleSwitch
                      checked={localReceiptSettings.showVat}
                      onChange={(checked) => setLocalReceiptSettings(prev => ({ ...prev, showVat: checked }))}
                    />
                  </div>

                  {localReceiptSettings.showVat && (
                    <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">อัตรา VAT (%)</label>
                        <select
                          value={localReceiptSettings.vatRate}
                          onChange={(e) => setLocalReceiptSettings(prev => ({ ...prev, vatRate: parseInt(e.target.value) }))}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value={0}>0% (ไม่มี VAT)</option>
                          <option value={7}>7%</option>
                          <option value={10}>10%</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ราคาสินค้า</label>
                        <div className="grid grid-cols-1 gap-2">
                          <label className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-all ${
                            localReceiptSettings.vatMode === 'inclusive' ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                          }`}>
                            <input
                              type="radio"
                              name="vatMode"
                              value="inclusive"
                              checked={localReceiptSettings.vatMode === 'inclusive'}
                              onChange={() => setLocalReceiptSettings(prev => ({ ...prev, vatMode: 'inclusive' }))}
                              className="w-4 h-4 text-blue-600"
                            />
                            <div>
                              <p className="font-medium">ราคารวม VAT แล้ว</p>
                              <p className="text-xs text-gray-500">
                                เช่น น้ำ 20 บาท → แสดงราคาสินค้า 18.69 บาท + VAT 1.31 บาท = รวม 20 บาท
                              </p>
                            </div>
                          </label>
                          
                          <label className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-all ${
                            localReceiptSettings.vatMode === 'exclusive' ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                          }`}>
                            <input
                              type="radio"
                              name="vatMode"
                              value="exclusive"
                              checked={localReceiptSettings.vatMode === 'exclusive'}
                              onChange={() => setLocalReceiptSettings(prev => ({ ...prev, vatMode: 'exclusive' }))}
                              className="w-4 h-4 text-blue-600"
                            />
                            <div>
                              <p className="font-medium">ราคาไม่รวม VAT (บวกเพิ่ม)</p>
                              <p className="text-xs text-gray-500">
                                เช่น น้ำ 20 บาท → แสดงราคาสินค้า 20 บาท + VAT 1.40 บาท = รวม 21.40 บาท
                              </p>
                            </div>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Show Logo Toggle */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">แสดงโลโก้บนใบเสร็จ</p>
                      <p className="text-sm text-gray-500">แสดงโลโก้ร้านที่ส่วนหัวใบเสร็จ</p>
                    </div>
                    <ToggleSwitch
                      checked={localReceiptSettings.showLogo}
                      onChange={(checked) => setLocalReceiptSettings(prev => ({ ...prev, showLogo: checked }))}
                    />
                  </div>

                  {/* Footer Text */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ข้อความท้ายใบเสร็จ (ไทย)</label>
                    <Input
                      value={localReceiptSettings.footerText}
                      onChange={(e) => setLocalReceiptSettings(prev => ({ ...prev, footerText: e.target.value }))}
                      placeholder="ขอบคุณที่ใช้บริการ"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ข้อความท้ายใบเสร็จ (English)</label>
                    <Input
                      value={localReceiptSettings.thankYouText}
                      onChange={(e) => setLocalReceiptSettings(prev => ({ ...prev, thankYouText: e.target.value }))}
                      placeholder="Thank you for your purchase"
                    />
                  </div>

                  {/* Preview */}
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm font-medium text-blue-800 mb-2">ตัวอย่างใบเสร็จ:</p>
                    <div className="bg-white rounded p-3 text-xs font-mono space-y-1">
                      {localReceiptSettings.showLogo && localBusinessInfo.logo && (
                        <p className="text-center text-gray-500">[โลโก้ร้าน]</p>
                      )}
                      <p className="text-center font-bold">{localBusinessInfo.name}</p>
                      <p className="text-center text-gray-500">{localBusinessInfo.branch}</p>
                      <div className="border-t border-dashed my-2" />
                      <p>สินค้า x1 ................... ฿100.00</p>
                      <div className="border-t border-dashed my-2" />
                      <p>รวมสินค้า ................... ฿100.00</p>
                      {localReceiptSettings.showVat && localReceiptSettings.vatRate > 0 && (
                        <p>VAT {localReceiptSettings.vatRate}% ................... ฿{(100 * localReceiptSettings.vatRate / 100).toFixed(2)}</p>
                      )}
                      <p className="font-bold">รวมทั้งสิ้น ................... ฿{localReceiptSettings.showVat && localReceiptSettings.vatRate > 0 ? (100 + 100 * localReceiptSettings.vatRate / 100).toFixed(2) : '100.00'}</p>
                      <div className="border-t border-dashed my-2" />
                      <p className="text-center">{localReceiptSettings.footerText}</p>
                      <p className="text-center">{localReceiptSettings.thankYouText}</p>
                    </div>
                  </div>

                  <div className="pt-4">
                    <Button className="w-full" onClick={handleSaveReceiptSettings}>
                      <Save className="h-4 w-4 mr-2" />
                      บันทึกการตั้งค่า
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Promotion Settings */}
            {activeSection === "promotion" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">โปรโมชั่น</h3>
                <p className="text-gray-500 mb-6">จัดการโปรโมชั่นที่จะแสดงให้ลูกค้าเห็นก่อนสั่งอาหาร</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  {/* Enable Promotion */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">เปิดใช้งานโปรโมชั่น</p>
                      <p className="text-sm text-gray-500">แสดงโปรโมชั่นให้ลูกค้าเห็น</p>
                    </div>
                    <ToggleSwitch
                      checked={localPromotionSettings.enabled}
                      onChange={(checked) => setLocalPromotionSettings(prev => ({ ...prev, enabled: checked }))}
                    />
                  </div>

                  {localPromotionSettings.enabled && (
                    <>
                      {/* Show on Order Page */}
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">แสดงในหน้าสั่งอาหาร</p>
                          <p className="text-sm text-gray-500">แสดง Banner โปรโมชั่นก่อนลูกค้าสั่งอาหาร</p>
                        </div>
                        <ToggleSwitch
                          checked={localPromotionSettings.showOnOrderPage}
                          onChange={(checked) => setLocalPromotionSettings(prev => ({ ...prev, showOnOrderPage: checked }))}
                        />
                      </div>

                      {/* Auto Slide */}
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">เลื่อนอัตโนมัติ</p>
                          <p className="text-sm text-gray-500">สไลด์โปรโมชั่นอัตโนมัติ</p>
                        </div>
                        <ToggleSwitch
                          checked={localPromotionSettings.autoSlide}
                          onChange={(checked) => setLocalPromotionSettings(prev => ({ ...prev, autoSlide: checked }))}
                        />
                      </div>

                      {localPromotionSettings.autoSlide && (
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <label className="block text-sm font-medium text-gray-700 mb-2">ความเร็วสไลด์ (วินาที)</label>
                          <select
                            value={localPromotionSettings.slideInterval}
                            onChange={(e) => setLocalPromotionSettings(prev => ({ ...prev, slideInterval: parseInt(e.target.value) }))}
                            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value={3}>3 วินาที</option>
                            <option value={5}>5 วินาที</option>
                            <option value={7}>7 วินาที</option>
                            <option value={10}>10 วินาที</option>
                          </select>
                        </div>
                      )}

                      {/* Promotions List */}
                      <div className="border-t pt-4">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-medium">รายการโปรโมชั่น</h4>
                          <Button
                            size="sm"
                            onClick={() => {
                              const newPromo = {
                                id: `promo-${Date.now()}`,
                                title: "โปรโมชั่นใหม่",
                                description: "รายละเอียดโปรโมชั่น",
                                imageUrl: "",
                                isActive: true,
                              }
                              setLocalPromotionSettings(prev => ({
                                ...prev,
                                promotions: [...prev.promotions, newPromo]
                              }))
                            }}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            เพิ่มโปรโมชั่น
                          </Button>
                        </div>

                        {localPromotionSettings.promotions.length === 0 ? (
                          <div className="text-center py-8 text-gray-500">
                            <Megaphone className="h-12 w-12 mx-auto mb-2 opacity-50" />
                            <p>ยังไม่มีโปรโมชั่น</p>
                            <p className="text-sm">คลิกปุ่ม &quot;เพิ่มโปรโมชั่น&quot; เพื่อเริ่มต้น</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {localPromotionSettings.promotions.map((promo, index) => (
                              <div key={promo.id} className="border rounded-lg p-4">
                                <div className="flex items-start gap-4">
                                  {/* Image upload */}
                                  <div className="shrink-0">
                                    {promo.imageUrl ? (
                                      <div className="relative w-24 h-16">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={promo.imageUrl}
                                          alt={promo.title}
                                          className="w-full h-full object-cover rounded"
                                        />
                                        <button
                                          onClick={() => {
                                            const updated = [...localPromotionSettings.promotions]
                                            updated[index] = { ...promo, imageUrl: "" }
                                            setLocalPromotionSettings(prev => ({ ...prev, promotions: updated }))
                                          }}
                                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </div>
                                    ) : (
                                      <label className="w-24 h-16 border-2 border-dashed rounded flex items-center justify-center cursor-pointer hover:bg-gray-50">
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={async (e) => {
                                            const file = e.target.files?.[0]
                                            if (!file) return
                                            
                                            const formData = new FormData()
                                            formData.append('file', file)
                                            formData.append('type', 'promotion')
                                            
                                            try {
                                              const res = await fetch('/api/upload', {
                                                method: 'POST',
                                                body: formData,
                                              })
                                              if (res.ok) {
                                                const data = await res.json()
                                                const updated = [...localPromotionSettings.promotions]
                                                updated[index] = { ...promo, imageUrl: data.url }
                                                setLocalPromotionSettings(prev => ({ ...prev, promotions: updated }))
                                              }
                                            } catch (error) {
                                              console.error('Upload error:', error)
                                            }
                                          }}
                                        />
                                        <ImageIcon className="h-6 w-6 text-gray-400" />
                                      </label>
                                    )}
                                  </div>

                                  {/* Content */}
                                  <div className="flex-1 space-y-2">
                                    <Input
                                      value={promo.title}
                                      onChange={(e) => {
                                        const updated = [...localPromotionSettings.promotions]
                                        updated[index] = { ...promo, title: e.target.value }
                                        setLocalPromotionSettings(prev => ({ ...prev, promotions: updated }))
                                      }}
                                      placeholder="ชื่อโปรโมชั่น"
                                      className="font-medium"
                                    />
                                    <Input
                                      value={promo.description}
                                      onChange={(e) => {
                                        const updated = [...localPromotionSettings.promotions]
                                        updated[index] = { ...promo, description: e.target.value }
                                        setLocalPromotionSettings(prev => ({ ...prev, promotions: updated }))
                                      }}
                                      placeholder="รายละเอียดโปรโมชั่น"
                                    />
                                  </div>

                                  {/* Actions */}
                                  <div className="flex items-center gap-2">
                                    <ToggleSwitch
                                      checked={promo.isActive}
                                      onChange={(checked) => {
                                        const updated = [...localPromotionSettings.promotions]
                                        updated[index] = { ...promo, isActive: checked }
                                        setLocalPromotionSettings(prev => ({ ...prev, promotions: updated }))
                                      }}
                                    />
                                    <button
                                      onClick={() => {
                                        const updated = localPromotionSettings.promotions.filter(p => p.id !== promo.id)
                                        setLocalPromotionSettings(prev => ({ ...prev, promotions: updated }))
                                      }}
                                      className="p-2 text-red-500 hover:bg-red-50 rounded"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <div className="pt-4">
                    <Button className="w-full" onClick={handleSavePromotionSettings}>
                      <Save className="h-4 w-4 mr-2" />
                      บันทึกการตั้งค่า
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Network Settings */}
            {activeSection === "network" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">เครือข่าย / QR Code</h3>
                <p className="text-gray-500 mb-6">ตั้งค่า URL สำหรับลูกค้าสแกน QR Code สั่งอาหาร</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-6">
                  {/* Current Local URL */}
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Wifi className="h-5 w-5 text-blue-600" />
                      <p className="font-medium text-blue-800">URL ปัจจุบัน (WiFi ร้าน)</p>
                    </div>
                    <p className="text-sm text-blue-600 break-all font-mono">
                      {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}
                    </p>
                    <p className="text-xs text-blue-600 mt-2">
                      ⚠️ ลูกค้าต้องเชื่อมต่อ WiFi เดียวกันกับร้าน
                    </p>
                  </div>

                  {/* Public URL Toggle */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">เปิดใช้ Public URL</p>
                      <p className="text-sm text-gray-500">ให้ลูกค้าใช้ 4G/5G สแกน QR Code ได้</p>
                    </div>
                    <ToggleSwitch
                      checked={localNetworkSettings.usePublicUrl}
                      onChange={(checked) => setLocalNetworkSettings(prev => ({ ...prev, usePublicUrl: checked }))}
                    />
                  </div>

                  {/* Public URL Input */}
                  {localNetworkSettings.usePublicUrl && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Public URL
                        </label>
                        <Input
                          value={localNetworkSettings.publicUrl}
                          onChange={(e) => setLocalNetworkSettings(prev => ({ ...prev, publicUrl: e.target.value }))}
                          placeholder="เช่น your-domain.com หรือ abc123.ngrok.io"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          ไม่ต้องใส่ https:// ระบบจะเพิ่มให้อัตโนมัติ
                        </p>
                      </div>

                      {/* Example URLs */}
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="font-medium text-sm text-gray-700 mb-2">ตัวอย่าง Public URL:</p>
                        <ul className="text-sm text-gray-600 space-y-1">
                          <li>• <span className="font-mono text-xs">myrestaurant.com</span> - Domain Name</li>
                          <li>• <span className="font-mono text-xs">abc123.ngrok-free.app</span> - ngrok Tunnel</li>
                          <li>• <span className="font-mono text-xs">myshop.cloudflare.com</span> - Cloudflare Tunnel</li>
                        </ul>
                      </div>

                      {/* How to get Public URL */}
                      <div className="p-4 bg-amber-50 rounded-lg">
                        <p className="font-medium text-amber-800 mb-2">วิธีทำให้ลูกค้าเข้าจากภายนอกได้:</p>
                        <ol className="text-sm text-amber-700 space-y-1 list-decimal list-inside">
                          <li>ใช้ ngrok (ฟรี): <span className="font-mono">ngrok http 3000</span></li>
                          <li>ใช้ Cloudflare Tunnel (ฟรี)</li>
                          <li>ซื้อ Domain แล้วชี้มาที่เซิร์ฟเวอร์</li>
                          <li>ใช้ VPS/Cloud Server</li>
                        </ol>
                        <a 
                          href="https://ngrok.com" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-amber-800 hover:underline mt-2"
                        >
                          <ExternalLink className="h-3 w-3" />
                          ดูวิธีใช้ ngrok
                        </a>
                      </div>

                      {/* Preview */}
                      {localNetworkSettings.publicUrl && (
                        <div className="p-4 bg-green-50 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Globe className="h-5 w-5 text-green-600" />
                            <p className="font-medium text-green-800">URL สำหรับ QR Code</p>
                          </div>
                          <p className="text-sm text-green-600 break-all font-mono">
                            https://{localNetworkSettings.publicUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}/order/[tableId]
                          </p>
                          <p className="text-xs text-green-600 mt-2">
                            ✅ ลูกค้าใช้ 4G/5G สแกนได้
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <Button className="w-full" onClick={handleSaveNetworkSettings} disabled={isSaving}>
                      {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                      บันทึกการตั้งค่า
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Printer Settings */}
            {activeSection === "printer" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">เครื่องพิมพ์</h3>
                <p className="text-gray-500 mb-6">ตั้งค่าเครื่องพิมพ์ใบเสร็จ</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">เปิดใช้เครื่องพิมพ์</p>
                      <p className="text-sm text-gray-500">พิมพ์ใบเสร็จอัตโนมัติ</p>
                    </div>
                    <ToggleSwitch
                      checked={localPrinterSettings.enabled}
                      onChange={(checked) => setLocalPrinterSettings(prev => ({ ...prev, enabled: checked }))}
                    />
                  </div>

                  {localPrinterSettings.enabled && (
                    <>
                      {/* Connection type tabs */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ประเภทการเชื่อมต่อ</label>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setLocalPrinterSettings(prev => ({ ...prev, connectionType: 'system' }))}
                            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 font-medium transition-colors ${
                              localPrinterSettings.connectionType !== 'bluetooth'
                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                : 'border-gray-200 text-gray-500 hover:border-gray-300'
                            }`}
                          >
                            <Printer className="h-4 w-4" />
                            เครื่องพิมพ์ระบบ
                          </button>
                          <button
                            onClick={() => setLocalPrinterSettings(prev => ({ ...prev, connectionType: 'bluetooth' }))}
                            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 font-medium transition-colors ${
                              localPrinterSettings.connectionType === 'bluetooth'
                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                : 'border-gray-200 text-gray-500 hover:border-gray-300'
                            }`}
                          >
                            <Bluetooth className="h-4 w-4" />
                            Bluetooth
                          </button>
                        </div>
                      </div>

                      {/* System printer settings */}
                      {localPrinterSettings.connectionType !== 'bluetooth' && (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อเครื่องพิมพ์</label>
                            <Input
                              value={localPrinterSettings.printerName}
                              onChange={(e) => setLocalPrinterSettings(prev => ({ ...prev, printerName: e.target.value }))}
                              placeholder="เช่น EPSON TM-T82"
                            />
                          </div>
                        </>
                      )}

                      {/* Bluetooth printer settings */}
                      {localPrinterSettings.connectionType === 'bluetooth' && (
                        <div className="space-y-4">
                          {/* Support warning */}
                          {!btPrinter.isSupported && (
                            <div className="flex items-start gap-3 p-4 bg-amber-50 rounded-lg border border-amber-200">
                              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-medium text-amber-800">เบราว์เซอร์ไม่รองรับ Web Bluetooth</p>
                                <p className="text-sm text-amber-700 mt-1">กรุณาใช้ Google Chrome หรือ Microsoft Edge บน Windows/macOS/Android</p>
                              </div>
                            </div>
                          )}

                          {/* Current device status */}
                          <div className="p-4 border-2 rounded-xl">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {btPrinter.status === 'connected' || btPrinter.status === 'printing' ? (
                                  <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                                    <BluetoothConnected className="h-5 w-5 text-green-600" />
                                  </div>
                                ) : btPrinter.status === 'connecting' ? (
                                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center animate-pulse">
                                    <BluetoothSearching className="h-5 w-5 text-blue-600" />
                                  </div>
                                ) : (
                                  <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                                    <BluetoothOff className="h-5 w-5 text-gray-400" />
                                  </div>
                                )}
                                <div>
                                  {btPrinter.device ? (
                                    <>
                                      <p className="font-semibold text-gray-800">{btPrinter.device.name}</p>
                                      <p className="text-xs text-gray-500">{btPrinter.device.profile} &middot; {btPrinter.status === 'printing' ? 'กำลังพิมพ์...' : 'เชื่อมต่อแล้ว'}</p>
                                    </>
                                  ) : localPrinterSettings.bluetoothDeviceName ? (
                                    <>
                                      <p className="font-medium text-gray-600">{localPrinterSettings.bluetoothDeviceName}</p>
                                      <p className="text-xs text-gray-400">ยังไม่ได้เชื่อมต่อ</p>
                                    </>
                                  ) : (
                                    <>
                                      <p className="font-medium text-gray-500">ยังไม่ได้เป็ดเครื่องพิมพ์</p>
                                      <p className="text-xs text-gray-400">กดปุ่มเชื่อมต่อด้านล่าง</p>
                                    </>
                                  )}
                                </div>
                              </div>

                              {btPrinter.device ? (
                                <button
                                  onClick={btPrinter.disconnect}
                                  className="text-sm text-red-500 hover:text-red-700 font-medium px-3 py-1 border border-red-200 rounded-lg hover:bg-red-50"
                                >
                                  ยกเลิก
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {/* Connect / Test buttons */}
                          <div className="flex gap-3">
                            <Button
                              className="flex-1 bg-blue-600 hover:bg-blue-700"
                              onClick={async () => {
                                const dev = await btPrinter.connect()
                                if (dev) {
                                  setLocalPrinterSettings(prev => ({
                                    ...prev,
                                    bluetoothDeviceName: dev.name,
                                    bluetoothDeviceId: dev.id,
                                    bluetoothProfile: dev.profile,
                                  }))
                                }
                              }}
                              disabled={btPrinter.status === 'connecting' || btPrinter.status === 'printing'}
                            >
                              {btPrinter.status === 'connecting' ? (
                                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />กำลังเชื่อมต่อ...</>
                              ) : (
                                <><BluetoothSearching className="h-4 w-4 mr-2" />ค้นหาเครื่องพิมพ์</>
                              )}
                            </Button>

                            {btPrinter.device && (
                              <Button
                                variant="outline"
                                onClick={async () => {
                                  const ok = await btPrinter.testPrint()
                                  if (ok) {
                                    setSaveMessage({ type: 'success', text: 'พิมพ์ทดสอบสำเร็จ!' })
                                    setTimeout(() => setSaveMessage(null), 3000)
                                  } else {
                                    setSaveMessage({ type: 'error', text: 'พิมพ์ไม่สำเร็จ: ' + (btPrinter.error || '') })
                                    setTimeout(() => setSaveMessage(null), 4000)
                                  }
                                }}
                                disabled={btPrinter.status === 'printing'}
                              >
                                {btPrinter.status === 'printing' ? (
                                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />กำลังพิมพ์...</>
                                ) : (
                                  <><Printer className="h-4 w-4 mr-2" />ทดสอบพิมพ์</>
                                )}
                              </Button>
                            )}
                          </div>

                          {/* Error */}
                          {btPrinter.error && (
                            <div className="flex items-start gap-2 p-3 bg-red-50 rounded-lg border border-red-200">
                              <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                              <p className="text-sm text-red-700">{btPrinter.error}</p>
                            </div>
                          )}

                          {/* Info box */}
                          <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                            <div className="text-sm text-blue-700 space-y-1">
                              <p className="font-medium">เครื่องพิมพ์ที่รองรับ</p>
                              <ul className="list-disc pl-4 space-y-0.5">
                                <li>เครื่องพิมพ์คะแนนที่รองรับ ESC/POS (58mm / 80mm)</li>
                                <li>เครื่องพิมพ์ Bluetooth BLE ทั่วไป เช่น Xprinter, EPSON, Star</li>
                                <li>ต้องใช้ Chrome หรือ Edge เพื่อใช้ Web Bluetooth</li>
                              </ul>
                            </div>
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ขนาดกระดาษ</label>
                        <select
                          value={localPrinterSettings.paperWidth}
                          onChange={(e) => setLocalPrinterSettings(prev => ({ ...prev, paperWidth: e.target.value }))}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="58mm">58mm</option>
                          <option value="80mm">80mm</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">พิมพ์อัตโนมัติ</p>
                          <p className="text-sm text-gray-500">พิมพ์ใบเสร็จทันทีหลังชำระเงิน</p>
                        </div>
                        <ToggleSwitch
                          checked={localPrinterSettings.autoPrint}
                          onChange={(checked) => setLocalPrinterSettings(prev => ({ ...prev, autoPrint: checked }))}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">จำนวนสำเนา</label>
                        <select
                          value={localPrinterSettings.printCopy}
                          onChange={(e) => setLocalPrinterSettings(prev => ({ ...prev, printCopy: parseInt(e.target.value) }))}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value={1}>1 ใบ</option>
                          <option value={2}>2 ใบ</option>
                          <option value={3}>3 ใบ</option>
                        </select>
                      </div>
                    </>
                  )}

                  <div className="pt-4">
                    <Button className="w-full" onClick={handleSavePrinterSettings}>
                      <Save className="h-4 w-4 mr-2" />
                      บันทึกการตั้งค่า
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Notification Settings */}
            {activeSection === "notification" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">การแจ้งเตือน</h3>
                <p className="text-gray-500 mb-6">ตั้งค่าการแจ้งเตือนต่างๆ</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">เสียงแจ้งเตือน</p>
                      <p className="text-sm text-gray-500">เปิดเสียงเมื่อมีการแจ้งเตือน</p>
                    </div>
                    <ToggleSwitch
                      checked={localNotificationSettings.sound}
                      onChange={(checked) => setLocalNotificationSettings(prev => ({ ...prev, sound: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">ออเดอร์ใหม่</p>
                      <p className="text-sm text-gray-500">แจ้งเตือนเมื่อมีออเดอร์ใหม่</p>
                    </div>
                    <ToggleSwitch
                      checked={localNotificationSettings.newOrder}
                      onChange={(checked) => setLocalNotificationSettings(prev => ({ ...prev, newOrder: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">สินค้าใกล้หมด</p>
                      <p className="text-sm text-gray-500">แจ้งเตือนเมื่อสินค้าใกล้หมดสต๊อก</p>
                    </div>
                    <ToggleSwitch
                      checked={localNotificationSettings.lowStock}
                      onChange={(checked) => setLocalNotificationSettings(prev => ({ ...prev, lowStock: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">รายงานประจำวัน</p>
                      <p className="text-sm text-gray-500">ส่งสรุปยอดขายทุกวัน</p>
                    </div>
                    <ToggleSwitch
                      checked={localNotificationSettings.dailyReport}
                      onChange={(checked) => setLocalNotificationSettings(prev => ({ ...prev, dailyReport: checked }))}
                    />
                  </div>

                  <div className="pt-4">
                    <Button className="w-full" onClick={handleSaveNotificationSettings}>
                      <Save className="h-4 w-4 mr-2" />
                      บันทึกการตั้งค่า
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Security Settings */}
            {activeSection === "security" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">ความปลอดภัย</h3>
                <p className="text-gray-500 mb-6">ตั้งค่าความปลอดภัยของระบบ</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">ต้องเข้าสู่ระบบ</p>
                      <p className="text-sm text-gray-500">บังคับให้ล็อกอินก่อนใช้งาน</p>
                    </div>
                    <ToggleSwitch
                      checked={localSecuritySettings.requireLogin}
                      onChange={(checked) => setLocalSecuritySettings(prev => ({ ...prev, requireLogin: checked }))}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">หมดเวลาอัตโนมัติ (นาที)</label>
                    <select
                      value={localSecuritySettings.sessionTimeout}
                      onChange={(e) => setLocalSecuritySettings(prev => ({ ...prev, sessionTimeout: parseInt(e.target.value) }))}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value={15}>15 นาที</option>
                      <option value={30}>30 นาที</option>
                      <option value={60}>1 ชั่วโมง</option>
                      <option value={0}>ไม่หมดเวลา</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">อนุญาตหลายอุปกรณ์</p>
                      <p className="text-sm text-gray-500">ล็อกอินพร้อมกันหลายเครื่อง</p>
                    </div>
                    <ToggleSwitch
                      checked={localSecuritySettings.allowMultiDevice}
                      onChange={(checked) => setLocalSecuritySettings(prev => ({ ...prev, allowMultiDevice: checked }))}
                    />
                  </div>

                  <div className="border-t pt-4">
                    <Button variant="outline" className="w-full" onClick={() => setShowPasswordModal(true)}>
                      <Shield className="h-4 w-4 mr-2" />
                      เปลี่ยนรหัสผ่าน
                    </Button>
                  </div>

                  <div className="pt-2">
                    <Button className="w-full" onClick={handleSaveSecuritySettings}>
                      <Save className="h-4 w-4 mr-2" />
                      บันทึกการตั้งค่า
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Backup Settings */}
            {activeSection === "backup" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">สำรองข้อมูล</h3>
                <p className="text-gray-500 mb-6">สำรองและกู้คืนข้อมูลระบบ</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-3">
                      <Download className="h-6 w-6 text-blue-600" />
                      <div>
                        <p className="font-medium">สำรองข้อมูล</p>
                        <p className="text-sm text-gray-500">ดาวน์โหลดข้อมูลทั้งหมดเป็นไฟล์ JSON</p>
                      </div>
                    </div>
                    <Button className="w-full" onClick={handleBackup}>
                      <Download className="h-4 w-4 mr-2" />
                      สำรองข้อมูลตอนนี้
                    </Button>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-3">
                      <Upload className="h-6 w-6 text-green-600" />
                      <div>
                        <p className="font-medium">กู้คืนข้อมูล</p>
                        <p className="text-sm text-gray-500">นำเข้าข้อมูลจากไฟล์สำรอง</p>
                      </div>
                    </div>
                    <Button variant="outline" className="w-full">
                      <Upload className="h-4 w-4 mr-2" />
                      เลือกไฟล์กู้คืน
                    </Button>
                  </div>

                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                      <div>
                        <p className="font-medium text-yellow-800">คำเตือน</p>
                        <p className="text-sm text-yellow-700">การกู้คืนข้อมูลจะแทนที่ข้อมูลปัจจุบันทั้งหมด กรุณาสำรองข้อมูลก่อนกู้คืน</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Language Settings */}
            {activeSection === "language" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">ภาษา</h3>
                <p className="text-gray-500 mb-6">เปลี่ยนภาษาการใช้งาน</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
                  {/* Current Language Status */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                    <p className="text-blue-800 text-sm">
                      <span className="font-medium">ภาษาที่ใช้งานอยู่:</span>{" "}
                      {language === "th" ? "🇹🇭 ภาษาไทย" : "🇺🇸 English"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setLocalLanguage("th")}
                      className={`p-4 rounded-xl border-2 text-center transition-all ${
                        localLanguage === "th"
                          ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200"
                          : "border-gray-200 hover:border-blue-300"
                      }`}
                    >
                      <span className="text-3xl mb-2 block">🇹🇭</span>
                      <p className="font-medium">ภาษาไทย</p>
                      {localLanguage === "th" && <Check className="h-5 w-5 text-blue-600 mx-auto mt-2" />}
                    </button>

                    <button
                      onClick={() => setLocalLanguage("en")}
                      className={`p-4 rounded-xl border-2 text-center transition-all ${
                        localLanguage === "en"
                          ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200"
                          : "border-gray-200 hover:border-blue-300"
                      }`}
                    >
                      <span className="text-3xl mb-2 block">🇺🇸</span>
                      <p className="font-medium">English</p>
                      {localLanguage === "en" && <Check className="h-5 w-5 text-blue-600 mx-auto mt-2" />}
                    </button>
                  </div>

                  {/* Show if there are unsaved changes */}
                  {localLanguage !== language && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-yellow-800 text-sm">
                        ⚠️ มีการเปลี่ยนแปลง กรุณากดบันทึกเพื่อยืนยัน
                      </p>
                    </div>
                  )}

                  <div className="pt-4">
                    <Button 
                      className="w-full" 
                      onClick={handleSaveLanguage}
                      disabled={localLanguage === language}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {localLanguage === language ? "บันทึกแล้ว ✓" : "บันทึกการตั้งค่า"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Theme Settings */}
            {activeSection === "theme" && (
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-gray-800 mb-2">ธีม</h3>
                <p className="text-gray-500 mb-6">ปรับแต่งหน้าตาของระบบ</p>

                <div className="bg-white rounded-xl shadow-sm p-6 space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">โหมดการแสดงผล</label>
                    <div className="grid grid-cols-3 gap-4">
                      <button
                        onClick={() => setLocalThemeSettings(prev => ({ ...prev, mode: "light" }))}
                        className={`p-4 rounded-xl border-2 text-center transition-all ${
                          localThemeSettings.mode === "light"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-blue-300"
                        }`}
                      >
                        <Sun className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
                        <p className="font-medium">สว่าง</p>
                      </button>

                      <button
                        onClick={() => setLocalThemeSettings(prev => ({ ...prev, mode: "dark" }))}
                        className={`p-4 rounded-xl border-2 text-center transition-all ${
                          localThemeSettings.mode === "dark"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-blue-300"
                        }`}
                      >
                        <Moon className="h-8 w-8 mx-auto mb-2 text-gray-700" />
                        <p className="font-medium">มืด</p>
                      </button>

                      <button
                        onClick={() => setLocalThemeSettings(prev => ({ ...prev, mode: "system" }))}
                        className={`p-4 rounded-xl border-2 text-center transition-all ${
                          localThemeSettings.mode === "system"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-blue-300"
                        }`}
                      >
                        <Monitor className="h-8 w-8 mx-auto mb-2 text-gray-500" />
                        <p className="font-medium">ตามระบบ</p>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">สีหลัก</label>
                    <div className="flex gap-3">
                      {["blue", "green", "purple", "orange", "red", "pink"].map((color) => (
                        <button
                          key={color}
                          onClick={() => setLocalThemeSettings(prev => ({ ...prev, primaryColor: color }))}
                          className={`h-10 w-10 rounded-full border-4 transition-all ${
                            localThemeSettings.primaryColor === color
                              ? "border-gray-400 scale-110"
                              : "border-transparent hover:scale-105"
                          }`}
                          style={{
                            backgroundColor: {
                              blue: "#3b82f6",
                              green: "#22c55e",
                              purple: "#a855f7",
                              orange: "#f97316",
                              red: "#ef4444",
                              pink: "#ec4899",
                            }[color],
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-4">
                    <Button className="w-full" onClick={handleSaveThemeSettings} disabled={isSaving}>
                      {isSaving ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          กำลังบันทึก...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          บันทึกการตั้งค่า
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Business Type Selection Modal */}
      <Modal
        isOpen={showBusinessTypeModal}
        onClose={() => setShowBusinessTypeModal(false)}
        title="เลือกประเภทธุรกิจ"
        size="lg"
      >
        <div className="space-y-4">
          {/* Category Tabs */}
          <div className="flex gap-2 border-b pb-4">
            {(Object.entries(BUSINESS_TYPES) as [keyof typeof BUSINESS_TYPES, typeof BUSINESS_TYPES[keyof typeof BUSINESS_TYPES]][]).map(([key, category]) => (
              <button
                key={key}
                onClick={() => setBusinessCategory(key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  businessCategory === key
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <category.icon className="h-4 w-4" />
                {category.name}
              </button>
            ))}
          </div>

          {/* Business Types Grid */}
          <div className="grid grid-cols-2 gap-3 max-h-96 overflow-auto">
            {BUSINESS_TYPES[businessCategory].types.map((type) => (
              <button
                key={type.id}
                onClick={() => {
                  setLocalBusinessInfo(prev => ({ ...prev, businessType: type.id }))
                  setShowBusinessTypeModal(false)
                }}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                  localBusinessInfo.businessType === type.id
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"
                }`}
              >
                <span className="text-3xl">{type.icon}</span>
                <div>
                  <p className="font-medium text-gray-800">{type.name}</p>
                  <p className="text-sm text-gray-500">{type.description}</p>
                </div>
                {localBusinessInfo.businessType === type.id && (
                  <Check className="h-5 w-5 text-blue-600 ml-auto" />
                )}
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Bank Account Modal */}
      <Modal
        isOpen={showBankModal}
        onClose={() => setShowBankModal(false)}
        title={editingBank ? "แก้ไขบัญชีธนาคาร" : "เพิ่มบัญชีธนาคาร"}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ธนาคาร</label>
            <select
              value={bankForm.bankCode}
              onChange={(e) => setBankForm(prev => ({ ...prev, bankCode: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {THAI_BANKS.map((bank) => (
                <option key={bank.code} value={bank.code}>
                  {bank.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">เลขที่บัญชี</label>
            <Input
              value={bankForm.accountNumber}
              onChange={(e) => setBankForm(prev => ({ ...prev, accountNumber: e.target.value }))}
              placeholder="กรอกเลขที่บัญชี"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อบัญชี</label>
            <Input
              value={bankForm.accountName}
              onChange={(e) => setBankForm(prev => ({ ...prev, accountName: e.target.value }))}
              placeholder="กรอกชื่อบัญชี"
            />
          </div>

          {/* QR Code Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              QR Code ธนาคาร
              <span className="text-gray-400 text-xs ml-2">(ไม่บังคับ)</span>
            </label>
            
            {bankForm.qrCodeImage ? (
              <div className="relative">
                <div className="border rounded-lg p-4 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={bankForm.qrCodeImage} 
                    alt="QR Code" 
                    className="w-40 h-40 object-contain mx-auto"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleRemoveQRCode}
                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
                <p className="text-xs text-gray-500 mt-2 text-center">คลิกปุ่ม X เพื่อลบและเลือกรูปใหม่</p>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                {isUploadingQR ? (
                  <div className="flex flex-col items-center">
                    <div className="animate-spin h-8 w-8 border-3 border-blue-500 border-t-transparent rounded-full" />
                    <p className="text-sm text-gray-500 mt-2">กำลังอัปโหลด...</p>
                  </div>
                ) : (
                  <>
                    <QrCode className="h-10 w-10 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600 font-medium">อัปโหลด QR Code</p>
                    <p className="text-xs text-gray-400 mt-1">คลิกเพื่อเลือกรูปภาพ</p>
                    <p className="text-xs text-gray-400">PNG, JPG (สูงสุด 5MB)</p>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQRCodeUpload}
                  className="hidden"
                  disabled={isUploadingQR}
                />
              </label>
            )}
          </div>
          
          {/* Preview */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500 mb-2">ตัวอย่าง</p>
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ backgroundColor: THAI_BANKS.find(b => b.code === bankForm.bankCode)?.color || '#666' }}
              >
                {bankForm.bankCode.substring(0, 2)}
              </div>
              <div>
                <p className="font-medium text-sm">{THAI_BANKS.find(b => b.code === bankForm.bankCode)?.name}</p>
                <p className="text-xs text-gray-500">{bankForm.accountNumber || 'xxx-x-xxxxx-x'}</p>
                <p className="text-xs text-gray-500">{bankForm.accountName || 'ชื่อบัญชี'}</p>
              </div>
            </div>
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowBankModal(false)}>
            ยกเลิก
          </Button>
          <Button 
            onClick={handleSaveBankAccount}
            disabled={!bankForm.accountNumber || !bankForm.accountName}
          >
            {editingBank ? "บันทึก" : "เพิ่มบัญชี"}
          </Button>
        </ModalFooter>
      </Modal>

      {/* User Modal */}
      <Modal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        title={editingUser ? "แก้ไขผู้ใช้" : "เพิ่มผู้ใช้ใหม่"}
      >
        <div className="space-y-4">
          {userError && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              {userError}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ชื่อผู้ใช้ <span className="text-red-500">*</span>
            </label>
            <Input
              value={userForm.username}
              onChange={(e) => setUserForm(prev => ({ ...prev, username: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') }))}
              placeholder="กรอก username (ภาษาอังกฤษ)"
              disabled={!!editingUser}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ชื่อ-นามสกุล <span className="text-red-500">*</span>
            </label>
            <Input
              value={userForm.name}
              onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="กรอกชื่อ-นามสกุล"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              บทบาท <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['admin', 'manager', 'cashier'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setUserForm(prev => ({ ...prev, role }))}
                  className={`p-3 rounded-lg border-2 transition-colors ${
                    userForm.role === role
                      ? role === 'admin'
                        ? 'border-red-500 bg-red-50'
                        : role === 'manager'
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className={`mx-auto h-8 w-8 rounded-full flex items-center justify-center mb-1 ${
                    role === 'admin' ? 'bg-red-100' : role === 'manager' ? 'bg-purple-100' : 'bg-blue-100'
                  }`}>
                    {role === 'admin' ? (
                      <Shield className={`h-4 w-4 ${userForm.role === role ? 'text-red-600' : 'text-gray-400'}`} />
                    ) : (
                      <User className={`h-4 w-4 ${
                        userForm.role === role 
                          ? role === 'manager' ? 'text-purple-600' : 'text-blue-600'
                          : 'text-gray-400'
                      }`} />
                    )}
                  </div>
                  <p className="text-xs font-medium text-center">
                    {ROLE_INFO[role].label}
                  </p>
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              รหัสผ่าน {!editingUser && <span className="text-red-500">*</span>}
            </label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={userForm.password}
                onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                placeholder={editingUser ? "เว้นว่างถ้าไม่ต้องการเปลี่ยน" : "กรอกรหัสผ่าน"}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={() => {
                  // Generate random password: 6 chars (letters + numbers)
                  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
                  let pwd = ''
                  for (let i = 0; i < 6; i++) {
                    pwd += chars.charAt(Math.floor(Math.random() * chars.length))
                  }
                  setUserForm(prev => ({ ...prev, password: pwd }))
                  setShowPassword(true)
                }}
                className="text-xs text-blue-600 hover:underline"
              >
                🎲 สุ่มรหัสผ่าน
              </button>
              <button
                type="button"
                onClick={() => {
                  // Set default password = username + "1234"
                  const defaultPwd = userForm.username ? userForm.username + "1234" : "1234"
                  setUserForm(prev => ({ ...prev, password: defaultPwd }))
                  setShowPassword(true)
                }}
                className="text-xs text-orange-600 hover:underline"
              >
                🔑 รหัสเริ่มต้น ({userForm.username || 'username'}1234)
              </button>
            </div>
            {editingUser && (
              <p className="text-xs text-gray-500 mt-1">
                💡 เว้นว่างถ้าไม่ต้องการเปลี่ยนรหัสผ่าน
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              PIN (4 หลัก) <span className="text-gray-400 font-normal">- สำหรับกู้รหัสผ่าน</span>
            </label>
            <Input
              type="password"
              value={userForm.pin}
              onChange={(e) => setUserForm(prev => ({ ...prev, pin: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
              placeholder="กรอก PIN 4 หลัก (ไม่บังคับ)"
              maxLength={4}
            />
            <p className="text-xs text-gray-500 mt-1">
              💡 ผู้ใช้สามารถใช้ PIN นี้เพื่อกู้คืนรหัสผ่านด้วยตนเองได้
            </p>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-700">สถานะการใช้งาน</span>
            <button
              type="button"
              onClick={() => setUserForm(prev => ({ ...prev, isActive: !prev.isActive }))}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                userForm.isActive ? 'bg-green-500' : 'bg-gray-300'
              }`}
            >
              <div className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
                userForm.isActive ? 'left-7' : 'left-1'
              }`} />
            </button>
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowUserModal(false)} disabled={isSaving}>
            ยกเลิก
          </Button>
          <Button onClick={handleSaveUser} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                กำลังบันทึก...
              </>
            ) : (
              editingUser ? "บันทึก" : "เพิ่มผู้ใช้"
            )}
          </Button>
        </ModalFooter>
      </Modal>

      {/* Password Change Modal */}
      <Modal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        title="เปลี่ยนรหัสผ่าน"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่านปัจจุบัน</label>
            <Input
              type="password"
              value={passwordForm.current}
              onChange={(e) => setPasswordForm(prev => ({ ...prev, current: e.target.value }))}
              placeholder="กรอกรหัสผ่านปัจจุบัน"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่านใหม่</label>
            <Input
              type="password"
              value={passwordForm.new}
              onChange={(e) => setPasswordForm(prev => ({ ...prev, new: e.target.value }))}
              placeholder="กรอกรหัสผ่านใหม่"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ยืนยันรหัสผ่านใหม่</label>
            <Input
              type="password"
              value={passwordForm.confirm}
              onChange={(e) => setPasswordForm(prev => ({ ...prev, confirm: e.target.value }))}
              placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
            />
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowPasswordModal(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleChangePassword}>
            เปลี่ยนรหัสผ่าน
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// Main export with RoleGuard
export default function SettingsPage() {
  return (
    <RoleGuard permission="settings.view" showAccessDenied>
      <SettingsPageContent />
    </RoleGuard>
  )
}
