import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงข้อมูล Customer Visits
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get("customerId");
    const deviceId = searchParams.get("deviceId");
    const status = searchParams.get("status");
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const limit = parseInt(searchParams.get("limit") || "100");

    const where: Record<string, unknown> = {};

    if (customerId) where.customerId = customerId;
    if (deviceId) where.deviceId = deviceId;
    if (status) where.status = status;

    if (from || to) {
      where.entryTime = {};
      if (from) (where.entryTime as Record<string, Date>).gte = new Date(from);
      if (to) (where.entryTime as Record<string, Date>).lte = new Date(to);
    }

    const visits = await prisma.customerVisit.findMany({
      where,
      orderBy: { entryTime: "desc" },
      take: limit,
    });

    // Enrich with customer data
    const enrichedVisits = await Promise.all(
      visits.map(async (visit) => {
        const customer = visit.customerId
          ? await prisma.customer.findUnique({
              where: { id: visit.customerId },
              select: { id: true, name: true, phone: true, membershipTier: true },
            })
          : null;

        return {
          ...visit,
          customer,
          zonesVisited: visit.zonesVisited ? JSON.parse(visit.zonesVisited) : [],
          tablesVisited: visit.tablesVisited ? JSON.parse(visit.tablesVisited) : [],
        };
      })
    );

    return NextResponse.json(enrichedVisits);
  } catch (error) {
    console.error("Error fetching customer visits:", error);
    return NextResponse.json(
      { error: "Failed to fetch customer visits" },
      { status: 500 }
    );
  }
}

// POST - บันทึก Customer Visit Event
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.customerId && !body.deviceId) {
      return NextResponse.json(
        { error: "Either customerId or deviceId is required" },
        { status: 400 }
      );
    }

    // Get zone from beacon
    let zoneId = body.zoneId;
    let tableId = null;

    if (body.beaconId) {
      const beacon = await prisma.beacon.findUnique({
        where: { id: body.beaconId },
        select: { zoneId: true, tableId: true },
      });
      if (beacon) {
        zoneId = beacon.zoneId || zoneId;
        tableId = beacon.tableId;
      }
    }

    if (body.eventType === "enter") {
      // Check for existing active visit
      const existingVisit = await prisma.customerVisit.findFirst({
        where: {
          OR: [
            { customerId: body.customerId || undefined },
            { deviceId: body.deviceId || undefined },
          ],
          status: "active",
        },
      });

      if (existingVisit) {
        // Update existing visit
        const zonesVisited = existingVisit.zonesVisited
          ? JSON.parse(existingVisit.zonesVisited)
          : [];
        const tablesVisited = existingVisit.tablesVisited
          ? JSON.parse(existingVisit.tablesVisited)
          : [];

        if (zoneId && !zonesVisited.includes(zoneId)) {
          zonesVisited.push(zoneId);
        }
        if (tableId && !tablesVisited.includes(tableId)) {
          tablesVisited.push(tableId);
        }

        const visit = await prisma.customerVisit.update({
          where: { id: existingVisit.id },
          data: {
            currentZoneId: zoneId,
            zonesVisited: JSON.stringify(zonesVisited),
            tablesVisited: JSON.stringify(tablesVisited),
          },
        });

        return NextResponse.json(visit);
      }

      // Create new visit
      const visit = await prisma.customerVisit.create({
        data: {
          customerId: body.customerId || null,
          deviceId: body.deviceId || null,
          entryBeaconId: body.beaconId || null,
          currentZoneId: zoneId || null,
          status: "active",
          zonesVisited: zoneId ? JSON.stringify([zoneId]) : null,
          tablesVisited: tableId ? JSON.stringify([tableId]) : null,
        },
      });

      // Increment customer visit count
      if (body.customerId) {
        await prisma.customer.update({
          where: { id: body.customerId },
          data: { visitCount: { increment: 1 } },
        });
      }

      return NextResponse.json(visit, { status: 201 });
    }

    if (body.eventType === "exit") {
      // End visit
      const visit = await prisma.customerVisit.findFirst({
        where: {
          OR: [
            { customerId: body.customerId || undefined },
            { deviceId: body.deviceId || undefined },
          ],
          status: "active",
        },
      });

      if (!visit) {
        return NextResponse.json(
          { error: "No active visit found" },
          { status: 404 }
        );
      }

      const dwellTime = Math.floor(
        (Date.now() - visit.entryTime.getTime()) / 1000
      );

      const updatedVisit = await prisma.customerVisit.update({
        where: { id: visit.id },
        data: {
          exitBeaconId: body.beaconId || null,
          exitTime: new Date(),
          dwellTime,
          status: "completed",
        },
      });

      return NextResponse.json(updatedVisit);
    }

    if (body.eventType === "move") {
      // Update current location
      const visit = await prisma.customerVisit.findFirst({
        where: {
          OR: [
            { customerId: body.customerId || undefined },
            { deviceId: body.deviceId || undefined },
          ],
          status: "active",
        },
      });

      if (!visit) {
        return NextResponse.json(
          { error: "No active visit found" },
          { status: 404 }
        );
      }

      const zonesVisited = visit.zonesVisited
        ? JSON.parse(visit.zonesVisited)
        : [];
      const tablesVisited = visit.tablesVisited
        ? JSON.parse(visit.tablesVisited)
        : [];

      if (zoneId && !zonesVisited.includes(zoneId)) {
        zonesVisited.push(zoneId);
      }
      if (tableId && !tablesVisited.includes(tableId)) {
        tablesVisited.push(tableId);
      }

      const updatedVisit = await prisma.customerVisit.update({
        where: { id: visit.id },
        data: {
          currentZoneId: zoneId,
          zonesVisited: JSON.stringify(zonesVisited),
          tablesVisited: JSON.stringify(tablesVisited),
        },
      });

      return NextResponse.json(updatedVisit);
    }

    return NextResponse.json(
      { error: "Invalid event type" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error processing customer visit:", error);
    return NextResponse.json(
      { error: "Failed to process customer visit" },
      { status: 500 }
    );
  }
}
