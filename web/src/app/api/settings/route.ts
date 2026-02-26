import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงการตั้งค่าทั้งหมด หรือตาม category
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const key = searchParams.get("key");

    if (key) {
      // ดึงค่าเดียว
      const setting = await prisma.settings.findUnique({
        where: { key },
      });
      
      if (!setting) {
        return NextResponse.json({ error: "Setting not found" }, { status: 404 });
      }
      
      return NextResponse.json({
        ...setting,
        value: JSON.parse(setting.value),
      });
    }

    const where = category ? { category } : {};
    const settings = await prisma.settings.findMany({ where });

    // แปลง value จาก JSON string เป็น object
    const parsed = settings.reduce((acc, s) => {
      acc[s.key] = JSON.parse(s.value);
      return acc;
    }, {} as Record<string, unknown>);

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

// POST - บันทึกการตั้งค่า
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { key, value, category = "general" } = body;

    if (!key || value === undefined) {
      return NextResponse.json({ error: "Key and value are required" }, { status: 400 });
    }

    const setting = await prisma.settings.upsert({
      where: { key },
      update: {
        value: JSON.stringify(value),
        category,
      },
      create: {
        key,
        value: JSON.stringify(value),
        category,
      },
    });

    return NextResponse.json({
      ...setting,
      value: JSON.parse(setting.value),
    });
  } catch (error) {
    console.error("Error saving setting:", error);
    return NextResponse.json({ error: "Failed to save setting" }, { status: 500 });
  }
}

// PUT - บันทึกหลายค่าพร้อมกัน
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { settings } = body;

    if (!Array.isArray(settings)) {
      return NextResponse.json({ error: "Settings array is required" }, { status: 400 });
    }

    const results = await Promise.all(
      settings.map(({ key, value, category = "general" }) =>
        prisma.settings.upsert({
          where: { key },
          update: {
            value: JSON.stringify(value),
            category,
          },
          create: {
            key,
            value: JSON.stringify(value),
            category,
          },
        })
      )
    );

    return NextResponse.json({ success: true, count: results.length });
  } catch (error) {
    console.error("Error saving settings:", error);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
