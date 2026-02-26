import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET - ดึงสินค้าตาม ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

// PUT - แก้ไขสินค้า
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const product = await prisma.product.update({
      where: { id },
      data: {
        categoryId: body.categoryId,
        sku: body.sku,
        barcode: body.barcode,
        name: body.name,
        nameEn: body.nameEn,
        nameZh: body.nameZh,
        description: body.description,
        price: body.price,
        cost: body.cost,
        stock: body.stock,
        minStock: body.minStock,
        unit: body.unit,
        imageUrl: body.imageUrl,
        isActive: body.isActive,
        trackStock: body.trackStock,
        sortOrder: body.sortOrder,
      },
      include: { category: true },
    });

    return NextResponse.json(product);
  } catch (error) {
    console.error("Error updating product:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

// DELETE - ลบสินค้า
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting product:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}

// PATCH - แก้ไขบางส่วนของสินค้า
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Only update fields that are provided
    const updateData: Record<string, unknown> = {};
    
    if (body.categoryId !== undefined) updateData.categoryId = body.categoryId;
    if (body.sku !== undefined) updateData.sku = body.sku;
    if (body.barcode !== undefined) updateData.barcode = body.barcode;
    if (body.name !== undefined) updateData.name = body.name;
    if (body.nameEn !== undefined) updateData.nameEn = body.nameEn;
    if (body.nameZh !== undefined) updateData.nameZh = body.nameZh;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.price !== undefined) updateData.price = body.price;
    if (body.cost !== undefined) updateData.cost = body.cost;
    if (body.stock !== undefined) updateData.stock = body.stock;
    if (body.minStock !== undefined) updateData.minStock = body.minStock;
    if (body.unit !== undefined) updateData.unit = body.unit;
    if (body.imageUrl !== undefined) updateData.imageUrl = body.imageUrl;
    if (body.isActive !== undefined) updateData.isActive = body.isActive;
    if (body.trackStock !== undefined) updateData.trackStock = body.trackStock;
    if (body.sortOrder !== undefined) updateData.sortOrder = body.sortOrder;

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: { category: true },
    });

    return NextResponse.json(product);
  } catch (error) {
    console.error("Error patching product:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}
