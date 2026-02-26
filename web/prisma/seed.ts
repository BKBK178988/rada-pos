import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // =============================================
  // Settings - ข้อมูลร้าน
  // =============================================
  console.log("📝 Creating settings...");

  const settings = [
    {
      key: "businessInfo",
      value: JSON.stringify({
        name: "Rada POS",
        branch: "สาขาหลัก",
        address: "123/45 ถ.สุขุมวิท กรุงเทพฯ 10110",
        phone: "02-123-4567",
        email: "contact@radapos.com",
        taxId: "0123456789012",
        businessType: "restaurant",
      }),
      category: "business",
    },
    {
      key: "paymentSettings",
      value: JSON.stringify({
        acceptCash: true,
        acceptCard: true,
        acceptPromptPay: true,
        acceptTransfer: true,
        promptPayId: "0812345678",
        vatEnabled: true,
        vatRate: 7,
        serviceChargeEnabled: true,
        serviceChargeRate: 10,
      }),
      category: "payment",
    },
    {
      key: "printerSettings",
      value: JSON.stringify({
        enabled: true,
        printerType: "thermal",
        paperSize: "80mm",
        autoPrint: true,
        printCopy: 1,
      }),
      category: "printer",
    },
  ];

  for (const setting of settings) {
    await prisma.settings.upsert({
      where: { key: setting.key },
      update: { value: setting.value, category: setting.category },
      create: setting,
    });
  }

  // =============================================
  // Users - ผู้ใช้งาน
  // =============================================
  console.log("👤 Creating users...");

  const users = [
    { username: "admin", password: "admin123", name: "ผู้ดูแลระบบ", role: "admin", pin: "1234" },
    { username: "manager", password: "manager123", name: "ผู้จัดการ", role: "manager", pin: "5678" },
    { username: "cashier", password: "cashier123", name: "พนักงานแคชเชียร์", role: "cashier", pin: "0000" },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: user,
      create: user,
    });
  }

  // =============================================
  // Categories - หมวดหมู่
  // =============================================
  console.log("📁 Creating categories...");

  const categories = [
    { name: "อาหารจานเดียว", nameEn: "Single Dish", nameZh: "单品", icon: "🍛", color: "#f97316", sortOrder: 1 },
    { name: "กับข้าว", nameEn: "Main Dish", nameZh: "主菜", icon: "🍲", color: "#eab308", sortOrder: 2 },
    { name: "ของทอด", nameEn: "Fried Food", nameZh: "油炸食品", icon: "🍗", color: "#ef4444", sortOrder: 3 },
    { name: "สลัด/ยำ", nameEn: "Salad/Spicy Salad", nameZh: "沙拉/凉拌", icon: "🥗", color: "#22c55e", sortOrder: 4 },
    { name: "ซุป/ต้ม", nameEn: "Soup", nameZh: "汤类", icon: "🍜", color: "#3b82f6", sortOrder: 5 },
    { name: "เครื่องดื่ม", nameEn: "Beverages", nameZh: "饮料", icon: "🥤", color: "#06b6d4", sortOrder: 6 },
    { name: "ของหวาน", nameEn: "Dessert", nameZh: "甜品", icon: "🍰", color: "#ec4899", sortOrder: 7 },
  ];

  const categoryRecords: Record<string, { id: string }> = {};
  for (const cat of categories) {
    const created = await prisma.category.create({
      data: cat,
    });
    categoryRecords[cat.name] = created;
  }

  // =============================================
  // Products - สินค้า
  // =============================================
  console.log("🛒 Creating products...");

  const products = [
    // อาหารจานเดียว
    { categoryId: categoryRecords["อาหารจานเดียว"].id, sku: "P001", name: "ข้าวผัดกุ้ง", price: 60, cost: 25 },
    { categoryId: categoryRecords["อาหารจานเดียว"].id, sku: "P002", name: "ข้าวผัดหมู", price: 50, cost: 20 },
    { categoryId: categoryRecords["อาหารจานเดียว"].id, sku: "P003", name: "ข้าวผัดปู", price: 80, cost: 35 },
    { categoryId: categoryRecords["อาหารจานเดียว"].id, sku: "P004", name: "ผัดไทยกุ้งสด", price: 70, cost: 30 },
    { categoryId: categoryRecords["อาหารจานเดียว"].id, sku: "P005", name: "บะหมี่หมูแดง", price: 50, cost: 20 },
    
    // กับข้าว
    { categoryId: categoryRecords["กับข้าว"].id, sku: "P006", name: "ผัดกะเพราหมูสับ", price: 55, cost: 22 },
    { categoryId: categoryRecords["กับข้าว"].id, sku: "P007", name: "ผัดผักรวมมิตร", price: 50, cost: 18 },
    { categoryId: categoryRecords["กับข้าว"].id, sku: "P008", name: "ต้มยำกุ้งน้ำใส", price: 120, cost: 50 },
    { categoryId: categoryRecords["กับข้าว"].id, sku: "P009", name: "แกงเขียวหวานไก่", price: 65, cost: 25 },
    { categoryId: categoryRecords["กับข้าว"].id, sku: "P010", name: "ปลาทอดน้ำปลา", price: 150, cost: 60 },
    
    // ของทอด
    { categoryId: categoryRecords["ของทอด"].id, sku: "P011", name: "ไก่ทอด (5 ชิ้น)", price: 80, cost: 35 },
    { categoryId: categoryRecords["ของทอด"].id, sku: "P012", name: "หมูทอดกระเทียม", price: 70, cost: 30 },
    { categoryId: categoryRecords["ของทอด"].id, sku: "P013", name: "ปอเปี๊ยะทอด (3 ชิ้น)", price: 40, cost: 15 },
    { categoryId: categoryRecords["ของทอด"].id, sku: "P014", name: "เฟรนช์ฟรายส์", price: 50, cost: 18 },
    
    // สลัด/ยำ
    { categoryId: categoryRecords["สลัด/ยำ"].id, sku: "P015", name: "ส้มตำไทย", price: 50, cost: 15 },
    { categoryId: categoryRecords["สลัด/ยำ"].id, sku: "P016", name: "ยำวุ้นเส้น", price: 60, cost: 20 },
    { categoryId: categoryRecords["สลัด/ยำ"].id, sku: "P017", name: "ลาบหมู", price: 60, cost: 25 },
    
    // ซุป/ต้ม
    { categoryId: categoryRecords["ซุป/ต้ม"].id, sku: "P018", name: "ต้มข่าไก่", price: 70, cost: 28 },
    { categoryId: categoryRecords["ซุป/ต้ม"].id, sku: "P019", name: "แกงจืดเต้าหู้หมูสับ", price: 55, cost: 20 },
    
    // เครื่องดื่ม
    { categoryId: categoryRecords["เครื่องดื่ม"].id, sku: "D001", name: "น้ำเปล่า", price: 15, cost: 5 },
    { categoryId: categoryRecords["เครื่องดื่ม"].id, sku: "D002", name: "ชาเย็น", price: 35, cost: 10 },
    { categoryId: categoryRecords["เครื่องดื่ม"].id, sku: "D003", name: "กาแฟเย็น", price: 40, cost: 12 },
    { categoryId: categoryRecords["เครื่องดื่ม"].id, sku: "D004", name: "น้ำมะนาว", price: 30, cost: 8 },
    { categoryId: categoryRecords["เครื่องดื่ม"].id, sku: "D005", name: "โค้ก", price: 25, cost: 12 },
    { categoryId: categoryRecords["เครื่องดื่ม"].id, sku: "D006", name: "สไปรท์", price: 25, cost: 12 },
    
    // ของหวาน
    { categoryId: categoryRecords["ของหวาน"].id, sku: "S001", name: "ไอศกรีม (1 สกู๊ป)", price: 30, cost: 10 },
    { categoryId: categoryRecords["ของหวาน"].id, sku: "S002", name: "บัวลอยน้ำขิง", price: 40, cost: 12 },
    { categoryId: categoryRecords["ของหวาน"].id, sku: "S003", name: "ข้าวเหนียวมะม่วง", price: 60, cost: 25 },
  ];

  for (const product of products) {
    await prisma.product.create({
      data: {
        ...product,
        stock: 100,
        minStock: 10,
        unit: "จาน",
        trackStock: false,
      },
    });
  }

  // =============================================
  // Zones - โซน
  // =============================================
  console.log("📍 Creating zones...");

  const zones = [
    { name: "ในร้าน", color: "#3b82f6", sortOrder: 1 },
    { name: "ระเบียง", color: "#22c55e", sortOrder: 2 },
    { name: "VIP", color: "#eab308", sortOrder: 3 },
  ];

  const zoneRecords: Record<string, { id: string }> = {};
  for (const zone of zones) {
    const created = await prisma.zone.create({
      data: zone,
    });
    zoneRecords[zone.name] = created;
  }

  // =============================================
  // Tables - โต๊ะ
  // =============================================
  console.log("🪑 Creating tables...");

  const tables = [
    // ในร้าน
    { zoneId: zoneRecords["ในร้าน"].id, name: "A1", seats: 4, sortOrder: 1 },
    { zoneId: zoneRecords["ในร้าน"].id, name: "A2", seats: 4, sortOrder: 2 },
    { zoneId: zoneRecords["ในร้าน"].id, name: "A3", seats: 4, sortOrder: 3 },
    { zoneId: zoneRecords["ในร้าน"].id, name: "A4", seats: 4, sortOrder: 4 },
    { zoneId: zoneRecords["ในร้าน"].id, name: "A5", seats: 2, sortOrder: 5 },
    { zoneId: zoneRecords["ในร้าน"].id, name: "A6", seats: 2, sortOrder: 6 },
    // ระเบียง
    { zoneId: zoneRecords["ระเบียง"].id, name: "B1", seats: 4, sortOrder: 1 },
    { zoneId: zoneRecords["ระเบียง"].id, name: "B2", seats: 4, sortOrder: 2 },
    { zoneId: zoneRecords["ระเบียง"].id, name: "B3", seats: 6, sortOrder: 3 },
    // VIP
    { zoneId: zoneRecords["VIP"].id, name: "VIP1", seats: 8, sortOrder: 1 },
    { zoneId: zoneRecords["VIP"].id, name: "VIP2", seats: 10, sortOrder: 2 },
  ];

  for (const table of tables) {
    await prisma.table.create({
      data: table,
    });
  }

  // =============================================
  // Customers - ลูกค้าตัวอย่าง
  // =============================================
  console.log("👥 Creating sample customers...");

  const customers = [
    { code: "C00001", name: "คุณสมชาย ใจดี", phone: "081-234-5678", membershipTier: "gold", points: 500 },
    { code: "C00002", name: "คุณสมหญิง รักดี", phone: "082-345-6789", membershipTier: "silver", points: 200 },
    { code: "C00003", name: "คุณประชา นามสกุล", phone: "083-456-7890", membershipTier: "normal", points: 50 },
  ];

  for (const customer of customers) {
    await prisma.customer.create({
      data: customer,
    });
  }

  console.log("✅ Database seeded successfully!");
  console.log("");
  console.log("📊 Summary:");
  console.log(`   - Settings: ${settings.length}`);
  console.log(`   - Users: ${users.length}`);
  console.log(`   - Categories: ${categories.length}`);
  console.log(`   - Products: ${products.length}`);
  console.log(`   - Zones: ${zones.length}`);
  console.log(`   - Tables: ${tables.length}`);
  console.log(`   - Customers: ${customers.length}`);
  console.log("");
  console.log("🔐 Default logins:");
  console.log("   - admin / admin123 (PIN: 1234)");
  console.log("   - manager / manager123 (PIN: 5678)");
  console.log("   - cashier / cashier123 (PIN: 0000)");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
