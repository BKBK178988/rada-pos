import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET - Active kitchen orders (pending, confirmed, preparing, ready)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const statusFilter = searchParams.get('status') // optional filter

    const whereStatus = statusFilter
      ? [statusFilter]
      : ['pending', 'confirmed', 'preparing', 'ready']

    const orders = await prisma.order.findMany({
      where: {
        status: { in: whereStatus },
        orderType: { in: ['dine_in', 'takeaway'] }, // exclude delivery from KDS (separate flow)
      },
      include: {
        items: {
          where: { status: { notIn: ['cancelled'] } },
          orderBy: { createdAt: 'asc' },
        },
        table: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json({ orders })
  } catch (error) {
    console.error('Kitchen GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch kitchen orders' }, { status: 500 })
  }
}
