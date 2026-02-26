import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงตำแหน่งพนักงานทั้งหมด
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get("zoneId");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {};

    if (zoneId) where.zoneId = zoneId;
    if (status) where.status = status;

    // Get staff locations with user info
    const locations = await prisma.staffLocation.findMany({
      where,
      orderBy: { lastUpdate: "desc" },
    });

    // Enrich with user, zone, and beacon data
    const enrichedLocations = await Promise.all(
      locations.map(async (loc) => {
        const [user, zone, beacon] = await Promise.all([
          prisma.user.findUnique({
            where: { id: loc.userId },
            select: { id: true, name: true, role: true },
          }),
          loc.zoneId
            ? prisma.zone.findUnique({
                where: { id: loc.zoneId },
                select: { id: true, name: true, color: true },
              })
            : null,
          loc.beaconId
            ? prisma.beacon.findUnique({
                where: { id: loc.beaconId },
                select: { id: true, name: true },
              })
            : null,
        ]);

        return {
          ...loc,
          user,
          zone,
          beacon,
        };
      })
    );

    return NextResponse.json(enrichedLocations);
  } catch (error) {
    console.error("Error fetching staff locations:", error);
    return NextResponse.json(
      { error: "Failed to fetch staff locations" },
      { status: 500 }
    );
  }
}

// POST - อัพเดทตำแหน่งพนักงาน
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: body.userId },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Get zone from beacon if not provided
    let zoneId = body.zoneId;
    if (!zoneId && body.beaconId) {
      const beacon = await prisma.beacon.findUnique({
        where: { id: body.beaconId },
        select: { zoneId: true },
      });
      zoneId = beacon?.zoneId;
    }

    const location = await prisma.staffLocation.upsert({
      where: { userId: body.userId },
      update: {
        beaconId: body.beaconId || null,
        zoneId: zoneId || null,
        rssi: body.rssi || null,
        distance: body.distance || null,
        status: body.status || "active",
        lastUpdate: new Date(),
      },
      create: {
        userId: body.userId,
        beaconId: body.beaconId || null,
        zoneId: zoneId || null,
        rssi: body.rssi || null,
        distance: body.distance || null,
        status: body.status || "active",
      },
    });

    return NextResponse.json(location);
  } catch (error) {
    console.error("Error updating staff location:", error);
    return NextResponse.json(
      { error: "Failed to update staff location" },
      { status: 500 }
    );
  }
}

// PUT - อัพเดทสถานะพนักงาน (offline, break, etc.)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const location = await prisma.staffLocation.update({
      where: { userId: body.userId },
      data: {
        status: body.status,
        lastUpdate: new Date(),
      },
    });

    return NextResponse.json(location);
  } catch (error) {
    console.error("Error updating staff status:", error);
    return NextResponse.json(
      { error: "Failed to update staff status" },
      { status: 500 }
    );
  }
}
