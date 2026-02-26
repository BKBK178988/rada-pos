import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงข้อมูลสต๊อกสินค้าทั้งหมด
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lowStock = searchParams.get("lowStock") === "true";
    const outOfStock = searchParams.get("outOfStock") === "true";
    const search = searchParams.get("search") || "";
    const categoryId = searchParams.get("categoryId");
    const trackStockOnly = searchParams.get("trackStockOnly") === "true";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {
      isActive: true,
    };

    // กรองเฉพาะสินค้าที่ติดตามสต๊อก (ถ้าต้องการ)
    if (trackStockOnly) {
      whereClause.trackStock = true;
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { barcode: { contains: search } },
      ];
    }

    if (categoryId) {
      whereClause.categoryId = categoryId;
    }

    // ดึงสินค้าทั้งหมดก่อน
    let products = await prisma.product.findMany({
      where: whereClause,
      include: { 
        category: {
          select: {
            id: true,
            name: true,
          }
        }
      },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
    });

    // กรองเฉพาะสินค้าใกล้หมด (stock <= minStock และ stock > 0)
    if (lowStock) {
      products = products.filter(p => p.stock <= p.minStock && p.stock > 0);
    }

    // กรองเฉพาะสินค้าหมด (stock = 0)
    if (outOfStock) {
      products = products.filter(p => p.stock === 0);
    }

    // สรุปสถิติ - ดึงข้อมูลใหม่ทุกครั้ง
    const allProducts = await prisma.product.findMany({
      where: { isActive: true },
    });

    const stats = {
      totalProducts: allProducts.length,
      lowStockProducts: allProducts.filter(p => p.stock > 0 && p.stock <= p.minStock).length,
      outOfStockProducts: allProducts.filter(p => p.stock === 0).length,
      totalValue: allProducts.reduce((sum, p) => sum + (p.stock * (p.cost || 0)), 0),
    };

    return NextResponse.json({ 
      success: true,
      products, 
      stats,
      count: products.length 
    });
  } catch (error) {
    console.error("Error fetching stock:", error);
    return NextResponse.json({ 
      success: false,
      error: "Failed to fetch stock",
      products: [],
      stats: {
        totalProducts: 0,
        lowStockProducts: 0,
        outOfStockProducts: 0,
        totalValue: 0,
      }
    }, { status: 500 });
  }
}

// POST - ปรับปรุงสต๊อก
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, type, quantity, reason, reference } = body;

    // Validation
    if (!productId) {
      return NextResponse.json(
        { success: false, error: "กรุณาระบุรหัสสินค้า" },
        { status: 400 }
      );
    }

    if (!type || !['in', 'out', 'adjustment'].includes(type)) {
      return NextResponse.json(
        { success: false, error: "ประเภทการปรับสต๊อกไม่ถูกต้อง (in/out/adjustment)" },
        { status: 400 }
      );
    }

    const qty = parseInt(String(quantity));
    if (isNaN(qty) || qty < 0) {
      return NextResponse.json(
        { success: false, error: "จำนวนต้องเป็นตัวเลขที่ไม่ติดลบ" },
        { status: 400 }
      );
    }

    // ดึงข้อมูลสินค้าปัจจุบัน
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { category: true }
    });

    if (!product) {
      return NextResponse.json(
        { success: false, error: "ไม่พบสินค้าที่ระบุ" }, 
        { status: 404 }
      );
    }

    if (!product.isActive) {
      return NextResponse.json(
        { success: false, error: "สินค้านี้ถูกปิดใช้งานแล้ว" }, 
        { status: 400 }
      );
    }

    const before = product.stock;
    let after = before;
    let adjustedQty = qty;

    switch (type) {
      case "in":
        after = before + qty;
        break;
      case "out":
        if (qty > before) {
          return NextResponse.json(
            { success: false, error: `สต๊อกไม่เพียงพอ (มี ${before} ต้องการจ่าย ${qty})` },
            { status: 400 }
          );
        }
        after = before - qty;
        adjustedQty = -qty; // บันทึกเป็นค่าลบสำหรับ log
        break;
      case "adjustment":
        after = qty; // ตั้งค่าโดยตรง
        adjustedQty = after - before; // ผลต่าง
        break;
    }

    // อัพเดทสต๊อกสินค้า
    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: { stock: after },
      include: { category: true }
    });

    // บันทึกประวัติ
    const log = await prisma.inventoryLog.create({
      data: {
        productId,
        type,
        quantity: type === "out" ? qty : adjustedQty, // เก็บจำนวนที่จ่ายออกเป็นค่าบวก
        before,
        after,
        reason: reason || null,
        reference: reference || null,
      },
    });

    return NextResponse.json({ 
      success: true, 
      message: `ปรับสต๊อก ${product.name} สำเร็จ (${before} → ${after})`,
      log,
      product: updatedProduct,
      change: {
        before,
        after,
        difference: after - before
      }
    });
  } catch (error) {
    console.error("Error updating stock:", error);
    return NextResponse.json(
      { success: false, error: "เกิดข้อผิดพลาดในการปรับสต๊อก" }, 
      { status: 500 }
    );
  }
}
