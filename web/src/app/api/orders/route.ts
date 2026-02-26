import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// สร้างเลขออเดอร์
function generateOrderNumber(): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = (now.getMonth() + 1).toString().padStart(2, "0");
  const day = now.getDate().toString().padStart(2, "0");
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
  return `ORD${year}${month}${day}${random}`;
}

// GET - ดึงออเดอร์
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const tableId = searchParams.get("tableId");
    const date = searchParams.get("date");
    const limit = searchParams.get("limit");

    const where: Record<string, unknown> = {};

    if (status) where.status = status;
    if (tableId) where.tableId = tableId;
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      where.createdAt = {
        gte: startDate,
        lt: endDate,
      };
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: { product: true },
        },
        table: true,
        customer: true,
        user: { select: { id: true, name: true } },
        payments: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit ? parseInt(limit) : undefined,
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

// POST - สร้างออเดอร์ใหม่
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // สร้างออเดอร์
    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        tableId: body.tableId,
        customerId: body.customerId,
        userId: body.userId,
        orderType: body.orderType || "dine_in",
        subtotal: body.subtotal || 0,
        discount: body.discount || 0,
        discountType: body.discountType,
        serviceCharge: body.serviceCharge || 0,
        vat: body.vat || 0,
        total: body.total || 0,
        status: body.status || "pending",
        note: body.note,
        items: {
          create: (body.items || []).map((item: {
            productId?: string;
            name: string;
            price: number;
            quantity: number;
            discount?: number;
            total: number;
            note?: string;
          }) => ({
            productId: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            discount: item.discount || 0,
            total: item.total,
            note: item.note,
          })),
        },
      },
      include: {
        items: { include: { product: true } },
        table: true,
        customer: true,
      },
    });

    // อัพเดทสถานะโต๊ะถ้ามี
    if (body.tableId) {
      await prisma.table.update({
        where: { id: body.tableId },
        data: { status: "occupied" },
      });
      
      // Send NEW_ORDER notification for table orders (only if items exist)
      if (body.items && body.items.length > 0 && !body.skipNotification) {
        const table = await prisma.table.findUnique({ where: { id: body.tableId } });
        if (table) {
          // Store notification in memory via internal API call
          const origin = request.headers.get("origin") || request.nextUrl.origin;
          try {
            await fetch(`${origin}/api/notifications`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: 'NEW_ORDER',
                tableId: body.tableId,
                tableName: table.name,
                message: `โต๊ะ ${table.name} สั่งอาหาร ${body.items.length} รายการ`,
                orderIds: [order.id]
              })
            });
          } catch (notifError) {
            console.error('Failed to send notification:', notifError);
          }
        }
      }
    }

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("Error creating order:", error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
