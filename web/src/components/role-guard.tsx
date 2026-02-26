"use client"

import { useUserStore } from "@/store/user-store"
import { Permission, hasPermission, hasAnyPermission, ROLE_INFO, UserRole } from "@/lib/roles"
import { useRouter } from "next/navigation"
import { useEffect, ReactNode } from "react"
import { Shield, Lock } from "lucide-react"

interface RoleGuardProps {
  children: ReactNode
  permission?: Permission
  permissions?: Permission[]
  requireAll?: boolean
  fallback?: ReactNode
  redirectTo?: string
  showAccessDenied?: boolean
}

/**
 * RoleGuard - Component สำหรับจำกัดการเข้าถึงตาม permission
 * 
 * ใช้งาน:
 * - permission: ต้องมี permission นี้
 * - permissions: ต้องมี permission อย่างน้อย 1 อัน (หรือทุกอันถ้า requireAll=true)
 * - fallback: แสดง component นี้ถ้าไม่มีสิทธิ์
 * - redirectTo: redirect ไปหน้านี้ถ้าไม่มีสิทธิ์
 * - showAccessDenied: แสดงหน้า Access Denied
 */
export function RoleGuard({
  children,
  permission,
  permissions,
  requireAll = false,
  fallback = null,
  redirectTo,
  showAccessDenied = false,
}: RoleGuardProps) {
  const router = useRouter()
  const { permissions: userPermissions, roles, isAuthenticated, isLoading } = useUserStore()

  // ตรวจสอบสิทธิ์
  const checkPermission = (): boolean => {
    // Admin มีสิทธิ์ทุกอย่าง
    if (roles.includes('admin')) {
      return true
    }

    // ตรวจสอบ single permission
    if (permission) {
      return hasPermission(userPermissions as Permission[], permission)
    }

    // ตรวจสอบ multiple permissions
    if (permissions && permissions.length > 0) {
      if (requireAll) {
        return permissions.every(p => hasPermission(userPermissions as Permission[], p))
      }
      return hasAnyPermission(userPermissions as Permission[], permissions)
    }

    // ถ้าไม่ได้กำหนด permission ให้ผ่านได้
    return true
  }

  const hasAccess = checkPermission()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login')
      return
    }

    if (!isLoading && !hasAccess && redirectTo) {
      router.push(redirectTo)
    }
  }, [isLoading, isAuthenticated, hasAccess, redirectTo, router])

  // กำลังโหลด
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // ไม่ได้ login
  if (!isAuthenticated) {
    return null
  }

  // มีสิทธิ์
  if (hasAccess) {
    return <>{children}</>
  }

  // ไม่มีสิทธิ์ - แสดงหน้า Access Denied
  if (showAccessDenied) {
    return <AccessDeniedPage />
  }

  // ไม่มีสิทธิ์ - แสดง fallback
  return <>{fallback}</>
}

/**
 * หน้าแสดงเมื่อไม่มีสิทธิ์เข้าถึง
 */
function AccessDeniedPage() {
  const router = useRouter()
  const { roles } = useUserStore()
  const userRole = roles[0] as UserRole
  const roleInfo = ROLE_INFO[userRole] || { label: 'ไม่ทราบ', color: 'gray' }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="h-8 w-8 text-red-600" />
          </div>
          
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            ไม่มีสิทธิ์เข้าถึง
          </h1>
          
          <p className="text-gray-500 mb-6">
            บัญชีของคุณไม่มีสิทธิ์เข้าถึงหน้านี้
          </p>
          
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full bg-${roleInfo.color}-100 text-${roleInfo.color}-700 mb-6`}>
            <Shield className="h-4 w-4" />
            <span className="text-sm font-medium">บทบาท: {roleInfo.label}</span>
          </div>
          
          <div className="space-y-3">
            <button
              onClick={() => router.back()}
              className="w-full px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"
            >
              ย้อนกลับ
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Hook สำหรับตรวจสอบ permission
 */
export function useHasPermission(permission: Permission): boolean {
  const { permissions: userPermissions, roles } = useUserStore()
  
  if (roles.includes('admin')) {
    return true
  }
  
  return hasPermission(userPermissions as Permission[], permission)
}

/**
 * Hook สำหรับตรวจสอบ role
 */
export function useHasRole(role: UserRole): boolean {
  const { roles } = useUserStore()
  return roles.includes(role)
}

/**
 * Hook สำหรับ get current role
 */
export function useCurrentRole(): UserRole | null {
  const { roles } = useUserStore()
  return (roles[0] as UserRole) || null
}
