import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

// Translations for customer ordering page
const customerTranslations = {
  th: {
    orderOnline: "สั่งอาหารออนไลน์",
    all: "ทั้งหมด",
    add: "+ เพิ่ม",
    cart: "ตะกร้าสินค้า",
    cartEmpty: "ตะกร้าว่างเปล่า",
    total: "รวมทั้งหมด",
    submitOrder: "📤 ส่งออเดอร์",
    callStaff: "เรียกพนักงาน",
    requestBill: "ขอเช็คบิล",
    viewCart: "ดูตะกร้า",
    ordersPlaced: "ออเดอร์ที่สั่งไว้",
    pending: "รอยืนยัน",
    confirmed: "ยืนยันแล้ว",
    preparing: "กำลังทำ",
    ready: "พร้อมเสิร์ฟ",
    addedToCart: "เพิ่มลงตะกร้าแล้ว",
    orderSuccess: "ส่งออเดอร์สำเร็จแล้ว!",
    selectProducts: "กรุณาเลือกสินค้าก่อน",
    error: "เกิดข้อผิดพลาด กรุณาลองใหม่",
    callStaffTitle: "เรียกพนักงาน",
    selectReason: "เลือกเหตุผลที่ต้องการเรียก:",
    orSpecify: "หรือระบุเหตุผลอื่นๆ:",
    typeReason: "พิมพ์เหตุผลที่ต้องการ...",
    pleaseSelectReason: "กรุณาเลือกหรือระบุเหตุผล",
    staffCalled: "เรียกพนักงานแล้ว",
    billRequested: "แจ้งขอเช็คบิลแล้ว รอสักครู่",
    reasonSauce: "ขอน้ำจิ้ม",
    reasonChili: "ขอพริก/กระเทียม",
    reasonUtensils: "ขอช้อนส้อม",
    reasonChopsticks: "ขอตะเกียบ",
    reasonTissue: "ขอทิชชู่",
    reasonWater: "ขอน้ำเปล่า",
    reasonModify: "แก้ไขออเดอร์",
    reasonGeneral: "เรียกทั่วไป",
    language: "ภาษา",
  },
  en: {
    orderOnline: "Order Online",
    all: "All",
    add: "+ Add",
    cart: "Cart",
    cartEmpty: "Cart is empty",
    total: "Total",
    submitOrder: "📤 Submit Order",
    callStaff: "Call Staff",
    requestBill: "Request Bill",
    viewCart: "View Cart",
    ordersPlaced: "Your Orders",
    pending: "Pending",
    confirmed: "Confirmed",
    preparing: "Preparing",
    ready: "Ready",
    addedToCart: "Added to cart",
    orderSuccess: "Order submitted successfully!",
    selectProducts: "Please select products first",
    error: "An error occurred. Please try again",
    callStaffTitle: "Call Staff",
    selectReason: "Select reason:",
    orSpecify: "Or specify other reason:",
    typeReason: "Type your reason...",
    pleaseSelectReason: "Please select or specify a reason",
    staffCalled: "Staff has been called",
    billRequested: "Bill requested. Please wait",
    reasonSauce: "Request sauce",
    reasonChili: "Request chili/garlic",
    reasonUtensils: "Request utensils",
    reasonChopsticks: "Request chopsticks",
    reasonTissue: "Request tissue",
    reasonWater: "Request water",
    reasonModify: "Modify order",
    reasonGeneral: "General call",
    language: "Language",
  },
  zh: {
    orderOnline: "在线点餐",
    all: "全部",
    add: "+ 添加",
    cart: "购物车",
    cartEmpty: "购物车为空",
    total: "总计",
    submitOrder: "📤 提交订单",
    callStaff: "呼叫服务员",
    requestBill: "结账",
    viewCart: "查看购物车",
    ordersPlaced: "已点订单",
    pending: "待确认",
    confirmed: "已确认",
    preparing: "制作中",
    ready: "可取餐",
    addedToCart: "已加入购物车",
    orderSuccess: "订单提交成功！",
    selectProducts: "请先选择商品",
    error: "发生错误，请重试",
    callStaffTitle: "呼叫服务员",
    selectReason: "选择原因：",
    orSpecify: "或输入其他原因：",
    typeReason: "输入您的需求...",
    pleaseSelectReason: "请选择或输入原因",
    staffCalled: "已呼叫服务员",
    billRequested: "已请求结账，请稍候",
    reasonSauce: "要蘸酱",
    reasonChili: "要辣椒/大蒜",
    reasonUtensils: "要餐具",
    reasonChopsticks: "要筷子",
    reasonTissue: "要纸巾",
    reasonWater: "要水",
    reasonModify: "修改订单",
    reasonGeneral: "一般呼叫",
    language: "语言",
  },
}

// Format currency
function formatCurrency(amount: number): string {
  return `฿${amount.toFixed(2)}`
}

// Get full image URL - improved for ngrok and proxy support
function getImageUrl(imageUrl: string | null, baseUrl: string): string {
  if (!imageUrl) return ''
  // If already absolute URL, return as is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl
  }
  // Ensure path starts with /
  const path = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`
  // Convert relative path to absolute URL
  return `${baseUrl}${path}`
}

// Helper to get base URL from request - works with ngrok, cloudflare, etc.
function getBaseUrlFromRequest(request: NextRequest): string {
  // Try to get the URL from various headers in order of priority
  // 1. X-Forwarded-Host (standard proxy header)
  // 2. X-Original-Host (some proxies)
  // 3. Host header
  // 4. Extract from request URL
  
  const forwardedHost = request.headers.get('x-forwarded-host')
  const originalHost = request.headers.get('x-original-host')
  const hostHeader = request.headers.get('host')
  
  // Get protocol from headers or request
  const forwardedProto = request.headers.get('x-forwarded-proto')
  const requestUrl = new URL(request.url)
  
  // Determine the host to use
  let host: string
  if (forwardedHost) {
    // Handle comma-separated list of hosts (take the first one)
    host = forwardedHost.split(',')[0].trim()
  } else if (originalHost) {
    host = originalHost
  } else if (hostHeader) {
    host = hostHeader
  } else {
    host = requestUrl.host
  }
  
  // Determine protocol
  let protocol: string
  if (forwardedProto) {
    // Handle comma-separated list (take the first one)
    protocol = forwardedProto.split(',')[0].trim()
  } else if (host.includes('ngrok') || host.includes('cloudflare') || host.includes('.dev') || host.includes('.app')) {
    // Known HTTPS-only services
    protocol = 'https'
  } else if (host.includes('localhost') || host.includes('127.0.0.1') || host.startsWith('192.168.') || host.startsWith('10.')) {
    protocol = 'http'
  } else {
    protocol = requestUrl.protocol.replace(':', '')
  }
  
  return `${protocol}://${host}`
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tableId: string }> }
) {
  const { tableId } = await params
  const { searchParams } = new URL(request.url)
  const name = searchParams.get("name") || "โต๊ะ"
  
  // Base URL for images - improved detection for ngrok/proxy/tunnels
  const baseUrl = getBaseUrlFromRequest(request)
  
  // Fetch data
  const table = await prisma.table.findUnique({
    where: { id: tableId },
    include: { zone: true }
  })
  
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' }
  })
  
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' }
  })
  
  // Get current orders
  const orders = await prisma.order.findMany({
    where: {
      tableId,
      status: { notIn: ['paid', 'cancelled'] }
    },
    include: { items: true },
    orderBy: { createdAt: 'desc' }
  })
  
  // Get promotion settings
  let promotionSettings = {
    enabled: false,
    showOnOrderPage: false,
    autoSlide: true,
    slideInterval: 5,
    promotions: [] as Array<{ id: string; title: string; description: string; imageUrl: string; isActive: boolean }>
  }
  
  try {
    const promotionSetting = await prisma.settings.findUnique({
      where: { key: 'promotionSettings' }
    })
    if (promotionSetting) {
      promotionSettings = JSON.parse(promotionSetting.value)
    }
  } catch (e) {
    console.error('Error loading promotion settings:', e)
  }
  
  // Filter active promotions
  const activePromotions = promotionSettings.enabled && promotionSettings.showOnOrderPage 
    ? (promotionSettings.promotions || []).filter((p: { isActive: boolean }) => p.isActive)
    : []
  
  const zoneName = table?.zone?.name || 'ในร้าน'
  const displayName = table?.name || name
  
  // Get language from query params, default to Thai
  const lang = searchParams.get("lang") || "th"
  const validLang = ['th', 'en', 'zh'].includes(lang) ? lang : 'th'

  // Generate HTML with JavaScript-powered cart
  const html = `<!DOCTYPE html>
<html lang="${validLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
  <title>สั่งอาหาร - ${displayName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f3f4f6; min-height: 100vh; }
    
    .header { background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; padding: 1rem; position: sticky; top: 0; z-index: 40; }
    .header h1 { font-size: 1.25rem; font-weight: bold; }
    .header p { font-size: 0.875rem; opacity: 0.9; }
    .header-top { display: flex; justify-content: space-between; align-items: center; }
    .header-left { flex: 1; }
    .header-right { display: flex; align-items: center; gap: 0.5rem; }
    .cart-badge { position: relative; background: rgba(255,255,255,0.2); padding: 0.75rem; border-radius: 50%; font-size: 1.25rem; cursor: pointer; transition: transform 0.2s; }
    .cart-badge:active { transform: scale(0.9); }
    .badge { position: absolute; top: -4px; right: -4px; background: #ef4444; color: white; font-size: 0.75rem; font-weight: bold; border-radius: 50%; min-width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; padding: 0 4px; transition: transform 0.3s; }
    .badge.pop { animation: pop 0.3s ease; }
    @keyframes pop { 0% { transform: scale(1); } 50% { transform: scale(1.3); } 100% { transform: scale(1); } }
    
    /* Language Selector */
    .lang-selector { position: relative; }
    .lang-btn { background: rgba(255,255,255,0.2); border: none; color: white; padding: 0.5rem 0.75rem; border-radius: 0.5rem; font-size: 0.875rem; cursor: pointer; display: flex; align-items: center; gap: 0.25rem; transition: background 0.2s; }
    .lang-btn:hover { background: rgba(255,255,255,0.3); }
    .lang-dropdown { position: absolute; top: 100%; right: 0; margin-top: 0.5rem; background: white; border-radius: 0.75rem; box-shadow: 0 4px 20px rgba(0,0,0,0.15); min-width: 140px; overflow: hidden; opacity: 0; transform: translateY(-10px); pointer-events: none; transition: all 0.2s; z-index: 100; }
    .lang-dropdown.open { opacity: 1; transform: translateY(0); pointer-events: auto; }
    .lang-option { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem; cursor: pointer; transition: background 0.2s; color: #374151; font-size: 0.875rem; }
    .lang-option:hover { background: #f3f4f6; }
    .lang-option.active { background: #dbeafe; color: #2563eb; font-weight: 500; }
    .lang-flag { font-size: 1.25rem; }
    
    /* Promotion Slider */
    .promo-slider { position: relative; background: white; overflow: hidden; }
    .promo-track { display: flex; transition: transform 0.5s ease; }
    .promo-slide { min-width: 100%; position: relative; }
    .promo-slide img { width: 100%; height: 100px; object-fit: cover; }
    .promo-overlay { position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(transparent, rgba(0,0,0,0.7)); padding: 0.5rem 0.75rem; color: white; }
    .promo-title { font-weight: bold; font-size: 0.85rem; margin-bottom: 0.1rem; }
    .promo-desc { font-size: 0.7rem; opacity: 0.9; }
    .promo-dots { position: absolute; bottom: 0.4rem; left: 50%; transform: translateX(-50%); display: flex; gap: 0.35rem; z-index: 10; }
    .promo-dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(255,255,255,0.5); cursor: pointer; transition: all 0.2s; }
    .promo-dot.active { background: white; transform: scale(1.2); }
    .promo-nav { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.9); border: none; width: 26px; height: 26px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 10; font-size: 0.9rem; box-shadow: 0 2px 6px rgba(0,0,0,0.15); }
    .promo-nav:hover { background: white; }
    .promo-nav.prev { left: 0.4rem; }
    .promo-nav.next { right: 0.4rem; }
    
    .categories { background: white; padding: 0.75rem 0.5rem; display: flex; gap: 0.5rem; overflow-x: auto; position: sticky; top: 64px; z-index: 30; border-bottom: 1px solid #e5e7eb; -webkit-overflow-scrolling: touch; }
    .categories::-webkit-scrollbar { display: none; }
    .cat-btn { flex-shrink: 0; padding: 0.5rem 1rem; border-radius: 9999px; font-size: 0.875rem; font-weight: 500; cursor: pointer; white-space: nowrap; border: none; transition: all 0.2s; }
    .cat-active { background: #2563eb; color: white; }
    .cat-inactive { background: #f3f4f6; color: #374151; }
    .cat-btn:active { transform: scale(0.95); }
    
    .products { padding: 1rem; display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; padding-bottom: 100px; }
    .product { background: white; border-radius: 1rem; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); transition: transform 0.2s, box-shadow 0.2s; }
    .product:active { transform: scale(0.98); }
    .product.hidden { display: none; }
    .product-img { height: 120px; background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%); display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative; }
    .product-img img { width: 100%; height: 100%; object-fit: cover; position: absolute; top: 0; left: 0; }
    .product-img img.loaded { opacity: 1; }
    .product-img img.error { display: none !important; }
    .product-img .placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 3rem; background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%); position: absolute; top: 0; left: 0; }
    .product-img .placeholder.hidden { display: none !important; }
    .product-info { padding: 0.75rem; }
    .product-name { font-weight: 600; font-size: 0.9rem; margin-bottom: 0.35rem; line-height: 1.3; color: #1f2937; }
    .product-price { color: #2563eb; font-weight: bold; font-size: 1rem; }
    
    .btn-add { display: flex; align-items: center; justify-content: center; width: 100%; padding: 0.65rem; border-radius: 0.6rem; font-size: 0.9rem; font-weight: 600; cursor: pointer; border: none; margin-top: 0.5rem; background: #2563eb; color: white; transition: all 0.2s; }
    .btn-add:active { transform: scale(0.95); background: #1d4ed8; }
    
    .qty-controls { display: flex; align-items: center; justify-content: space-between; margin-top: 0.5rem; background: #f8fafc; border-radius: 0.5rem; padding: 0.25rem; }
    .qty-btn { width: 36px; height: 36px; border-radius: 50%; border: none; cursor: pointer; font-size: 1.25rem; display: flex; align-items: center; justify-content: center; transition: all 0.15s; font-weight: bold; }
    .qty-minus { background: #fee2e2; color: #ef4444; }
    .qty-minus:active { background: #fecaca; transform: scale(0.9); }
    .qty-plus { background: #2563eb; color: white; }
    .qty-plus:active { background: #1d4ed8; transform: scale(0.9); }
    .qty-value { font-weight: bold; font-size: 1.125rem; min-width: 2rem; text-align: center; }
    
    .fab { position: fixed; bottom: 1.5rem; right: 1.5rem; width: 58px; height: 58px; border-radius: 50%; background: #2563eb; color: white; border: none; cursor: pointer; font-size: 1.6rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 18px rgba(37,99,235,0.45); z-index: 50; transition: transform 0.2s; }
    .fab:active { transform: scale(0.92); }
    .fab-badge { position: absolute; top: -4px; right: -4px; background: #ef4444; color: white; font-size: 0.7rem; font-weight: bold; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; }
    .popup-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 60; }
    .popup-overlay.open { display: block; }
    .popup-sheet { position: fixed; bottom: 0; left: 0; right: 0; background: white; border-radius: 1.25rem 1.25rem 0 0; padding: 1.25rem 1rem 2.5rem; z-index: 70; transform: translateY(100%); transition: transform 0.28s cubic-bezier(.4,0,.2,1); }
    .popup-sheet.open { transform: translateY(0); }
    .popup-handle { width: 40px; height: 4px; background: #d1d5db; border-radius: 2px; margin: 0 auto 1.25rem; }
    .popup-label { font-size: 0.8rem; text-align: center; color: #9ca3af; margin-bottom: 1rem; letter-spacing: 0.05em; text-transform: uppercase; }
    .popup-action-btn { width: 100%; padding: 1rem; border-radius: 0.75rem; font-weight: 600; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.6rem; font-size: 1rem; margin-bottom: 0.65rem; transition: all 0.18s; }
    .popup-action-btn:active { transform: scale(0.97); }
    .btn-yellow { background: #eab308; color: white; }
    .btn-purple { background: #a855f7; color: white; }
    .btn-green { background: #22c55e; color: white; }
    
    /* Tablet (iPad) styles */
    @media (min-width: 600px) {
      .promo-slider { max-width: 500px; margin: 0.5rem auto; border-radius: 0.75rem; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
      .promo-slide img { height: 70px; }
      .promo-overlay { padding: 0.35rem 0.5rem; }
      .promo-title { font-size: 0.75rem; }
      .promo-desc { font-size: 0.65rem; }
      .promo-nav { width: 22px; height: 22px; font-size: 0.8rem; }
      .promo-dot { width: 5px; height: 5px; }
      
      .categories { padding: 1rem 0.75rem; gap: 0.75rem; }
      .cat-btn { padding: 0.6rem 1.25rem; font-size: 0.95rem; }
      
      .products { grid-template-columns: repeat(3, 1fr); gap: 1rem; padding: 1.25rem; }
      .product { border-radius: 1rem; }
      .product-img { height: 160px; }
      .product-img .placeholder { font-size: 3.5rem; }
      .product-info { padding: 1rem; }
      .product-name { font-size: 1rem; }
      .product-price { font-size: 1.1rem; }
      .btn-add { padding: 0.75rem; font-size: 1rem; }
      
      .fab { width: 64px; height: 64px; font-size: 1.8rem; }
      .popup-action-btn { padding: 1.1rem; font-size: 1.05rem; }
    }
    
    /* Large tablet / Desktop */
    @media (min-width: 900px) {
      .promo-slider { max-width: 450px; margin: 0.75rem auto; }
      .promo-slide img { height: 60px; }
      .products { grid-template-columns: repeat(4, 1fr); gap: 1.25rem; padding: 1.5rem; max-width: 1200px; margin: 0 auto; }
      .product-img { height: 180px; }
      .categories { max-width: 1200px; margin: 0 auto; padding: 1rem; }
    }
    
    /* Small phone adjustments */
    @media (max-width: 380px) {
      .promo-slide img { height: 100px; }
      .promo-title { font-size: 0.8rem; }
      .promo-desc { font-size: 0.7rem; }
      .promo-nav { width: 26px; height: 26px; font-size: 0.9rem; }
      
      .products { gap: 0.5rem; padding: 0.75rem; }
      .product-img { height: 100px; }
      .product-img .placeholder { font-size: 2.5rem; }
      .product-info { padding: 0.6rem; }
      .product-name { font-size: 0.8rem; }
      .product-price { font-size: 0.85rem; }
      .btn-add { padding: 0.5rem; font-size: 0.8rem; }
    }
    
    .cart-panel { position: fixed; bottom: 0; left: 0; right: 0; background: white; border-radius: 1.5rem 1.5rem 0 0; box-shadow: 0 -8px 32px rgba(0,0,0,0.2); z-index: 100; transform: translateY(100%); transition: transform 0.3s ease; max-height: 80vh; overflow-y: auto; }
    .cart-panel.open { transform: translateY(0); }
    .cart-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 99; opacity: 0; pointer-events: none; transition: opacity 0.3s; }
    .cart-overlay.open { opacity: 1; pointer-events: auto; }
    .cart-header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-bottom: 1px solid #e5e7eb; position: sticky; top: 0; background: white; }
    .cart-header h3 { font-size: 1.125rem; font-weight: bold; }
    .cart-close { background: #f3f4f6; border: none; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-size: 1.25rem; display: flex; align-items: center; justify-content: center; }
    .cart-body { padding: 1rem; }
    .cart-item { display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 0; border-bottom: 1px solid #f3f4f6; }
    .cart-item-info { flex: 1; }
    .cart-item-name { font-weight: 500; font-size: 0.9rem; }
    .cart-item-price { color: #6b7280; font-size: 0.875rem; }
    .cart-item-controls { display: flex; align-items: center; gap: 0.5rem; }
    .cart-item-qty { font-weight: bold; min-width: 1.5rem; text-align: center; }
    .cart-item-btn { width: 28px; height: 28px; border-radius: 50%; border: none; cursor: pointer; font-size: 1rem; display: flex; align-items: center; justify-content: center; }
    .cart-footer { padding: 1rem; border-top: 1px solid #e5e7eb; background: white; position: sticky; bottom: 0; }
    .cart-total { display: flex; justify-content: space-between; font-size: 1.125rem; font-weight: bold; margin-bottom: 1rem; }
    .cart-submit { width: 100%; padding: 1rem; border-radius: 0.75rem; background: #22c55e; color: white; font-weight: bold; font-size: 1rem; border: none; cursor: pointer; transition: all 0.2s; }
    .cart-submit:active { transform: scale(0.98); background: #16a34a; }
    .cart-submit:disabled { background: #9ca3af; cursor: not-allowed; }
    
    .cart-empty { text-align: center; padding: 2rem; color: #9ca3af; }
    .cart-empty-icon { font-size: 3rem; margin-bottom: 0.5rem; }
    
    .order-section { background: white; margin: 1rem; border-radius: 0.75rem; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .order-title { font-weight: bold; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem; }
    .order-item { font-size: 0.875rem; color: #6b7280; padding: 0.25rem 0; }
    .order-status { font-size: 0.75rem; padding: 0.25rem 0.5rem; border-radius: 9999px; display: inline-block; }
    .status-pending { background: #fef3c7; color: #92400e; }
    .status-confirmed { background: #dbeafe; color: #1e40af; }
    .status-preparing { background: #fce7f3; color: #9d174d; }
    .status-ready { background: #dcfce7; color: #166534; }
    
    .toast { position: fixed; top: 80px; left: 50%; transform: translateX(-50%) translateY(-100px); background: #1f2937; color: white; padding: 0.75rem 1.5rem; border-radius: 9999px; font-weight: 500; z-index: 200; opacity: 0; transition: all 0.3s; box-shadow: 0 4px 12px rgba(0,0,0,0.3); }
    .toast.show { transform: translateX(-50%) translateY(0); opacity: 1; }
    .toast.success { background: #22c55e; }
    .toast.error { background: #ef4444; }
    
    .loading-overlay { position: fixed; inset: 0; background: rgba(255,255,255,0.8); z-index: 300; display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transition: opacity 0.2s; }
    .loading-overlay.show { opacity: 1; pointer-events: auto; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e5e7eb; border-top-color: #2563eb; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    
    /* Call Staff Modal */
    .staff-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 150; opacity: 0; pointer-events: none; transition: opacity 0.3s; }
    .staff-modal-overlay.open { opacity: 1; pointer-events: auto; }
    .staff-modal { position: fixed; bottom: 0; left: 0; right: 0; background: white; border-radius: 1.5rem 1.5rem 0 0; z-index: 151; transform: translateY(100%); transition: transform 0.3s ease; max-height: 85vh; overflow-y: auto; }
    .staff-modal.open { transform: translateY(0); }
    .staff-modal-header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-bottom: 1px solid #e5e7eb; background: linear-gradient(135deg, #eab308 0%, #ca8a04 100%); color: white; border-radius: 1.5rem 1.5rem 0 0; }
    .staff-modal-header h3 { font-size: 1.125rem; font-weight: bold; display: flex; align-items: center; gap: 0.5rem; }
    .staff-modal-close { background: rgba(255,255,255,0.2); border: none; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-size: 1.25rem; display: flex; align-items: center; justify-content: center; color: white; }
    .staff-modal-body { padding: 1rem; }
    .staff-modal-title { font-size: 0.875rem; color: #6b7280; margin-bottom: 0.75rem; }
    .reason-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 1rem; }
    .reason-btn { padding: 1rem; border-radius: 0.75rem; border: 2px solid #e5e7eb; background: white; cursor: pointer; text-align: center; transition: all 0.2s; font-size: 0.9rem; }
    .reason-btn:active { transform: scale(0.95); }
    .reason-btn.selected { border-color: #eab308; background: #fef9c3; }
    .reason-btn-icon { font-size: 1.5rem; margin-bottom: 0.25rem; display: block; }
    .reason-other { margin-top: 0.5rem; }
    .reason-other-label { font-size: 0.875rem; color: #6b7280; margin-bottom: 0.5rem; display: block; }
    .reason-other-input { width: 100%; padding: 0.75rem 1rem; border: 2px solid #e5e7eb; border-radius: 0.75rem; font-size: 1rem; transition: border-color 0.2s; }
    .reason-other-input:focus { outline: none; border-color: #eab308; }
    .reason-other-input::placeholder { color: #9ca3af; }
    .staff-modal-footer { padding: 1rem; border-top: 1px solid #e5e7eb; }
    .staff-submit-btn { width: 100%; padding: 1rem; border-radius: 0.75rem; background: #eab308; color: white; font-weight: bold; font-size: 1rem; border: none; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 0.5rem; }
    .staff-submit-btn:active { transform: scale(0.98); background: #ca8a04; }
    .staff-submit-btn:disabled { background: #9ca3af; cursor: not-allowed; }
  </style>
</head>
<body>
  <!-- Header -->
  <div class="header">
    <div class="header-top">
      <div class="header-left">
        <h1>${displayName}</h1>
        <p>${zoneName} • <span data-i18n="orderOnline">สั่งอาหารออนไลน์</span></p>
      </div>
      <div class="header-right">
        <div class="lang-selector">
          <button class="lang-btn" onclick="toggleLangDropdown()">
            <span id="currentLangFlag">${validLang === 'th' ? '🇹🇭' : validLang === 'en' ? '🇬🇧' : '🇨🇳'}</span>
            <span>▼</span>
          </button>
          <div class="lang-dropdown" id="langDropdown">
            <div class="lang-option ${validLang === 'th' ? 'active' : ''}" onclick="changeLanguage('th')">
              <span class="lang-flag">🇹🇭</span>
              <span>ไทย</span>
            </div>
            <div class="lang-option ${validLang === 'en' ? 'active' : ''}" onclick="changeLanguage('en')">
              <span class="lang-flag">🇬🇧</span>
              <span>English</span>
            </div>
            <div class="lang-option ${validLang === 'zh' ? 'active' : ''}" onclick="changeLanguage('zh')">
              <span class="lang-flag">🇨🇳</span>
              <span>中文</span>
            </div>
          </div>
        </div>
        <div class="cart-badge" onclick="openCart()">
          🛒
          <span class="badge" id="cartBadge" style="display: none;">0</span>
        </div>
      </div>
    </div>
  </div>
  
  <!-- Promotion Slider -->
  ${activePromotions.length > 0 ? `
  <div class="promo-slider" id="promoSlider">
    <div class="promo-track" id="promoTrack">
      ${activePromotions.map((promo: { id: string; title: string; description: string; imageUrl: string }) => `
        <div class="promo-slide">
          <img data-src="${getImageUrl(promo.imageUrl, baseUrl)}" alt="${promo.title}" style="width:100%; height:100%; object-fit:cover; opacity:0; transition: opacity 0.3s;">
          <div class="promo-overlay">
            <div class="promo-title">${promo.title}</div>
            <div class="promo-desc">${promo.description}</div>
          </div>
        </div>
      `).join('')}
    </div>
    ${activePromotions.length > 1 ? `
    <button class="promo-nav prev" onclick="prevPromo()">‹</button>
    <button class="promo-nav next" onclick="nextPromo()">›</button>
    <div class="promo-dots">
      ${activePromotions.map((_: unknown, i: number) => `<div class="promo-dot ${i === 0 ? 'active' : ''}" onclick="goToPromo(${i})"></div>`).join('')}
    </div>
    ` : ''}
  </div>
  ` : ''}
  
  <!-- Categories -->
  <div class="categories" id="categories">
    <button class="cat-btn cat-active" data-category="" onclick="filterCategory('')" data-i18n="all">ทั้งหมด</button>
    ${categories.map(cat => `
      <button class="cat-btn cat-inactive" data-category="${cat.id}" onclick="filterCategory('${cat.id}')" 
        data-name-th="${cat.name}" 
        data-name-en="${cat.nameEn || cat.name}" 
        data-name-zh="${cat.nameZh || cat.name}">
        ${cat.icon || ''} <span class="cat-name">${cat.name}</span>
      </button>
    `).join('')}
  </div>
  
  <!-- Current Orders -->
  ${orders.length > 0 ? `
    <div class="order-section">
      <div class="order-title">📋 <span data-i18n="ordersPlaced">ออเดอร์ที่สั่งไว้</span></div>
      ${orders.map(order => `
        <div style="margin-bottom: 0.75rem; padding-bottom: 0.75rem; border-bottom: 1px solid #f3f4f6;">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
            <span style="font-weight: 500; font-size: 0.875rem;">${order.orderNumber}</span>
            <span class="order-status ${
              order.status === 'pending' ? 'status-pending' : 
              order.status === 'confirmed' ? 'status-confirmed' :
              order.status === 'preparing' ? 'status-preparing' : 
              order.status === 'ready' ? 'status-ready' : ''
            }">
              ${
                order.status === 'pending' ? '<span data-i18n="pending">⏳ รอยืนยัน</span>' : 
                order.status === 'confirmed' ? '<span data-i18n="confirmed">✓ ยืนยันแล้ว</span>' :
                order.status === 'preparing' ? '<span data-i18n="preparing">👨‍🍳 กำลังทำ</span>' : 
                order.status === 'ready' ? '<span data-i18n="ready">✅ พร้อมเสิร์ฟ</span>' : 
                order.status
              }
            </span>
          </div>
          ${order.items.map(item => `<div class="order-item">• ${item.name} x${item.quantity}</div>`).join('')}
        </div>
      `).join('')}
    </div>
  ` : ''}
  
  <!-- Products -->
  <div class="products" id="products">
    ${products.map(product => {
      const imgUrl = getImageUrl(product.imageUrl, baseUrl)
      // Escape quotes for data attributes
      const nameTh = (product.name || '').replace(/"/g, '&quot;')
      const nameEn = (product.nameEn || product.name || '').replace(/"/g, '&quot;')
      const nameZh = (product.nameZh || product.name || '').replace(/"/g, '&quot;')
      return `
      <div class="product" 
        data-id="${product.id}" 
        data-category="${product.categoryId || ''}" 
        data-name="${nameTh}" 
        data-name-th="${nameTh}"
        data-name-en="${nameEn}"
        data-name-zh="${nameZh}"
        data-price="${product.price}" 
        data-image="${imgUrl}">
        <div class="product-img">
          <span class="placeholder">🍽️</span>
          ${imgUrl ? `
            <img 
              data-src="${imgUrl}" 
              alt="${nameTh}" 
              style="opacity:0; transition: opacity 0.3s; position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover;"
            >
          ` : ''}
        </div>
        <div class="product-info">
          <div class="product-name" data-product-id="${product.id}">${nameTh}</div>
          <div class="product-price">${formatCurrency(product.price)}</div>
          <div class="product-actions" id="actions-${product.id}">
            <button class="btn-add" onclick="addToCart('${product.id}')" data-i18n="add">+ เพิ่ม</button>
          </div>
        </div>
      </div>
    `}).join('')}
  </div>
  
  <!-- FAB Button -->
  <button class="fab" id="fabBtn" onclick="togglePopup()" aria-label="เมนู" style="position:relative;">
    ☰
    <span class="fab-badge" id="fabBadge" style="display:none;">0</span>
  </button>

  <!-- Popup Overlay -->
  <div class="popup-overlay" id="fabOverlay" onclick="closePopup()"></div>

  <!-- Popup Bottom Sheet -->
  <div class="popup-sheet" id="fabSheet">
    <div class="popup-handle"></div>
    <div class="popup-label">เมนูลัด</div>
    <div id="popupCartSection" style="display:none;">
      <button class="popup-action-btn btn-green" onclick="openCart(); closePopup();">
        🛒 <span id="popupCartLabel">ดูตะกร้า</span>
      </button>
    </div>
    <button class="popup-action-btn btn-yellow" onclick="callStaff(); closePopup();">
      🔔 <span data-i18n="callStaff">เรียกพนักงาน</span>
    </button>
    <button class="popup-action-btn btn-purple" onclick="requestBill(); closePopup();" style="margin-bottom:0;">
      💵 <span data-i18n="requestBill">ขอเช็คบิล</span>
    </button>
  </div>
  
  <!-- Cart Panel -->
  <div class="cart-overlay" id="cartOverlay" onclick="closeCart()"></div>
  <div class="cart-panel" id="cartPanel">
    <div class="cart-header">
      <h3>🛒 <span data-i18n="cart">ตะกร้าสินค้า</span></h3>
      <button class="cart-close" onclick="closeCart()">✕</button>
    </div>
    <div class="cart-body" id="cartBody">
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <div data-i18n="cartEmpty">ตะกร้าว่างเปล่า</div>
      </div>
    </div>
    <div class="cart-footer" id="cartFooter" style="display: none;">
      <div class="cart-total">
        <span data-i18n="total">รวมทั้งหมด</span>
        <span id="cartTotal">฿0.00</span>
      </div>
      <button class="cart-submit" id="cartSubmit" onclick="submitOrder()" data-i18n="submitOrder">📤 ส่งออเดอร์</button>
    </div>
  </div>
  
  <!-- Toast -->
  <div class="toast" id="toast"></div>
  
  <!-- Loading -->
  <div class="loading-overlay" id="loading">
    <div class="spinner"></div>
  </div>
  
  <!-- Call Staff Modal -->
  <div class="staff-modal-overlay" id="staffOverlay" onclick="closeStaffModal()"></div>
  <div class="staff-modal" id="staffModal">
    <div class="staff-modal-header">
      <h3>🔔 <span data-i18n="callStaffTitle">เรียกพนักงาน</span></h3>
      <button class="staff-modal-close" onclick="closeStaffModal()">✕</button>
    </div>
    <div class="staff-modal-body">
      <div class="staff-modal-title" data-i18n="selectReason">เลือกเหตุผลที่ต้องการเรียก:</div>
      <div class="reason-grid">
        <button class="reason-btn" data-reason="ขอน้ำจิ้ม" data-reason-key="reasonSauce" onclick="selectReason(this)">
          <span class="reason-btn-icon">🥣</span>
          <span data-i18n="reasonSauce">ขอน้ำจิ้ม</span>
        </button>
        <button class="reason-btn" data-reason="ขอพริก/กระเทียม" data-reason-key="reasonChili" onclick="selectReason(this)">
          <span class="reason-btn-icon">🌶️</span>
          <span data-i18n="reasonChili">ขอพริก/กระเทียม</span>
        </button>
        <button class="reason-btn" data-reason="ขอช้อนส้อม" data-reason-key="reasonUtensils" onclick="selectReason(this)">
          <span class="reason-btn-icon">🍴</span>
          <span data-i18n="reasonUtensils">ขอช้อนส้อม</span>
        </button>
        <button class="reason-btn" data-reason="ขอตะเกียบ" data-reason-key="reasonChopsticks" onclick="selectReason(this)">
          <span class="reason-btn-icon">🥢</span>
          <span data-i18n="reasonChopsticks">ขอตะเกียบ</span>
        </button>
        <button class="reason-btn" data-reason="ขอทิชชู่" data-reason-key="reasonTissue" onclick="selectReason(this)">
          <span class="reason-btn-icon">🧻</span>
          <span data-i18n="reasonTissue">ขอทิชชู่</span>
        </button>
        <button class="reason-btn" data-reason="ขอน้ำเปล่า" data-reason-key="reasonWater" onclick="selectReason(this)">
          <span class="reason-btn-icon">💧</span>
          <span data-i18n="reasonWater">ขอน้ำเปล่า</span>
        </button>
        <button class="reason-btn" data-reason="ขอเปลี่ยน/แก้ไขออเดอร์" data-reason-key="reasonModify" onclick="selectReason(this)">
          <span class="reason-btn-icon">📝</span>
          <span data-i18n="reasonModify">แก้ไขออเดอร์</span>
        </button>
        <button class="reason-btn" data-reason="เรียกทั่วไป" data-reason-key="reasonGeneral" onclick="selectReason(this)">
          <span class="reason-btn-icon">🙋</span>
          <span data-i18n="reasonGeneral">เรียกทั่วไป</span>
        </button>
      </div>
      <div class="reason-other">
        <label class="reason-other-label" data-i18n="orSpecify">หรือระบุเหตุผลอื่นๆ:</label>
        <input type="text" class="reason-other-input" id="otherReasonInput" data-placeholder-key="typeReason" placeholder="พิมพ์เหตุผลที่ต้องการ..." oninput="clearSelectedReasons()">
      </div>
    </div>
    <div class="staff-modal-footer">
      <button class="staff-submit-btn" id="staffSubmitBtn" onclick="submitCallStaff()">
        🔔 <span data-i18n="callStaff">เรียกพนักงาน</span>
      </button>
    </div>
  </div>

  <script>
    // Config
    const tableId = '${tableId}';
    const tableName = '${name}';
    const baseUrl = '${baseUrl}';
    let currentLang = '${validLang}';
    
    // Load images with ngrok header
    function loadImagesWithHeader() {
      document.querySelectorAll('.product-img img[data-src]').forEach(async (img) => {
        const src = img.getAttribute('data-src');
        if (!src) return;
        
        try {
          const response = await fetch(src, {
            headers: { 'ngrok-skip-browser-warning': 'true' }
          });
          
          if (response.ok) {
            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);
            img.src = objectUrl;
            img.style.opacity = '1';
            if (img.previousElementSibling) {
              img.previousElementSibling.style.display = 'none';
            }
          } else {
            throw new Error('Failed to load');
          }
        } catch (e) {
          img.style.display = 'none';
          if (img.previousElementSibling) {
            img.previousElementSibling.style.display = 'flex';
          }
        }
      });
      
      // Also load promo images
      document.querySelectorAll('.promo-slide img[data-src]').forEach(async (img) => {
        const src = img.getAttribute('data-src');
        if (!src) return;
        
        try {
          const response = await fetch(src, {
            headers: { 'ngrok-skip-browser-warning': 'true' }
          });
          
          if (response.ok) {
            const blob = await response.blob();
            img.src = URL.createObjectURL(blob);
            img.style.opacity = '1';
          }
        } catch (e) {
          img.style.display = 'none';
        }
      });
    }
    
    // Load images when page loads (for both ngrok and normal)
    setTimeout(loadImagesWithHeader, 100);
    
    // Translations
    const translations = ${JSON.stringify(customerTranslations)};
    
    // Get translation helper
    function t(key) {
      return translations[currentLang][key] || translations['th'][key] || key;
    }
    
    // Products data (with absolute image URLs and multi-language names)
    const productsData = ${JSON.stringify(products.map(p => ({ 
      id: p.id, 
      name: p.name, 
      nameTh: p.name,
      nameEn: p.nameEn || p.name,
      nameZh: p.nameZh || p.name,
      price: p.price, 
      categoryId: p.categoryId, 
      imageUrl: getImageUrl(p.imageUrl, baseUrl) 
    })))};
    
    // Get product name in current language
    function getProductName(product) {
      if (currentLang === 'en') return product.nameEn || product.name;
      if (currentLang === 'zh') return product.nameZh || product.name;
      return product.nameTh || product.name;
    }
    
    // Language functions
    function toggleLangDropdown() {
      document.getElementById('langDropdown').classList.toggle('open');
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
      if (!e.target.closest('.lang-selector')) {
        document.getElementById('langDropdown').classList.remove('open');
      }
    });
    
    function changeLanguage(lang) {
      currentLang = lang;
      localStorage.setItem('customer_lang', lang);
      
      // Update flag
      const flags = { th: '🇹🇭', en: '🇬🇧', zh: '🇨🇳' };
      document.getElementById('currentLangFlag').textContent = flags[lang];
      
      // Update active state
      document.querySelectorAll('.lang-option').forEach(opt => {
        opt.classList.remove('active');
        if (opt.onclick.toString().includes("'" + lang + "'")) {
          opt.classList.add('active');
        }
      });
      
      // Translate all elements
      translatePage();
      
      // Close dropdown
      document.getElementById('langDropdown').classList.remove('open');
    }
    
    function translatePage() {
      // Translate all elements with data-i18n
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (t(key)) {
          el.textContent = t(key);
        }
      });
      
      // Translate placeholders
      document.querySelectorAll('[data-placeholder-key]').forEach(el => {
        const key = el.getAttribute('data-placeholder-key');
        if (t(key)) {
          el.placeholder = t(key);
        }
      });
      
      // Translate product names
      document.querySelectorAll('.product').forEach(el => {
        const nameEl = el.querySelector('.product-name');
        if (nameEl) {
          const name = el.getAttribute('data-name-' + currentLang) || el.getAttribute('data-name-th');
          if (name) {
            nameEl.textContent = name;
          }
        }
      });
      
      // Translate category names
      document.querySelectorAll('.cat-btn[data-name-th]').forEach(el => {
        const nameEl = el.querySelector('.cat-name');
        if (nameEl) {
          const name = el.getAttribute('data-name-' + currentLang) || el.getAttribute('data-name-th');
          if (name) {
            nameEl.textContent = name;
          }
        }
      });
      
      // Update cart UI with new language
      updateCartUI();
    }
    
    // Initialize language from localStorage
    const savedLang = localStorage.getItem('customer_lang');
    if (savedLang && ['th', 'en', 'zh'].includes(savedLang)) {
      currentLang = savedLang;
      setTimeout(() => changeLanguage(savedLang), 100);
    }
    
    // Retry loading images that failed (for ngrok)
    function retryLoadImages() {
      document.querySelectorAll('.product-img img.error').forEach(img => {
        const src = img.getAttribute('data-src') || img.src;
        if (src) {
          // Try fetching with ngrok header
          fetch(src, {
            headers: { 'ngrok-skip-browser-warning': 'true' }
          })
          .then(response => response.blob())
          .then(blob => {
            img.src = URL.createObjectURL(blob);
            img.classList.remove('error');
            img.classList.add('loaded');
            if (img.parentElement) {
              const placeholder = img.parentElement.querySelector('.placeholder');
              if (placeholder) placeholder.style.display = 'none';
            }
          })
          .catch(() => {
            // Keep showing placeholder
          });
        }
      });
    }
    
    // Run image retry after page load
    setTimeout(retryLoadImages, 1000);
    
    // Cart state
    let cart = {};
    
    // Load cart from localStorage
    const savedCart = localStorage.getItem('cart_' + tableId);
    if (savedCart) {
      try {
        cart = JSON.parse(savedCart);
      } catch(e) {
        cart = {};
      }
    }
    
    // Initialize
    updateCartUI();
    
    // Format currency
    function formatCurrency(amount) {
      return '฿' + amount.toFixed(2);
    }
    
    // Save cart
    function saveCart() {
      localStorage.setItem('cart_' + tableId, JSON.stringify(cart));
    }
    
    // Add to cart
    function addToCart(productId) {
      cart[productId] = (cart[productId] || 0) + 1;
      saveCart();
      updateCartUI();
      updateProductActions(productId);
      animateBadge();
      showToast(t('addedToCart'), 'success');
    }
    
    // Remove from cart
    function removeFromCart(productId) {
      if (cart[productId] > 1) {
        cart[productId]--;
      } else {
        delete cart[productId];
      }
      saveCart();
      updateCartUI();
      updateProductActions(productId);
    }
    
    // Update product actions
    function updateProductActions(productId) {
      const qty = cart[productId] || 0;
      const actionsEl = document.getElementById('actions-' + productId);
      if (!actionsEl) return;
      
      if (qty > 0) {
        actionsEl.innerHTML = \`
          <div class="qty-controls">
            <button class="qty-btn qty-minus" onclick="removeFromCart('\${productId}')">−</button>
            <span class="qty-value">\${qty}</span>
            <button class="qty-btn qty-plus" onclick="addToCart('\${productId}')">+</button>
          </div>
        \`;
      } else {
        actionsEl.innerHTML = \`<button class="btn-add" onclick="addToCart('\${productId}')" data-i18n="add">\${t('add')}</button>\`;
      }
    }
    
    // Update all product actions on load
    function updateAllProductActions() {
      Object.keys(cart).forEach(productId => {
        updateProductActions(productId);
      });
    }
    updateAllProductActions();
    
    // Update cart UI
    function updateCartUI() {
      const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
      const badge = document.getElementById('cartBadge');
      
      if (cartCount > 0) {
        badge.style.display = 'flex';
        badge.textContent = cartCount;
      } else {
        badge.style.display = 'none';
      }
      
      // Update FAB badge and popup cart button
      const fabBadge = document.getElementById('fabBadge');
      const popupCartSection = document.getElementById('popupCartSection');
      const popupCartLabel = document.getElementById('popupCartLabel');
      if (cartCount > 0) {
        fabBadge.style.display = 'flex';
        fabBadge.textContent = cartCount;
        popupCartSection.style.display = 'block';
        popupCartLabel.textContent = \`\${t('viewCart')} (\${cartCount})\`;
      } else {
        fabBadge.style.display = 'none';
        popupCartSection.style.display = 'none';
      }
      
      // Update cart panel
      updateCartPanel();
    }
    
    // Update cart panel
    function updateCartPanel() {
      const cartBody = document.getElementById('cartBody');
      const cartFooter = document.getElementById('cartFooter');
      const cartTotal = document.getElementById('cartTotal');
      
      const items = Object.entries(cart).filter(([_, qty]) => qty > 0);
      
      if (items.length === 0) {
        cartBody.innerHTML = \`
          <div class="cart-empty">
            <div class="cart-empty-icon">🛒</div>
            <div>\${t('cartEmpty')}</div>
          </div>
        \`;
        cartFooter.style.display = 'none';
        return;
      }
      
      let total = 0;
      let html = '';
      
      items.forEach(([productId, qty]) => {
        const product = productsData.find(p => p.id === productId);
        if (!product) return;
        
        const itemTotal = product.price * qty;
        total += itemTotal;
        const productName = getProductName(product);
        
        html += \`
          <div class="cart-item">
            <div class="cart-item-info">
              <div class="cart-item-name">\${productName}</div>
              <div class="cart-item-price">\${formatCurrency(itemTotal)}</div>
            </div>
            <div class="cart-item-controls">
              <button class="cart-item-btn qty-minus" onclick="removeFromCart('\${productId}')">−</button>
              <span class="cart-item-qty">\${qty}</span>
              <button class="cart-item-btn qty-plus" onclick="addToCart('\${productId}')">+</button>
            </div>
          </div>
        \`;
      });
      
      cartBody.innerHTML = html;
      cartTotal.textContent = formatCurrency(total);
      cartFooter.style.display = 'block';
    }
    
    // Animate badge
    function animateBadge() {
      const badge = document.getElementById('cartBadge');
      badge.classList.remove('pop');
      void badge.offsetWidth; // Trigger reflow
      badge.classList.add('pop');
    }
    
    // Open cart
    function openCart() {
      document.getElementById('cartPanel').classList.add('open');
      document.getElementById('cartOverlay').classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    
    // Close cart
    function closeCart() {
      document.getElementById('cartPanel').classList.remove('open');
      document.getElementById('cartOverlay').classList.remove('open');
      document.body.style.overflow = '';
    }
    
    // Promotion Slider
    let currentPromo = 0;
    const promoCount = ${activePromotions.length};
    const promoInterval = ${promotionSettings.slideInterval * 1000};
    let promoAutoSlide = ${promotionSettings.autoSlide};
    let promoTimer = null;
    
    function updatePromoSlider() {
      const track = document.getElementById('promoTrack');
      const dots = document.querySelectorAll('.promo-dot');
      if (!track) return;
      
      track.style.transform = 'translateX(-' + (currentPromo * 100) + '%)';
      dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentPromo);
      });
    }
    
    function nextPromo() {
      currentPromo = (currentPromo + 1) % promoCount;
      updatePromoSlider();
      resetPromoTimer();
    }
    
    function prevPromo() {
      currentPromo = (currentPromo - 1 + promoCount) % promoCount;
      updatePromoSlider();
      resetPromoTimer();
    }
    
    function goToPromo(index) {
      currentPromo = index;
      updatePromoSlider();
      resetPromoTimer();
    }
    
    function resetPromoTimer() {
      if (promoTimer) clearInterval(promoTimer);
      if (promoAutoSlide && promoCount > 1) {
        promoTimer = setInterval(nextPromo, promoInterval);
      }
    }
    
    // Start auto-slide
    if (promoAutoSlide && promoCount > 1) {
      promoTimer = setInterval(nextPromo, promoInterval);
    }
    
    // Filter category
    function filterCategory(categoryId) {
      // Update buttons
      document.querySelectorAll('.cat-btn').forEach(btn => {
        if (btn.dataset.category === categoryId) {
          btn.classList.add('cat-active');
          btn.classList.remove('cat-inactive');
        } else {
          btn.classList.remove('cat-active');
          btn.classList.add('cat-inactive');
        }
      });
      
      // Filter products
      document.querySelectorAll('.product').forEach(product => {
        if (!categoryId || product.dataset.category === categoryId) {
          product.classList.remove('hidden');
        } else {
          product.classList.add('hidden');
        }
      });
    }
    
    // Show toast
    function showToast(message, type = '') {
      const toast = document.getElementById('toast');
      toast.textContent = message;
      toast.className = 'toast show ' + type;
      setTimeout(() => {
        toast.classList.remove('show');
      }, 2000);
    }
    
    // Show loading
    function showLoading() {
      document.getElementById('loading').classList.add('show');
    }
    
    // Hide loading
    function hideLoading() {
      document.getElementById('loading').classList.remove('show');
    }
    
    // Submit order
    async function submitOrder() {
      const items = Object.entries(cart).filter(([_, qty]) => qty > 0);
      if (items.length === 0) {
        showToast(t('selectProducts'), 'error');
        return;
      }
      
      showLoading();
      
      try {
        const formData = new FormData();
        formData.append('action', 'sendOrder');
        formData.append('tableId', tableId);
        formData.append('name', tableName);
        formData.append('currentCart', JSON.stringify(cart));
        
        const response = await fetch('/api/simple-order', {
          method: 'POST',
          body: formData,
          redirect: 'manual'
        });
        
        // Clear cart on success
        cart = {};
        saveCart();
        closeCart();
        
        showToast('✅ ' + t('orderSuccess'), 'success');
        
        // Reload page to show new order
        setTimeout(() => {
          window.location.reload();
        }, 1500);
        
      } catch (error) {
        console.error('Error:', error);
        showToast(t('error'), 'error');
      } finally {
        hideLoading();
      }
    }
    
    // FAB popup toggle
    function togglePopup() {
      var overlay = document.getElementById('fabOverlay');
      var sheet = document.getElementById('fabSheet');
      if (overlay.classList.contains('open')) {
        closePopup();
      } else {
        overlay.classList.add('open');
        sheet.classList.add('open');
        document.body.style.overflow = 'hidden';
      }
    }
    function closePopup() {
      document.getElementById('fabOverlay').classList.remove('open');
      document.getElementById('fabSheet').classList.remove('open');
      document.body.style.overflow = '';
    }

    // Call staff - open modal
    function callStaff() {
      openStaffModal();
    }
    
    // Open staff modal
    function openStaffModal() {
      document.getElementById('staffModal').classList.add('open');
      document.getElementById('staffOverlay').classList.add('open');
      document.body.style.overflow = 'hidden';
      // Reset selections
      document.querySelectorAll('.reason-btn').forEach(btn => btn.classList.remove('selected'));
      document.getElementById('otherReasonInput').value = '';
    }
    
    // Close staff modal
    function closeStaffModal() {
      document.getElementById('staffModal').classList.remove('open');
      document.getElementById('staffOverlay').classList.remove('open');
      document.body.style.overflow = '';
    }
    
    // Select reason
    function selectReason(btn) {
      // Toggle selection
      const wasSelected = btn.classList.contains('selected');
      document.querySelectorAll('.reason-btn').forEach(b => b.classList.remove('selected'));
      if (!wasSelected) {
        btn.classList.add('selected');
      }
      // Clear other input when selecting preset
      document.getElementById('otherReasonInput').value = '';
    }
    
    // Clear selected reasons when typing other
    function clearSelectedReasons() {
      document.querySelectorAll('.reason-btn').forEach(btn => btn.classList.remove('selected'));
    }
    
    // Get selected reason
    function getSelectedReason() {
      const selectedBtn = document.querySelector('.reason-btn.selected');
      const otherInput = document.getElementById('otherReasonInput').value.trim();
      
      if (otherInput) {
        return otherInput;
      } else if (selectedBtn) {
        return selectedBtn.dataset.reason;
      }
      return '';
    }
    
    // Submit call staff with reason
    async function submitCallStaff() {
      const reason = getSelectedReason();
      
      if (!reason) {
        showToast(t('pleaseSelectReason'), 'error');
        return;
      }
      
      closeStaffModal();
      showLoading();
      
      try {
        const formData = new FormData();
        formData.append('action', 'callStaff');
        formData.append('tableId', tableId);
        formData.append('name', tableName);
        formData.append('reason', reason);
        formData.append('currentCart', JSON.stringify(cart));
        
        await fetch('/api/simple-order', {
          method: 'POST',
          body: formData,
          redirect: 'manual'
        });
        
        showToast('🔔 ' + t('staffCalled') + ': ' + reason, 'success');
        
      } catch (error) {
        console.error('Error:', error);
        showToast(t('error'), 'error');
      } finally {
        hideLoading();
      }
    }
    
    // Request bill
    async function requestBill() {
      showLoading();
      
      try {
        const formData = new FormData();
        formData.append('action', 'requestBill');
        formData.append('tableId', tableId);
        formData.append('name', tableName);
        formData.append('currentCart', JSON.stringify(cart));
        
        await fetch('/api/simple-order', {
          method: 'POST',
          body: formData,
          redirect: 'manual'
        });
        
        showToast('💵 ' + t('billRequested'), 'success');
        
      } catch (error) {
        console.error('Error:', error);
        showToast(t('error'), 'error');
      } finally {
        hideLoading();
      }
    }
  </script>
</body>
</html>`

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    },
  })
}
