"use client"

import { useMemo, useState } from "react"
import { Printer, Bluetooth, BluetoothConnected, BluetoothOff, BluetoothSearching, Loader2 } from "lucide-react"
import { useSettingsStore } from "@/store/settings-store"
import { useBTPrinter } from "@/hooks/useBTPrinter"
import type { EscPosReceiptData } from "@/lib/escpos"

interface CartItem {
  id: string
  productId: string
  name: string
  sku: string
  quantity: number
  unitPrice: number
  discountAmount: number
  discountPercent: number
}

interface SplitPaymentLine {
  id: string
  method: string
  amount: number
  cashReceived?: number
  bankAccountId?: string
  cardNetwork?: string
  cardLast4?: string
}

interface ReceiptProps {
  items: CartItem[]
  subtotal: number
  taxAmount: number
  grandTotal: number
  paymentMethod: string
  cashReceived?: number
  changeAmount?: number
  orderNumber?: string
  cashierName?: string
  splitPayments?: SplitPaymentLine[]
}

export function Receipt({
  items,
  subtotal,
  taxAmount,
  grandTotal,
  paymentMethod,
  cashReceived,
  changeAmount,
  orderNumber,
  cashierName = "Admin",
  splitPayments,
}: ReceiptProps) {
  // Get business info and receipt settings from settings store
  const { businessInfo, receiptSettings, printerSettings } = useSettingsStore()
  
  const btPrinter = useBTPrinter()
  const [btFeedback, setBtFeedback] = useState<string | null>(null)
  
  const isBluetooth = printerSettings.enabled && printerSettings.connectionType === 'bluetooth'
  
  // Use useMemo to generate receipt number only once
  const { currentDate, receiptNumber } = useMemo(() => {
    const date = new Date()
    const number = orderNumber || `RC${date.getTime().toString().slice(-8)}`
    return { currentDate: date, receiptNumber: number }
  }, [orderNumber])
  
  const getPaymentMethodText = (method: string) => {
    switch (method) {
      case "CASH": return "เงินสด"
      case "CARD": return "บัตรเครดิต"
      case "PROMPTPAY": return "PromptPay"
      case "TRANSFER": return "โอนเงิน"
      case "SPLIT": return "หลายช่องทาง"
      default: return method
    }
  }

  // Bluetooth print handler
  const handleBTPrint = async () => {
    setBtFeedback(null)
    try {
      let connected = btPrinter.status === 'connected'
      if (!connected) {
        const dev = await btPrinter.connect()
        if (!dev) {
          setBtFeedback('ยกเลิกการเชื่อมต่อ')
          return
        }
        connected = true
      }

      const receiptData: EscPosReceiptData = {
        shopName:      businessInfo.name,
        branch:        businessInfo.branch,
        address:       businessInfo.address,
        phone:         businessInfo.phone,
        receiptNumber,
        date:          currentDate.toLocaleDateString('th-TH'),
        time:          currentDate.toLocaleTimeString('th-TH'),
        cashierName:   cashierName || 'Admin',
        items:         items.map(i => ({ name: i.name, quantity: i.quantity, unitPrice: i.unitPrice })),
        subtotal,
        taxAmount,
        vatRate:       receiptSettings.vatRate,
        showVat:       receiptSettings.showVat,
        grandTotal,
        paymentMethod,
        cashReceived,
        changeAmount,
        footerText:    receiptSettings.footerText,
        paperWidth:    (printerSettings.paperWidth as '58mm' | '80mm') || '80mm',
        splitPayments: splitPayments?.length ? splitPayments : undefined,
      }

      const ok = await btPrinter.printReceipt(receiptData)
      setBtFeedback(ok ? 'พิมพ์สำเร็จ ✓' : ('พิมพ์ไม่สำเร็จ: ' + (btPrinter.error || '')))
      setTimeout(() => setBtFeedback(null), 3000)
    } catch (err) {
      setBtFeedback('เกิดข้อผิดพลาด: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  const handlePrint = () => {
    // Create print window
    const printContent = document.getElementById("receipt-content")
    if (!printContent) return

    const printWindow = window.open("", "_blank", "width=300,height=600")
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>ใบเสร็จ - ${receiptNumber}</title>
        <meta charset="UTF-8">
        <style>
          @page {
            margin: 0;
            size: 80mm auto;
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Sarabun', 'Tahoma', sans-serif;
            font-size: 12px;
            line-height: 1.4;
            width: 80mm;
            padding: 5mm;
            background: white;
          }
          .receipt {
            width: 100%;
          }
          .header {
            text-align: center;
            padding-bottom: 10px;
            border-bottom: 1px dashed #000;
            margin-bottom: 10px;
          }
          .shop-name {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .shop-info {
            font-size: 10px;
            color: #666;
          }
          .receipt-info {
            font-size: 10px;
            padding: 5px 0;
            border-bottom: 1px dashed #000;
            margin-bottom: 10px;
          }
          .receipt-info div {
            display: flex;
            justify-content: space-between;
            margin-bottom: 3px;
          }
          .items {
            margin-bottom: 10px;
          }
          .item {
            margin-bottom: 8px;
          }
          .item-name {
            font-weight: 500;
          }
          .item-details {
            display: flex;
            justify-content: space-between;
            font-size: 11px;
            color: #666;
            padding-left: 10px;
          }
          .divider {
            border-top: 1px dashed #000;
            margin: 10px 0;
          }
          .summary {
            margin-bottom: 10px;
          }
          .summary-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 3px;
          }
          .summary-row.total {
            font-size: 16px;
            font-weight: bold;
            margin-top: 5px;
            padding-top: 5px;
            border-top: 1px solid #000;
          }
          .payment {
            padding: 10px 0;
            border-top: 1px dashed #000;
            border-bottom: 1px dashed #000;
            margin-bottom: 10px;
          }
          .payment-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 3px;
          }
          .change {
            font-size: 14px;
            font-weight: bold;
            color: #000;
          }
          .footer {
            text-align: center;
            padding-top: 10px;
            font-size: 10px;
            color: #666;
          }
          .footer p {
            margin-bottom: 5px;
          }
          .barcode {
            text-align: center;
            font-family: monospace;
            font-size: 14px;
            margin: 10px 0;
            letter-spacing: 3px;
          }
          @media print {
            body {
              width: 80mm;
              padding: 5mm;
            }
          }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="header">
            ${receiptSettings.showLogo && businessInfo.logo ? `
              <img src="${businessInfo.logo}" alt="Logo" style="max-width: 80px; max-height: 60px; margin: 0 auto 8px; display: block;" />
            ` : ''}
            <div class="shop-name">${businessInfo.name}</div>
            <div class="shop-info">${businessInfo.branch}</div>
            <div class="shop-info">${businessInfo.address}</div>
            <div class="shop-info">โทร: ${businessInfo.phone}</div>
          </div>
          
          <div class="receipt-info">
            <div>
              <span>เลขที่:</span>
              <span>${receiptNumber}</span>
            </div>
            <div>
              <span>วันที่:</span>
              <span>${currentDate.toLocaleDateString('th-TH')}</span>
            </div>
            <div>
              <span>เวลา:</span>
              <span>${currentDate.toLocaleTimeString('th-TH')}</span>
            </div>
            <div>
              <span>พนักงาน:</span>
              <span>${cashierName}</span>
            </div>
          </div>
          
          <div class="items">
            ${items.map(item => `
              <div class="item">
                <div class="item-name">${item.name}</div>
                <div class="item-details">
                  <span>${item.quantity} x ฿${item.unitPrice.toFixed(2)}</span>
                  <span>฿${(item.quantity * item.unitPrice).toFixed(2)}</span>
                </div>
              </div>
            `).join('')}
          </div>
          
          <div class="divider"></div>
          
          <div class="summary">
            <div class="summary-row">
              <span>รวมสินค้า (${items.reduce((sum, item) => sum + item.quantity, 0)} ชิ้น)</span>
              <span>฿${subtotal.toFixed(2)}</span>
            </div>
            ${receiptSettings.showVat && receiptSettings.vatRate > 0 ? `
            <div class="summary-row">
              <span>VAT ${receiptSettings.vatRate}%</span>
              <span>฿${taxAmount.toFixed(2)}</span>
            </div>
            ` : ''}
            <div class="summary-row total">
              <span>รวมทั้งสิ้น</span>
              <span>฿${grandTotal.toFixed(2)}</span>
            </div>
          </div>
          
          <div class="payment">
            ${splitPayments && splitPayments.length > 0 ? `
              <div class="payment-row"><span><strong>ชำระเงิน (หลายช่องทาง)</strong></span></div>
              ${splitPayments.map(sp => `
                <div class="payment-row">
                  <span>${getPaymentMethodText(sp.method)}${sp.cardNetwork ? ` (${sp.cardNetwork}${sp.cardLast4 ? ' *' + sp.cardLast4 : ''})` : ''}</span>
                  <span>฿${sp.amount.toFixed(2)}</span>
                </div>
                ${sp.method === 'CASH' && sp.cashReceived && sp.cashReceived > sp.amount ? `
                  <div class="payment-row" style="font-size:10px;color:#666;padding-left:10px;">
                    <span>รับ ฿${sp.cashReceived.toFixed(2)} ทอน ฿${(sp.cashReceived - sp.amount).toFixed(2)}</span>
                  </div>
                ` : ''}
              `).join('')}
              ${(() => {
                const totalChange = splitPayments
                  .filter(sp => sp.method === 'CASH' && sp.cashReceived && (sp.cashReceived ?? 0) > sp.amount)
                  .reduce((s, sp) => s + ((sp.cashReceived ?? sp.amount) - sp.amount), 0)
                return totalChange > 0 ? `
                  <div class="payment-row change">
                    <span>เงินทอนรวม:</span>
                    <span>฿${totalChange.toFixed(2)}</span>
                  </div>
                ` : ''
              })()}
            ` : `
              <div class="payment-row">
                <span>ชำระโดย:</span>
                <span>${getPaymentMethodText(paymentMethod)}</span>
              </div>
              ${paymentMethod === 'CASH' && cashReceived ? `
                <div class="payment-row">
                  <span>รับเงิน:</span>
                  <span>฿${cashReceived.toFixed(2)}</span>
                </div>
                <div class="payment-row change">
                  <span>เงินทอน:</span>
                  <span>฿${(changeAmount || 0).toFixed(2)}</span>
                </div>
              ` : ''}
            `}
          </div>
          
          <div class="barcode">
            ${receiptNumber}
          </div>
          
          <div class="footer">
            <p>${receiptSettings.footerText || 'ขอบคุณที่ใช้บริการ'}</p>
            <p>${receiptSettings.thankYouText || 'Thank you for your purchase'}</p>
            <p>---</p>
            <p>Powered by Rada POS</p>
          </div>
        </div>
      </body>
      </html>
    `)

    printWindow.document.close()
    printWindow.focus()
    
    // Wait for content to load then print
    setTimeout(() => {
      printWindow.print()
      printWindow.close()
    }, 250)
  }

  return (
    <div id="receipt-content" className="bg-white">
      {/* Preview Receipt */}
      <div className="max-w-xs mx-auto bg-white border rounded-lg p-4 shadow-inner font-mono text-sm">
        {/* Header */}
        <div className="text-center border-b border-dashed pb-3 mb-3">
          {receiptSettings.showLogo && businessInfo.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={businessInfo.logo}
              alt="Logo"
              className="max-w-20 max-h-15 mx-auto mb-2 object-contain"
            />
          )}
          <h2 className="text-lg font-bold">{businessInfo.name}</h2>
          <p className="text-xs text-gray-500">{businessInfo.branch}</p>
          <p className="text-xs text-gray-500">{businessInfo.address}</p>
          <p className="text-xs text-gray-500">โทร: {businessInfo.phone}</p>
        </div>

        {/* Receipt Info */}
        <div className="text-xs border-b border-dashed pb-3 mb-3 space-y-1">
          <div className="flex justify-between">
            <span>เลขที่:</span>
            <span>{receiptNumber}</span>
          </div>
          <div className="flex justify-between">
            <span>วันที่:</span>
            <span>{currentDate.toLocaleDateString('th-TH')}</span>
          </div>
          <div className="flex justify-between">
            <span>เวลา:</span>
            <span>{currentDate.toLocaleTimeString('th-TH')}</span>
          </div>
          <div className="flex justify-between">
            <span>พนักงาน:</span>
            <span>{cashierName}</span>
          </div>
        </div>

        {/* Items */}
        <div className="border-b border-dashed pb-3 mb-3 space-y-2">
          {items.map((item) => (
            <div key={item.id}>
              <div className="font-medium">{item.name}</div>
              <div className="flex justify-between text-xs text-gray-600 pl-2">
                <span>{item.quantity} x ฿{item.unitPrice.toFixed(2)}</span>
                <span>฿{(item.quantity * item.unitPrice).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="space-y-1 text-xs mb-3">
          <div className="flex justify-between">
            <span>รวมสินค้า ({items.reduce((sum, item) => sum + item.quantity, 0)} ชิ้น)</span>
            <span>฿{subtotal.toFixed(2)}</span>
          </div>
          {receiptSettings.showVat && receiptSettings.vatRate > 0 && (
          <div className="flex justify-between">
            <span>VAT {receiptSettings.vatRate}%</span>
            <span>฿{taxAmount.toFixed(2)}</span>
          </div>
          )}
          <div className="flex justify-between text-base font-bold border-t pt-2 mt-2">
            <span>รวมทั้งสิ้น</span>
            <span>฿{grandTotal.toFixed(2)}</span>
          </div>
        </div>

        {/* Payment */}
        <div className="border-t border-dashed pt-3 mb-3 text-xs space-y-1">
          {splitPayments && splitPayments.length > 0 ? (
            // ─── Split payment lines ───────────────────────────────
            <>
              <div className="flex justify-between font-medium mb-1">
                <span>ชำระเงิน (หลายช่องทาง)</span>
              </div>
              {splitPayments.map((sp) => (
                <div key={sp.id}>
                  <div className="flex justify-between">
                    <span className="pl-2">{getPaymentMethodText(sp.method)}{sp.cardNetwork ? ` (${sp.cardNetwork}${sp.cardLast4 ? ` *${sp.cardLast4}` : ''})` : ''}</span>
                    <span>฿{sp.amount.toFixed(2)}</span>
                  </div>
                  {sp.method === 'CASH' && sp.cashReceived && sp.cashReceived > sp.amount && (
                    <div className="flex justify-between text-gray-500 pl-4">
                      <span>รับ ฿{sp.cashReceived.toFixed(2)} ทอน ฿{(sp.cashReceived - sp.amount).toFixed(2)}</span>
                    </div>
                  )}
                </div>
              ))}
              {/* Total change for all cash entries */}
              {(() => {
                const totalChange = splitPayments
                  .filter(sp => sp.method === 'CASH' && sp.cashReceived && sp.cashReceived > sp.amount)
                  .reduce((s, sp) => s + ((sp.cashReceived ?? sp.amount) - sp.amount), 0)
                return totalChange > 0 ? (
                  <div className="flex justify-between font-bold pt-1 border-t border-dashed">
                    <span>เงินทอนรวม:</span>
                    <span>฿{totalChange.toFixed(2)}</span>
                  </div>
                ) : null
              })()}
            </>
          ) : (
            // ─── Single payment ────────────────────────────────────
            <>
              <div className="flex justify-between">
                <span>ชำระโดย:</span>
                <span>{getPaymentMethodText(paymentMethod)}</span>
              </div>
              {paymentMethod === "CASH" && cashReceived && (
                <>
                  <div className="flex justify-between">
                    <span>รับเงิน:</span>
                    <span>฿{cashReceived.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>เงินทอน:</span>
                    <span>฿{(changeAmount || 0).toFixed(2)}</span>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Barcode */}
        <div className="text-center font-mono text-sm tracking-widest mb-3">
          {receiptNumber}
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 border-t border-dashed pt-3">
          <p>{receiptSettings.footerText || 'ขอบคุณที่ใช้บริการ'}</p>
          <p>{receiptSettings.thankYouText || 'Thank you for your purchase'}</p>
          <p className="mt-2">---</p>
          <p>Powered by Rada POS</p>
        </div>
      </div>

      {/* Print Buttons */}
      <div className="mt-6 flex flex-col items-center gap-3">
        <div className="flex gap-3">
          {/* System / browser print */}
          {(!isBluetooth) && (
            <button
              id="receipt-print-button"
              onClick={handlePrint}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium"
            >
              <Printer className="h-5 w-5" />
              พิมพ์ใบเสร็จ
            </button>
          )}

          {/* Bluetooth print */}
          {isBluetooth && (
            <button
              id="receipt-print-button"
              onClick={handleBTPrint}
              disabled={btPrinter.status === 'connecting' || btPrinter.status === 'printing'}
              className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-60 transition-colors font-medium"
            >
              {btPrinter.status === 'connecting' ? (
                <><BluetoothSearching className="h-5 w-5 animate-pulse" />กำลังเชื่อมต่อ...</>
              ) : btPrinter.status === 'printing' ? (
                <><Loader2 className="h-5 w-5 animate-spin" />กำลังพิมพ์...</>
              ) : btPrinter.status === 'connected' ? (
                <><BluetoothConnected className="h-5 w-5" />พิมพ์ (BT)</>
              ) : (
                <><Bluetooth className="h-5 w-5" />พิมพ์ Bluetooth</>
              )}
            </button>
          )}

          {/* Always show a fallback browser-print button when in BT mode */}
          {isBluetooth && (
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-3 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition-colors"
              title="พิมพ์ผ่านเบราว์เซอร์"
            >
              <Printer className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Bluetooth status row */}
        {isBluetooth && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            {btPrinter.status === 'connected' || btPrinter.status === 'printing' ? (
              <><BluetoothConnected className="h-3 w-3 text-emerald-500" />{btPrinter.device?.name || 'เชื่อมต่อแล้ว'}</>
            ) : (
              <><BluetoothOff className="h-3 w-3 text-gray-400" />ยังไม่ได้เชื่อมต่อ &mdash; กดพิมพ์เพื่อเชื่อมต่ออัตโนมัติ</>
            )}
          </div>
        )}

        {/* Feedback */}
        {btFeedback && (
          <p className={`text-xs font-medium px-3 py-1.5 rounded-lg ${
            btFeedback.includes('✓') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
          }`}>
            {btFeedback}
          </p>
        )}
      </div>
    </div>
  )
}

export default Receipt

// ─────────────────────────────────────────────────────────────────────────────
// OrderReviewSlip – ใบทวนออเดอร์ (พิมพ์ให้ลูกค้าตรวจก่อนชำระเงิน)
// ─────────────────────────────────────────────────────────────────────────────

interface OrderReviewSlipProps {
  items: CartItem[]
  subtotal: number
  taxAmount: number
  grandTotal: number
  orderNumber?: string
  tableName?: string
  cashierName?: string
}

export function OrderReviewSlip({
  items,
  subtotal,
  taxAmount,
  grandTotal,
  orderNumber,
  tableName,
  cashierName = "Admin",
}: OrderReviewSlipProps) {
  const { businessInfo, receiptSettings, printerSettings } = useSettingsStore()
  const btPrinter = useBTPrinter()
  const [btFeedback, setBtFeedback] = useState<string | null>(null)

  const isBluetooth = printerSettings.enabled && printerSettings.connectionType === 'bluetooth'

  const { currentDate, slipNumber } = useMemo(() => {
    const date = new Date()
    const num = orderNumber || `DR${date.getTime().toString().slice(-6)}`
    return { currentDate: date, slipNumber: num }
  }, [orderNumber])

  // ── Browser / system print ────────────────────────────────────────
  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=300,height=600')
    if (!printWindow) return
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>ใบทวนออเดอร์ - ${slipNumber}</title>
        <meta charset="UTF-8">
        <style>
          @page { margin: 0; size: 80mm auto; }
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Sarabun','Tahoma',sans-serif; font-size: 12px; line-height: 1.5;
                 width: 80mm; padding: 5mm; background: white; }
          .draft-banner { text-align: center; font-size: 15px; font-weight: bold;
                          border: 2px dashed #333; padding: 4px; margin-bottom: 8px; }
          .not-receipt   { text-align: center; font-size: 10px; color: #666; margin-bottom: 6px; }
          .header        { text-align: center; padding-bottom: 8px; border-bottom: 1px dashed #000; margin-bottom: 8px; }
          .shop-name     { font-size: 16px; font-weight: bold; }
          .shop-info     { font-size: 10px; color: #666; }
          .meta          { font-size: 10px; padding: 4px 0; border-bottom: 1px dashed #000; margin-bottom: 8px; }
          .meta div      { display: flex; justify-content: space-between; margin-bottom: 2px; }
          .items         { margin-bottom: 8px; }
          .item-name     { font-weight: 500; }
          .item-detail   { display: flex; justify-content: space-between; font-size: 11px; color: #555; padding-left: 8px; }
          .divider       { border-top: 1px dashed #000; margin: 8px 0; }
          .summary div   { display: flex; justify-content: space-between; margin-bottom: 2px; font-size: 11px; }
          .total-row     { display: flex; justify-content: space-between; font-size: 15px; font-weight: bold;
                          border-top: 2px solid #000; padding-top: 4px; margin-top: 4px; }
          .footer        { text-align: center; font-size: 10px; color: #555; margin-top: 10px;
                          border-top: 1px dashed #000; padding-top: 8px; }
        </style>
      </head>
      <body>
        <div class="draft-banner">** ใบทวนออเดอร์ **</div>
        <div class="not-receipt">บิลนี้ไม่ใช่ใบเสร็จ – ใช้ตรวจสอบรายการเท่านั้น</div>

        <div class="header">
          ${receiptSettings.showLogo && businessInfo.logo
            ? `<img src="${businessInfo.logo}" style="max-width:60px;max-height:50px;margin:0 auto 6px;display:block;" />`
            : ''}
          <div class="shop-name">${businessInfo.name}</div>
          ${businessInfo.branch  ? `<div class="shop-info">${businessInfo.branch}</div>`  : ''}
          ${businessInfo.address ? `<div class="shop-info">${businessInfo.address}</div>` : ''}
          ${businessInfo.phone   ? `<div class="shop-info">โทร: ${businessInfo.phone}</div>` : ''}
        </div>

        <div class="meta">
          <div><span>เลขที่:</span><span>${slipNumber}</span></div>
          <div><span>วันที่:</span><span>${currentDate.toLocaleDateString('th-TH')}</span></div>
          <div><span>เวลา:</span><span>${currentDate.toLocaleTimeString('th-TH')}</span></div>
          <div><span>พนักงาน:</span><span>${cashierName}</span></div>
          ${tableName ? `<div><span>โต๊ะ:</span><span>${tableName}</span></div>` : ''}
        </div>

        <div class="items">
          ${items.map(item => `
            <div class="item-name">${item.name}</div>
            <div class="item-detail">
              <span>${item.quantity} x ฿${item.unitPrice.toFixed(2)}</span>
              <span>฿${(item.quantity * item.unitPrice).toFixed(2)}</span>
            </div>
          `).join('')}
        </div>

        <div class="divider"></div>

        <div class="summary">
          <div><span>รวมสินค้า (${items.reduce((s, i) => s + i.quantity, 0)} ชิ้น)</span><span>฿${subtotal.toFixed(2)}</span></div>
          ${receiptSettings.showVat && receiptSettings.vatRate > 0
            ? `<div><span>VAT ${receiptSettings.vatRate}%</span><span>฿${taxAmount.toFixed(2)}</span></div>`
            : ''}
        </div>
        <div class="total-row"><span>รวมทั้งสิ้น</span><span>฿${grandTotal.toFixed(2)}</span></div>

        <div class="footer">
          <p>กรุณาตรวจสอบรายการก่อนชำระเงิน</p>
          <p>บิลนี้ไม่ใช่ใบเสร็จ</p>
          <p style="margin-top:6px;">Powered by Rada POS</p>
        </div>
      </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => { printWindow.print(); printWindow.close() }, 200)
  }

  // ── Bluetooth print ───────────────────────────────────────────────
  const handleBTPrint = async () => {
    setBtFeedback(null)
    try {
      if (btPrinter.status !== 'connected') {
        const dev = await btPrinter.connect()
        if (!dev) { setBtFeedback('ยกเลิกการเชื่อมต่อ'); return }
      }
      const draftData: EscPosReceiptData = {
        shopName:      businessInfo.name,
        branch:        businessInfo.branch,
        address:       businessInfo.address,
        phone:         businessInfo.phone,
        receiptNumber: slipNumber,
        date:          currentDate.toLocaleDateString('th-TH'),
        time:          currentDate.toLocaleTimeString('th-TH'),
        cashierName:   cashierName,
        items:         items.map(i => ({ name: i.name, quantity: i.quantity, unitPrice: i.unitPrice })),
        subtotal,
        taxAmount,
        vatRate:       receiptSettings.vatRate,
        showVat:       receiptSettings.showVat,
        grandTotal,
        paymentMethod: '',
        footerText:    'กรุณาตรวจสอบรายการก่อนชำระเงิน',
        paperWidth:    (printerSettings.paperWidth as '58mm' | '80mm') || '80mm',
        isDraft:       true,
      }
      const ok = await btPrinter.printReceipt(draftData)
      setBtFeedback(ok ? 'พิมพ์สำเร็จ ✓' : ('พิมพ์ไม่สำเร็จ: ' + (btPrinter.error || '')))
      setTimeout(() => setBtFeedback(null), 3000)
    } catch (err) {
      setBtFeedback('เกิดข้อผิดพลาด: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  return (
    <div className="space-y-4">
      {/* Preview */}
      <div className="max-w-xs mx-auto bg-white border-2 border-dashed border-gray-400 rounded-lg p-4 font-mono text-sm">
        {/* Draft Banner */}
        <div className="text-center border-2 border-dashed border-gray-600 rounded-md py-1.5 mb-3">
          <p className="font-bold text-base tracking-wide">** ใบทวนออเดอร์ **</p>
          <p className="text-xs text-gray-500">บิลนี้ไม่ใช่ใบเสร็จ</p>
        </div>

        {/* Shop Header */}
        <div className="text-center border-b border-dashed pb-3 mb-3">
          {receiptSettings.showLogo && businessInfo.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={businessInfo.logo} alt="Logo" className="max-w-16 max-h-12 mx-auto mb-2 object-contain" />
          )}
          <h2 className="text-base font-bold">{businessInfo.name}</h2>
          {businessInfo.branch  && <p className="text-xs text-gray-500">{businessInfo.branch}</p>}
          {businessInfo.address && <p className="text-xs text-gray-500">{businessInfo.address}</p>}
          {businessInfo.phone   && <p className="text-xs text-gray-500">โทร: {businessInfo.phone}</p>}
        </div>

        {/* Meta */}
        <div className="text-xs border-b border-dashed pb-3 mb-3 space-y-1">
          <div className="flex justify-between"><span>เลขที่:</span><span>{slipNumber}</span></div>
          <div className="flex justify-between"><span>วันที่:</span><span>{currentDate.toLocaleDateString('th-TH')}</span></div>
          <div className="flex justify-between"><span>เวลา:</span><span>{currentDate.toLocaleTimeString('th-TH')}</span></div>
          <div className="flex justify-between"><span>พนักงาน:</span><span>{cashierName}</span></div>
          {tableName && <div className="flex justify-between"><span>โต๊ะ:</span><span>{tableName}</span></div>}
        </div>

        {/* Items */}
        <div className="border-b border-dashed pb-3 mb-3 space-y-2">
          {items.map(item => (
            <div key={item.id}>
              <div className="font-medium">{item.name}</div>
              <div className="flex justify-between text-xs text-gray-600 pl-2">
                <span>{item.quantity} x ฿{item.unitPrice.toFixed(2)}</span>
                <span>฿{(item.quantity * item.unitPrice).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span>รวมสินค้า ({items.reduce((s, i) => s + i.quantity, 0)} ชิ้น)</span>
            <span>฿{subtotal.toFixed(2)}</span>
          </div>
          {receiptSettings.showVat && receiptSettings.vatRate > 0 && (
            <div className="flex justify-between">
              <span>VAT {receiptSettings.vatRate}%</span>
              <span>฿{taxAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold border-t-2 border-gray-700 pt-2 mt-2">
            <span>รวมทั้งสิ้น</span>
            <span>฿{grandTotal.toFixed(2)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 border-t border-dashed pt-3 mt-3 space-y-1">
          <p>กรุณาตรวจสอบรายการก่อนชำระเงิน</p>
          <p>บิลนี้ไม่ใช่ใบเสร็จ</p>
          <p className="mt-1">---</p>
          <p>Powered by Rada POS</p>
        </div>
      </div>

      {/* Print Buttons */}
      <div className="flex flex-col items-center gap-3">
        <div className="flex gap-3">
          {!isBluetooth && (
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-6 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-800 transition-colors font-medium"
            >
              <Printer className="h-5 w-5" />
              พิมพ์บิลทวน
            </button>
          )}
          {isBluetooth && (
            <button
              onClick={handleBTPrint}
              disabled={btPrinter.status === 'connecting' || btPrinter.status === 'printing'}
              className="flex items-center gap-2 px-6 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-800 disabled:opacity-60 transition-colors font-medium"
            >
              {btPrinter.status === 'connecting' ? (
                <><BluetoothSearching className="h-5 w-5 animate-pulse" />กำลังเชื่อมต่อ...</>
              ) : btPrinter.status === 'printing' ? (
                <><Loader2 className="h-5 w-5 animate-spin" />กำลังพิมพ์...</>
              ) : btPrinter.status === 'connected' ? (
                <><BluetoothConnected className="h-5 w-5" />พิมพ์ (BT)</>
              ) : (
                <><Bluetooth className="h-5 w-5" />พิมพ์ Bluetooth</>
              )}
            </button>
          )}
          {isBluetooth && (
            <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-3 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition-colors" title="พิมพ์ผ่านเบราว์เซอร์">
              <Printer className="h-4 w-4" />
            </button>
          )}
        </div>
        {isBluetooth && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            {btPrinter.status === 'connected' || btPrinter.status === 'printing'
              ? <><BluetoothConnected className="h-3 w-3 text-emerald-500" />{btPrinter.device?.name || 'เชื่อมต่อแล้ว'}</>
              : <><BluetoothOff className="h-3 w-3 text-gray-400" />ยังไม่ได้เชื่อมต่อ &mdash; กดพิมพ์เพื่อเชื่อมต่ออัตโนมัติ</>
            }
          </div>
        )}
        {btFeedback && (
          <p className={`text-xs font-medium px-3 py-1.5 rounded-lg ${btFeedback.includes('✓') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
            {btFeedback}
          </p>
        )}
      </div>
    </div>
  )
}
