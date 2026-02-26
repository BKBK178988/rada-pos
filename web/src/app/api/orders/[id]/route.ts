import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET - ดึงออเดอร์ตาม ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        table: true,
        customer: true,
        user: { select: { id: true, name: true } },
        payments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("Error fetching order:", error);
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

// PUT - อัพเดทออเดอร์
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // ถ้ามี items ใหม่ ให้ลบของเก่าและเพิ่มใหม่
    if (body.items) {
      await prisma.orderItem.deleteMany({
        where: { orderId: id },
      });
    }

    const order = await prisma.order.update({
      where: { id },
      data: {
        tableId: body.tableId,
        customerId: body.customerId,
        orderType: body.orderType,
        subtotal: body.subtotal,
        discount: body.discount,
        discountType: body.discountType,
        serviceCharge: body.serviceCharge,
        vat: body.vat,
        total: body.total,
        paymentMethod: body.paymentMethod,
        paidAmount: body.paidAmount,
        changeAmount: body.changeAmount,
        status: body.status,
        paidAt: body.paidAt ? new Date(body.paidAt) : undefined,
        note: body.note,
        ...(body.items && {
          items: {
            create: body.items.map((item: {
              productId?: string;
              name: string;
              price: number;
              quantity: number;
              discount?: number;
              total: number;
              note?: string;
              status?: string;
            }) => ({
              productId: item.productId,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              discount: item.discount || 0,
              total: item.total,
              note: item.note,
              status: item.status || "pending",
            })),
          },
        }),
      },
      include: {
        items: { include: { product: true } },
        table: true,
        customer: true,
        payments: true,
      },
    });

    return NextResponse.json(order);
  } catch (error) {
    console.error("Error updating order:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}

// PATCH - อัพเดทบางฟิลด์ของออเดอร์
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Only update fields that are provided
    const updateData: Record<string, unknown> = {};
    if (body.status !== undefined) updateData.status = body.status;
    if (body.tableId !== undefined) updateData.tableId = body.tableId;
    if (body.customerId !== undefined) updateData.customerId = body.customerId;
    if (body.orderType !== undefined) updateData.orderType = body.orderType;
    if (body.subtotal !== undefined) updateData.subtotal = body.subtotal;
    if (body.total !== undefined) updateData.total = body.total;
    if (body.vat !== undefined) updateData.vat = body.vat;
    if (body.discount !== undefined) updateData.discount = body.discount;
    if (body.note !== undefined) updateData.note = body.note;
    if (body.paymentMethod !== undefined) updateData.paymentMethod = body.paymentMethod;
    if (body.paidAmount !== undefined) updateData.paidAmount = body.paidAmount;
    if (body.paidAt !== undefined) updateData.paidAt = new Date(body.paidAt);

    const order = await prisma.order.update({
      where: { id },
      data: updateData,
      include: {
        items: { include: { product: true } },
        table: true,
      },
    });

    return NextResponse.json(order);
  } catch (error) {
    console.error("Error patching order:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}

// DELETE - ลบออเดอร์
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // ดึงข้อมูลออเดอร์เพื่ออัพเดทโต๊ะ
    const order = await prisma.order.findUnique({
      where: { id },
      select: { tableId: true },
    });

    await prisma.order.delete({
      where: { id },
    });

    // อัพเดทสถานะโต๊ะ
    if (order?.tableId) {
      await prisma.table.update({
        where: { id: order.tableId },
        data: { status: "available" },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting order:", error);
    return NextResponse.json({ error: "Failed to delete order" }, { status: 500 });
  }
}
