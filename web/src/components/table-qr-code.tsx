"use client"

import { useRef, useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import { Modal, ModalFooter } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { Download, Printer, Copy, Check, QrCode, ExternalLink, Globe, Wifi } from "lucide-react"
import { useSettingsStore } from "@/store/settings-store"

interface TableQRCodeProps {
  tableId: string
  tableName: string
  size?: number
  showDownload?: boolean
}

// Generate QR URL for customer ordering
export function generateTableOrderUrl(tableId: string, tableName: string, usePublicUrl: boolean = false, publicUrl: string = ''): string {
  if (typeof window === 'undefined') return ''
  
  // ถ้าเปิดใช้ Public URL และมีการตั้งค่า
  if (usePublicUrl && publicUrl) {
    // ตรวจสอบและเพิ่ม https:// ถ้าไม่มี
    let baseUrl = publicUrl.trim()
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = 'https://' + baseUrl
    }
    // ลบ trailing slash
    baseUrl = baseUrl.replace(/\/+$/, '')
    return `${baseUrl}/order/${tableId}?name=${encodeURIComponent(tableName)}`
  }
  
  // ใช้ URL ภายใน (IP เครือข่าย)
  const baseUrl = window.location.origin
  return `${baseUrl}/order/${tableId}?name=${encodeURIComponent(tableName)}`
}

// Simple QR Code component
export function TableQRCode({ tableId, tableName, size = 200, showDownload = true }: TableQRCodeProps) {
  const qrRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const { networkSettings } = useSettingsStore()
  const url = generateTableOrderUrl(tableId, tableName, networkSettings.usePublicUrl, networkSettings.publicUrl)

  const handleDownload = () => {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return

    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    img.onload = () => {
      canvas.width = size * 2
      canvas.height = size * 2
      
      // White background
      ctx!.fillStyle = 'white'
      ctx!.fillRect(0, 0, canvas.width, canvas.height)
      
      // Draw QR code
      ctx!.drawImage(img, 0, 0, canvas.width, canvas.height)

      const pngFile = canvas.toDataURL('image/png')
      const downloadLink = document.createElement('a')
      downloadLink.download = `QR-${tableName.replace(/\s+/g, '-')}.png`
      downloadLink.href = pngFile
      downloadLink.click()
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)))
  }

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div ref={qrRef} className="bg-white p-4 rounded-xl shadow-lg">
        <QRCodeSVG
          value={url}
          size={size}
          level="H"
          includeMargin={true}
          bgColor="#ffffff"
          fgColor="#000000"
        />
      </div>
      
      <div className="text-center">
        <h3 className="font-bold text-lg text-gray-800">{tableName}</h3>
        <p className="text-sm text-gray-500">สแกนเพื่อสั่งอาหาร</p>
      </div>

      {showDownload && (
        <div className="flex gap-2">
          <Button onClick={handleDownload} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            ดาวน์โหลด
          </Button>
          <Button onClick={handleCopyUrl} variant="outline" size="sm">
            {copied ? (
              <>
                <Check className="h-4 w-4 mr-2 text-green-600" />
                คัดลอกแล้ว
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 mr-2" />
                คัดลอกลิงก์
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  )
}

// QR Code Modal
interface TableQRModalProps {
  isOpen: boolean
  onClose: () => void
  tableId: string
  tableName: string
}

export function TableQRModal({ isOpen, onClose, tableId, tableName }: TableQRModalProps) {
  const { networkSettings } = useSettingsStore()
  const [showPublicUrl, setShowPublicUrl] = useState(networkSettings.usePublicUrl)
  
  const url = generateTableOrderUrl(tableId, tableName, showPublicUrl, networkSettings.publicUrl)

  const handlePrint = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code - ${tableName}</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              font-family: 'Sarabun', sans-serif;
            }
            .qr-container {
              text-align: center;
              padding: 20px;
              border: 2px dashed #ccc;
              border-radius: 12px;
            }
            h1 {
              font-size: 24px;
              margin: 16px 0 8px;
            }
            p {
              color: #666;
              margin: 0;
            }
            @media print {
              body { margin: 0; }
              .qr-container { border: none; }
            }
          </style>
        </head>
        <body>
          <div class="qr-container">
            <svg id="qr"></svg>
            <h1>${tableName}</h1>
            <p>สแกน QR Code เพื่อสั่งอาหาร</p>
          </div>
          <script src="https://cdn.jsdelivr.net/npm/qrcode/build/qrcode.min.js"></script>
          <script>
            QRCode.toString('${url}', {
              type: 'svg',
              width: 300,
              margin: 2,
              errorCorrectionLevel: 'H'
            }, function(err, svg) {
              document.getElementById('qr').outerHTML = svg;
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            });
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  const handleOpenOrder = () => {
    window.open(url, '_blank')
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`QR Code - ${tableName}`}>
      <div className="flex flex-col items-center py-4">
        {/* URL Mode Toggle - แสดงเฉพาะเมื่อมีการตั้งค่า Public URL */}
        {networkSettings.publicUrl && (
          <div className="w-full mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm font-medium text-blue-800 mb-2 text-center">
              เลือกประเภท QR Code
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowPublicUrl(false)}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  !showPublicUrl 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Wifi className="h-4 w-4" />
                WiFi ร้าน
              </button>
              <button
                onClick={() => setShowPublicUrl(true)}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  showPublicUrl 
                    ? 'bg-green-600 text-white' 
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Globe className="h-4 w-4" />
                4G/5G ภายนอก
              </button>
            </div>
            <p className="text-xs text-center mt-2 text-gray-500">
              {showPublicUrl 
                ? '✅ ลูกค้าใช้เน็ตมือถือสแกนได้'
                : '📶 ลูกค้าต้องเชื่อมต่อ WiFi ร้าน'}
            </p>
          </div>
        )}

        {/* QR Code with dynamic URL */}
        <div className="bg-white p-4 rounded-xl shadow-lg">
          <QRCodeSVG
            value={url}
            size={250}
            level="H"
            includeMargin={true}
            bgColor="#ffffff"
            fgColor="#000000"
          />
        </div>
        
        <div className="text-center mt-4">
          <h3 className="font-bold text-xl text-gray-800">{tableName}</h3>
          <p className="text-sm text-gray-500">สแกนเพื่อสั่งอาหาร</p>
          {showPublicUrl && networkSettings.publicUrl && (
            <span className="inline-flex items-center gap-1 mt-2 px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
              <Globe className="h-3 w-3" />
              Public URL
            </span>
          )}
        </div>
        
        <div className="mt-4 p-3 bg-gray-100 rounded-lg w-full">
          <p className="text-xs text-gray-500 text-center break-all">{url}</p>
        </div>
      </div>

      <ModalFooter>
        <Button onClick={handleOpenOrder} variant="outline">
          <ExternalLink className="h-4 w-4 mr-2" />
          เปิดหน้าสั่งอาหาร
        </Button>
        <Button onClick={handlePrint}>
          <Printer className="h-4 w-4 mr-2" />
          พิมพ์ QR Code
        </Button>
      </ModalFooter>
    </Modal>
  )
}

// Print all QR codes button
interface PrintAllQRCodesProps {
  tables: Array<{ id: string; name: string }>
}

export function PrintAllQRCodes({ tables }: PrintAllQRCodesProps) {
  const handlePrintAll = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''

    const qrCodes = tables.map(table => {
      const url = `${baseUrl}/order/${table.id}?name=${encodeURIComponent(table.name)}`
      return { ...table, url }
    })

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Codes - All Tables</title>
          <style>
            body {
              font-family: 'Sarabun', sans-serif;
              margin: 0;
              padding: 20px;
            }
            .grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 20px;
            }
            .qr-card {
              text-align: center;
              padding: 16px;
              border: 1px solid #ddd;
              border-radius: 8px;
              page-break-inside: avoid;
            }
            .qr-card h3 {
              margin: 12px 0 4px;
              font-size: 16px;
            }
            .qr-card p {
              margin: 0;
              color: #666;
              font-size: 12px;
            }
            @media print {
              .grid { gap: 10px; }
              .qr-card { border: 1px dashed #ccc; }
            }
          </style>
        </head>
        <body>
          <div class="grid">
            ${qrCodes.map(t => `
              <div class="qr-card">
                <div id="qr-${t.id}"></div>
                <h3>${t.name}</h3>
                <p>สแกนเพื่อสั่งอาหาร</p>
              </div>
            `).join('')}
          </div>
          <script src="https://cdn.jsdelivr.net/npm/qrcode/build/qrcode.min.js"></script>
          <script>
            const tables = ${JSON.stringify(qrCodes)};
            Promise.all(tables.map(t => {
              return QRCode.toCanvas(t.url, {
                width: 150,
                margin: 1,
                errorCorrectionLevel: 'H'
              }).then(canvas => {
                document.getElementById('qr-' + t.id).appendChild(canvas);
              });
            })).then(() => {
              setTimeout(() => {
                window.print();
              }, 500);
            });
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <Button onClick={handlePrintAll} variant="outline">
      <QrCode className="h-4 w-4 mr-2" />
      พิมพ์ QR ทั้งหมด
    </Button>
  )
}
