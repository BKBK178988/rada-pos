"use client"

import { useUserStore } from "@/store/user-store"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { 
  Home, 
  ShoppingCart, 
  Package, 
  FileText, 
  Settings, 
  LogOut,
  UtensilsCrossed,
  Truck,
  Users,
  Shield,
  ChevronLeft,
  ChevronRight,
  X,
  Utensils,
} from "lucide-react"
import { Permission, hasPermission, ROLE_INFO, UserRole, getPermissionsForRole } from "@/lib/roles"
import { useState } from "react"

interface MenuItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  permission: Permission
}

const MENU_ITEMS: MenuItem[] = [
  { href: '/pos', label: 'ขายหน้าร้าน', icon: ShoppingCart, permission: 'pos.access' },
  { href: '/pos/tables', label: 'จัดการโต๊ะ', icon: UtensilsCrossed, permission: 'pos.tables' },
  { href: '/kitchen', label: 'หน้าจอครัว', icon: Utensils, permission: 'kitchen.access' },
  { href: '/delivery', label: 'เดลิเวอรี่', icon: Truck, permission: 'delivery.access' },
  { href: '/dashboard', label: 'แดชบอร์ด', icon: Home, permission: 'dashboard.view' },
  { href: '/products', label: 'สินค้าและคลังสินค้า', icon: Package, permission: 'products.view' },
  { href: '/reports', label: 'รายงาน', icon: FileText, permission: 'reports.view' },
  { href: '/settings', label: 'ตั้งค่า', icon: Settings, permission: 'settings.view' },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}

export function Sidebar({ isOpen, onClose, collapsed = false, onToggleCollapse }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, roles, permissions: userPermissions, logout } = useUserStore()
  
  const userRole = (roles[0] as UserRole) || 'cashier'
  const roleInfo = ROLE_INFO[userRole] || { label: 'ผู้ใช้งาน', color: 'gray' }

  // คำนวณ permission จาก role โดยตรง (ไม่พึ่ง cached permissions ใน session)
  const effectivePermissions = getPermissionsForRole(userRole)

  // กรอง menu ตาม permission
  const filteredMenu = MENU_ITEMS.filter(item => {
    if (roles.includes('admin')) return true
    return hasPermission(effectivePermissions as Permission[], item.permission)
  })

  const handleLogout = () => {
    logout()
    // Clear cookies
    document.cookie = 'access_token=; Max-Age=0; path=/'
    document.cookie = 'refresh_token=; Max-Age=0; path=/'
    router.push('/login')
  }

  const isActive = (href: string) => {
    if (href === '/dashboard' && pathname === '/dashboard') return true
    if (href !== '/dashboard' && pathname.startsWith(href)) return true
    return false
  }

  const getRoleBadgeColor = () => {
    switch (userRole) {
      case 'admin':
        return 'bg-red-100 text-red-700'
      case 'manager':
        return 'bg-purple-100 text-purple-700'
      case 'cashier':
        return 'bg-blue-100 text-blue-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  // Mobile overlay
  if (!isOpen) return null

  return (
    <>
      {/* Overlay for mobile */}
      <div 
        className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className={`fixed left-0 top-0 h-full bg-white border-r shadow-lg flex flex-col z-50 transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-72'
      }`}>
        {/* Header */}
        <div className="h-14 bg-green-500 text-white flex items-center justify-between px-4">
          {!collapsed && (
            <h1 className="text-xl font-bold">Rada POS</h1>
          )}
          <div className="flex items-center gap-2">
            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="p-2 hover:bg-green-400 rounded-lg transition-colors hidden lg:block"
              >
                {collapsed ? (
                  <ChevronRight className="h-5 w-5" />
                ) : (
                  <ChevronLeft className="h-5 w-5" />
                )}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-green-400 rounded-lg transition-colors lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* User Info */}
        {!collapsed && (
          <div className="p-4 border-b">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center">
                <Shield className="h-5 w-5 text-green-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-800 truncate">
                  {user?.displayName || user?.username || 'ผู้ใช้งาน'}
                </p>
                <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${getRoleBadgeColor()}`}>
                  {roleInfo.label}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Menu Items */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {filteredMenu.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)
            
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  active 
                    ? 'bg-green-50 text-green-600 font-medium' 
                    : 'text-gray-600 hover:bg-gray-50'
                } ${collapsed ? 'justify-center' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            )
          })}

          {/* Admin only: User Management */}
          {roles.includes('admin') && (
            <Link
              href="/settings/users"
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                pathname.startsWith('/settings/users')
                  ? 'bg-green-50 text-green-600 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              } ${collapsed ? 'justify-center' : ''}`}
              title={collapsed ? 'จัดการผู้ใช้' : undefined}
            >
              <Users className="h-5 w-5 shrink-0" />
              {!collapsed && <span>จัดการผู้ใช้</span>}
            </Link>
          )}
        </nav>
        
        {/* Logout */}
        <div className="p-4 border-t">
          <button
            onClick={handleLogout}
            className={`flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg w-full transition-colors ${
              collapsed ? 'justify-center' : ''
            }`}
            title={collapsed ? 'ออกจากระบบ' : undefined}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span>ออกจากระบบ</span>}
          </button>
        </div>
      </div>
    </>
  )
}

/**
 * Hook สำหรับควบคุม Sidebar
 */
export function useSidebar() {
  const [isOpen, setIsOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  return {
    isOpen,
    collapsed,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen(!isOpen),
    toggleCollapse: () => setCollapsed(!collapsed),
  }
}
