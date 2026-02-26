import { prisma } from "@/lib/prisma"

interface PageProps {
  params: Promise<{ tableId: string }>
  searchParams: Promise<{ 
    name?: string
    category?: string
    cart?: string
    success?: string
    error?: string
  }>
}

// Format currency
function formatCurrency(amount: number): string {
  return `฿${amount.toFixed(2)}`
}

export default async function MobileOrderPage({ params, searchParams }: PageProps) {
  const { tableId } = await params
  const { name, category, cart, success, error } = await searchParams
  const tableName = name || "โต๊ะ"
  const selectedCategory = category || null
  
  // Parse cart from URL
  const cartItems: Record<string, number> = cart ? (() => {
    try {
      return JSON.parse(decodeURIComponent(cart))
    } catch {
      return {}
    }
  })() : {}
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
  
  // API endpoint for form actions
  const apiUrl = `/api/simple-order`

  return (
    <html lang="th">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <title>สั่งอาหาร - {displayName}</title>
        <style dangerouslySetInnerHTML={{ __html: `
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f3f4f6; min-height: 100vh; }
          .header { background: #2563eb; color: white; padding: 1rem; position: sticky; top: 0; z-index: 40; }
          .header h1 { font-size: 1.25rem; font-weight: bold; }
          .header p { font-size: 0.875rem; opacity: 0.9; }
          .header-top { display: flex; justify-content: space-between; align-items: center; }
          .cart-badge { position: relative; background: #1d4ed8; padding: 0.5rem; border-radius: 50%; }
          .cart-icon { width: 24px; height: 24px; }
          .badge { position: absolute; top: -4px; right: -4px; background: #ef4444; color: white; font-size: 0.75rem; font-weight: bold; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; }
          .categories { background: white; padding: 0.5rem; display: flex; gap: 0.5rem; overflow-x: auto; position: sticky; top: 64px; z-index: 30; border-bottom: 1px solid #e5e7eb; -webkit-overflow-scrolling: touch; }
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
          .btn { display: block; width: 100%; padding: 0.5rem; border-radius: 0.5rem; font-size: 0.875rem; font-weight: 500; cursor: pointer; text-decoration: none; border: none; margin-top: 0.5rem; text-align: center; }
          .btn-add { background: #2563eb; color: white; }
          .qty-controls { display: flex; align-items: center; justify-content: space-between; margin-top: 0.5rem; }
          .qty-btn { width: 36px; height: 36px; border-radius: 50%; border: none; cursor: pointer; font-size: 1.5rem; display: flex; align-items: center; justify-content: center; }
          .qty-minus { background: #fee2e2; color: #ef4444; }
          .qty-plus { background: #2563eb; color: white; }
          .qty-value { font-weight: bold; font-size: 1.125rem; }
          .bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; background: white; border-top: 1px solid #e5e7eb; padding: 1rem; display: flex; gap: 0.5rem; z-index: 50; }
          .action-btn { flex: 1; padding: 0.875rem; border-radius: 0.75rem; font-weight: 600; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; font-size: 0.9rem; }
          .btn-yellow { background: #eab308; color: white; }
          .btn-purple { background: #a855f7; color: white; }
          .btn-green { background: #22c55e; color: white; }
          .msg { padding: 1rem; text-align: center; }
          .success-msg { background: #dcfce7; color: #166534; }
          .error-msg { background: #fee2e2; color: #991b1b; }
          .cart-section { background: white; margin: 1rem; border-radius: 0.75rem; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          .cart-title { font-weight: bold; margin-bottom: 0.75rem; display: flex; justify-content: space-between; }
          .cart-item { display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid #f3f4f6; }
          .cart-total { display: flex; justify-content: space-between; padding-top: 0.75rem; font-weight: bold; font-size: 1.125rem; }
          .order-section { background: white; margin: 1rem; border-radius: 0.75rem; padding: 1rem; }
          .order-title { font-weight: bold; margin-bottom: 0.5rem; }
          .order-item { font-size: 0.875rem; color: #6b7280; }
          .spacer { height: 100px; }
          .placeholder { color: #9ca3af; font-size: 3rem; }
          form { margin: 0; display: inline; }
          button:active { transform: scale(0.95); }
          a:active { opacity: 0.7; }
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
              <span className="cart-icon">🛒</span>
              {cartCount > 0 && <span className="badge">{cartCount}</span>}
            </div>
          </div>
        </div>
        
        {/* Success/Error Message */}
        {success === 'order' && (
          <div className="msg success-msg">✅ ส่งออเดอร์สำเร็จแล้ว! รอสักครู่นะคะ</div>
        )}
        {success === 'staff' && (
          <div className="msg success-msg">✅ เรียกพนักงานแล้ว รอสักครู่นะคะ</div>
        )}
        {success === 'bill' && (
          <div className="msg success-msg">✅ แจ้งขอเช็คบิลแล้ว รอสักครู่นะคะ</div>
        )}
        {error && (
          <div className="msg error-msg">❌ เกิดข้อผิดพลาด กรุณาลองใหม่</div>
        )}
        
        {/* Categories */}
        <div className="categories">
          <a 
            href={`/order/${tableId}/mobile?name=${encodeURIComponent(tableName)}${cartParam ? `&cart=${cartParam}` : ''}`}
            className={`cat-btn ${!selectedCategory ? 'cat-active' : 'cat-inactive'}`}
          >
            ทั้งหมด
          </a>
          {categories.map(cat => (
            <a
              key={cat.id}
              href={`/order/${tableId}/mobile?name=${encodeURIComponent(tableName)}&category=${cat.id}${cartParam ? `&cart=${cartParam}` : ''}`}
              className={`cat-btn ${selectedCategory === cat.id ? 'cat-active' : 'cat-inactive'}`}
            >
              {cat.icon} {cat.name}
            </a>
          ))}
        </div>
        
        {/* Current Orders */}
        {orders.length > 0 && (
          <div className="order-section">
            <div className="order-title">📋 ออเดอร์ที่สั่งไว้</div>
            {orders.map(order => (
              <div key={order.id} style={{ marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  {order.orderNumber} - {
                    order.status === 'pending' ? '⏳ รอยืนยัน' : 
                    order.status === 'confirmed' ? '✓ ยืนยันแล้ว' :
                    order.status === 'preparing' ? '👨‍🍳 กำลังทำ' : 
                    order.status === 'ready' ? '✅ พร้อมเสิร์ฟ' : 
                    order.status
                  }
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
        
        {/* Cart Summary if items exist */}
        {cartCount > 0 && (
          <div className="cart-section">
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
            
            {/* Send Order Form - using standard form POST */}
            <form method="POST" action={apiUrl}>
              <input type="hidden" name="action" value="sendOrder" />
              <input type="hidden" name="tableId" value={tableId} />
              <input type="hidden" name="name" value={tableName} />
              <input type="hidden" name="currentCart" value={cartParam} />
              <button type="submit" className="btn btn-green" style={{ marginTop: '1rem', padding: '0.875rem' }}>
                📤 ส่งออเดอร์
              </button>
            </form>
          </div>
        )}
        
        {/* Products */}
        <div className="products">
          {products.map(product => {
            const qty = cartItems[product.id] || 0
            // categoryParam would be used for URL building
            void (selectedCategory ? `&category=${selectedCategory}` : "")
            
            return (
              <div key={product.id} className="product">
                <div className="product-img">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.imageUrl} alt={product.name} loading="lazy" />
                  ) : (
                    <span className="placeholder">🍽️</span>
                  )}
                </div>
                <div className="product-info">
                  <div className="product-name">{product.name}</div>
                  <div className="product-price">{formatCurrency(product.price)}</div>
                  
                  {qty > 0 ? (
                    <div className="qty-controls">
                      <form method="POST" action={apiUrl}>
                        <input type="hidden" name="action" value="removeFromCart" />
                        <input type="hidden" name="tableId" value={tableId} />
                        <input type="hidden" name="name" value={tableName} />
                        <input type="hidden" name="productId" value={product.id} />
                        <input type="hidden" name="currentCart" value={cartParam} />
                        <input type="hidden" name="category" value={selectedCategory || ""} />
                        <button type="submit" className="qty-btn qty-minus">−</button>
                      </form>
                      <span className="qty-value">{qty}</span>
                      <form method="POST" action={apiUrl}>
                        <input type="hidden" name="action" value="addToCart" />
                        <input type="hidden" name="tableId" value={tableId} />
                        <input type="hidden" name="name" value={tableName} />
                        <input type="hidden" name="productId" value={product.id} />
                        <input type="hidden" name="currentCart" value={cartParam} />
                        <input type="hidden" name="category" value={selectedCategory || ""} />
                        <button type="submit" className="qty-btn qty-plus">+</button>
                      </form>
                    </div>
                  ) : (
                    <form method="POST" action={apiUrl}>
                      <input type="hidden" name="action" value="addToCart" />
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
        
        {/* Spacer for bottom bar */}
        <div className="spacer"></div>
        
        {/* Bottom Action Bar */}
        <div className="bottom-bar">
          <form method="POST" action={apiUrl} style={{ flex: 1 }}>
            <input type="hidden" name="action" value="callStaff" />
            <input type="hidden" name="tableId" value={tableId} />
            <input type="hidden" name="name" value={tableName} />
            <input type="hidden" name="currentCart" value={cartParam} />
            <button type="submit" className="action-btn btn-yellow" style={{ width: '100%' }}>
              🔔 เรียกพนักงาน
            </button>
          </form>
          <form method="POST" action={apiUrl} style={{ flex: 1 }}>
            <input type="hidden" name="action" value="requestBill" />
            <input type="hidden" name="tableId" value={tableId} />
            <input type="hidden" name="name" value={tableName} />
            <input type="hidden" name="currentCart" value={cartParam} />
            <button type="submit" className="action-btn btn-purple" style={{ width: '100%' }}>
              💵 ขอเช็คบิล
            </button>
          </form>
        </div>
      </body>
    </html>
  )
}
