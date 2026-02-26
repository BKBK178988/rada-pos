"use client"

import { useEffect, useState } from "react"
import { generatePromptPayQRUrl } from "@/lib/promptpay"
import { QrCode, AlertCircle, CheckCircle2 } from "lucide-react"

interface PromptPayQRProps {
  promptPayId: string
  amount: number
  onPaymentConfirm?: () => void
}

export function PromptPayQR({ promptPayId, amount }: PromptPayQRProps) {
  const [qrUrl, setQrUrl] = useState<string>("")
  const [error, setError] = useState<string>("")
  const [isLoading, setIsLoading] = useState(true)
  const [showConfirmButton, setShowConfirmButton] = useState(false)

  useEffect(() => {
    if (!promptPayId) {
      setError("กรุณาตั้งค่า PromptPay ID ในหน้าตั้งค่าก่อน")
      setIsLoading(false)
      return
    }

    try {
      const url = generatePromptPayQRUrl({
        promptPayId,
        amount,
        oneTime: true,
      })
      setQrUrl(url)
      setError("")
      
      // Show confirm button after 3 seconds (simulate payment time)
      setTimeout(() => {
        setShowConfirmButton(true)
      }, 3000)
    } catch (err) {
      setError("ไม่สามารถสร้าง QR Code ได้")
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [promptPayId, amount])

  if (error) {
    return (
      <div className="text-center py-4">
        <div className="w-48 h-48 mx-auto bg-red-50 rounded-xl flex flex-col items-center justify-center">
          <AlertCircle className="h-12 w-12 text-red-400 mb-2" />
          <p className="text-sm text-red-600 px-4">{error}</p>
        </div>
        <p className="mt-4 text-sm text-gray-500">
          ไปที่ ตั้งค่า {">"} การชำระเงิน เพื่อเพิ่ม PromptPay ID
        </p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="text-center py-4">
        <div className="w-48 h-48 mx-auto bg-gray-100 rounded-xl flex items-center justify-center animate-pulse">
          <QrCode className="h-16 w-16 text-gray-300" />
        </div>
        <p className="mt-4 text-sm text-gray-500">กำลังสร้าง QR Code...</p>
      </div>
    )
  }

  return (
    <div className="text-center py-4">
      {/* QR Code */}
      <div className="w-52 h-52 mx-auto bg-white rounded-xl border-2 border-blue-100 p-2 shadow-sm">
        {qrUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrUrl}
            alt="PromptPay QR Code"
            className="w-full h-full object-contain"
            onError={() => setError("ไม่สามารถโหลด QR Code ได้")}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <QrCode className="h-16 w-16 text-gray-300" />
          </div>
        )}
      </div>

      {/* Amount Display */}
      <div className="mt-4 bg-blue-50 rounded-lg p-3 max-w-xs mx-auto">
        <p className="text-sm text-blue-600">ยอดที่ต้องชำระ</p>
        <p className="text-2xl font-bold text-blue-700">฿{amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
      </div>

      {/* Instructions */}
      <div className="mt-4 space-y-2">
        <p className="text-sm text-gray-600">
          📱 เปิดแอปธนาคารและสแกน QR Code
        </p>
        <p className="text-xs text-gray-400">
          รองรับทุกธนาคารที่มี PromptPay
        </p>
      </div>

      {/* Payment Confirm Hint */}
      {showConfirmButton && (
        <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-3 max-w-xs mx-auto animate-pulse">
          <div className="flex items-center justify-center gap-2 text-green-700">
            <CheckCircle2 className="h-5 w-5" />
            <p className="text-sm font-medium">หากชำระเงินแล้ว กดยืนยันได้เลย</p>
          </div>
        </div>
      )}

      {/* PromptPay ID Display */}
      <p className="mt-4 text-xs text-gray-400">
        PromptPay: {promptPayId.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3')}
      </p>
    </div>
  )
}
