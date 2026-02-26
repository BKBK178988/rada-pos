import { NextRequest, NextResponse } from 'next/server'

// Store notifications in memory (for real-time display at POS)
// In production, you might want to use Redis, WebSocket, or a database
let notifications: Array<{
  id: string
  type: 'CALL_STAFF' | 'REQUEST_BILL' | 'NEW_ORDER' | 'FOOD_READY'
  tableId: string
  tableName: string
  message: string
  orderIds?: string[]
  createdAt: Date
  read: boolean
}> = []

// GET - Retrieve all unread notifications
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const unreadOnly = searchParams.get('unread') !== 'false'
    
    const filteredNotifications = unreadOnly 
      ? notifications.filter(n => !n.read)
      : notifications

    // Sort by newest first
    filteredNotifications.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    return NextResponse.json({
      notifications: filteredNotifications,
      count: filteredNotifications.length
    })
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    )
  }
}

// POST - Create a new notification
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, tableId, tableName, message, orderIds } = body

    if (!type || !tableId || !tableName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Normalize type to uppercase format
    const normalizedType = type.toUpperCase().replace('_', '_')
    const notificationType = normalizedType === 'CALL_STAFF' ? 'CALL_STAFF' : 
                             normalizedType === 'REQUEST_BILL' ? 'REQUEST_BILL' : 
                             normalizedType === 'NEW_ORDER' ? 'NEW_ORDER' :
                             normalizedType === 'FOOD_READY' ? 'FOOD_READY' :
                             type.includes('food') || type.includes('FOOD') ? 'FOOD_READY' :
                             type.includes('order') || type.includes('ORDER') ? 'NEW_ORDER' :
                             type.includes('staff') || type.includes('STAFF') ? 'CALL_STAFF' : 'REQUEST_BILL'

    const notification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: notificationType as 'CALL_STAFF' | 'REQUEST_BILL' | 'NEW_ORDER' | 'FOOD_READY',
      tableId,
      tableName,
      message: message || (notificationType === 'CALL_STAFF' ? `โต๊ะ ${tableName} เรียกพนักงาน` : 
                          notificationType === 'NEW_ORDER' ? `โต๊ะ ${tableName} มีออเดอร์ใหม่` :
                          notificationType === 'FOOD_READY' ? `โต๊ะ ${tableName} อาหารพร้อมเสิร์ฟ` :
                          `โต๊ะ ${tableName} ขอเช็คบิล`),
      orderIds: orderIds || [],
      createdAt: new Date(),
      read: false
    }

    notifications.push(notification)

    console.log('📢 New notification created:', notification)

    // Keep only last 100 notifications
    if (notifications.length > 100) {
      notifications = notifications.slice(-100)
    }

    return NextResponse.json({ success: true, notification })
  } catch (error) {
    console.error('Error creating notification:', error)
    return NextResponse.json(
      { error: 'Failed to create notification' },
      { status: 500 }
    )
  }
}

// PATCH - Mark notifications as read
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { notificationIds, markAllRead } = body

    if (markAllRead) {
      notifications = notifications.map(n => ({ ...n, read: true }))
    } else if (notificationIds && Array.isArray(notificationIds)) {
      notifications = notifications.map(n => 
        notificationIds.includes(n.id) ? { ...n, read: true } : n
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating notifications:', error)
    return NextResponse.json(
      { error: 'Failed to update notifications' },
      { status: 500 }
    )
  }
}

// DELETE - Clear notifications
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (id) {
      notifications = notifications.filter(n => n.id !== id)
    } else {
      notifications = []
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting notifications:', error)
    return NextResponse.json(
      { error: 'Failed to delete notifications' },
      { status: 500 }
    )
  }
}
