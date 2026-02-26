// Internationalization (i18n) translations
export const translations = {
  th: {
    // Common
    save: "บันทึก",
    cancel: "ยกเลิก",
    confirm: "ยืนยัน",
    delete: "ลบ",
    edit: "แก้ไข",
    add: "เพิ่ม",
    search: "ค้นหา",
    loading: "กำลังโหลด...",
    saving: "กำลังบันทึก...",
    success: "สำเร็จ",
    error: "เกิดข้อผิดพลาด",
    close: "ปิด",
    back: "กลับ",
    home: "หน้าหลัก",
    logout: "ออกจากระบบ",
    all: "ทั้งหมด",
    
    // Navigation
    nav: {
      dashboard: "แดชบอร์ด",
      pos: "ขายหน้าร้าน",
      tables: "จัดการโต๊ะ",
      products: "สินค้าและคลังสินค้า",
      reports: "รายงาน",
      settings: "ตั้งค่า",
      delivery: "เดลิเวอรี่",
    },
    
    // POS Page
    pos: {
      title: "ระบบขายหน้าร้าน",
      searchProducts: "ค้นหาสินค้า...",
      allCategories: "ทั้งหมด",
      cart: "ตะกร้า",
      emptyCart: "ยังไม่มีสินค้าในตะกร้า",
      addProductsHint: "เลือกสินค้าจากรายการด้านซ้าย",
      subtotal: "รวมสินค้า",
      vat: "ภาษี 7%",
      total: "รวมทั้งสิ้น",
      clearCart: "ล้างตะกร้า",
      checkout: "ชำระเงิน",
      items: "รายการ",
      baht: "บาท",
      quantity: "จำนวน",
      price: "ราคา",
      discount: "ส่วนลด",
      noProducts: "ไม่พบสินค้า",
    },
    
    // Payment
    payment: {
      title: "ชำระเงิน",
      amountDue: "ยอดที่ต้องชำระ",
      selectMethod: "เลือกวิธีชำระเงิน",
      cash: "เงินสด",
      card: "บัตรเครดิต",
      promptpay: "PromptPay",
      cashReceived: "จำนวนเงินที่รับ",
      change: "เงินทอน",
      confirmPayment: "ยืนยันการชำระเงิน",
      paymentSuccess: "ชำระเงินสำเร็จ!",
      orderRecorded: "รายการขายได้ถูกบันทึกเรียบร้อยแล้ว",
      printReceipt: "พิมพ์ใบเสร็จ",
      newOrder: "รายการใหม่",
      paidWith: "ชำระโดย",
      scanQR: "เปิดแอปธนาคารและสแกน QR Code",
      allBanksSupported: "รองรับทุกธนาคารที่มี PromptPay",
      confirmPaid: "หากชำระเงินแล้ว กดยืนยันได้เลย",
    },
    
    // Products
    products: {
      title: "จัดการสินค้า",
      subtitle: "เพิ่ม แก้ไข และจัดการสินค้าของคุณ",
      addProduct: "เพิ่มสินค้า",
      editProduct: "แก้ไขสินค้า",
      categories: "หมวดหมู่",
      addCategory: "เพิ่มหมวดหมู่",
      allProducts: "สินค้าทั้งหมด",
      totalProducts: "สินค้าทั้งหมด",
      totalCategories: "หมวดหมู่",
      activeProducts: "สินค้าใช้งาน",
      inactiveProducts: "ไม่ใช้งาน",
      productName: "ชื่อสินค้า",
      sku: "รหัส SKU",
      category: "หมวดหมู่",
      cost: "ต้นทุน",
      salePrice: "ราคาขาย",
      profit: "กำไร",
      status: "สถานะ",
      actions: "จัดการ",
      active: "ใช้งาน",
      inactive: "ไม่ใช้งาน",
      stock: "สต็อก",
      image: "รูปภาพ",
      selectImage: "เลือกรูปภาพ",
      uploading: "กำลังอัปโหลด...",
      deleteConfirm: "คุณต้องการลบสินค้านี้หรือไม่?",
      allCategories: "ทุกหมวดหมู่",
    },
    
    // Tables
    tables: {
      title: "จัดการโต๊ะ",
      available: "ว่าง",
      occupied: "มีลูกค้า",
      reserved: "จอง",
      guests: "คน",
      orderItems: "รายการ",
      viewOrder: "ดูออเดอร์",
      checkout: "ชำระเงิน",
      selectTable: "เลือกโต๊ะ",
      zone: "โซน",
      allZones: "ทุกโซน",
    },
    
    // Orders
    orders: {
      title: "รายการออเดอร์",
      orderNumber: "เลขที่ออเดอร์",
      orderItems: "รายการอาหาร",
      pending: "รอดำเนินการ",
      preparing: "กำลังทำ",
      ready: "พร้อมเสิร์ฟ",
      served: "เสิร์ฟแล้ว",
      completed: "เสร็จสิ้น",
      cancelled: "ยกเลิก",
    },
    
    // Reports
    reports: {
      title: "รายงาน",
      salesReport: "รายงานยอดขาย",
      dailySales: "ยอดขายวันนี้",
      weeklySales: "ยอดขายสัปดาห์นี้",
      monthlySales: "ยอดขายเดือนนี้",
      totalRevenue: "รายได้รวม",
      totalOrders: "จำนวนออเดอร์",
      averageOrder: "เฉลี่ยต่อออเดอร์",
      topProducts: "สินค้าขายดี",
      recentOrders: "ออเดอร์ล่าสุด",
    },
    
    // Settings
    settings: {
      title: "ตั้งค่า",
      businessInfo: "ข้อมูลร้าน",
      businessInfoDesc: "ตั้งค่าข้อมูลร้านและประเภทธุรกิจ",
      users: "จัดการผู้ใช้",
      usersDesc: "เพิ่มและจัดการผู้ใช้งาน",
      payment: "การชำระเงิน",
      paymentDesc: "ตั้งค่าการรับชำระเงิน",
      printer: "เครื่องพิมพ์",
      printerDesc: "ตั้งค่าเครื่องพิมพ์ใบเสร็จ",
      notifications: "การแจ้งเตือน",
      notificationsDesc: "ตั้งค่าการแจ้งเตือน",
      security: "ความปลอดภัย",
      securityDesc: "ตั้งค่าความปลอดภัย",
      backup: "สำรองข้อมูล",
      backupDesc: "สำรองและกู้คืนข้อมูล",
      language: "ภาษา",
      languageDesc: "เปลี่ยนภาษาการใช้งาน",
      theme: "ธีม",
      themeDesc: "ปรับแต่งรูปลักษณ์",
      delivery: "เดลิเวอรี่",
      deliveryDesc: "ตั้งค่าเดลิเวอรี่",
      
      // Business Info
      shopName: "ชื่อร้าน",
      branch: "สาขา",
      phone: "เบอร์โทรศัพท์",
      address: "ที่อยู่",
      taxId: "เลขประจำตัวผู้เสียภาษี",
      businessType: "ประเภทธุรกิจ",
      logo: "โลโก้ร้าน",
      selectLogo: "เลือกรูปภาพ",
      logoHint: "รองรับ JPG, PNG, GIF ขนาดไม่เกิน 2MB",
      logoOnReceipt: "โลโก้จะแสดงบนใบเสร็จ",
      
      // Theme
      lightMode: "สว่าง",
      darkMode: "มืด",
      systemMode: "ตามระบบ",
      primaryColor: "สีหลัก",
      
      // Language
      currentLanguage: "ภาษาที่ใช้งานอยู่",
      saved: "บันทึกแล้ว",
    },
    
    // Receipt
    receipt: {
      title: "ใบเสร็จ",
      receiptNo: "เลขที่",
      date: "วันที่",
      time: "เวลา",
      cashier: "พนักงาน",
      itemCount: "ชิ้น",
      subtotal: "รวมสินค้า",
      vat: "VAT 7%",
      total: "รวมทั้งสิ้น",
      paidBy: "ชำระโดย",
      received: "รับเงิน",
      change: "เงินทอน",
      thankYou: "ขอบคุณที่ใช้บริการ",
      print: "พิมพ์ใบเสร็จ",
    },
    
    // Delivery
    delivery: {
      title: "เดลิเวอรี่",
      newOrder: "ออเดอร์ใหม่",
      customerName: "ชื่อลูกค้า",
      customerPhone: "เบอร์โทรศัพท์",
      deliveryAddress: "ที่อยู่จัดส่ง",
      deliveryFee: "ค่าจัดส่ง",
      note: "หมายเหตุ",
    },
  },
  
  en: {
    // Common
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirm",
    delete: "Delete",
    edit: "Edit",
    add: "Add",
    search: "Search",
    loading: "Loading...",
    saving: "Saving...",
    success: "Success",
    error: "Error",
    close: "Close",
    back: "Back",
    home: "Home",
    logout: "Logout",
    all: "All",
    
    // Navigation
    nav: {
      dashboard: "Dashboard",
      pos: "Point of Sale",
      tables: "Tables",
      products: "Products & Inventory",
      reports: "Reports",
      settings: "Settings",
      delivery: "Delivery",
    },
    
    // POS Page
    pos: {
      title: "Point of Sale",
      searchProducts: "Search products...",
      allCategories: "All",
      cart: "Cart",
      emptyCart: "Your cart is empty",
      addProductsHint: "Select products from the list on the left",
      subtotal: "Subtotal",
      vat: "VAT 7%",
      total: "Total",
      clearCart: "Clear Cart",
      checkout: "Checkout",
      items: "items",
      baht: "THB",
      quantity: "Quantity",
      price: "Price",
      discount: "Discount",
      noProducts: "No products found",
    },
    
    // Payment
    payment: {
      title: "Payment",
      amountDue: "Amount Due",
      selectMethod: "Select Payment Method",
      cash: "Cash",
      card: "Credit Card",
      promptpay: "PromptPay",
      cashReceived: "Cash Received",
      change: "Change",
      confirmPayment: "Confirm Payment",
      paymentSuccess: "Payment Successful!",
      orderRecorded: "Order has been recorded successfully",
      printReceipt: "Print Receipt",
      newOrder: "New Order",
      paidWith: "Paid with",
      scanQR: "Open banking app and scan QR Code",
      allBanksSupported: "Supports all PromptPay enabled banks",
      confirmPaid: "Click confirm after payment",
    },
    
    // Products
    products: {
      title: "Product Management",
      subtitle: "Add, edit and manage your products",
      addProduct: "Add Product",
      editProduct: "Edit Product",
      categories: "Categories",
      addCategory: "Add Category",
      allProducts: "All Products",
      totalProducts: "Total Products",
      totalCategories: "Categories",
      activeProducts: "Active",
      inactiveProducts: "Inactive",
      productName: "Product Name",
      sku: "SKU",
      category: "Category",
      cost: "Cost",
      salePrice: "Sale Price",
      profit: "Profit",
      status: "Status",
      actions: "Actions",
      active: "Active",
      inactive: "Inactive",
      stock: "Stock",
      image: "Image",
      selectImage: "Select Image",
      uploading: "Uploading...",
      deleteConfirm: "Are you sure you want to delete this product?",
      allCategories: "All Categories",
    },
    
    // Tables
    tables: {
      title: "Table Management",
      available: "Available",
      occupied: "Occupied",
      reserved: "Reserved",
      guests: "guests",
      orderItems: "items",
      viewOrder: "View Order",
      checkout: "Checkout",
      selectTable: "Select Table",
      zone: "Zone",
      allZones: "All Zones",
    },
    
    // Orders
    orders: {
      title: "Orders",
      orderNumber: "Order No.",
      orderItems: "Order Items",
      pending: "Pending",
      preparing: "Preparing",
      ready: "Ready",
      served: "Served",
      completed: "Completed",
      cancelled: "Cancelled",
    },
    
    // Reports
    reports: {
      title: "Reports",
      salesReport: "Sales Report",
      dailySales: "Today's Sales",
      weeklySales: "Weekly Sales",
      monthlySales: "Monthly Sales",
      totalRevenue: "Total Revenue",
      totalOrders: "Total Orders",
      averageOrder: "Average Order",
      topProducts: "Top Products",
      recentOrders: "Recent Orders",
    },
    
    // Settings
    settings: {
      title: "Settings",
      businessInfo: "Business Info",
      businessInfoDesc: "Configure shop and business type",
      users: "User Management",
      usersDesc: "Add and manage users",
      payment: "Payment",
      paymentDesc: "Configure payment methods",
      printer: "Printer",
      printerDesc: "Configure receipt printer",
      notifications: "Notifications",
      notificationsDesc: "Configure notifications",
      security: "Security",
      securityDesc: "Configure security settings",
      backup: "Backup",
      backupDesc: "Backup and restore data",
      language: "Language",
      languageDesc: "Change display language",
      theme: "Theme",
      themeDesc: "Customize appearance",
      delivery: "Delivery",
      deliveryDesc: "Configure delivery settings",
      
      // Business Info
      shopName: "Shop Name",
      branch: "Branch",
      phone: "Phone",
      address: "Address",
      taxId: "Tax ID",
      businessType: "Business Type",
      logo: "Shop Logo",
      selectLogo: "Select Image",
      logoHint: "Supports JPG, PNG, GIF up to 2MB",
      logoOnReceipt: "Logo will appear on receipts",
      
      // Theme
      lightMode: "Light",
      darkMode: "Dark",
      systemMode: "System",
      primaryColor: "Primary Color",
      
      // Language
      currentLanguage: "Current Language",
      saved: "Saved",
    },
    
    // Receipt
    receipt: {
      title: "Receipt",
      receiptNo: "Receipt No.",
      date: "Date",
      time: "Time",
      cashier: "Cashier",
      itemCount: "items",
      subtotal: "Subtotal",
      vat: "VAT 7%",
      total: "Total",
      paidBy: "Paid by",
      received: "Received",
      change: "Change",
      thankYou: "Thank you for your purchase",
      print: "Print Receipt",
    },
    
    // Delivery
    delivery: {
      title: "Delivery",
      newOrder: "New Order",
      customerName: "Customer Name",
      customerPhone: "Phone Number",
      deliveryAddress: "Delivery Address",
      deliveryFee: "Delivery Fee",
      note: "Note",
    },
  },
}

export type Language = keyof typeof translations
export type TranslationKeys = typeof translations.th

// Helper function to get nested translation
export function getTranslation(lang: Language, key: string): string {
  const keys = key.split('.')
  let result: unknown = translations[lang]
  
  for (const k of keys) {
    if (result && typeof result === 'object' && k in result) {
      result = (result as Record<string, unknown>)[k]
    } else {
      return key // Return key if not found
    }
  }
  
  return typeof result === 'string' ? result : key
}
