import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึง Beacons ทั้งหมด
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get("zoneId");
    const tableId = searchParams.get("tableId");
    const type = searchParams.get("type");
    const isActive = searchParams.get("isActive");

    const where: Record<string, unknown> = {};

    if (zoneId) where.zoneId = zoneId;
    if (tableId) where.tableId = tableId;
    if (type) where.type = type;
    if (isActive !== null) where.isActive = isActive === "true";

    const beacons = await prisma.beacon.findMany({
      where,
      include: {
        zone: {
          select: { id: true, name: true },
        },
        table: {
          select: { id: true, name: true },
        },
        _count: {
          select: {
            events: true,
            promotions: true,
          },
        },
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    return NextResponse.json(beacons);
  } catch (error) {
    console.error("Error fetching beacons:", error);
    return NextResponse.json(
      { error: "Failed to fetch beacons" },
      { status: 500 }
    );
  }
}

// POST - สร้าง Beacon ใหม่
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate based on type
    if (body.type === "ibeacon" || body.type === "both") {
      if (!body.uuid) {
        return NextResponse.json(
          { error: "UUID is required for iBeacon" },
          { status: 400 }
        );
      }
    }

    if (body.type === "eddystone" || body.type === "both") {
      if (!body.namespaceId && !body.eddystoneUrl) {
        return NextResponse.json(
          { error: "Namespace ID or URL is required for Eddystone" },
          { status: 400 }
        );
      }
    }

    const beacon = await prisma.beacon.create({
      data: {
        name: body.name,
        type: body.type || "ibeacon",
        
        // iBeacon
        uuid: body.uuid || null,
        major: body.major || null,
        minor: body.minor || null,
        
        // Eddystone
        namespaceId: body.namespaceId || null,
        instanceId: body.instanceId || null,
        eddystoneUrl: body.eddystoneUrl || null,
        
        // Location
        zoneId: body.zoneId || null,
        tableId: body.tableId || null,
        locationDesc: body.locationDesc || null,
        
        // Config
        txPower: body.txPower ?? -59,
        interval: body.interval ?? 100,
        
        isActive: body.isActive ?? true,
      },
      include: {
        zone: { select: { id: true, name: true } },
        table: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(beacon, { status: 201 });
  } catch (error) {
    console.error("Error creating beacon:", error);
    return NextResponse.json(
      { error: "Failed to create beacon" },
      { status: 500 }
    );
  }
}
