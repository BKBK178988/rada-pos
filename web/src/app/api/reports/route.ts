import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึงรายงาน
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "week";
    const year = searchParams.get("year"); // สำหรับรายงานรายปี

    // คำนวณช่วงวันที่
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    
    let daysToFetch = 7;
    let isYearlyReport = false;
    
    switch (range) {
      case "today":
        daysToFetch = 1;
        break;
      case "week":
        daysToFetch = 7;
        startDate.setDate(today.getDate() - 6);
        break;
      case "month":
        daysToFetch = 30;
        startDate.setDate(today.getDate() - 29);
        break;
      case "quarter":
        daysToFetch = 90;
        startDate.setDate(today.getDate() - 89);
        break;
      case "year":
        isYearlyReport = true;
        const targetYear = year ? parseInt(year) : today.getFullYear();
        startDate.setFullYear(targetYear, 0, 1);
        startDate.setHours(0, 0, 0, 0);
        const endOfYear = new Date(targetYear, 11, 31, 23, 59, 59, 999);
        // ถ้าเป็นปีปัจจุบัน ใช้วันนี้เป็น end date
        if (targetYear === today.getFullYear()) {
          daysToFetch = Math.ceil((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        } else {
          daysToFetch = Math.ceil((endOfYear.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
          today.setTime(endOfYear.getTime());
        }
        break;
    }

    const paidStatuses = ["paid", "completed"];

    // ดึงออเดอร์ทั้งหมดในช่วง
    const orders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: today,
        },
        status: {
          in: paidStatuses,
        },
      },
      include: {
        items: true,
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // สร้างข้อมูลยอดขายรายวัน
    const dailySalesMap: Record<string, { sales: number; orders: number }> = {};
    
    // เริ่มจากวันที่ล่าสุด
    for (let i = 0; i < daysToFetch; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
      dailySalesMap[dateStr] = { sales: 0, orders: 0 };
    }

    // รวมยอดตามวัน
    orders.forEach(order => {
      const dateStr = new Date(order.createdAt).toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
      if (dailySalesMap[dateStr]) {
        dailySalesMap[dateStr].sales += order.total;
        dailySalesMap[dateStr].orders += 1;
      }
    });

    const dailySales = Object.entries(dailySalesMap)
      .map(([date, data]) => ({
        date,
        sales: data.sales,
        orders: data.orders,
        avgOrder: data.orders > 0 ? Math.round((data.sales / data.orders) * 100) / 100 : 0,
      }))
      .sort((a, b) => {
        // Sort by date descending
        const [d1, m1, y1] = a.date.split('/').map(Number);
        const [d2, m2, y2] = b.date.split('/').map(Number);
        const date1 = new Date(y1, m1 - 1, d1);
        const date2 = new Date(y2, m2 - 1, d2);
        return date2.getTime() - date1.getTime();
      });

    // สรุปยอดทั้งหมด
    const totalSales = orders.reduce((sum, o) => sum + o.total, 0);
    const totalOrders = orders.length;
    const avgDailySales = daysToFetch > 0 ? totalSales / daysToFetch : 0;
    const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

    // เปรียบเทียบกับช่วงก่อนหน้า
    const prevStartDate = new Date(startDate);
    prevStartDate.setDate(prevStartDate.getDate() - daysToFetch);
    const prevEndDate = new Date(startDate);
    prevEndDate.setDate(prevEndDate.getDate() - 1);

    const prevOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: prevStartDate,
          lte: prevEndDate,
        },
        status: {
          in: paidStatuses,
        },
      },
    });

    const prevTotalSales = prevOrders.reduce((sum, o) => sum + o.total, 0);
    const prevTotalOrders = prevOrders.length;

    const salesGrowth = prevTotalSales > 0 
      ? ((totalSales - prevTotalSales) / prevTotalSales * 100) 
      : totalSales > 0 ? 100 : 0;
    
    const ordersGrowth = prevTotalOrders > 0 
      ? ((totalOrders - prevTotalOrders) / prevTotalOrders * 100) 
      : totalOrders > 0 ? 100 : 0;

    // สินค้าขายดี
    const productSalesMap: Record<string, { name: string; quantity: number; revenue: number }> = {};
    orders.forEach((order) => {
      order.items.forEach((item) => {
        const key = item.productId || item.name;
        if (!productSalesMap[key]) {
          productSalesMap[key] = {
            name: item.name,
            quantity: 0,
            revenue: 0,
          };
        }
        productSalesMap[key].quantity += item.quantity;
        productSalesMap[key].revenue += item.total;
      });
    });

    const topProducts = Object.values(productSalesMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)
      .map((p, i) => ({ rank: i + 1, ...p }));

    // สรุปช่องทางชำระเงิน
    let cashTotal = 0;
    let cardTotal = 0;
    let qrTotal = 0;
    let transferTotal = 0;

    orders.forEach((order) => {
      order.payments.forEach((payment) => {
        const method = payment.method.toLowerCase();
        if (method === 'cash') {
          cashTotal += payment.amount;
        } else if (method === 'card') {
          cardTotal += payment.amount;
        } else if (method === 'promptpay' || method === 'qr') {
          qrTotal += payment.amount;
        } else if (method === 'transfer' || method === 'bank_transfer') {
          transferTotal += payment.amount;
        }
      });
    });

    const paymentTotal = cashTotal + cardTotal + qrTotal + transferTotal || 1;

    const paymentSummary = [
      { 
        method: "เงินสด", 
        amount: cashTotal, 
        percent: Math.round((cashTotal / paymentTotal) * 1000) / 10,
        color: "bg-green-500" 
      },
      { 
        method: "บัตรเครดิต/เดบิต", 
        amount: cardTotal, 
        percent: Math.round((cardTotal / paymentTotal) * 1000) / 10,
        color: "bg-blue-500" 
      },
      { 
        method: "QR Code", 
        amount: qrTotal, 
        percent: Math.round((qrTotal / paymentTotal) * 1000) / 10,
        color: "bg-purple-500" 
      },
      { 
        method: "โอนเงิน", 
        amount: transferTotal, 
        percent: Math.round((transferTotal / paymentTotal) * 1000) / 10,
        color: "bg-cyan-500" 
      },
    ];

    // ยอดขายรายชั่วโมง (วันนี้)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todayOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: todayStart,
          lte: todayEnd,
        },
        status: {
          in: paidStatuses,
        },
      },
    });

    const hourlyMap: Record<string, number> = {};
    for (let h = 9; h <= 21; h++) {
      const hourStr = `${h.toString().padStart(2, '0')}:00`;
      hourlyMap[hourStr] = 0;
    }

    todayOrders.forEach(order => {
      const hour = new Date(order.createdAt).getHours();
      if (hour >= 9 && hour <= 21) {
        const hourStr = `${hour.toString().padStart(2, '0')}:00`;
        hourlyMap[hourStr] += order.total;
      }
    });

    const hourlyData = Object.entries(hourlyMap).map(([hour, sales]) => ({
      hour,
      sales,
    }));

    // สร้างข้อมูลรายเดือน (สำหรับรายงานรายปี)
    let monthlySales: { month: string; sales: number; orders: number; avgOrder: number }[] = [];
    if (isYearlyReport) {
      const targetYear = year ? parseInt(year) : today.getFullYear();
      const monthNames = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 
                          'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      
      const monthlyMap: Record<number, { sales: number; orders: number }> = {};
      for (let m = 0; m < 12; m++) {
        monthlyMap[m] = { sales: 0, orders: 0 };
      }
      
      orders.forEach(order => {
        const orderMonth = new Date(order.createdAt).getMonth();
        monthlyMap[orderMonth].sales += order.total;
        monthlyMap[orderMonth].orders += 1;
      });
      
      monthlySales = Object.entries(monthlyMap).map(([monthIdx, data]) => ({
        month: `${monthNames[parseInt(monthIdx)]} ${targetYear + 543}`,
        sales: data.sales,
        orders: data.orders,
        avgOrder: data.orders > 0 ? Math.round((data.sales / data.orders) * 100) / 100 : 0,
      }));
    }

    // ดึงรายการปีที่มีข้อมูล
    const availableYears = await prisma.order.findMany({
      select: {
        createdAt: true,
      },
      distinct: ['createdAt'],
      orderBy: { createdAt: 'asc' },
    });
    
    const yearsSet = new Set<number>();
    availableYears.forEach(order => {
      yearsSet.add(new Date(order.createdAt).getFullYear());
    });
    const years = Array.from(yearsSet).sort((a, b) => b - a);

    return NextResponse.json({
      summary: {
        totalSales,
        totalOrders,
        avgDailySales: Math.round(avgDailySales * 100) / 100,
        avgOrderValue: Math.round(avgOrderValue * 100) / 100,
        salesGrowth: Math.round(salesGrowth * 10) / 10,
        ordersGrowth: Math.round(ordersGrowth * 10) / 10,
      },
      dailySales,
      topProducts,
      paymentSummary,
      hourlyData,
      monthlySales,
      availableYears: years,
    });
  } catch (error) {
    console.error("Error generating report:", error);
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
  }
}
