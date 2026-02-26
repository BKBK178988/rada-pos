import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin") || request.nextUrl.origin
  
  try {
    const formData = await request.formData()
    const action = formData.get("action") as string
    const tableId = formData.get("tableId") as string
    const name = formData.get("name") as string || "โต๊ะ"
    const productId = formData.get("productId") as string
    const currentCart = formData.get("currentCart") as string || ""
    const category = formData.get("category") as string || ""
    
    // Build base redirect URL - use API route that returns pure HTML (no hydration)
    const baseUrl = `${origin}/api/order-page/${tableId}?name=${encodeURIComponent(name)}`
    const categoryParam = category ? `&category=${category}` : ""
    
    if (action === "addToCart") {
      // Parse current cart - cart is now raw JSON string from form
      let cartItems: Record<string, number> = {}
      try {
        if (currentCart) {
          cartItems = JSON.parse(currentCart)
        }
      } catch {
        cartItems = {}
      }
      
      // Add or increment item
      cartItems[productId] = (cartItems[productId] || 0) + 1
      
      const newCart = encodeURIComponent(JSON.stringify(cartItems))
      return NextResponse.redirect(`${baseUrl}${categoryParam}&cart=${newCart}`, 303)
    }
    
    if (action === "removeFromCart") {
      let cartItems: Record<string, number> = {}
      try {
        if (currentCart) {
          cartItems = JSON.parse(currentCart)
        }
      } catch {
        cartItems = {}
      }
      
      if (cartItems[productId] > 1) {
        cartItems[productId] -= 1
      } else {
        delete cartItems[productId]
      }
      
      const newCart = encodeURIComponent(JSON.stringify(cartItems))
      return NextResponse.redirect(`${baseUrl}${categoryParam}&cart=${newCart}`, 303)
    }
    
    if (action === "sendOrder") {
      if (!currentCart) {
        return NextResponse.redirect(`${baseUrl}&error=empty`, 303)
      }
      
      let cartItems: Record<string, number> = {}
      try {
        cartItems = JSON.parse(currentCart)
      } catch {
        return NextResponse.redirect(`${baseUrl}&error=parse`, 303)
      }
      
      const productIds = Object.keys(cartItems)
      if (productIds.length === 0) {
        return NextResponse.redirect(`${baseUrl}&error=empty`, 303)
      }
      
      // Get products
      const products = await prisma.product.findMany({
        where: { id: { in: productIds } }
      })
      
      // Calculate items
      const items = products.map(p => ({
        productId: p.id,
        name: p.name,
        quantity: cartItems[p.id],
        price: p.price,
        total: p.price * cartItems[p.id]
      }))
      
      const total = items.reduce((sum, item) => sum + item.total, 0)
      
      // Generate order number
      const today = new Date()
      const dateStr = today.toISOString().slice(2, 10).replace(/-/g, '')
      const timeStr = today.getTime().toString().slice(-4)
      const orderNumber = `ORD${dateStr}${timeStr}`
      
      // Check for existing pending order
      const existingOrder = await prisma.order.findFirst({
        where: {
          tableId,
          status: { in: ['pending', 'confirmed', 'preparing'] }
        }
      })
      
      if (existingOrder) {
        // Add to existing order
        await prisma.orderItem.createMany({
          data: items.map(item => ({
            orderId: existingOrder.id,
            productId: item.productId,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            total: item.total,
            status: 'pending'
          }))
        })
        
        // Update order total
        await prisma.order.update({
          where: { id: existingOrder.id },
          data: { total: { increment: total } }
        })
      } else {
        // Create new order
        await prisma.order.create({
          data: {
            orderNumber,
            table: { connect: { id: tableId } },
            orderType: 'dine_in',
            status: 'pending',
            subtotal: total,
            total,
            items: {
              create: items.map(item => ({
                productId: item.productId,
                name: item.name,
                quantity: item.quantity,
                price: item.price,
                total: item.total,
                status: 'pending'
              }))
            }
          }
        })
      }
      
      // Update table status
      await prisma.table.update({
        where: { id: tableId },
        data: { status: 'occupied' }
      })
      
      // Get table name for notification
      const table = await prisma.table.findUnique({ where: { id: tableId } })
      const tableName = table?.name || name
      
      // Send NEW_ORDER notification
      try {
        await fetch(`${origin}/api/notifications`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'NEW_ORDER',
            tableId,
            tableName,
            message: `โต๊ะ ${tableName} สั่งอาหาร ${items.length} รายการ`
          })
        })
      } catch (notifError) {
        console.error('Failed to send notification:', notifError)
      }
      
      return NextResponse.redirect(`${baseUrl}&success=order`, 303)
    }
    
    if (action === "callStaff") {
      const table = await prisma.table.findUnique({ where: { id: tableId } })
      const tableName = table?.name || name
      const reason = formData.get("reason") as string || ""
      
      // Build message with reason
      const message = reason 
        ? `โต๊ะ ${tableName} เรียกพนักงาน: ${reason}`
        : `โต๊ะ ${tableName} เรียกพนักงาน`
      
      // Use notifications API (in-memory storage)
      await fetch(`${origin}/api/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'CALL_STAFF',
          tableId,
          tableName,
          reason,
          message
        })
      })
      
      const cartParam = currentCart ? `&cart=${encodeURIComponent(currentCart)}` : ""
      return NextResponse.redirect(`${baseUrl}${cartParam}&success=staff`, 303)
    }
    
    if (action === "requestBill") {
      const table = await prisma.table.findUnique({ where: { id: tableId } })
      const tableName = table?.name || name
      
      // Use notifications API (in-memory storage)
      await fetch(`${origin}/api/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'REQUEST_BILL',
          tableId,
          tableName,
          message: `โต๊ะ ${tableName} ขอเช็คบิล`
        })
      })
      
      const cartParam = currentCart ? `&cart=${encodeURIComponent(currentCart)}` : ""
      return NextResponse.redirect(`${baseUrl}${cartParam}&success=bill`, 303)
    }
    
    return NextResponse.redirect(baseUrl, 303)
    
  } catch (error) {
    console.error("API Error:", error)
    // On error, redirect back with error param
    const errorMsg = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ error: "Internal error", details: errorMsg }, { status: 500 })
  }
}
