import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// PATCH /api/kitchen/[orderId]
// Body options:
//   { action: 'start_item', itemId }           → item: pending → preparing, order status update
//   { action: 'complete_item', itemId }         → item: preparing → ready, check if all done
//   { action: 'start_order' }                   → order: confirmed → preparing, all items → preparing
//   { action: 'serve_order' }                   → order: ready → served
//   { action: 'notify_ready', tableName }        → POST FOOD_READY notification to /api/notifications

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await params
    const body = await request.json()
    const { action, itemId, tableName } = body

    if (!action) {
      return NextResponse.json({ error: 'action is required' }, { status: 400 })
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, table: true },
    })

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    if (action === 'start_item') {
      // Mark single item as preparing
      if (!itemId) return NextResponse.json({ error: 'itemId required' }, { status: 400 })
      await prisma.orderItem.update({
        where: { id: itemId },
        data: { status: 'preparing' },
      })
      // Escalate order to preparing if still pending/confirmed
      if (['pending', 'confirmed'].includes(order.status)) {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: 'preparing' },
        })
      }
      const updatedOrder = await getFullOrder(orderId)
      return NextResponse.json({ success: true, order: updatedOrder })
    }

    if (action === 'complete_item') {
      // Mark single item as ready
      if (!itemId) return NextResponse.json({ error: 'itemId required' }, { status: 400 })
      await prisma.orderItem.update({
        where: { id: itemId },
        data: { status: 'ready' },
      })
      // Check if all active items are ready → escalate order to ready
      const allItems = await prisma.orderItem.findMany({
        where: { orderId, status: { notIn: ['cancelled', 'served'] } },
      })
      const allReady = allItems.every(i => i.status === 'ready')
      if (allReady && order.status !== 'ready') {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: 'ready' },
        })
      }
      const updatedOrder = await getFullOrder(orderId)
      return NextResponse.json({ success: true, order: updatedOrder, allReady })
    }

    if (action === 'start_order') {
      // Mark all pending items as preparing, order → preparing
      await prisma.orderItem.updateMany({
        where: { orderId, status: 'pending' },
        data: { status: 'preparing' },
      })
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'preparing' },
      })
      const updatedOrder = await getFullOrder(orderId)
      return NextResponse.json({ success: true, order: updatedOrder })
    }

    if (action === 'complete_order') {
      // Mark all non-cancelled items as ready, order → ready
      await prisma.orderItem.updateMany({
        where: { orderId, status: { notIn: ['cancelled', 'served'] } },
        data: { status: 'ready' },
      })
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'ready' },
      })
      const updatedOrder = await getFullOrder(orderId)
      return NextResponse.json({ success: true, order: updatedOrder, allReady: true })
    }

    if (action === 'serve_order') {
      // Mark all ready items as served, order → served
      await prisma.orderItem.updateMany({
        where: { orderId, status: 'ready' },
        data: { status: 'served' },
      })
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'served' },
      })
      const updatedOrder = await getFullOrder(orderId)
      return NextResponse.json({ success: true, order: updatedOrder })
    }

    if (action === 'notify_ready') {
      // Post FOOD_READY notification so servers see it in POS bell
      const tName = tableName || order.table?.name || order.orderNumber
      const baseUrl = request.nextUrl.origin

      try {
        await fetch(`${baseUrl}/api/notifications`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'FOOD_READY',
            tableId: order.tableId || orderId,
            tableName: tName,
            message: `โต๊ะ ${tName} อาหารพร้อมเสิร์ฟ`,
            orderIds: [orderId],
          }),
        })
      } catch (e) {
        console.error('Failed to post FOOD_READY notification:', e)
      }
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
  } catch (error) {
    console.error('Kitchen PATCH error:', error)
    return NextResponse.json({ error: 'Failed to update kitchen order' }, { status: 500 })
  }
}

async function getFullOrder(orderId: string) {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        where: { status: { notIn: ['cancelled'] } },
        orderBy: { createdAt: 'asc' },
      },
      table: { select: { id: true, name: true } },
    },
  })
}
