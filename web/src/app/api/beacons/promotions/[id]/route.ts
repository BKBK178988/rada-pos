import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type RouteParams = {
  params: Promise<{ id: string }>;
};

// GET - ดึงข้อมูล Promotion ตาม ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const promotion = await prisma.beaconPromotion.findUnique({
      where: { id },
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

    if (!promotion) {
      return NextResponse.json(
        { error: "Promotion not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(promotion);
  } catch (error) {
    console.error("Error fetching promotion:", error);
    return NextResponse.json(
      { error: "Failed to fetch promotion" },
      { status: 500 }
    );
  }
}

// PUT - อัพเดท Promotion
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.beaconPromotion.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Promotion not found" },
        { status: 404 }
      );
    }

    const promotion = await prisma.beaconPromotion.update({
      where: { id },
      data: {
        title: body.title,
        titleEn: body.titleEn,
        titleZh: body.titleZh,
        message: body.message,
        messageEn: body.messageEn,
        messageZh: body.messageZh,
        imageUrl: body.imageUrl,
        
        triggerType: body.triggerType,
        triggerDistance: body.triggerDistance,
        dwellTime: body.dwellTime,
        
        discountType: body.discountType,
        discountValue: body.discountValue,
        productId: body.productId,
        
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        daysOfWeek: body.daysOfWeek ? JSON.stringify(body.daysOfWeek) : null,
        startTime: body.startTime,
        endTime: body.endTime,
        
        maxTriggerPerDay: body.maxTriggerPerDay,
        maxTotalTrigger: body.maxTotalTrigger,
        
        isActive: body.isActive,
        priority: body.priority,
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

    return NextResponse.json(promotion);
  } catch (error) {
    console.error("Error updating promotion:", error);
    return NextResponse.json(
      { error: "Failed to update promotion" },
      { status: 500 }
    );
  }
}

// DELETE - ลบ Promotion
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.beaconPromotion.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Promotion not found" },
        { status: 404 }
      );
    }

    await prisma.beaconPromotion.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting promotion:", error);
    return NextResponse.json(
      { error: "Failed to delete promotion" },
      { status: 500 }
    );
  }
}

// POST - Increment trigger count
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const promotion = await prisma.beaconPromotion.update({
      where: { id },
      data: {
        triggerCount: { increment: 1 },
      },
    });

    return NextResponse.json(promotion);
  } catch (error) {
    console.error("Error incrementing trigger count:", error);
    return NextResponse.json(
      { error: "Failed to increment trigger count" },
      { status: 500 }
    );
  }
}
