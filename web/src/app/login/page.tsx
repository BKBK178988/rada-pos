"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Eye, EyeOff, Store, User, Lock, ArrowLeft, UserPlus, KeyRound, CheckCircle2, Shield, Users } from "lucide-react"
import { useUserStore } from "@/store/user-store"
import { ROLE_INFO, UserRole } from "@/lib/roles"

type PageMode = "login" | "register" | "forgot" | "reset"

// Route mapping based on role
const ROLE_REDIRECT: Record<string, string> = {
  admin: "/dashboard",
  manager: "/dashboard", 
  cashier: "/pos",
}

export default function LoginPage() {
  const router = useRouter()
  const { login } = useUserStore()
  const [mode, setMode] = useState<PageMode>("login")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [loginSuccess, setLoginSuccess] = useState<{ role: UserRole; name: string } | null>(null)
  
  // Login form
  const [loginForm, setLoginForm] = useState({
    username: "",
    password: "",
  })
  
  // Register form
  const [registerForm, setRegisterForm] = useState({
    username: "",
    name: "",
    password: "",
    confirmPassword: "",
    pin: "",
  })
  
  // Forgot password form
  const [forgotForm, setForgotForm] = useState({
    username: "",
  })
  
  // Reset password form
  const [resetForm, setResetForm] = useState({
    username: "",
    pin: "",
    newPassword: "",
    confirmPassword: "",
  })

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "เข้าสู่ระบบไม่สำเร็จ")
      }

      // Save user data to store
      const { user, business, branch, roles, permissions, accessToken, refreshToken } = data.data
      
      login({
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
        },
        business: business || null,
        branch: branch || null,
        roles: roles || [],
        permissions: permissions || [],
        accessToken,
        refreshToken,
      })

      // Get primary role for redirect
      const primaryRole = (roles?.[0] || 'cashier').toLowerCase() as UserRole
      const displayName = user.displayName || user.username
      
      // Show success message with role
      setLoginSuccess({ role: primaryRole, name: displayName })
      
      // Redirect based on role after a short delay
      setTimeout(() => {
        const redirectPath = ROLE_REDIRECT[primaryRole] || '/pos'
        router.push(redirectPath)
      }, 1500)
      
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด")
      setIsLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    
    // Validate
    if (registerForm.password !== registerForm.confirmPassword) {
      setError("รหัสผ่านไม่ตรงกัน")
      return
    }
    
    if (registerForm.password.length < 4) {
      setError("รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร")
      return
    }
    
    if (registerForm.pin && registerForm.pin.length !== 4) {
      setError("PIN ต้องเป็นตัวเลข 4 หลัก")
      return
    }
    
    setIsLoading(true)

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: registerForm.username,
          name: registerForm.name,
          password: registerForm.password,
          pin: registerForm.pin || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "ลงทะเบียนไม่สำเร็จ")
      }

      setSuccess("ลงทะเบียนสำเร็จ! กรุณาเข้าสู่ระบบ")
      setRegisterForm({ username: "", name: "", password: "", confirmPassword: "", pin: "" })
      
      // Switch to login after 2 seconds
      setTimeout(() => {
        setMode("login")
        setSuccess("")
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด")
    } finally {
      setIsLoading(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setIsLoading(true)

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: forgotForm.username }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "ไม่พบผู้ใช้งาน")
      }

      // If user has PIN, allow reset
      if (data.hasPin) {
        setResetForm({ ...resetForm, username: forgotForm.username })
        setMode("reset")
        setSuccess("กรุณากรอก PIN เพื่อรีเซ็ตรหัสผ่าน")
      } else {
        setError("บัญชีนี้ไม่ได้ตั้ง PIN ไว้ กรุณาติดต่อผู้ดูแลระบบ")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด")
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setError("รหัสผ่านไม่ตรงกัน")
      return
    }
    
    if (resetForm.newPassword.length < 4) {
      setError("รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร")
      return
    }
    
    setIsLoading(true)

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: resetForm.username,
          pin: resetForm.pin,
          newPassword: resetForm.newPassword,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "รีเซ็ตรหัสผ่านไม่สำเร็จ")
      }

      setSuccess("รีเซ็ตรหัสผ่านสำเร็จ! กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่")
      setResetForm({ username: "", pin: "", newPassword: "", confirmPassword: "" })
      
      setTimeout(() => {
        setMode("login")
        setSuccess("")
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด")
    } finally {
      setIsLoading(false)
    }
  }

  // Render login success screen
  const renderLoginSuccess = () => (
    <div className="text-center py-8">
      <div className={`mx-auto mb-6 h-20 w-20 rounded-full flex items-center justify-center ${
        loginSuccess?.role === 'admin' ? 'bg-red-100' : 
        loginSuccess?.role === 'manager' ? 'bg-purple-100' : 'bg-blue-100'
      }`}>
        {loginSuccess?.role === 'admin' ? (
          <Shield className={`h-10 w-10 text-red-600`} />
        ) : loginSuccess?.role === 'manager' ? (
          <Users className={`h-10 w-10 text-purple-600`} />
        ) : (
          <User className={`h-10 w-10 text-blue-600`} />
        )}
      </div>
      
      <h3 className="text-xl font-bold text-gray-900 mb-2">
        ยินดีต้อนรับ!
      </h3>
      
      <p className="text-gray-600 mb-4">
        {loginSuccess?.name}
      </p>
      
      <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
        loginSuccess?.role === 'admin' ? 'bg-red-100 text-red-700' :
        loginSuccess?.role === 'manager' ? 'bg-purple-100 text-purple-700' :
        'bg-blue-100 text-blue-700'
      }`}>
        {loginSuccess?.role === 'admin' ? <Shield className="h-4 w-4" /> :
         loginSuccess?.role === 'manager' ? <Users className="h-4 w-4" /> :
         <User className="h-4 w-4" />}
        {ROLE_INFO[loginSuccess?.role || 'cashier'].label}
      </div>
      
      <p className="text-sm text-gray-500 mt-6 flex items-center justify-center gap-2">
        <span className="inline-block h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></span>
        กำลังเข้าสู่ระบบ...
      </p>
    </div>
  )

  const renderLogin = () => (
    <form onSubmit={handleLogin} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">ชื่อผู้ใช้</label>
        <Input
          type="text"
          placeholder="กรอกชื่อผู้ใช้"
          value={loginForm.username}
          onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
          leftIcon={<User className="h-4 w-4" />}
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">รหัสผ่าน</label>
        <Input
          type={showPassword ? "text" : "password"}
          placeholder="กรอกรหัสผ่าน"
          value={loginForm.password}
          onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="focus:outline-none">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          required
        />
      </div>

      <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
        เข้าสู่ระบบ
      </Button>

      <div className="flex justify-between text-sm pt-2">
        <button
          type="button"
          onClick={() => { setMode("register"); setError(""); setSuccess(""); }}
          className="text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
        >
          <UserPlus className="h-4 w-4" />
          ลงทะเบียน
        </button>
        <button
          type="button"
          onClick={() => { setMode("forgot"); setError(""); setSuccess(""); }}
          className="text-gray-500 hover:text-gray-700 hover:underline flex items-center gap-1"
        >
          <KeyRound className="h-4 w-4" />
          ลืมรหัสผ่าน?
        </button>
      </div>
    </form>
  )

  const renderRegister = () => (
    <form onSubmit={handleRegister} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-600 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      )}

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">ชื่อผู้ใช้ <span className="text-red-500">*</span></label>
        <Input
          type="text"
          placeholder="กรอกชื่อผู้ใช้ (ภาษาอังกฤษ)"
          value={registerForm.username}
          onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })}
          leftIcon={<User className="h-4 w-4" />}
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">ชื่อ-นามสกุล <span className="text-red-500">*</span></label>
        <Input
          type="text"
          placeholder="กรอกชื่อ-นามสกุล"
          value={registerForm.name}
          onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
          leftIcon={<User className="h-4 w-4" />}
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">รหัสผ่าน <span className="text-red-500">*</span></label>
        <Input
          type={showPassword ? "text" : "password"}
          placeholder="กรอกรหัสผ่าน (อย่างน้อย 4 ตัว)"
          value={registerForm.password}
          onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="focus:outline-none">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">ยืนยันรหัสผ่าน <span className="text-red-500">*</span></label>
        <Input
          type={showConfirmPassword ? "text" : "password"}
          placeholder="กรอกรหัสผ่านอีกครั้ง"
          value={registerForm.confirmPassword}
          onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="focus:outline-none">
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">
          PIN (4 หลัก) 
          <span className="text-gray-400 font-normal ml-1">- สำหรับกู้คืนรหัสผ่าน</span>
        </label>
        <Input
          type="password"
          placeholder="กรอก PIN 4 หลัก (ไม่บังคับ)"
          value={registerForm.pin}
          onChange={(e) => setRegisterForm({ ...registerForm, pin: e.target.value.replace(/[^0-9]/g, '').slice(0, 4) })}
          leftIcon={<KeyRound className="h-4 w-4" />}
          maxLength={4}
        />
        <p className="text-xs text-gray-500">* ใช้ PIN นี้เพื่อรีเซ็ตรหัสผ่านเมื่อลืม</p>
      </div>

      <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" size="lg" isLoading={isLoading}>
        <UserPlus className="h-4 w-4 mr-2" />
        ลงทะเบียน
      </Button>

      <button
        type="button"
        onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
        className="w-full text-center text-sm text-gray-500 hover:text-gray-700 flex items-center justify-center gap-1"
      >
        <ArrowLeft className="h-4 w-4" />
        กลับไปหน้าเข้าสู่ระบบ
      </button>
    </form>
  )

  const renderForgotPassword = () => (
    <form onSubmit={handleForgotPassword} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-600 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      )}

      <div className="text-center mb-4">
        <p className="text-sm text-gray-600">
          กรอกชื่อผู้ใช้ของคุณเพื่อตรวจสอบ
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">ชื่อผู้ใช้</label>
        <Input
          type="text"
          placeholder="กรอกชื่อผู้ใช้"
          value={forgotForm.username}
          onChange={(e) => setForgotForm({ ...forgotForm, username: e.target.value })}
          leftIcon={<User className="h-4 w-4" />}
          required
        />
      </div>

      <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600" size="lg" isLoading={isLoading}>
        <KeyRound className="h-4 w-4 mr-2" />
        ตรวจสอบบัญชี
      </Button>

      <button
        type="button"
        onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
        className="w-full text-center text-sm text-gray-500 hover:text-gray-700 flex items-center justify-center gap-1"
      >
        <ArrowLeft className="h-4 w-4" />
        กลับไปหน้าเข้าสู่ระบบ
      </button>
    </form>
  )

  const renderResetPassword = () => (
    <form onSubmit={handleResetPassword} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-600 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      )}

      <div className="text-center mb-4 p-3 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-700">
          รีเซ็ตรหัสผ่านสำหรับ: <strong>{resetForm.username}</strong>
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">PIN (4 หลัก) <span className="text-red-500">*</span></label>
        <Input
          type="password"
          placeholder="กรอก PIN ที่ตั้งไว้ตอนลงทะเบียน"
          value={resetForm.pin}
          onChange={(e) => setResetForm({ ...resetForm, pin: e.target.value.replace(/[^0-9]/g, '').slice(0, 4) })}
          leftIcon={<KeyRound className="h-4 w-4" />}
          maxLength={4}
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">รหัสผ่านใหม่ <span className="text-red-500">*</span></label>
        <Input
          type={showPassword ? "text" : "password"}
          placeholder="กรอกรหัสผ่านใหม่"
          value={resetForm.newPassword}
          onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="focus:outline-none">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">ยืนยันรหัสผ่านใหม่ <span className="text-red-500">*</span></label>
        <Input
          type={showConfirmPassword ? "text" : "password"}
          placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
          value={resetForm.confirmPassword}
          onChange={(e) => setResetForm({ ...resetForm, confirmPassword: e.target.value })}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="focus:outline-none">
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          required
        />
      </div>

      <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" size="lg" isLoading={isLoading}>
        <CheckCircle2 className="h-4 w-4 mr-2" />
        รีเซ็ตรหัสผ่าน
      </Button>

      <button
        type="button"
        onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
        className="w-full text-center text-sm text-gray-500 hover:text-gray-700 flex items-center justify-center gap-1"
      >
        <ArrowLeft className="h-4 w-4" />
        กลับไปหน้าเข้าสู่ระบบ
      </button>
    </form>
  )

  const getTitle = () => {
    switch (mode) {
      case "register": return "ลงทะเบียน"
      case "forgot": return "ลืมรหัสผ่าน"
      case "reset": return "รีเซ็ตรหัสผ่าน"
      default: return "Rada POS"
    }
  }

  const getDescription = () => {
    switch (mode) {
      case "register": return "สร้างบัญชีผู้ใช้ใหม่"
      case "forgot": return "ค้นหาบัญชีของคุณ"
      case "reset": return "ตั้งรหัสผ่านใหม่"
      default: return "ระบบจัดการจุดขายสำหรับทุกธุรกิจ"
    }
  }

  const getIcon = () => {
    switch (mode) {
      case "register": return <UserPlus className="h-8 w-8 text-white" />
      case "forgot": return <KeyRound className="h-8 w-8 text-white" />
      case "reset": return <Lock className="h-8 w-8 text-white" />
      default: return <Store className="h-8 w-8 text-white" />
    }
  }

  const getIconBg = () => {
    switch (mode) {
      case "register": return "bg-green-600"
      case "forgot": return "bg-orange-500"
      case "reset": return "bg-purple-600"
      default: return "bg-blue-600"
    }
  }

  // If login successful, show success screen
  if (loginSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 via-white to-purple-50 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-8">
            {renderLoginSuccess()}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 via-white to-purple-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${getIconBg()} transition-colors duration-300`}>
            {getIcon()}
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900">
            {getTitle()}
          </CardTitle>
          <CardDescription>
            {getDescription()}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {mode === "login" && renderLogin()}
          {mode === "register" && renderRegister()}
          {mode === "forgot" && renderForgotPassword()}
          {mode === "reset" && renderResetPassword()}
        </CardContent>
      </Card>

      <div className="fixed bottom-4 text-center text-sm text-gray-400">
        © 2024 Rada POS - All rights reserved
      </div>
    </div>
  )
}
