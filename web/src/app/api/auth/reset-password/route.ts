import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const { username, pin, newPassword } = await request.json()

    // Validate required fields
    if (!username || !pin || !newPassword) {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลให้ครบถ้วน" },
        { status: 400 }
      )
    }

    // Validate new password
    if (newPassword.length < 4) {
      return NextResponse.json(
        { error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร" },
        { status: 400 }
      )
    }

    // Find user by username
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        pin: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: "ไม่พบบัญชีผู้ใช้นี้" },
        { status: 404 }
      )
    }

    // Check if user has PIN
    if (!user.pin) {
      return NextResponse.json(
        { error: "บัญชีนี้ไม่ได้ตั้ง PIN ไว้ กรุณาติดต่อผู้ดูแลระบบ" },
        { status: 400 }
      )
    }

    // Verify PIN
    if (user.pin !== pin) {
      return NextResponse.json(
        { error: "PIN ไม่ถูกต้อง กรุณาลองใหม่" },
        { status: 401 }
      )
    }

    // Update password
    // TODO: Hash password in production
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: newPassword, // In production, use bcrypt to hash
      },
    })

    return NextResponse.json({
      success: true,
      message: "รีเซ็ตรหัสผ่านสำเร็จ กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่",
    })
  } catch (error) {
    console.error("Reset password error:", error)
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการรีเซ็ตรหัสผ่าน" },
      { status: 500 }
    )
  }
}
