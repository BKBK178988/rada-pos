import { NextRequest, NextResponse } from "next/server"
import { generateAccessToken, generateRefreshToken } from "@/lib/auth"
import prisma from "@/lib/prisma"
import { getPermissionsForRole, UserRole } from "@/lib/roles"

// Default business & branch info (used until settings are loaded)
const DEFAULT_BUSINESS = {
  id: "default-business",
  businessCode: "RADAPOS",
  name: "Rada POS",
  businessType: "RESTAURANT",
  currency: "THB",
  language: "th",
  isVatRegistered: true,
}

const DEFAULT_BRANCH = {
  id: "default-branch",
  branchCode: "HQ",
  name: "สาขาหลัก",
}

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    if (!username || !password) {
      return NextResponse.json(
        { error: "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน" },
        { status: 400 }
      )
    }

    // Try to find user in database first
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        password: true,
        name: true,
        role: true,
        isActive: true,
      },
    })

    // Check database user
    if (user) {
      // Check if user is active
      if (!user.isActive) {
        return NextResponse.json(
          { error: "บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ" },
          { status: 401 }
        )
      }

      // Verify password (TODO: use bcrypt in production)
      if (user.password !== password) {
        return NextResponse.json(
          { error: "รหัสผ่านไม่ถูกต้อง" },
          { status: 401 }
        )
      }

      // Generate tokens for database user
      const accessToken = generateAccessToken({
        userId: user.id,
        username: user.username,
        email: `${user.username}@radapos.local`,
        businessId: DEFAULT_BUSINESS.id,
        branchId: DEFAULT_BRANCH.id,
        roles: [user.role.toUpperCase()],
      })

      const refreshToken = generateRefreshToken({
        userId: user.id,
      })

      // Get permissions for this role
      const role = user.role.toLowerCase() as UserRole
      const permissions = getPermissionsForRole(role)

      const response = NextResponse.json({
        success: true,
        message: "เข้าสู่ระบบสำเร็จ",
        data: {
          user: {
            id: user.id,
            username: user.username,
            displayName: user.name,
            userType: user.role.toUpperCase(),
            status: "ACTIVE",
          },
          business: DEFAULT_BUSINESS,
          branch: DEFAULT_BRANCH,
          roles: [user.role.toLowerCase()],
          permissions: permissions,
          accessToken,
          refreshToken,
        },
      })

      // Set HTTP-only cookies
      response.cookies.set("access_token", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7,
        path: "/",
      })

      response.cookies.set("refresh_token", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      })

      return response
    }

    // No user found in database
    return NextResponse.json(
      { error: "ไม่พบบัญชีผู้ใช้นี้ กรุณาลงทะเบียนหรือติดต่อผู้ดูแลระบบ" },
      { status: 401 }
    )
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" },
      { status: 500 }
    )
  }
}
