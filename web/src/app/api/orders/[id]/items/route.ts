import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// POST - เพิ่มรายการเข้าออเดอร์
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Check if order exists
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Add new items
    const items = body.items || [];
    const createdItems = await Promise.all(
      items.map((item: {
        productId?: string;
        name: string;
        price: number;
        quantity: number;
        total: number;
        note?: string;
      }) => 
        prisma.orderItem.create({
          data: {
            orderId: id,
            productId: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            total: item.total,
            note: item.note,
          }
        })
      )
    );

    // Calculate new totals
    const allItems = await prisma.orderItem.findMany({
      where: { orderId: id }
    });

    const subtotal = allItems.reduce((sum, item) => sum + item.total, 0);
    const vat = subtotal * 0.07;
    const total = subtotal + vat;

    // Update order totals
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        subtotal,
        vat,
        total,
        status: order.status === 'pending' ? 'confirmed' : order.status,
      },
      include: {
        items: { include: { product: true } },
        table: true,
      }
    });

    return NextResponse.json({
      order: updatedOrder,
      addedItems: createdItems
    }, { status: 201 });
  } catch (error) {
    console.error("Error adding items to order:", error);
    return NextResponse.json({ error: "Failed to add items" }, { status: 500 });
  }
}

// GET - ดึงรายการในออเดอร์
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const items = await prisma.orderItem.findMany({
      where: { orderId: id },
      include: { product: true },
      orderBy: { createdAt: 'asc' }
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error("Error fetching order items:", error);
    return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
  }
}
