/**
 * ESC/POS command builder for thermal receipt printers.
 * Supports 58mm and 80mm paper widths.
 * Thai text is sent as-is (UTF-8); printers set to code page 255/UTF-8 will
 * render it correctly. For TIS-620 printers use the codepage override.
 */

// ─── ESC/POS Constants ────────────────────────────────────────────────
const ESC = 0x1b
const GS  = 0x1d
const LF  = 0x0a

export const CMD = {
  INIT:           [ESC, 0x40],                         // Initialize printer
  CUT_FULL:       [GS, 0x56, 0x00],                   // Full cut
  CUT_PARTIAL:    [GS, 0x56, 0x01],                   // Partial cut
  FEED_3:         [ESC, 0x64, 3],                     // Feed 3 lines
  FEED_5:         [ESC, 0x64, 5],                     // Feed 5 lines

  ALIGN_LEFT:     [ESC, 0x61, 0x00],
  ALIGN_CENTER:   [ESC, 0x61, 0x01],
  ALIGN_RIGHT:    [ESC, 0x61, 0x02],

  BOLD_ON:        [ESC, 0x45, 0x01],
  BOLD_OFF:       [ESC, 0x45, 0x00],

  SIZE_NORMAL:    [GS, 0x21, 0x00],                   // 1x1
  SIZE_MEDIUM:    [GS, 0x21, 0x11],                   // 2x2
  SIZE_LARGE:     [GS, 0x21, 0x22],                   // 3x3

  // Code page: UTF-8 compatible / Thai (varies by firmware)
  CODEPAGE_UTF8:  [ESC, 0x74, 0xFF],
  CODEPAGE_THAI:  [ESC, 0x74, 0x15],                  // TIS-620 (Thai)
  CODEPAGE_CP437: [ESC, 0x74, 0x00],                  // PC437 (default)
} as const

// ─── Helpers ──────────────────────────────────────────────────────────
type Chunk = number[] | Uint8Array

/** Flatten an array of chunks into a single Uint8Array */
export function buildBuffer(...chunks: Chunk[]): Uint8Array {
  const flat: number[] = []
  for (const c of chunks) flat.push(...Array.from(c))
  return new Uint8Array(flat)
}

/** Encode a string to bytes (UTF-8) */
function textBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

/** A single line feed */
function newline(): Uint8Array {
  return new Uint8Array([LF])
}

/** A dashed divider line */
function divider(width: number = 42): Uint8Array {
  return textBytes('-'.repeat(width) + '\n')
}

/** Pad / truncate string to exactly `len` chars (single-byte view) */
function padEnd(str: string, len: number): string {
  if (str.length > len) return str.slice(0, len - 1) + '…'
  return str.padEnd(len, ' ')
}

/** Right-align `right` inside a `width`-char string with `left` on the left */
function twoColumns(left: string, right: string, width: number = 42): string {
  const available = width - right.length
  return padEnd(left, available) + right + '\n'
}

// ─── Receipt builder ──────────────────────────────────────────────────
export interface EscPosReceiptData {
  shopName: string
  branch?: string
  address?: string
  phone?: string
  receiptNumber: string
  date: string
  time: string
  cashierName: string
  items: Array<{
    name: string
    quantity: number
    unitPrice: number
  }>
  subtotal: number
  taxAmount: number
  vatRate: number
  showVat: boolean
  grandTotal: number
  paymentMethod: string
  cashReceived?: number
  changeAmount?: number
  footerText?: string
  paperWidth?: '58mm' | '80mm'
  splitPayments?: Array<{
    id: string
    method: string
    amount: number
    cashReceived?: number
    cardNetwork?: string
    cardLast4?: string
  }>
  /** When true, skips payment section and labels the slip as a draft order review */
  isDraft?: boolean
}

export function buildReceiptBuffer(data: EscPosReceiptData): Uint8Array {
  const w = data.paperWidth === '58mm' ? 32 : 42   // chars per line
  const chunks: Chunk[] = []

  const enc = (s: string) => textBytes(s)
  const cmd = (...bytes: number[]) => new Uint8Array(bytes)
  const nl = () => newline()

  // Init
  chunks.push(cmd(...CMD.INIT))
  chunks.push(cmd(...CMD.CODEPAGE_UTF8))

  // ── Draft banner (shown above shop name) ────────────────────────────
  if (data.isDraft) {
    chunks.push(cmd(...CMD.ALIGN_CENTER))
    chunks.push(cmd(...CMD.BOLD_ON))
    chunks.push(enc('** ใบทวนออเดอร์ **\n'))
    chunks.push(cmd(...CMD.BOLD_OFF))
    chunks.push(enc('(ไม่ใช่ใบเสร็จ)\n'))
    chunks.push(divider(w))
  }

  // ── Header ──────────────────────────────────────────────────────────
  chunks.push(cmd(...CMD.ALIGN_CENTER))
  chunks.push(cmd(...CMD.BOLD_ON))
  chunks.push(cmd(...CMD.SIZE_MEDIUM))
  chunks.push(enc(data.shopName + '\n'))
  chunks.push(cmd(...CMD.SIZE_NORMAL))
  chunks.push(cmd(...CMD.BOLD_OFF))
  if (data.branch)  chunks.push(enc(data.branch  + '\n'))
  if (data.address) chunks.push(enc(data.address + '\n'))
  if (data.phone)   chunks.push(enc('โทร: ' + data.phone + '\n'))
  chunks.push(divider(w))

  // ── Receipt meta ────────────────────────────────────────────────────
  chunks.push(cmd(...CMD.ALIGN_LEFT))
  chunks.push(enc(twoColumns('เลขที่:', data.receiptNumber, w)))
  chunks.push(enc(twoColumns('วันที่:', data.date, w)))
  chunks.push(enc(twoColumns('เวลา:', data.time, w)))
  chunks.push(enc(twoColumns('พนักงาน:', data.cashierName, w)))
  chunks.push(divider(w))

  // ── Items ────────────────────────────────────────────────────────────
  for (const item of data.items) {
    chunks.push(enc(item.name + '\n'))
    const lineTotal = `฿${(item.quantity * item.unitPrice).toFixed(2)}`
    const detail = `  ${item.quantity} x ฿${item.unitPrice.toFixed(2)}`
    chunks.push(enc(twoColumns(detail, lineTotal, w)))
  }
  chunks.push(divider(w))

  // ── Summary ──────────────────────────────────────────────────────────
  const totalItems = data.items.reduce((s, i) => s + i.quantity, 0)
  chunks.push(enc(twoColumns(`รวมสินค้า (${totalItems} ชิ้น)`, `฿${data.subtotal.toFixed(2)}`, w)))

  if (data.showVat && data.vatRate > 0) {
    chunks.push(enc(twoColumns(`VAT ${data.vatRate}%`, `฿${data.taxAmount.toFixed(2)}`, w)))
  }

  chunks.push(cmd(...CMD.BOLD_ON))
  chunks.push(enc(twoColumns('รวมทั้งสิ้น', `฿${data.grandTotal.toFixed(2)}`, w)))
  chunks.push(cmd(...CMD.BOLD_OFF))
  chunks.push(divider(w))

  // ── Payment ───────────────────────────────────────────────────────
  const paymentText = (m: string) => {
    switch (m) {
      case 'CASH': return 'เงินสด'
      case 'CARD': return 'บัตรเครดิต'
      case 'PROMPTPAY': return 'PromptPay'
      case 'TRANSFER': return 'โอนเงิน'
      case 'SPLIT': return 'หลายช่องทาง'
      default: return m
    }
  }

  if (!data.isDraft) {
    if (data.splitPayments && data.splitPayments.length > 0) {
      chunks.push(cmd(...CMD.BOLD_ON))
      chunks.push(enc('ชำระเงิน (หลายช่องทาง)\n'))
      chunks.push(cmd(...CMD.BOLD_OFF))
      for (const sp of data.splitPayments) {
        const label = paymentText(sp.method) +
          (sp.cardNetwork ? ` (${sp.cardNetwork}${sp.cardLast4 ? `*${sp.cardLast4}` : ''})` : '')
        chunks.push(enc(twoColumns(label, `฿${sp.amount.toFixed(2)}`, w)))
        if (sp.method === 'CASH' && sp.cashReceived && sp.cashReceived > sp.amount) {
          chunks.push(enc(twoColumns(`  ทอน:`, `฿${(sp.cashReceived - sp.amount).toFixed(2)}`, w)))
        }
      }
      const totalChange = data.splitPayments
        .filter(sp => sp.method === 'CASH' && sp.cashReceived && (sp.cashReceived ?? 0) > sp.amount)
        .reduce((s, sp) => s + ((sp.cashReceived ?? sp.amount) - sp.amount), 0)
      if (totalChange > 0) {
        chunks.push(cmd(...CMD.BOLD_ON))
        chunks.push(enc(twoColumns('เงินทอนรวม:', `฿${totalChange.toFixed(2)}`, w)))
        chunks.push(cmd(...CMD.BOLD_OFF))
      }
    } else {
      chunks.push(enc(twoColumns('ชำระโดย:', paymentText(data.paymentMethod), w)))
      if (data.paymentMethod === 'CASH' && data.cashReceived) {
        chunks.push(enc(twoColumns('รับเงิน:', `฿${data.cashReceived.toFixed(2)}`, w)))
        chunks.push(cmd(...CMD.BOLD_ON))
        chunks.push(enc(twoColumns('เงินทอน:', `฿${(data.changeAmount ?? 0).toFixed(2)}`, w)))
        chunks.push(cmd(...CMD.BOLD_OFF))
      }
    }
    chunks.push(divider(w))
  } // end !isDraft

  // ── Footer ─────────────────────────────────────────────────
  chunks.push(cmd(...CMD.ALIGN_CENTER))
  if (data.isDraft) {
    chunks.push(enc('กรุณาตรวจสอบรายการก่อนชำระเงิน\n'))
    chunks.push(enc('บิลนี้ไม่ใช่ใบเสร็จ\n'))
  } else {
    chunks.push(enc((data.footerText || 'ขอบคุณที่ใช้บริการ') + '\n'))
  }
  chunks.push(enc('Powered by Rada POS\n'))
  chunks.push(nl())

  // Cut
  chunks.push(cmd(...CMD.FEED_5))
  chunks.push(cmd(...CMD.CUT_PARTIAL))

  return buildBuffer(...chunks)
}

/** Split a large buffer into BLE-safe chunks (default 512 bytes) */
export function chunkBuffer(buf: Uint8Array, size = 512): Uint8Array[] {
  const result: Uint8Array[] = []
  for (let i = 0; i < buf.length; i += size) {
    result.push(buf.slice(i, i + size))
  }
  return result
}
