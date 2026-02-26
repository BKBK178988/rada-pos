import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type RouteParams = {
  params: Promise<{ id: string }>;
};

// GET - ดึงข้อมูล Beacon ตาม ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const beacon = await prisma.beacon.findUnique({
      where: { id },
      include: {
        zone: { select: { id: true, name: true, color: true } },
        table: { select: { id: true, name: true, seats: true } },
        promotions: {
          where: { isActive: true },
          orderBy: { priority: "desc" },
        },
        events: {
          take: 50,
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: {
            events: true,
            promotions: true,
          },
        },
      },
    });

    if (!beacon) {
      return NextResponse.json(
        { error: "Beacon not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(beacon);
  } catch (error) {
    console.error("Error fetching beacon:", error);
    return NextResponse.json(
      { error: "Failed to fetch beacon" },
      { status: 500 }
    );
  }
}

// PUT - อัพเดท Beacon
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Check if beacon exists
    const existing = await prisma.beacon.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Beacon not found" },
        { status: 404 }
      );
    }

    const beacon = await prisma.beacon.update({
      where: { id },
      data: {
        name: body.name,
        type: body.type,
        
        // iBeacon
        uuid: body.uuid,
        major: body.major,
        minor: body.minor,
        
        // Eddystone
        namespaceId: body.namespaceId,
        instanceId: body.instanceId,
        eddystoneUrl: body.eddystoneUrl,
        
        // Location
        zoneId: body.zoneId,
        tableId: body.tableId,
        locationDesc: body.locationDesc,
        
        // Config
        txPower: body.txPower,
        interval: body.interval,
        batteryLevel: body.batteryLevel,
        
        isActive: body.isActive,
        lastSeen: body.lastSeen ? new Date(body.lastSeen) : undefined,
      },
      include: {
        zone: { select: { id: true, name: true } },
        table: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(beacon);
  } catch (error) {
    console.error("Error updating beacon:", error);
    return NextResponse.json(
      { error: "Failed to update beacon" },
      { status: 500 }
    );
  }
}

// DELETE - ลบ Beacon
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Check if beacon exists
    const existing = await prisma.beacon.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Beacon not found" },
        { status: 404 }
      );
    }

    await prisma.beacon.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting beacon:", error);
    return NextResponse.json(
      { error: "Failed to delete beacon" },
      { status: 500 }
    );
  }
}
