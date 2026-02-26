import { useEffect, useRef, useCallback } from "react"

interface UseBarcodeScannerOptions {
  /** Called when a barcode scan is detected */
  onScan: (barcode: string) => void
  /** Min chars for a valid barcode (default: 3) */
  minLength?: number
  /** Max ms between keypresses to be considered a scan (default: 50) */
  scanThreshold?: number
  /** Whether the scanner is active (default: true) */
  enabled?: boolean
}

/**
 * Hook for detecting hardware barcode scanner input.
 * Hardware scanners (USB/Bluetooth HID) send characters very rapidly
 * (< 50ms between chars) and end with an Enter key.
 */
export function useBarcodeScanner({
  onScan,
  minLength = 3,
  scanThreshold = 80,
  enabled = true,
}: UseBarcodeScannerOptions) {
  const bufferRef = useRef<string>("")
  const lastKeyTimeRef = useRef<number>(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flush = useCallback(() => {
    const code = bufferRef.current.trim()
    bufferRef.current = ""
    lastKeyTimeRef.current = 0
    if (code.length >= minLength) {
      onScan(code)
    }
  }, [onScan, minLength])

  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input/textarea (except the barcode input itself)
      const target = e.target as HTMLElement
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        // Allow only if the element has data-barcode-input attribute
        if (!target.dataset.barcodeInput) return
      }

      const now = Date.now()
      const timeSinceLast = now - lastKeyTimeRef.current

      if (e.key === "Enter") {
        if (bufferRef.current.length > 0) {
          // Clear any pending flush timer
          if (timerRef.current) {
            clearTimeout(timerRef.current)
            timerRef.current = null
          }
          flush()
          e.preventDefault()
        }
        return
      }

      // If it's been too long since last key, reset buffer (user is typing manually)
      if (lastKeyTimeRef.current > 0 && timeSinceLast > scanThreshold) {
        bufferRef.current = ""
      }

      // Only capture printable single characters
      if (e.key.length === 1) {
        bufferRef.current += e.key
        lastKeyTimeRef.current = now

        // Auto-flush timer: if no Enter comes within threshold, flush anyway
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => {
          if (bufferRef.current.length >= minLength) {
            flush()
          } else {
            bufferRef.current = ""
          }
        }, scanThreshold * 3)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [enabled, flush, scanThreshold, minLength])
}
