<div align="center">

# 🛒 Rada POS

ระบบขายหน้าร้าน (Point of Sale) สำหรับร้านอาหาร คาเฟ่ และธุรกิจค้าปลีกทั่วไป  
พัฒนาด้วย **Next.js 16 · Prisma · SQLite · Tailwind CSS**

![License](https://img.shields.io/badge/license-MIT-green)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![Prisma](https://img.shields.io/badge/Prisma-6-blue)
![React](https://img.shields.io/badge/React-19-61DAFB)

</div>

---

## 📁 โครงสร้าง Repository

```
rada-pos/
└── web/          # Next.js Web Application (POS System)
```

ดูรายละเอียดทั้งหมดได้ที่ → **[web/README.md](./web/README.md)**

---

## ⚡ Quick Start

```bash
cd web
cp .env.example .env
npm install
npm run db:reset
npm run dev
```

เปิดเบราว์เซอร์ไปที่ **http://localhost:3000**

| ชื่อผู้ใช้ | รหัสผ่าน | สิทธิ์ |
|-----------|---------|--------|
| `admin` | `admin123` | Admin |
| `manager` | `manager123` | Manager |
| `cashier` | `cashier123` | Cashier |

> ⚠️ เปลี่ยนรหัสผ่านทันทีหลังเข้าสู่ระบบครั้งแรก

---

## ✨ ฟีเจอร์หลัก

- 🛒 **POS หน้าขาย** — ค้นหาสินค้า / สแกนบาร์โค้ด / ตะกร้าและชำระเงิน
- 🍽️ **จัดการโต๊ะ** — แผนผังโต๊ะแบบ Zone / QR Code สั่งอาหารเอง
- 📦 **สินค้าและสต๊อก** — เพิ่ม/แก้ไขสินค้า / ติดตามสต๊อก
- 💳 **การชำระเงิน** — เงินสด / บัตรเครดิต / PromptPay QR
- 🖨️ **พิมพ์ใบเสร็จ** — Browser print หรือ Bluetooth (ESC/POS 58/80mm)
- 🛵 **Delivery** — รับและติดตามออเดอร์ Delivery
- 📊 **รายงาน** — ยอดขายรายวัน/เดือน / สินค้าขายดี
- 👥 **จัดการพนักงาน** — Admin / Manager / Cashier roles
- 🌐 **รองรับหลายภาษา** — ไทย / อังกฤษ / จีน

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, React 19, Tailwind CSS 4 |
| Backend | Next.js API Routes |
| Database | SQLite via Prisma ORM |
| Auth | JWT (access + refresh token) |
| State | Zustand |
| Barcode | @zxing/browser |
| Printing | Web Bluetooth API + ESC/POS |

---

## 📄 License

MIT — ใช้งานได้เสรี ทั้งส่วนตัวและเชิงพาณิชย์
