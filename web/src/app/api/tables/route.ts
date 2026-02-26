import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงโต๊ะทั้งหมด
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get("zoneId");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = { isActive: true };
    if (zoneId) where.zoneId = zoneId;
    if (status) where.status = status;

    const tables = await prisma.table.findMany({
      where,
      include: {
        zone: true,
        orders: {
          where: {
            status: { in: ["pending", "confirmed", "preparing", "ready", "served"] },
          },
          include: {
            items: true,
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    return NextResponse.json(tables);
  } catch (error) {
    console.error("Error fetching tables:", error);
    return NextResponse.json({ error: "Failed to fetch tables" }, { status: 500 });
  }
}

// POST - เพิ่มโต๊ะใหม่
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const table = await prisma.table.create({
      data: {
        zoneId: body.zoneId,
        name: body.name,
        seats: body.seats || 4,
        status: body.status || "available",
        sortOrder: body.sortOrder || 0,
        isActive: body.isActive ?? true,
      },
      include: { zone: true },
    });

    return NextResponse.json(table, { status: 201 });
  } catch (error) {
    console.error("Error creating table:", error);
    return NextResponse.json({ error: "Failed to create table" }, { status: 500 });
  }
}
