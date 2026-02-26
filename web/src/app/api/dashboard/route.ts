import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึง dashboard data
export async function GET() {
  try {
    // วันนี้
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // เมื่อวาน
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // ออเดอร์วันนี้
    const todayOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    // ออเดอร์เมื่อวาน
    const yesterdayOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: yesterday,
          lt: today,
        },
      },
    });

    // คำนวณยอด
    const paidStatuses = ["paid", "completed"];
    const todayPaidOrders = todayOrders.filter(o => paidStatuses.includes(o.status));
    const totalSales = todayPaidOrders.reduce((sum, o) => sum + o.total, 0);
    const totalOrders = todayOrders.length;
    const averageOrder = totalOrders > 0 ? totalSales / totalOrders : 0;
    
    // นับจำนวนลูกค้า
    const uniqueCustomers = new Set(todayOrders.filter(o => o.customerId).map(o => o.customerId));
    const totalCustomers = uniqueCustomers.size || totalOrders;

    const yesterdayPaidOrders = yesterdayOrders.filter(o => paidStatuses.includes(o.status));
    const yesterdaySales = yesterdayPaidOrders.reduce((sum, o) => sum + o.total, 0);
    const yesterdayOrderCount = yesterdayOrders.length;

    // คำนวณ growth
    const salesGrowth = yesterdaySales > 0 
      ? ((totalSales - yesterdaySales) / yesterdaySales * 100) 
      : totalSales > 0 ? 100 : 0;
    
    const ordersGrowth = yesterdayOrderCount > 0 
      ? ((totalOrders - yesterdayOrderCount) / yesterdayOrderCount * 100) 
      : totalOrders > 0 ? 100 : 0;

    // ออเดอร์ล่าสุด 10 รายการ
    const recentOrders = await prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        table: true,
        items: true,
        payments: true,
      },
    });

    const formattedRecentOrders = recentOrders.map(order => {
      const paymentMethod = order.payments.length > 0 
        ? order.payments[0].method.toLowerCase() 
        : 'cash';
      
      // Map payment methods
      let mappedMethod = paymentMethod;
      if (paymentMethod === 'promptpay') mappedMethod = 'qr';
      if (paymentMethod === 'transfer' || paymentMethod === 'bank_transfer') mappedMethod = 'transfer';
      
      return {
        id: order.orderNumber,
        time: new Date(order.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
        amount: order.total,
        items: order.items.reduce((sum, item) => sum + item.quantity, 0),
        paymentMethod: mappedMethod,
        status: order.status,
      };
    });

    // ยอดตามช่องทางชำระเงิน
    const allPayments = await prisma.payment.findMany({
      where: {
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    const cashTotal = allPayments.filter(p => p.method === 'CASH').reduce((sum, p) => sum + p.amount, 0);
    const cardTotal = allPayments.filter(p => p.method === 'CARD').reduce((sum, p) => sum + p.amount, 0);
    const qrTotal = allPayments.filter(p => p.method === 'PROMPTPAY' || p.method === 'QR').reduce((sum, p) => sum + p.amount, 0);
    const transferTotal = allPayments.filter(p => p.method === 'TRANSFER' || p.method === 'BANK_TRANSFER').reduce((sum, p) => sum + p.amount, 0);

    const paymentTotal = cashTotal + cardTotal + qrTotal + transferTotal || 1;

    const paymentBreakdown = [
      { 
        method: "เงินสด", 
        amount: cashTotal, 
        percent: Math.round((cashTotal / paymentTotal) * 100),
        color: "bg-green-500" 
      },
      { 
        method: "บัตรเครดิต", 
        amount: cardTotal, 
        percent: Math.round((cardTotal / paymentTotal) * 100),
        color: "bg-blue-500" 
      },
      { 
        method: "QR Code", 
        amount: qrTotal, 
        percent: Math.round((qrTotal / paymentTotal) * 100),
        color: "bg-purple-500" 
      },
      { 
        method: "โอนเงิน", 
        amount: transferTotal, 
        percent: Math.round((transferTotal / paymentTotal) * 100),
        color: "bg-cyan-500" 
      },
    ];

    // สินค้าขายดี
    const topProductsData = await prisma.orderItem.groupBy({
      by: ['productId', 'name'],
      where: {
        order: {
          createdAt: {
            gte: today,
            lt: tomorrow,
          },
          status: {
            in: paidStatuses,
          },
        },
      },
      _sum: {
        quantity: true,
        total: true,
      },
      orderBy: {
        _sum: {
          total: 'desc',
        },
      },
      take: 5,
    });

    const topProducts = topProductsData.map(item => ({
      name: item.name,
      sold: item._sum.quantity || 0,
      revenue: item._sum.total || 0,
    }));

    // สินค้าใกล้หมด
    const lowStockProducts = await prisma.product.findMany({
      where: {
        isActive: true,
        trackStock: true,
        stock: { lte: 10 },
      },
      take: 5,
    });

    return NextResponse.json({
      stats: {
        totalSales,
        totalOrders,
        averageOrder: Math.round(averageOrder * 100) / 100,
        totalCustomers,
        salesGrowth: Math.round(salesGrowth * 10) / 10,
        ordersGrowth: Math.round(ordersGrowth * 10) / 10,
      },
      recentOrders: formattedRecentOrders,
      paymentBreakdown,
      topProducts,
      lowStockProducts,
    });
  } catch (error) {
    console.error("Error fetching dashboard:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard" }, { status: 500 });
  }
}
