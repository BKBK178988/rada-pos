"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { 
  ArrowLeft, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Shield,
  User,
  Users as UsersIcon,
  Eye,
  EyeOff,
  Loader2,
  Check,
  Key,
} from "lucide-react"
import { RoleGuard } from "@/components/role-guard"
import { ROLE_INFO, UserRole } from "@/lib/roles"

interface UserData {
  id: string
  username: string
  name: string
  role: string
  isActive: boolean
  createdAt: string
}

export default function UsersManagementPage() {
  const router = useRouter()
  const [users, setUsers] = useState<UserData[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  
  // Modal states
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserData | null>(null)
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    name: "",
    role: "cashier" as UserRole,
    pin: "",
    isActive: true,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  // Reset password modal states
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false)
  const [resetPasswordUser, setResetPasswordUser] = useState<UserData | null>(null)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [resetPasswordError, setResetPasswordError] = useState("")
  const [resettingPassword, setResettingPassword] = useState(false)

  // Fetch users
  const fetchUsers = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/users")
      if (res.ok) {
        const data = await res.json()
        setUsers(data)
      }
    } catch (error) {
      console.error("Error fetching users:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  // Filter users
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesRole = roleFilter === "all" || user.role === roleFilter
    return matchesSearch && matchesRole
  })

  // Open add modal
  const handleAdd = () => {
    setEditingUser(null)
    setFormData({
      username: "",
      password: "",
      name: "",
      role: "cashier",
      pin: "",
      isActive: true,
    })
    setError("")
    setShowModal(true)
  }

  // Open edit modal
  const handleEdit = (user: UserData) => {
    setEditingUser(user)
    setFormData({
      username: user.username,
      password: "",
      name: user.name,
      role: user.role as UserRole,
      pin: "",
      isActive: user.isActive,
    })
    setError("")
    setShowModal(true)
  }

  // Save user
  const handleSave = async () => {
    if (!formData.username.trim() || !formData.name.trim()) {
      setError("กรุณากรอกข้อมูลให้ครบ")
      return
    }

    if (!editingUser && !formData.password.trim()) {
      setError("กรุณากรอกรหัสผ่าน")
      return
    }

    try {
      setSaving(true)
      setError("")

      const body: Record<string, unknown> = {
        username: formData.username,
        name: formData.name,
        role: formData.role,
        isActive: formData.isActive,
      }

      if (formData.password) {
        body.password = formData.password
      }
      if (formData.pin) {
        body.pin = formData.pin
      }

      const res = await fetch(
        editingUser ? `/api/users/${editingUser.id}` : "/api/users",
        {
          method: editingUser ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      )

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "เกิดข้อผิดพลาด")
      }

      await fetchUsers()
      setShowModal(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : "เกิดข้อผิดพลาด")
    } finally {
      setSaving(false)
    }
  }

  // Delete user
  const handleDelete = async (user: UserData) => {
    if (!confirm(`ต้องการลบผู้ใช้ "${user.name}" ใช่หรือไม่?`)) return

    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "DELETE",
      })

      if (res.ok) {
        await fetchUsers()
      }
    } catch (error) {
      console.error("Error deleting user:", error)
    }
  }

  // Open reset password modal
  const handleOpenResetPassword = (user: UserData) => {
    setResetPasswordUser(user)
    setNewPassword("")
    setConfirmPassword("")
    setResetPasswordError("")
    setShowNewPassword(false)
    setShowResetPasswordModal(true)
  }

  // Reset password
  const handleResetPassword = async () => {
    if (!resetPasswordUser) return

    // Validate
    if (!newPassword) {
      setResetPasswordError("กรุณากรอกรหัสผ่านใหม่")
      return
    }

    if (newPassword.length < 4) {
      setResetPasswordError("รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร")
      return
    }

    if (newPassword !== confirmPassword) {
      setResetPasswordError("รหัสผ่านไม่ตรงกัน")
      return
    }

    try {
      setResettingPassword(true)
      setResetPasswordError("")

      const res = await fetch(`/api/users/${resetPasswordUser.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "เกิดข้อผิดพลาด")
      }

      alert(`รีเซ็ตรหัสผ่านสำหรับ "${resetPasswordUser.name}" สำเร็จ`)
      setShowResetPasswordModal(false)
    } catch (error) {
      setResetPasswordError(error instanceof Error ? error.message : "เกิดข้อผิดพลาด")
    } finally {
      setResettingPassword(false)
    }
  }

  // Get role badge color
  const getRoleBadgeClass = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-700"
      case "manager":
        return "bg-purple-100 text-purple-700"
      case "cashier":
        return "bg-blue-100 text-blue-700"
      default:
        return "bg-gray-100 text-gray-700"
    }
  }

  return (
    <RoleGuard permission="users.view" showAccessDenied>
      <div className="min-h-screen bg-gray-100">
        {/* Header */}
        <header className="h-14 bg-blue-600 text-white flex items-center justify-between px-4 shadow-lg">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-2 hover:bg-blue-500 rounded-lg transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-xl font-bold">จัดการผู้ใช้งาน</h1>
          </div>
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 px-4 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-colors"
          >
            <Plus className="h-5 w-5" />
            เพิ่มผู้ใช้
          </button>
        </header>

        <div className="p-6">
          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อผู้ใช้..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Role Filter */}
              <div className="flex gap-2">
                <button
                  onClick={() => setRoleFilter("all")}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    roleFilter === "all"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  ทั้งหมด
                </button>
                {(["admin", "manager", "cashier"] as UserRole[]).map((role) => (
                  <button
                    key={role}
                    onClick={() => setRoleFilter(role)}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      roleFilter === role
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {ROLE_INFO[role].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Users List */}
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-12 text-center">
              <UsersIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">ไม่พบผู้ใช้งาน</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUsers.map((user) => (
                <div
                  key={user.id}
                  className={`bg-white rounded-xl shadow-sm p-4 border-2 ${
                    user.isActive ? "border-transparent" : "border-gray-200 opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-12 w-12 rounded-full flex items-center justify-center ${
                        user.role === "admin"
                          ? "bg-red-100"
                          : user.role === "manager"
                          ? "bg-purple-100"
                          : "bg-blue-100"
                      }`}>
                        {user.role === "admin" ? (
                          <Shield className={`h-6 w-6 text-red-600`} />
                        ) : (
                          <User className={`h-6 w-6 ${
                            user.role === "manager" ? "text-purple-600" : "text-blue-600"
                          }`} />
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-800">{user.name}</h3>
                        <p className="text-sm text-gray-500">@{user.username}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${getRoleBadgeClass(user.role)}`}>
                      {ROLE_INFO[user.role as UserRole]?.label || user.role}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className={`text-sm ${user.isActive ? "text-green-600" : "text-gray-400"}`}>
                      {user.isActive ? "● ใช้งานอยู่" : "○ ปิดการใช้งาน"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenResetPassword(user)}
                        className="p-2 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        title="รีเซ็ตรหัสผ่าน"
                      >
                        <Key className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleEdit(user)}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="แก้ไข"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(user)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="ลบ"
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

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <h2 className="text-xl font-bold text-gray-800">
                  {editingUser ? "แก้ไขผู้ใช้" : "เพิ่มผู้ใช้ใหม่"}
                </h2>
              </div>

              <div className="p-6 space-y-4">
                {error && (
                  <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                {/* Username */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ชื่อผู้ใช้ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="username"
                    disabled={!!editingUser}
                  />
                </div>

                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ชื่อ-นามสกุล <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="ชื่อ นามสกุล"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    รหัสผ่าน {!editingUser && <span className="text-red-500">*</span>}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder={editingUser ? "เว้นว่างถ้าไม่ต้องการเปลี่ยน" : "รหัสผ่าน"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                {/* PIN */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    รหัส PIN (สำหรับกู้รหัสผ่าน)
                  </label>
                  <input
                    type="text"
                    value={formData.pin}
                    onChange={(e) => setFormData({ ...formData, pin: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="6 หลัก"
                    maxLength={6}
                  />
                </div>

                {/* Role */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    บทบาท <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["admin", "manager", "cashier"] as UserRole[]).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setFormData({ ...formData, role })}
                        className={`p-3 rounded-lg border-2 transition-colors ${
                          formData.role === role
                            ? role === "admin"
                              ? "border-red-500 bg-red-50"
                              : role === "manager"
                              ? "border-purple-500 bg-purple-50"
                              : "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className={`mx-auto h-8 w-8 rounded-full flex items-center justify-center mb-1 ${
                          role === "admin" ? "bg-red-100" : role === "manager" ? "bg-purple-100" : "bg-blue-100"
                        }`}>
                          {role === "admin" ? (
                            <Shield className={`h-4 w-4 ${formData.role === role ? "text-red-600" : "text-gray-400"}`} />
                          ) : (
                            <User className={`h-4 w-4 ${
                              formData.role === role 
                                ? role === "manager" ? "text-purple-600" : "text-blue-600"
                                : "text-gray-400"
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

                {/* Active Status */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">สถานะการใช้งาน</span>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      formData.isActive ? "bg-green-500" : "bg-gray-300"
                    }`}
                  >
                    <div className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
                      formData.isActive ? "left-7" : "left-1"
                    }`} />
                  </button>
                </div>
              </div>

              <div className="p-6 border-t flex gap-3">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
                  disabled={saving}
                >
                  ยกเลิก
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      กำลังบันทึก...
                    </>
                  ) : (
                    <>
                      <Check className="h-5 w-5" />
                      บันทึก
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reset Password Modal */}
        {showResetPasswordModal && resetPasswordUser && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full">
              <div className="p-6 border-b">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center">
                    <Key className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">รีเซ็ตรหัสผ่าน</h2>
                    <p className="text-sm text-gray-500">สำหรับ: {resetPasswordUser.name}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {resetPasswordError && (
                  <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    {resetPasswordError}
                  </div>
                )}

                <div className="p-3 bg-amber-50 text-amber-700 rounded-lg text-sm">
                  <p className="font-medium">⚠️ คำเตือน</p>
                  <p>การรีเซ็ตรหัสผ่านจะทำให้ผู้ใช้ต้องใช้รหัสผ่านใหม่ในการเข้าสู่ระบบ</p>
                </div>

                {/* New Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    รหัสผ่านใหม่ <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                      placeholder="กรอกรหัสผ่านใหม่"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ยืนยันรหัสผ่าน <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                    />
                  </div>
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-xs text-red-500 mt-1">รหัสผ่านไม่ตรงกัน</p>
                  )}
                </div>
              </div>

              <div className="p-6 border-t flex gap-3">
                <button
                  onClick={() => setShowResetPasswordModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
                  disabled={resettingPassword}
                >
                  ยกเลิก
                </button>
                <button
                  onClick={handleResetPassword}
                  disabled={resettingPassword || !newPassword || newPassword !== confirmPassword}
                  className="flex-1 px-4 py-3 bg-amber-500 text-white rounded-xl font-medium hover:bg-amber-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {resettingPassword ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      กำลังรีเซ็ต...
                    </>
                  ) : (
                    <>
                      <Key className="h-5 w-5" />
                      รีเซ็ตรหัสผ่าน
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  )
}
