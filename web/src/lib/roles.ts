/**
 * Role-based Access Control Configuration
 * กำหนดสิทธิ์ของแต่ละ role ในระบบ
 */

// ประเภท Role
export type UserRole = 'admin' | 'manager' | 'cashier'

// ประเภท Permission
export type Permission =
  // POS
  | 'pos.access'           // เข้าหน้าขาย
  | 'pos.tables'           // จัดการโต๊ะ
  | 'pos.void_order'       // ยกเลิกออเดอร์
  | 'pos.discount'         // ให้ส่วนลด
  // Delivery
  | 'delivery.access'      // เข้าหน้าเดลิเวอรี่
  | 'delivery.manage'      // จัดการเดลิเวอรี่
  // Products
  | 'products.view'        // ดูสินค้า
  | 'products.create'      // เพิ่มสินค้า
  | 'products.edit'        // แก้ไขสินค้า
  | 'products.delete'      // ลบสินค้า
  // Stock
  | 'stock.view'           // ดูสต๊อก
  | 'stock.adjust'         // ปรับสต๊อก
  // Reports
  | 'reports.view'         // ดูรายงาน
  | 'reports.export'       // ส่งออกรายงาน
  | 'reports.financial'    // รายงานการเงิน
  // Settings
  | 'settings.view'        // ดูการตั้งค่า
  | 'settings.edit'        // แก้ไขการตั้งค่า
  | 'settings.users'       // จัดการผู้ใช้
  // Dashboard
  | 'dashboard.view'       // ดูแดชบอร์ด
  | 'dashboard.analytics'  // วิเคราะห์ข้อมูล
  // Kitchen
  | 'kitchen.access'       // เข้าหน้าจอครัว
  // Customers
  | 'customers.view'       // ดูข้อมูลลูกค้า
  | 'customers.manage'     // จัดการลูกค้า
  // Users
  | 'users.view'           // ดูรายชื่อผู้ใช้
  | 'users.create'         // สร้างผู้ใช้
  | 'users.edit'           // แก้ไขผู้ใช้
  | 'users.delete'         // ลบผู้ใช้
  | 'users.reset_password' // รีเซ็ตรหัสผ่านผู้ใช้

// กำหนดสิทธิ์ของแต่ละ Role
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    // Admin มีสิทธิ์ทุกอย่าง
    'pos.access',
    'pos.tables',
    'pos.void_order',
    'pos.discount',
    'delivery.access',
    'delivery.manage',
    'products.view',
    'products.create',
    'products.edit',
    'products.delete',
    'stock.view',
    'stock.adjust',
    'reports.view',
    'reports.export',
    'reports.financial',
    'settings.view',
    'settings.edit',
    'settings.users',
    'dashboard.view',
    'dashboard.analytics',
    'kitchen.access',
    'customers.view',
    'customers.manage',
    'users.view',
    'users.create',
    'users.edit',
    'users.delete',
    'users.reset_password',
  ],
  manager: [
    // Manager มีสิทธิ์จัดการ แต่ไม่สามารถจัดการผู้ใช้
    'pos.access',
    'pos.tables',
    'pos.void_order',
    'pos.discount',
    'delivery.access',
    'delivery.manage',
    'products.view',
    'products.create',
    'products.edit',
    'products.delete',
    'stock.view',
    'stock.adjust',
    'reports.view',
    'reports.export',
    'reports.financial',
    'settings.view',
    'dashboard.view',
    'dashboard.analytics',
    'kitchen.access',
    'customers.view',
    'customers.manage',
  ],
  cashier: [
    // Cashier มีสิทธิ์แค่ทำงานหน้าร้าน
    'pos.access',
    'pos.tables',
    'pos.discount',       // ส่วนลดจำกัด
    'delivery.access',
    'products.view',
    'dashboard.view',
    'kitchen.access',     // เข้าหน้าจอครัว
  ],
}

// ข้อมูล Role สำหรับแสดงผล
export const ROLE_INFO: Record<UserRole, { label: string; description: string; color: string }> = {
  admin: {
    label: 'ผู้ดูแลระบบ',
    description: 'มีสิทธิ์เข้าถึงและจัดการทุกส่วนของระบบ',
    color: 'red',
  },
  manager: {
    label: 'ผู้จัดการ',
    description: 'จัดการสินค้า รายงาน และดูแลการขาย',
    color: 'purple',
  },
  cashier: {
    label: 'แคชเชียร์',
    description: 'รับออเดอร์ คิดเงิน และจัดการโต๊ะ',
    color: 'blue',
  },
}

// Menu items ที่ต้องมี permission
export interface MenuItem {
  href: string
  label: string
  icon: string
  permission: Permission
}

export const MENU_ITEMS: MenuItem[] = [
  { href: '/pos', label: 'หน้าขาย', icon: 'ShoppingCart', permission: 'pos.access' },
  { href: '/pos/tables', label: 'จัดการโต๊ะ', icon: 'UtensilsCrossed', permission: 'pos.tables' },
  { href: '/kitchen', label: 'หน้าจอครัว', icon: 'ChefHat', permission: 'kitchen.access' },
  { href: '/delivery', label: 'เดลิเวอรี่', icon: 'Truck', permission: 'delivery.access' },
  { href: '/dashboard', label: 'แดชบอร์ด', icon: 'Home', permission: 'dashboard.view' },
  { href: '/products', label: 'สินค้า', icon: 'Package', permission: 'products.view' },
  { href: '/reports', label: 'รายงาน', icon: 'FileText', permission: 'reports.view' },
  { href: '/settings', label: 'ตั้งค่า', icon: 'Settings', permission: 'settings.view' },
]

// Route protection - กำหนด permission ที่ต้องมีสำหรับแต่ละ route
export const ROUTE_PERMISSIONS: Record<string, Permission[]> = {
  '/pos': ['pos.access'],
  '/pos/tables': ['pos.tables'],
  '/delivery': ['delivery.access'],
  '/dashboard': ['dashboard.view'],
  '/products': ['products.view'],
  '/reports': ['reports.view'],
  '/settings': ['settings.view'],
  '/settings/users': ['users.view'],
  '/kitchen': ['kitchen.access'],
}

// Helper functions
export function getPermissionsForRole(role: UserRole): Permission[] {
  return ROLE_PERMISSIONS[role] || []
}

export function hasPermission(userPermissions: Permission[], permission: Permission): boolean {
  return userPermissions.includes(permission)
}

export function hasAnyPermission(userPermissions: Permission[], permissions: Permission[]): boolean {
  return permissions.some(p => userPermissions.includes(p))
}

export function hasAllPermissions(userPermissions: Permission[], permissions: Permission[]): boolean {
  return permissions.every(p => userPermissions.includes(p))
}

export function canAccessRoute(userPermissions: Permission[], route: string): boolean {
  // หา route ที่ตรงกัน หรือ route ที่เป็น parent
  for (const [path, requiredPermissions] of Object.entries(ROUTE_PERMISSIONS)) {
    if (route === path || route.startsWith(path + '/')) {
      return hasAnyPermission(userPermissions, requiredPermissions)
    }
  }
  // ถ้าไม่มีการกำหนด permission ให้ผ่านได้
  return true
}

export function getMenuItemsForPermissions(userPermissions: Permission[]): MenuItem[] {
  return MENU_ITEMS.filter(item => hasPermission(userPermissions, item.permission))
}
