import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึง Beacon Events
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const beaconId = searchParams.get("beaconId");
    const customerId = searchParams.get("customerId");
    const userId = searchParams.get("userId");
    const eventType = searchParams.get("eventType");
    const limit = parseInt(searchParams.get("limit") || "100");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const where: Record<string, unknown> = {};

    if (beaconId) where.beaconId = beaconId;
    if (customerId) where.customerId = customerId;
    if (userId) where.userId = userId;
    if (eventType) where.eventType = eventType;

    if (from || to) {
      where.createdAt = {};
      if (from) (where.createdAt as Record<string, Date>).gte = new Date(from);
      if (to) (where.createdAt as Record<string, Date>).lte = new Date(to);
    }

    const events = await prisma.beaconEvent.findMany({
      where,
      include: {
        beacon: {
          select: {
            id: true,
            name: true,
            zoneId: true,
            tableId: true,
          },
        },
        customer: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json(events);
  } catch (error) {
    console.error("Error fetching beacon events:", error);
    return NextResponse.json(
      { error: "Failed to fetch beacon events" },
      { status: 500 }
    );
  }
}

// POST - บันทึก Beacon Event (จาก Mobile App)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Find beacon by ID or identifiers
    let beaconId = body.beaconId;

    if (!beaconId) {
      // Try to find beacon by iBeacon identifiers
      if (body.uuid && body.major !== undefined && body.minor !== undefined) {
        const beacon = await prisma.beacon.findFirst({
          where: {
            uuid: body.uuid,
            major: body.major,
            minor: body.minor,
            isActive: true,
          },
        });
        if (beacon) beaconId = beacon.id;
      }

      // Try to find by Eddystone identifiers
      if (!beaconId && body.namespaceId && body.instanceId) {
        const beacon = await prisma.beacon.findFirst({
          where: {
            namespaceId: body.namespaceId,
            instanceId: body.instanceId,
            isActive: true,
          },
        });
        if (beacon) beaconId = beacon.id;
      }
    }

    if (!beaconId) {
      return NextResponse.json(
        { error: "Beacon not found" },
        { status: 404 }
      );
    }

    // Create the event
    const event = await prisma.beaconEvent.create({
      data: {
        beaconId,
        eventType: body.eventType,
        customerId: body.customerId || null,
        userId: body.userId || null,
        deviceId: body.deviceId || null,
        rssi: body.rssi || null,
        distance: body.distance || null,
        accuracy: body.accuracy || null,
        metadata: body.metadata ? JSON.stringify(body.metadata) : null,
      },
      include: {
        beacon: {
          select: {
            id: true,
            name: true,
            zoneId: true,
            tableId: true,
            zone: { select: { id: true, name: true } },
            table: { select: { id: true, name: true } },
          },
        },
      },
    });

    // Update beacon lastSeen
    await prisma.beacon.update({
      where: { id: beaconId },
      data: { lastSeen: new Date() },
    });

    // Handle customer visit tracking
    if (body.customerId || body.deviceId) {
      await handleVisitTracking(
        body.customerId,
        body.deviceId,
        beaconId,
        body.eventType
      );
    }

    // Handle staff location tracking
    if (body.userId) {
      await handleStaffTracking(body.userId, beaconId, body.rssi, body.distance);
    }

    // Check for promotions to trigger
    const promotions = await getTriggeredPromotions(beaconId, body.eventType, body.distance);

    return NextResponse.json({
      event,
      promotions,
    });
  } catch (error) {
    console.error("Error creating beacon event:", error);
    return NextResponse.json(
      { error: "Failed to create beacon event" },
      { status: 500 }
    );
  }
}

// Helper: Handle customer visit tracking
async function handleVisitTracking(
  customerId: string | null,
  deviceId: string | null,
  beaconId: string,
  eventType: string
) {
  try {
    const beacon = await prisma.beacon.findUnique({
      where: { id: beaconId },
      select: { zoneId: true, tableId: true },
    });

    if (eventType === "enter") {
      // Check for existing active visit
      const existingVisit = await prisma.customerVisit.findFirst({
        where: {
          OR: [
            { customerId: customerId || undefined },
            { deviceId: deviceId || undefined },
          ],
          status: "active",
        },
      });

      if (!existingVisit) {
        // Create new visit
        await prisma.customerVisit.create({
          data: {
            customerId,
            deviceId,
            entryBeaconId: beaconId,
            currentZoneId: beacon?.zoneId,
            status: "active",
            zonesVisited: beacon?.zoneId ? JSON.stringify([beacon.zoneId]) : null,
            tablesVisited: beacon?.tableId ? JSON.stringify([beacon.tableId]) : null,
          },
        });
      } else {
        // Update existing visit with new zone/table
        const zonesVisited = existingVisit.zonesVisited
          ? JSON.parse(existingVisit.zonesVisited)
          : [];
        const tablesVisited = existingVisit.tablesVisited
          ? JSON.parse(existingVisit.tablesVisited)
          : [];

        if (beacon?.zoneId && !zonesVisited.includes(beacon.zoneId)) {
          zonesVisited.push(beacon.zoneId);
        }
        if (beacon?.tableId && !tablesVisited.includes(beacon.tableId)) {
          tablesVisited.push(beacon.tableId);
        }

        await prisma.customerVisit.update({
          where: { id: existingVisit.id },
          data: {
            currentZoneId: beacon?.zoneId,
            zonesVisited: JSON.stringify(zonesVisited),
            tablesVisited: JSON.stringify(tablesVisited),
          },
        });
      }
    } else if (eventType === "exit") {
      // End visit
      const visit = await prisma.customerVisit.findFirst({
        where: {
          OR: [
            { customerId: customerId || undefined },
            { deviceId: deviceId || undefined },
          ],
          status: "active",
        },
      });

      if (visit) {
        const dwellTime = Math.floor(
          (Date.now() - visit.entryTime.getTime()) / 1000
        );

        await prisma.customerVisit.update({
          where: { id: visit.id },
          data: {
            exitBeaconId: beaconId,
            exitTime: new Date(),
            dwellTime,
            status: "completed",
          },
        });
      }
    }
  } catch (error) {
    console.error("Error handling visit tracking:", error);
  }
}

// Helper: Handle staff location tracking
async function handleStaffTracking(
  userId: string,
  beaconId: string,
  rssi?: number,
  distance?: number
) {
  try {
    const beacon = await prisma.beacon.findUnique({
      where: { id: beaconId },
      select: { zoneId: true },
    });

    await prisma.staffLocation.upsert({
      where: { userId },
      update: {
        beaconId,
        zoneId: beacon?.zoneId,
        rssi: rssi || null,
        distance: distance || null,
        status: "active",
        lastUpdate: new Date(),
      },
      create: {
        userId,
        beaconId,
        zoneId: beacon?.zoneId,
        rssi: rssi || null,
        distance: distance || null,
        status: "active",
      },
    });
  } catch (error) {
    console.error("Error handling staff tracking:", error);
  }
}

// Helper: Get triggered promotions
async function getTriggeredPromotions(
  beaconId: string,
  eventType: string,
  distance?: number
) {
  try {
    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = now.toTimeString().slice(0, 5);

    const promotions = await prisma.beaconPromotion.findMany({
      where: {
        beaconId,
        isActive: true,
        triggerType: eventType,
        OR: [
          { startDate: null },
          { startDate: { lte: now } },
        ],
      },
      include: {
        beacon: {
          select: {
            id: true,
            name: true,
            zone: { select: { id: true, name: true } },
            table: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { priority: "desc" },
    });

    // Filter by active schedule and distance
    return promotions.filter((promo) => {
      // Check end date
      if (promo.endDate && promo.endDate < now) return false;

      // Check days of week
      if (promo.daysOfWeek) {
        const days = JSON.parse(promo.daysOfWeek);
        if (!days.includes(currentDay)) return false;
      }

      // Check time range
      if (promo.startTime && currentTime < promo.startTime) return false;
      if (promo.endTime && currentTime > promo.endTime) return false;

      // Check distance trigger
      if (promo.triggerDistance && distance) {
        if (distance > promo.triggerDistance) return false;
      }

      // Check max triggers
      if (promo.maxTotalTrigger && promo.triggerCount >= promo.maxTotalTrigger) {
        return false;
      }

      return true;
    });
  } catch (error) {
    console.error("Error getting triggered promotions:", error);
    return [];
  }
}
