import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Business Info
interface BusinessInfo {
  name: string
  branch: string
  phone: string
  address: string
  taxId: string
  businessType: string
  logo: string
}

// Payment Settings
interface PaymentSettings {
  cash: boolean
  card: boolean
  promptpay: boolean
  promptpayId: string
}

// Printer Settings
interface PrinterSettings {
  enabled: boolean
  printerName: string
  paperWidth: string
  autoPrint: boolean
  printCopy: number
  // Bluetooth printer
  connectionType: 'system' | 'bluetooth'
  bluetoothDeviceName: string
  bluetoothDeviceId: string
  bluetoothProfile: string
}

// Notification Settings
interface NotificationSettings {
  sound: boolean
  newOrder: boolean
  lowStock: boolean
  dailyReport: boolean
}

// Security Settings
interface SecuritySettings {
  requireLogin: boolean
  sessionTimeout: number
  allowMultiDevice: boolean
}

// Theme Settings
interface ThemeSettings {
  mode: 'light' | 'dark' | 'system'
  primaryColor: string
}

// Receipt Settings
interface ReceiptSettings {
  showVat: boolean
  vatRate: number
  vatMode: 'inclusive' | 'exclusive' | 'none'  // inclusive = รวม VAT ในราคาแล้ว, exclusive = บวก VAT เพิ่ม, none = ไม่มี VAT
  showLogo: boolean
  footerText: string
  thankYouText: string
}

// Promotion Item
interface PromotionItem {
  id: string
  title: string
  description: string
  imageUrl: string
  isActive: boolean
  startDate?: string
  endDate?: string
}

// Promotion Settings
interface PromotionSettings {
  enabled: boolean
  showOnOrderPage: boolean
  autoSlide: boolean
  slideInterval: number
  promotions: PromotionItem[]
}

// Thai Bank List
export const THAI_BANKS = [
  { code: 'BBL', name: 'ธนาคารกรุงเทพ', color: '#1e3a8a' },
  { code: 'KBANK', name: 'ธนาคารกสิกรไทย', color: '#138f2d' },
  { code: 'KTB', name: 'ธนาคารกรุงไทย', color: '#1ba5e0' },
  { code: 'SCB', name: 'ธนาคารไทยพาณิชย์', color: '#4e2a84' },
  { code: 'BAY', name: 'ธนาคารกรุงศรีอยุธยา', color: '#fec600' },
  { code: 'TTB', name: 'ธนาคารทหารไทยธนชาต', color: '#0066b3' },
  { code: 'CIMB', name: 'ธนาคารซีไอเอ็มบี ไทย', color: '#7a0020' },
  { code: 'UOB', name: 'ธนาคารยูโอบี', color: '#0033a0' },
  { code: 'LH', name: 'ธนาคารแลนด์ แอนด์ เฮ้าส์', color: '#6cbb3c' },
  { code: 'KKP', name: 'ธนาคารเกียรตินาคินภัทร', color: '#199f59' },
  { code: 'GSB', name: 'ธนาคารออมสิน', color: '#eb198d' },
  { code: 'GHB', name: 'ธนาคารอาคารสงเคราะห์', color: '#f57f17' },
  { code: 'BAAC', name: 'ธ.ก.ส. (เพื่อการเกษตร)', color: '#4caf50' },
  { code: 'ISBT', name: 'ธนาคารอิสลามแห่งประเทศไทย', color: '#00695c' },
  { code: 'TCRB', name: 'ธนาคารไทยเครดิต', color: '#01579b' },
  { code: 'ICBC', name: 'ธนาคารไอซีบีซี (ไทย)', color: '#c62828' },
  { code: 'TISCO', name: 'ธนาคารทิสโก้', color: '#1565c0' },
  { code: 'SCBT', name: 'ธนาคารสแตนดาร์ดชาร์เตอร์ด', color: '#0d47a1' },
  { code: 'CITI', name: 'ธนาคารซิตี้แบงก์', color: '#003399' },
  { code: 'SMBC', name: 'ธนาคารซูมิโตโม มิตซุย', color: '#2e7d32' },
  { code: 'MHCB', name: 'ธนาคารมิซูโฮ', color: '#0d47a1' },
] as const

// Card Networks
export const CARD_NETWORKS = [
  { code: 'VISA', name: 'Visa', color: '#1a1f71' },
  { code: 'MASTERCARD', name: 'Mastercard', color: '#eb001b' },
  { code: 'JCB', name: 'JCB', color: '#0066b2' },
  { code: 'AMEX', name: 'American Express', color: '#006fcf' },
  { code: 'UNIONPAY', name: 'UnionPay', color: '#de2910' },
] as const

// Bank Account
interface BankAccount {
  id: string
  bankCode: string
  bankName: string
  accountNumber: string
  accountName: string
  qrCodeImage?: string  // Base64 or URL of QR Code image from bank
  isActive: boolean
  isDefault: boolean
}

// Bank Settings
interface BankSettings {
  enabled: boolean
  showOnReceipt: boolean
  accounts: BankAccount[]
  acceptedCards: string[] // Card network codes
}

// Network Settings - สำหรับการเข้าถึงจากภายนอก
interface NetworkSettings {
  publicUrl: string  // URL สำหรับลูกค้าเข้าถึงจากภายนอก (เช่น domain, ngrok, cloudflare tunnel)
  usePublicUrl: boolean  // เปิดใช้งาน Public URL สำหรับ QR Code
}

// Full Settings State
interface SettingsState {
  businessInfo: BusinessInfo
  paymentSettings: PaymentSettings
  printerSettings: PrinterSettings
  notificationSettings: NotificationSettings
  securitySettings: SecuritySettings
  themeSettings: ThemeSettings
  receiptSettings: ReceiptSettings
  promotionSettings: PromotionSettings
  bankSettings: BankSettings
  networkSettings: NetworkSettings
  language: string
  
  // Actions
  setBusinessInfo: (info: Partial<BusinessInfo>) => void
  setPaymentSettings: (settings: Partial<PaymentSettings>) => void
  setPrinterSettings: (settings: Partial<PrinterSettings>) => void
  setNotificationSettings: (settings: Partial<NotificationSettings>) => void
  setSecuritySettings: (settings: Partial<SecuritySettings>) => void
  setThemeSettings: (settings: Partial<ThemeSettings>) => void
  setReceiptSettings: (settings: Partial<ReceiptSettings>) => void
  setPromotionSettings: (settings: Partial<PromotionSettings>) => void
  setBankSettings: (settings: Partial<BankSettings>) => void
  setNetworkSettings: (settings: Partial<NetworkSettings>) => void
  setLanguage: (lang: string) => void
  resetSettings: () => void
}

const defaultSettings = {
  businessInfo: {
    name: "Rada POS",
    branch: "สาขาหลัก",
    phone: "02-123-4567",
    address: "123/45 ถ.สุขุมวิท กรุงเทพฯ",
    taxId: "",
    businessType: "cafe",
    logo: "",
  },
  paymentSettings: {
    cash: true,
    card: true,
    promptpay: true,
    promptpayId: "0812345678", // เบอร์โทรศัพท์ PromptPay ตัวอย่าง
  },
  printerSettings: {
    enabled: true,
    printerName: "EPSON TM-T82",
    paperWidth: "80mm",
    autoPrint: true,
    printCopy: 1,
    connectionType: 'system' as const,
    bluetoothDeviceName: '',
    bluetoothDeviceId: '',
    bluetoothProfile: '',
  },
  notificationSettings: {
    sound: true,
    newOrder: true,
    lowStock: true,
    dailyReport: false,
  },
  securitySettings: {
    requireLogin: true,
    sessionTimeout: 30,
    allowMultiDevice: false,
  },
  themeSettings: {
    mode: 'light' as const,
    primaryColor: 'blue',
  },
  receiptSettings: {
    showVat: true,
    vatRate: 7,
    vatMode: 'inclusive' as const,  // ราคารวม VAT แล้ว (default)
    showLogo: true,
    footerText: 'ขอบคุณที่ใช้บริการ',
    thankYouText: 'Thank you for your purchase',
  },
  promotionSettings: {
    enabled: true,
    showOnOrderPage: true,
    autoSlide: true,
    slideInterval: 5,
    promotions: [],
  },
  bankSettings: {
    enabled: true,
    showOnReceipt: true,
    accounts: [],
    acceptedCards: ['VISA', 'MASTERCARD', 'JCB'],
  },
  networkSettings: {
    publicUrl: '',
    usePublicUrl: false,
  },
  language: 'th',
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,

      setBusinessInfo: (info) =>
        set((state) => ({
          businessInfo: { ...state.businessInfo, ...info },
        })),

      setPaymentSettings: (settings) =>
        set((state) => ({
          paymentSettings: { ...state.paymentSettings, ...settings },
        })),

      setPrinterSettings: (settings) =>
        set((state) => ({
          printerSettings: { ...state.printerSettings, ...settings },
        })),

      setNotificationSettings: (settings) =>
        set((state) => ({
          notificationSettings: { ...state.notificationSettings, ...settings },
        })),

      setSecuritySettings: (settings) =>
        set((state) => ({
          securitySettings: { ...state.securitySettings, ...settings },
        })),

      setThemeSettings: (settings) =>
        set((state) => ({
          themeSettings: { ...state.themeSettings, ...settings },
        })),

      setReceiptSettings: (settings) =>
        set((state) => ({
          receiptSettings: { ...state.receiptSettings, ...settings },
        })),

      setPromotionSettings: (settings) =>
        set((state) => ({
          promotionSettings: { ...state.promotionSettings, ...settings },
        })),

      setBankSettings: (settings) =>
        set((state) => ({
          bankSettings: { ...state.bankSettings, ...settings },
        })),

      setNetworkSettings: (settings) =>
        set((state) => ({
          networkSettings: { ...state.networkSettings, ...settings },
        })),

      setLanguage: (lang) => set({ language: lang }),

      resetSettings: () => set(defaultSettings),
    }),
    {
      name: 'rada-pos-settings',
    }
  )
)
