"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { BrowserMultiFormatReader } from "@zxing/browser"
import { NotFoundException } from "@zxing/library"
import { X, Camera, Loader2, ScanLine, AlertCircle } from "lucide-react"

interface BarcodeScannerModalProps {
  isOpen: boolean
  onClose: () => void
  /** Called with the decoded barcode/QR string */
  onScan: (barcode: string) => void
}

export function BarcodeScannerModal({ isOpen, onClose, onScan }: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const readerRef = useRef<BrowserMultiFormatReader | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastScanned, setLastScanned] = useState<string | null>(null)
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [selectedCamera, setSelectedCamera] = useState<string | undefined>(undefined)
  const isScanningRef = useRef(false)
  const lastScanTimeRef = useRef(0)

  const stopScanner = useCallback(() => {
    if (readerRef.current) {
      try {
        BrowserMultiFormatReader.releaseAllStreams()
      } catch {
        // ignore
      }
    }
    isScanningRef.current = false
  }, [])

  const startScanner = useCallback(async () => {
    if (!videoRef.current || isScanningRef.current) return
    setIsLoading(true)
    setError(null)

    try {
      const reader = new BrowserMultiFormatReader()
      readerRef.current = reader

      // Enumerate available cameras
      const devices = await BrowserMultiFormatReader.listVideoInputDevices()
      setCameras(devices)

      const cameraId = selectedCamera || (devices.length > 0 ? devices[devices.length - 1].deviceId : undefined)

      isScanningRef.current = true
      setIsLoading(false)

      await reader.decodeFromVideoDevice(
        cameraId,
        videoRef.current,
        (result, err) => {
          if (result) {
            const now = Date.now()
            // Debounce: ignore duplicate scans within 2 seconds
            if (now - lastScanTimeRef.current < 2000) return
            lastScanTimeRef.current = now

            const text = result.getText()
            setLastScanned(text)

            // Brief visual feedback then close
            setTimeout(() => {
              stopScanner()
              onScan(text)
              onClose()
            }, 400)
          }
          if (err && !(err instanceof NotFoundException)) {
            // NotFoundException is thrown when no barcode is in frame – ignore it
            console.warn("Barcode scanner error:", err)
          }
        }
      )
    } catch (err) {
      console.error("Camera access error:", err)
      setError("ไม่สามารถเข้าถึงกล้องได้ กรุณาอนุญาตการใช้งานกล้อง")
      setIsLoading(false)
    }
  }, [selectedCamera, onScan, onClose, stopScanner])

  useEffect(() => {
    if (isOpen) {
      // Small delay to allow modal to render first
      const t = setTimeout(() => startScanner(), 200)
      return () => clearTimeout(t)
    } else {
      stopScanner()
      setLastScanned(null)
      setError(null)
      setIsLoading(true)
    }
  }, [isOpen, startScanner, stopScanner])

  // Restart when camera changes
  useEffect(() => {
    if (isOpen && !isLoading) {
      stopScanner()
      setTimeout(() => startScanner(), 100)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCamera])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-gray-900 text-white">
          <div className="flex items-center gap-2">
            <ScanLine className="h-5 w-5 text-green-400" />
            <span className="font-semibold">สแกนบาร์โค้ด</span>
          </div>
          <button
            onClick={() => { stopScanner(); onClose() }}
            className="p-1 rounded-full hover:bg-white/20 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Camera viewport */}
        <div className="relative bg-black aspect-square overflow-hidden">
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            autoPlay
            playsInline
            muted
          />

          {/* Scanning overlay */}
          {!error && !lastScanned && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {/* Dark vignette corners */}
              <div className="absolute inset-0 bg-black/30" />
              {/* Scan frame */}
              <div className="relative w-56 h-56">
                {/* Corners */}
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-green-400 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-green-400 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-green-400 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-green-400 rounded-br-lg" />
                {/* Animated scan line */}
                <div className="absolute left-2 right-2 h-0.5 bg-green-400 shadow-[0_0_8px_4px_rgba(74,222,128,0.6)] animate-scan-line" />
              </div>
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-white gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-green-400" />
              <p className="text-sm">กำลังเปิดกล้อง...</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white gap-3 p-6 text-center">
              <AlertCircle className="h-10 w-10 text-red-400" />
              <p className="text-sm">{error}</p>
              <button
                onClick={() => { setError(null); startScanner() }}
                className="mt-2 px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600"
              >
                ลองอีกครั้ง
              </button>
            </div>
          )}

          {/* Success */}
          {lastScanned && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white gap-3">
              <div className="h-14 w-14 rounded-full bg-green-500 flex items-center justify-center">
                <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-sm font-medium">พบบาร์โค้ด!</p>
              <p className="text-xs text-gray-300 font-mono">{lastScanned}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 bg-gray-50 border-t space-y-3">
          {/* Camera selector */}
          {cameras.length > 1 && (
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-gray-500 shrink-0" />
              <select
                className="flex-1 text-sm border rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-400"
                value={selectedCamera}
                onChange={(e) => setSelectedCamera(e.target.value)}
              >
                {cameras.map((cam, i) => (
                  <option key={cam.deviceId} value={cam.deviceId}>
                    {cam.label || `กล้องที่ ${i + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}
          <p className="text-xs text-gray-500 text-center">
            วางบาร์โค้ดหรือ QR Code ในกรอบสีเขียว
          </p>
        </div>
      </div>

      <style jsx global>{`
        @keyframes scan-line {
          0% { top: 8px; }
          100% { top: calc(100% - 8px); }
        }
        .animate-scan-line {
          animation: scan-line 1.8s ease-in-out infinite alternate;
        }
      `}</style>
    </div>
  )
}
