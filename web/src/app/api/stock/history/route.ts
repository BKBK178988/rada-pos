import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงประวัติการเคลื่อนไหวสต๊อก
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");
    const type = searchParams.get("type");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const limit = parseInt(searchParams.get("limit") || "100");
    const page = parseInt(searchParams.get("page") || "1");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {};

    if (productId) {
      whereClause.productId = productId;
    }

    if (type && ['in', 'out', 'adjustment'].includes(type)) {
      whereClause.type = type;
    }

    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) {
        whereClause.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        whereClause.createdAt.lte = end;
      }
    }

    // นับจำนวนทั้งหมด
    const total = await prisma.inventoryLog.count({
      where: whereClause
    });

    const logs = await prisma.inventoryLog.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: (page - 1) * limit,
    });

    // ดึงข้อมูลสินค้าสำหรับ logs
    const productIds = [...new Set(logs.map(log => log.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { 
        id: true, 
        name: true, 
        sku: true,
        unit: true,
        imageUrl: true 
      },
    });

    const productMap = new Map(products.map(p => [p.id, p]));

    const logsWithProduct = logs.map(log => ({
      ...log,
      product: productMap.get(log.productId) || null,
      // แปลงประเภทเป็นภาษาไทย
      typeLabel: log.type === 'in' ? 'รับเข้า' : 
                 log.type === 'out' ? 'จ่ายออก' : 'ปรับยอด'
    }));

    return NextResponse.json({
      success: true,
      logs: logsWithProduct,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Error fetching stock history:", error);
    return NextResponse.json({ 
      success: false,
      error: "Failed to fetch stock history",
      logs: [],
      pagination: { total: 0, page: 1, limit: 100, totalPages: 0 }
    }, { status: 500 });
  }
}
