import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึง Beacon Promotions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const beaconId = searchParams.get("beaconId");
    const isActive = searchParams.get("isActive");
    const triggerType = searchParams.get("triggerType");

    const where: Record<string, unknown> = {};

    if (beaconId) where.beaconId = beaconId;
    if (isActive !== null) where.isActive = isActive === "true";
    if (triggerType) where.triggerType = triggerType;

    const promotions = await prisma.beaconPromotion.findMany({
      where,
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
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json(promotions);
  } catch (error) {
    console.error("Error fetching beacon promotions:", error);
    return NextResponse.json(
      { error: "Failed to fetch beacon promotions" },
      { status: 500 }
    );
  }
}

// POST - สร้าง Beacon Promotion
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate beacon exists
    const beacon = await prisma.beacon.findUnique({
      where: { id: body.beaconId },
    });

    if (!beacon) {
      return NextResponse.json(
        { error: "Beacon not found" },
        { status: 404 }
      );
    }

    const promotion = await prisma.beaconPromotion.create({
      data: {
        beaconId: body.beaconId,
        
        title: body.title,
        titleEn: body.titleEn || null,
        titleZh: body.titleZh || null,
        message: body.message || null,
        messageEn: body.messageEn || null,
        messageZh: body.messageZh || null,
        imageUrl: body.imageUrl || null,
        
        triggerType: body.triggerType || "enter",
        triggerDistance: body.triggerDistance ?? 2.0,
        dwellTime: body.dwellTime || null,
        
        discountType: body.discountType || null,
        discountValue: body.discountValue || null,
        productId: body.productId || null,
        
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        daysOfWeek: body.daysOfWeek ? JSON.stringify(body.daysOfWeek) : null,
        startTime: body.startTime || null,
        endTime: body.endTime || null,
        
        maxTriggerPerDay: body.maxTriggerPerDay ?? 1,
        maxTotalTrigger: body.maxTotalTrigger || null,
        
        isActive: body.isActive ?? true,
        priority: body.priority ?? 0,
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
    });

    return NextResponse.json(promotion, { status: 201 });
  } catch (error) {
    console.error("Error creating beacon promotion:", error);
    return NextResponse.json(
      { error: "Failed to create beacon promotion" },
      { status: 500 }
    );
  }
}
