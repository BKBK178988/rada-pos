import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// POST - รีเซ็ตรหัสผ่านโดย Admin
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // ตรวจสอบ user ที่ต้องการรีเซ็ตรหัสผ่าน
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, username: true, role: true },
    });

    if (!user) {
      return NextResponse.json({ error: "ไม่พบผู้ใช้งาน" }, { status: 404 });
    }

    // ตรวจสอบรหัสผ่านใหม่
    if (!body.newPassword || body.newPassword.length < 4) {
      return NextResponse.json(
        { error: "รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร" },
        { status: 400 }
      );
    }

    // อัพเดทรหัสผ่าน (TODO: Hash password ก่อน production)
    await prisma.user.update({
      where: { id },
      data: { 
        password: body.newPassword, // ควร hash
      },
    });

    return NextResponse.json({ 
      success: true, 
      message: `รีเซ็ตรหัสผ่านสำหรับ ${user.username} สำเร็จ` 
    });
  } catch (error) {
    console.error("Error resetting password:", error);
    return NextResponse.json(
      { error: "ไม่สามารถรีเซ็ตรหัสผ่านได้" },
      { status: 500 }
    );
  }
}
