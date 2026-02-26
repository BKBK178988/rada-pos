import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const { username, name, password, pin } = await request.json()

    // Validate required fields
    if (!username || !name || !password) {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลให้ครบถ้วน" },
        { status: 400 }
      )
    }

    // Validate username format
    if (!/^[a-z0-9]+$/.test(username)) {
      return NextResponse.json(
        { error: "ชื่อผู้ใช้ต้องเป็นภาษาอังกฤษตัวเล็กและตัวเลขเท่านั้น" },
        { status: 400 }
      )
    }

    // Validate password length
    if (password.length < 4) {
      return NextResponse.json(
        { error: "รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร" },
        { status: 400 }
      )
    }

    // Validate PIN if provided
    if (pin && (pin.length !== 4 || !/^\d{4}$/.test(pin))) {
      return NextResponse.json(
        { error: "PIN ต้องเป็นตัวเลข 4 หลัก" },
        { status: 400 }
      )
    }

    // Check if username already exists
    const existingUser = await prisma.user.findUnique({
      where: { username },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "ชื่อผู้ใช้นี้มีอยู่แล้ว กรุณาเลือกชื่ออื่น" },
        { status: 400 }
      )
    }

    // Create new user
    // TODO: Hash password in production
    const user = await prisma.user.create({
      data: {
        username,
        name,
        password, // In production, use bcrypt to hash
        pin: pin || null,
        role: "cashier", // Default role for self-registered users
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      success: true,
      message: "ลงทะเบียนสำเร็จ",
      data: user,
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการลงทะเบียน" },
      { status: 500 }
    )
  }
}
