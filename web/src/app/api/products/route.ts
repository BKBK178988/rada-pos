import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงสินค้าทั้งหมด
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId");
    const isActive = searchParams.get("isActive");
    const search = searchParams.get("search");

    const where: Record<string, unknown> = {};
    
    if (categoryId) where.categoryId = categoryId;
    if (isActive !== null) where.isActive = isActive === "true";
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { barcode: { contains: search } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

// POST - เพิ่มสินค้าใหม่
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const product = await prisma.product.create({
      data: {
        categoryId: body.categoryId,
        sku: body.sku,
        barcode: body.barcode,
        name: body.name,
        nameEn: body.nameEn,
        nameZh: body.nameZh,
        description: body.description,
        price: body.price || 0,
        cost: body.cost || 0,
        stock: body.stock || 0,
        minStock: body.minStock || 0,
        unit: body.unit || "ชิ้น",
        imageUrl: body.imageUrl,
        isActive: body.isActive ?? true,
        trackStock: body.trackStock ?? true,
        sortOrder: body.sortOrder || 0,
      },
      include: { category: true },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
