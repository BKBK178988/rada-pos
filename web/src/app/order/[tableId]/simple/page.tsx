import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"

interface PageProps {
  params: Promise<{ tableId: string }>
  searchParams: Promise<{ 
    name?: string
    category?: string
    cart?: string
    action?: string
    productId?: string
    success?: string
  }>
}

// Format currency
function formatCurrency(amount: number): string {
  return `฿${amount.toFixed(2)}`
}

// Server action to add item to cart
async function addToCart(formData: FormData) {
  "use server"
  const tableId = formData.get("tableId") as string
  const name = formData.get("name") as string
  const productId = formData.get("productId") as string
  const currentCart = formData.get("currentCart") as string || ""
  const category = formData.get("category") as string || ""
  
  // Parse current cart
  const cartItems = currentCart ? JSON.parse(decodeURIComponent(currentCart)) : {}
  
  // Add or increment item
  cartItems[productId] = (cartItems[productId] || 0) + 1
  
  const newCart = encodeURIComponent(JSON.stringify(cartItems))
  const categoryParam = category ? `&category=${category}` : ""
  redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}${categoryParam}&cart=${newCart}`)
}

// Server action to remove item from cart
async function removeFromCart(formData: FormData) {
  "use server"
  const tableId = formData.get("tableId") as string
  const name = formData.get("name") as string
  const productId = formData.get("productId") as string
  const currentCart = formData.get("currentCart") as string || ""
  const category = formData.get("category") as string || ""
  
  const cartItems = currentCart ? JSON.parse(decodeURIComponent(currentCart)) : {}
  
  if (cartItems[productId] > 1) {
    cartItems[productId] -= 1
  } else {
    delete cartItems[productId]
  }
  
  const newCart = encodeURIComponent(JSON.stringify(cartItems))
  const categoryParam = category ? `&category=${category}` : ""
  redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}${categoryParam}&cart=${newCart}`)
}

// Server action to send order
async function sendOrder(formData: FormData) {
  "use server"
  const tableId = formData.get("tableId") as string
  const name = formData.get("name") as string
  const currentCart = formData.get("currentCart") as string || ""
  
  if (!currentCart) {
    redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}&error=empty`)
  }
  
  const cartItems = JSON.parse(decodeURIComponent(currentCart))
  const productIds = Object.keys(cartItems)
  
  if (productIds.length === 0) {
    redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}&error=empty`)
  }
  
  try {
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
        data: {
          total: { increment: total }
        }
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
    
    revalidatePath(`/order/${tableId}/simple`)
    redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}&success=1`)
    
  } catch (error) {
    console.error("Error creating order:", error)
    redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}&error=failed`)
  }
}

// Server action to call staff
async function callStaff(formData: FormData) {
  "use server"
  const tableId = formData.get("tableId") as string
  const name = formData.get("name") as string
  const currentCart = formData.get("currentCart") as string || ""
  
  try {
    const table = await prisma.table.findUnique({ where: { id: tableId } })
    const tableName = table?.name || name
    
    // Use in-memory notifications API instead of Prisma
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
    await fetch(`${baseUrl}/api/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'CALL_STAFF',
        tableId,
        tableName,
        message: `โต๊ะ ${tableName} เรียกพนักงาน`
      })
    })
    
    const cartParam = currentCart ? `&cart=${currentCart}` : ""
    redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}${cartParam}&staff=1`)
  } catch {
    redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}&error=staff`)
  }
}

// Server action to request bill
async function requestBill(formData: FormData) {
  "use server"
  const tableId = formData.get("tableId") as string
  const name = formData.get("name") as string
  const currentCart = formData.get("currentCart") as string || ""
  
  try {
    const table = await prisma.table.findUnique({ where: { id: tableId } })
    const tableName = table?.name || name
    
    // Use in-memory notifications API instead of Prisma
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
    await fetch(`${baseUrl}/api/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'REQUEST_BILL',
        tableId,
        tableName,
        message: `โต๊ะ ${tableName} ขอเช็คบิล`
      })
    })
    
    const cartParam = currentCart ? `&cart=${currentCart}` : ""
    redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}${cartParam}&bill=1`)
  } catch {
    redirect(`/order/${tableId}/simple?name=${encodeURIComponent(name)}&error=bill`)
  }
}

export default async function SimpleOrderPage({ params, searchParams }: PageProps) {
  const { tableId } = await params
  const { name, category, cart, success, } = await searchParams
  const tableName = name || "โต๊ะ"
  const selectedCategory = category || null
  
  // Parse cart from URL
  const cartItems: Record<string, number> = cart ? JSON.parse(decodeURIComponent(cart)) : {}
  const cartParam = cart || ""
  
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
    where: { 
      isActive: true,
      ...(selectedCategory ? { categoryId: selectedCategory } : {})
    },
    orderBy: { name: 'asc' }
  })
  
  // Calculate cart totals
  const allProducts = await prisma.product.findMany({
    where: { id: { in: Object.keys(cartItems) } }
  })
  
  const cartTotal = allProducts.reduce((sum, p) => sum + (p.price * (cartItems[p.id] || 0)), 0)
  const cartCount = Object.values(cartItems).reduce((sum, qty) => sum + qty, 0)
  
  // Get current orders
  const orders = await prisma.order.findMany({
    where: {
      tableId,
      status: { notIn: ['paid', 'cancelled'] }
    },
    include: { items: true },
    orderBy: { createdAt: 'desc' }
  })
  
  const zoneName = table?.zone?.name || 'ในร้าน'
  const displayName = table?.name || tableName

  return (
    <html lang="th">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>สั่งอาหาร - {displayName}</title>
        <style dangerouslySetInnerHTML={{ __html: `
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f3f4f6; min-height: 100vh; }
          .header { background: #2563eb; color: white; padding: 1rem; position: sticky; top: 0; z-index: 40; }
          .header h1 { font-size: 1.25rem; font-weight: bold; }
          .header p { font-size: 0.875rem; opacity: 0.9; }
          .header-top { display: flex; justify-content: space-between; align-items: center; }
          .cart-badge { position: relative; background: #1d4ed8; padding: 0.5rem; border-radius: 50%; }
          .cart-badge svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2; }
          .badge { position: absolute; top: -4px; right: -4px; background: #ef4444; color: white; font-size: 0.75rem; font-weight: bold; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; }
          .categories { background: white; padding: 0.5rem; display: flex; gap: 0.5rem; overflow-x: auto; position: sticky; top: 64px; z-index: 30; border-bottom: 1px solid #e5e7eb; }
          .cat-btn { flex-shrink: 0; padding: 0.5rem 1rem; border-radius: 9999px; font-size: 0.875rem; font-weight: 500; text-decoration: none; white-space: nowrap; }
          .cat-active { background: #2563eb; color: white; }
          .cat-inactive { background: #f3f4f6; color: #374151; }
          .products { padding: 1rem; display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
          .product { background: white; border-radius: 0.75rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          .product-img { height: 8rem; background: #f3f4f6; display: flex; align-items: center; justify-content: center; overflow: hidden; }
          .product-img img { width: 100%; height: 100%; object-fit: cover; }
          .product-info { padding: 0.75rem; }
          .product-name { font-weight: 500; font-size: 0.875rem; margin-bottom: 0.25rem; }
          .product-price { color: #2563eb; font-weight: bold; }
          .btn { display: flex; align-items: center; justify-content: center; gap: 0.25rem; width: 100%; padding: 0.5rem; border-radius: 0.5rem; font-size: 0.875rem; font-weight: 500; cursor: pointer; text-decoration: none; border: none; margin-top: 0.5rem; }
          .btn-add { background: #2563eb; color: white; }
          .qty-controls { display: flex; align-items: center; justify-content: space-between; margin-top: 0.5rem; }
          .qty-btn { width: 32px; height: 32px; border-radius: 50%; border: none; cursor: pointer; font-size: 1.25rem; display: flex; align-items: center; justify-content: center; }
          .qty-minus { background: #f3f4f6; }
          .qty-plus { background: #2563eb; color: white; }
          .qty-value { font-weight: bold; }
          .btn-green { background: #22c55e; color: white; }
          .btn-yellow { background: #eab308; color: white; }
          .btn-purple { background: #a855f7; color: white; }
          .fab { position: fixed; bottom: 1.5rem; right: 1.5rem; width: 60px; height: 60px; border-radius: 50%; background: #2563eb; color: white; border: none; cursor: pointer; font-size: 1.75rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 16px rgba(37,99,235,0.45); z-index: 50; line-height: 1; }
          .popup-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 60; }
          .popup-overlay.open { display: block; }
          .popup-sheet { position: fixed; bottom: 0; left: 0; right: 0; background: white; border-radius: 1.25rem 1.25rem 0 0; padding: 1.25rem 1rem 2rem; z-index: 70; transform: translateY(100%); transition: transform 0.28s cubic-bezier(.4,0,.2,1); }
          .popup-sheet.open { transform: translateY(0); }
          .popup-handle { width: 40px; height: 4px; background: #d1d5db; border-radius: 2px; margin: 0 auto 1.25rem; }
          .popup-title { font-weight: bold; font-size: 0.9rem; text-align: center; color: #6b7280; margin-bottom: 1rem; letter-spacing: 0.05em; }
          .popup-action-btn { width: 100%; padding: 0.9rem 1rem; border-radius: 0.75rem; font-weight: 600; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.6rem; font-size: 1rem; margin-bottom: 0.65rem; }
          .success-msg { background: #22c55e; color: white; padding: 1rem; text-align: center; }
          .cart-section { background: white; margin: 1rem; border-radius: 0.75rem; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          .cart-title { font-weight: bold; margin-bottom: 0.75rem; display: flex; justify-content: space-between; }
          .cart-item { display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid #f3f4f6; }
          .cart-total { display: flex; justify-content: space-between; padding-top: 0.75rem; font-weight: bold; font-size: 1.125rem; }
          .order-section { background: white; margin: 1rem; border-radius: 0.75rem; padding: 1rem; }
          .order-title { font-weight: bold; margin-bottom: 0.5rem; }
          .order-item { font-size: 0.875rem; color: #6b7280; }
          .spacer { height: 8px; }
          .placeholder { color: #9ca3af; font-size: 3rem; }
          form { margin: 0; }
          .icon { width: 16px; height: 16px; display: inline-block; }
        `}} />
      </head>
      <body>
        {/* Header */}
        <div className="header">
          <div className="header-top">
            <div>
              <h1>{displayName}</h1>
              <p>{zoneName} • สั่งอาหารออนไลน์</p>
            </div>
            <div className="cart-badge">
              <svg viewBox="0 0 24 24"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
              {cartCount > 0 && <span className="badge">{cartCount}</span>}
            </div>
          </div>
        </div>
        
        {/* Success Message */}
        {success && (
          <div className="success-msg">
            ✅ ส่งออเดอร์สำเร็จแล้ว! รอสักครู่นะคะ
          </div>
        )}
        
        {/* Categories */}
        <div className="categories">
          <a 
            href={`/order/${tableId}/simple?name=${encodeURIComponent(tableName)}&cart=${cartParam}`}
            className={`cat-btn ${!selectedCategory ? 'cat-active' : 'cat-inactive'}`}
          >
            ทั้งหมด
          </a>
          {categories.map(cat => (
            <a
              key={cat.id}
              href={`/order/${tableId}/simple?name=${encodeURIComponent(tableName)}&category=${cat.id}&cart=${cartParam}`}
              className={`cat-btn ${selectedCategory === cat.id ? 'cat-active' : 'cat-inactive'}`}
            >
              {cat.icon} {cat.name}
            </a>
          ))}
        </div>
        
        {/* Cart Summary if items exist */}
        {cartCount > 0 && (
          <div className="cart-section" id="cart-section">
            <div className="cart-title">
              <span>🛒 ตะกร้า ({cartCount} รายการ)</span>
            </div>
            {allProducts.map(p => cartItems[p.id] ? (
              <div key={p.id} className="cart-item">
                <span>{p.name} x{cartItems[p.id]}</span>
                <span>{formatCurrency(p.price * cartItems[p.id])}</span>
              </div>
            ) : null)}
            <div className="cart-total">
              <span>รวมทั้งหมด</span>
              <span>{formatCurrency(cartTotal)}</span>
            </div>
            
            {/* Send Order Button */}
            <form action={sendOrder}>
              <input type="hidden" name="tableId" value={tableId} />
              <input type="hidden" name="name" value={tableName} />
              <input type="hidden" name="currentCart" value={cartParam} />
              <button type="submit" className="btn btn-green" style={{ marginTop: '1rem', padding: '0.75rem' }}>
                📤 ส่งออเดอร์
              </button>
            </form>
          </div>
        )}
        
        {/* Current Orders */}
        {orders.length > 0 && (
          <div className="order-section">
            <div className="order-title">📋 ออเดอร์ที่สั่งไว้</div>
            {orders.map(order => (
              <div key={order.id} style={{ marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  {order.orderNumber} - {order.status === 'pending' ? '⏳ รอยืนยัน' : order.status === 'preparing' ? '👨‍🍳 กำลังทำ' : order.status === 'ready' ? '✅ พร้อมเสิร์ฟ' : order.status}
                </div>
                {order.items.map(item => (
                  <div key={item.id} className="order-item">
                    • {item.name} x{item.quantity}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
        
        {/* Products */}
        <div className="products">
          {products.map(product => {
            const qty = cartItems[product.id] || 0
            // categoryParam is used for URL building in forms below
            void (selectedCategory ? `&category=${selectedCategory}` : "")
            
            return (
              <div key={product.id} className="product">
                <div className="product-img">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.imageUrl} alt={product.name} />
                  ) : (
                    <span className="placeholder">☕</span>
                  )}
                </div>
                <div className="product-info">
                  <div className="product-name">{product.name}</div>
                  <div className="product-price">{formatCurrency(product.price)}</div>
                  
                  {qty > 0 ? (
                    <div className="qty-controls">
                      <form action={removeFromCart} style={{ display: 'inline' }}>
                        <input type="hidden" name="tableId" value={tableId} />
                        <input type="hidden" name="name" value={tableName} />
                        <input type="hidden" name="productId" value={product.id} />
                        <input type="hidden" name="currentCart" value={cartParam} />
                        <input type="hidden" name="category" value={selectedCategory || ""} />
                        <button type="submit" className="qty-btn qty-minus">−</button>
                      </form>
                      <span className="qty-value">{qty}</span>
                      <form action={addToCart} style={{ display: 'inline' }}>
                        <input type="hidden" name="tableId" value={tableId} />
                        <input type="hidden" name="name" value={tableName} />
                        <input type="hidden" name="productId" value={product.id} />
                        <input type="hidden" name="currentCart" value={cartParam} />
                        <input type="hidden" name="category" value={selectedCategory || ""} />
                        <button type="submit" className="qty-btn qty-plus">+</button>
                      </form>
                    </div>
                  ) : (
                    <form action={addToCart}>
                      <input type="hidden" name="tableId" value={tableId} />
                      <input type="hidden" name="name" value={tableName} />
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="currentCart" value={cartParam} />
                      <input type="hidden" name="category" value={selectedCategory || ""} />
                      <button type="submit" className="btn btn-add">+ เพิ่ม</button>
                    </form>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        
        <div className="spacer"></div>

        {/* Floating Action Button */}
        <button className="fab" id="fab-btn" aria-label="เมนู">☰</button>

        {/* Overlay */}
        <div className="popup-overlay" id="popup-overlay"></div>

        {/* Bottom Sheet Popup */}
        <div className="popup-sheet" id="popup-sheet">
          <div className="popup-handle"></div>
          <div className="popup-title">เมนูลัด</div>

          {/* Cart button */}
          <a
            href="#cart-section"
            className="popup-action-btn btn-green"
            id="cart-link"
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', marginBottom: '0.65rem' }}
          >
            🛒 ดูตะกร้า {cartCount > 0 ? `(${cartCount} รายการ)` : '(ว่างเปล่า)'}
          </a>

          {/* Call Staff */}
          <form action={callStaff}>
            <input type="hidden" name="tableId" value={tableId} />
            <input type="hidden" name="name" value={tableName} />
            <input type="hidden" name="currentCart" value={cartParam} />
            <button type="submit" className="popup-action-btn btn-yellow">
              🔔 เรียกพนักงาน
            </button>
          </form>

          {/* Request Bill */}
          <form action={requestBill}>
            <input type="hidden" name="tableId" value={tableId} />
            <input type="hidden" name="name" value={tableName} />
            <input type="hidden" name="currentCart" value={cartParam} />
            <button type="submit" className="popup-action-btn btn-purple" style={{ marginBottom: 0 }}>
              💵 ขอเช็คบิล
            </button>
          </form>
        </div>

        {/* Popup toggle script */}
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            var fab = document.getElementById('fab-btn');
            var overlay = document.getElementById('popup-overlay');
            var sheet = document.getElementById('popup-sheet');
            var cartLink = document.getElementById('cart-link');
            function openPopup() {
              overlay.classList.add('open');
              sheet.classList.add('open');
            }
            function closePopup() {
              overlay.classList.remove('open');
              sheet.classList.remove('open');
            }
            fab.addEventListener('click', function() {
              overlay.classList.contains('open') ? closePopup() : openPopup();
            });
            overlay.addEventListener('click', closePopup);
            if (cartLink) {
              cartLink.addEventListener('click', closePopup);
            }
          })();
        `}} />
      </body>
    </html>
  )
}
