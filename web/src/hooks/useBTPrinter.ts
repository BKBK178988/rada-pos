import { useState, useCallback, useRef, useEffect } from 'react'
import { buildReceiptBuffer, chunkBuffer, CMD, buildBuffer, type EscPosReceiptData } from '@/lib/escpos'

// ─── Known BLE service/characteristic pairs for common thermal printers ───
// We try them in order and use the first that succeeds.
const BT_PROFILES = [
  // Most common Chinese BT thermal printers (58mm / 80mm)
  {
    serviceUUID:        '000018f0-0000-1000-8000-00805f9b34fb',
    characteristicUUID: '00002af1-0000-1000-8000-00805f9b34fb',
    label: 'Generic (18f0)',
  },
  // Epson / Star BLE printers
  {
    serviceUUID:        'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    characteristicUUID: 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
    label: 'Epson/Star BLE',
  },
  // HM-10 / FFE0 BLE UART (many low-cost printers)
  {
    serviceUUID:        '0000ffe0-0000-1000-8000-00805f9b34fb',
    characteristicUUID: '0000ffe1-0000-1000-8000-00805f9b34fb',
    label: 'BLE UART (FFE0)',
  },
  // Peripage / InkBird style
  {
    serviceUUID:        '49535343-fe7d-4ae5-8fa9-9fafd205e455',
    characteristicUUID: '49535343-8841-43f4-a8d4-ecbe34729bb3',
    label: 'Peripage',
  },
]

const ALL_SERVICE_UUIDS = BT_PROFILES.map(p => p.serviceUUID)

export interface BTPrinterDevice {
  id: string
  name: string
  profile: string
}

export type BTPrinterStatus = 'disconnected' | 'connecting' | 'connected' | 'printing' | 'error'

export interface UseBTPrinterReturn {
  status: BTPrinterStatus
  device: BTPrinterDevice | null
  error: string | null
  isSupported: boolean
  connect: () => Promise<BTPrinterDevice | null>
  disconnect: () => void
  printReceipt: (data: EscPosReceiptData) => Promise<boolean>
  testPrint: () => Promise<boolean>
}

export function useBTPrinter(): UseBTPrinterReturn {
  const [status, setStatus] = useState<BTPrinterStatus>('disconnected')
  const [device, setDevice] = useState<BTPrinterDevice | null>(null)
  const [error, setError] = useState<string | null>(null)

  const btDeviceRef    = useRef<BluetoothDevice | null>(null)
  const characteristicRef = useRef<BluetoothRemoteGATTCharacteristic | null>(null)
  const serverRef      = useRef<BluetoothRemoteGATTServer | null>(null)

  const isSupported = typeof navigator !== 'undefined' && 'bluetooth' in navigator

  // Handle device disconnect event
  const handleDisconnect = useCallback(() => {
    setStatus('disconnected')
    setDevice(null)
    characteristicRef.current = null
    serverRef.current = null
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (btDeviceRef.current?.gatt?.connected) {
        btDeviceRef.current.gatt.disconnect()
      }
    }
  }, [])

  /** Open the browser's device picker and connect */
  const connect = useCallback(async (): Promise<BTPrinterDevice | null> => {
    if (!isSupported) {
      setError('เบราว์เซอร์นี้ไม่รองรับ Web Bluetooth กรุณาใช้ Chrome หรือ Edge')
      setStatus('error')
      return null
    }

    setStatus('connecting')
    setError(null)

    try {
      const btDevice = await navigator.bluetooth.requestDevice({
        // Show ALL BLE devices in the picker (acceptAllDevices) so users can pick any printer
        acceptAllDevices: true,
        optionalServices: ALL_SERVICE_UUIDS,
      })

      btDeviceRef.current = btDevice
      btDevice.addEventListener('gattserverdisconnected', handleDisconnect)

      const server = await btDevice.gatt!.connect()
      serverRef.current = server

      // Try each profile until one works
      let foundChar: BluetoothRemoteGATTCharacteristic | null = null
      let foundProfile: string = 'Unknown'

      for (const profile of BT_PROFILES) {
        try {
          const service = await server.getPrimaryService(profile.serviceUUID)
          const char = await service.getCharacteristic(profile.characteristicUUID)
          foundChar = char
          foundProfile = profile.label
          break
        } catch {
          // Try next profile
        }
      }

      if (!foundChar) {
        throw new Error(
          'ไม่พบ service ที่รองรับในเครื่องพิมพ์นี้\n' +
          'กรุณาตรวจสอบว่าเครื่องพิมพ์เปิดอยู่ และอยู่ใกล้กัน'
        )
      }

      characteristicRef.current = foundChar

      const info: BTPrinterDevice = {
        id:      btDevice.id,
        name:    btDevice.name || 'Bluetooth Printer',
        profile: foundProfile,
      }

      setDevice(info)
      setStatus('connected')
      return info
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (msg.includes('cancelled') || msg.includes('User cancelled')) {
        setStatus('disconnected')
        setError(null)
      } else {
        setError(msg)
        setStatus('error')
      }
      return null
    }
  }, [isSupported, handleDisconnect])

  /** Disconnect from the current device */
  const disconnect = useCallback(() => {
    if (btDeviceRef.current?.gatt?.connected) {
      btDeviceRef.current.gatt.disconnect()
    }
    btDeviceRef.current = null
    characteristicRef.current = null
    serverRef.current = null
    setStatus('disconnected')
    setDevice(null)
    setError(null)
  }, [])

  /** Write raw bytes to the printer characteristic */
  const writeBuffer = useCallback(async (buf: Uint8Array): Promise<void> => {
    const char = characteristicRef.current
    if (!char) throw new Error('ยังไม่ได้เชื่อมต่อเครื่องพิมพ์')

    // Split into safe BLE chunks
    const chunks = chunkBuffer(buf, 512)
    for (const chunk of chunks) {
      // Create a fresh Uint8Array with a plain ArrayBuffer (avoids SharedArrayBuffer TS issues)
      const fresh = new Uint8Array(chunk.length)
      fresh.set(chunk)
      await char.writeValueWithoutResponse(fresh)
      // Small delay between chunks to avoid buffer overflow
      await new Promise(r => setTimeout(r, 20))
    }
  }, [])

  /** Print a receipt from structured data */
  const printReceipt = useCallback(async (data: EscPosReceiptData): Promise<boolean> => {
    if (!characteristicRef.current) {
      setError('ยังไม่ได้เชื่อมต่อเครื่องพิมพ์')
      return false
    }
    setStatus('printing')
    setError(null)
    try {
      const buf = buildReceiptBuffer(data)
      await writeBuffer(buf)
      setStatus('connected')
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg)
      setStatus('error')
      return false
    }
  }, [writeBuffer])

  /** Print a simple test page */
  const testPrint = useCallback(async (): Promise<boolean> => {
    if (!characteristicRef.current) {
      setError('ยังไม่ได้เชื่อมต่อเครื่องพิมพ์')
      return false
    }
    setStatus('printing')
    setError(null)
    try {
      const enc = (s: string) => new TextEncoder().encode(s)
      const cmd = (...b: number[]) => new Uint8Array(b)
      const buf = buildBuffer(
        cmd(...CMD.INIT),
        cmd(...CMD.CODEPAGE_UTF8),
        cmd(...CMD.ALIGN_CENTER),
        cmd(...CMD.BOLD_ON),
        cmd(...CMD.SIZE_MEDIUM),
        enc('ทดสอบเครื่องพิมพ์\n'),
        cmd(...CMD.SIZE_NORMAL),
        cmd(...CMD.BOLD_OFF),
        enc('Rada POS - Bluetooth Printer\n'),
        enc('--------------------------------\n'),
        enc('การเชื่อมต่อสำเร็จ ✓\n'),
        enc(new Date().toLocaleString('th-TH') + '\n'),
        enc('--------------------------------\n'),
        enc('ขนาดกระดาษ: 80mm / 58mm\n'),
        enc('ESC/POS Compatible\n'),
        cmd(...CMD.FEED_5),
        cmd(...CMD.CUT_PARTIAL),
      )
      await writeBuffer(buf)
      setStatus('connected')
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg)
      setStatus('error')
      return false
    }
  }, [writeBuffer])

  return { status, device, error, isSupported, connect, disconnect, printReceipt, testPrint }
}
