import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงโซนทั้งหมด
export async function GET() {
  try {
    const zones = await prisma.zone.findMany({
      where: { isActive: true },
      include: {
        tables: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    return NextResponse.json(zones);
  } catch (error) {
    console.error("Error fetching zones:", error);
    return NextResponse.json({ error: "Failed to fetch zones" }, { status: 500 });
  }
}

// POST - เพิ่มโซนใหม่
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const zone = await prisma.zone.create({
      data: {
        name: body.name,
        color: body.color,
        sortOrder: body.sortOrder || 0,
        isActive: body.isActive ?? true,
      },
    });

    return NextResponse.json(zone, { status: 201 });
  } catch (error) {
    console.error("Error creating zone:", error);
    return NextResponse.json({ error: "Failed to create zone" }, { status: 500 });
  }
}
