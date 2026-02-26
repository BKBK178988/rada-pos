import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET - ดึงโต๊ะตาม ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const table = await prisma.table.findUnique({
      where: { id },
      include: {
        zone: true,
        orders: {
          where: {
            status: { in: ["pending", "confirmed", "preparing", "ready", "served"] },
          },
          include: {
            items: { include: { product: true } },
          },
        },
      },
    });

    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    return NextResponse.json(table);
  } catch (error) {
    console.error("Error fetching table:", error);
    return NextResponse.json({ error: "Failed to fetch table" }, { status: 500 });
  }
}

// PUT - อัพเดทโต๊ะ
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const table = await prisma.table.update({
      where: { id },
      data: {
        zoneId: body.zoneId,
        name: body.name,
        seats: body.seats,
        status: body.status,
        sortOrder: body.sortOrder,
        isActive: body.isActive,
      },
      include: { zone: true },
    });

    return NextResponse.json(table);
  } catch (error) {
    console.error("Error updating table:", error);
    return NextResponse.json({ error: "Failed to update table" }, { status: 500 });
  }
}

// PATCH - อัพเดทบางฟิลด์ของโต๊ะ
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Only update fields that are provided
    const updateData: Record<string, unknown> = {};
    if (body.status !== undefined) updateData.status = body.status;
    if (body.name !== undefined) updateData.name = body.name;
    if (body.seats !== undefined) updateData.seats = body.seats;
    if (body.zoneId !== undefined) updateData.zoneId = body.zoneId;
    if (body.sortOrder !== undefined) updateData.sortOrder = body.sortOrder;
    if (body.isActive !== undefined) updateData.isActive = body.isActive;

    const table = await prisma.table.update({
      where: { id },
      data: updateData,
      include: { zone: true },
    });

    return NextResponse.json(table);
  } catch (error) {
    console.error("Error patching table:", error);
    return NextResponse.json({ error: "Failed to update table" }, { status: 500 });
  }
}

// DELETE - ลบโต๊ะ
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    await prisma.table.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting table:", error);
    return NextResponse.json({ error: "Failed to delete table" }, { status: 500 });
  }
}
