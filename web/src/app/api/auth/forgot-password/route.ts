import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json()

    if (!username) {
      return NextResponse.json(
        { error: "กรุณากรอกชื่อผู้ใช้" },
        { status: 400 }
      )
    }

    // Find user by username
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        pin: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: "ไม่พบบัญชีผู้ใช้นี้ในระบบ" },
        { status: 404 }
      )
    }

    // Check if user has PIN set
    const hasPin = !!user.pin

    return NextResponse.json({
      success: true,
      hasPin,
      username: user.username,
      name: user.name,
      message: hasPin 
        ? "พบบัญชีผู้ใช้ กรุณากรอก PIN เพื่อรีเซ็ตรหัสผ่าน"
        : "บัญชีนี้ไม่ได้ตั้ง PIN ไว้ กรุณาติดต่อผู้ดูแลระบบ",
    })
  } catch (error) {
    console.error("Forgot password error:", error)
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการตรวจสอบบัญชี" },
      { status: 500 }
    )
  }
}
