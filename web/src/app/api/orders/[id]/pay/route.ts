import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// POST - ชำระเงินออเดอร์
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // ตรวจสอบออเดอร์
    const order = await prisma.order.findUnique({
      where: { id },
      include: { payments: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // สร้างการชำระเงิน
    const payment = await prisma.payment.create({
      data: {
        orderId: id,
        method: body.method,
        amount: body.amount,
        reference: body.reference,
        note: body.note,
      },
    });

    // คำนวณยอดที่จ่ายทั้งหมด
    const totalPaid = order.payments.reduce((sum, p) => sum + p.amount, 0) + body.amount;
    const changeAmount = totalPaid > order.total ? totalPaid - order.total : 0;

    // อัพเดทออเดอร์
    await prisma.order.update({
      where: { id },
      data: {
        paymentMethod: body.method,
        paidAmount: totalPaid,
        changeAmount,
        status: totalPaid >= order.total ? "paid" : order.status,
        paidAt: totalPaid >= order.total ? new Date() : undefined,
      },
    });

    // อัพเดทสถานะโต๊ะถ้าชำระเสร็จ
    if (totalPaid >= order.total && order.tableId) {
      await prisma.table.update({
        where: { id: order.tableId },
        data: { status: "cleaning" },
      });
    }

    // อัพเดทยอดลูกค้าถ้ามี
    if (totalPaid >= order.total && order.customerId) {
      await prisma.customer.update({
        where: { id: order.customerId },
        data: {
          totalSpent: { increment: order.total },
          visitCount: { increment: 1 },
        },
      });
    }

    return NextResponse.json({
      payment,
      totalPaid,
      changeAmount,
      isPaid: totalPaid >= order.total,
    });
  } catch (error) {
    console.error("Error processing payment:", error);
    return NextResponse.json({ error: "Failed to process payment" }, { status: 500 });
  }
}
