// PromptPay QR Code Generator
// Based on EMVCo QR Code Specification for Payment Systems

// CRC16-CCITT calculation
function crc16(data: string): string {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc <<= 1;
      }
    }
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Format TLV (Tag-Length-Value)
function formatTLV(tag: string, value: string): string {
  const length = value.length.toString().padStart(2, '0');
  return `${tag}${length}${value}`;
}

// Format amount with 2 decimal places
function formatAmount(amount: number): string {
  return amount.toFixed(2);
}

// Sanitize PromptPay ID (remove dashes, spaces)
function sanitizePromptPayId(id: string): string {
  return id.replace(/[-\s]/g, '');
}

// Determine if ID is phone number or national ID
function isPhoneNumber(id: string): boolean {
  const sanitized = sanitizePromptPayId(id);
  // Thai phone numbers: 10 digits starting with 0
  return sanitized.length === 10 && sanitized.startsWith('0');
}

// Format phone number for PromptPay (add country code)
function formatPhoneForPromptPay(phone: string): string {
  const sanitized = sanitizePromptPayId(phone);
  // Convert 0xxxxxxxxx to 66xxxxxxxxx
  if (sanitized.startsWith('0')) {
    return '0066' + sanitized.substring(1).padStart(9, '0');
  }
  return sanitized;
}

// Format national ID for PromptPay
function formatNationalIdForPromptPay(nationalId: string): string {
  const sanitized = sanitizePromptPayId(nationalId);
  return sanitized.padStart(13, '0');
}

export interface PromptPayQROptions {
  promptPayId: string;
  amount?: number;
  oneTime?: boolean;
}

export function generatePromptPayPayload(options: PromptPayQROptions): string {
  const { promptPayId, amount, oneTime = true } = options;
  
  const sanitizedId = sanitizePromptPayId(promptPayId);
  
  // Determine ID type and format accordingly
  let formattedId: string;
  let aidSuffix: string;
  
  if (isPhoneNumber(sanitizedId)) {
    formattedId = formatPhoneForPromptPay(sanitizedId);
    aidSuffix = '01'; // Mobile phone
  } else if (sanitizedId.length === 13) {
    formattedId = formatNationalIdForPromptPay(sanitizedId);
    aidSuffix = '02'; // National ID
  } else if (sanitizedId.length === 15) {
    // E-Wallet ID
    formattedId = sanitizedId;
    aidSuffix = '03';
  } else {
    // Default to treating as phone number
    formattedId = formatPhoneForPromptPay(sanitizedId);
    aidSuffix = '01';
  }
  
  // Build the payload
  let payload = '';
  
  // Payload Format Indicator (ID: 00)
  payload += formatTLV('00', '01');
  
  // Point of Initiation Method (ID: 01)
  // 11 = Static, 12 = Dynamic (one-time)
  payload += formatTLV('01', oneTime ? '12' : '11');
  
  // Merchant Account Information - PromptPay (ID: 29)
  let merchantInfo = '';
  // Application ID for PromptPay
  merchantInfo += formatTLV('00', 'A000000677010111');
  // PromptPay ID with type suffix
  merchantInfo += formatTLV(aidSuffix, formattedId);
  payload += formatTLV('29', merchantInfo);
  
  // Transaction Currency (ID: 53) - THB = 764
  payload += formatTLV('53', '764');
  
  // Transaction Amount (ID: 54) - optional
  if (amount && amount > 0) {
    payload += formatTLV('54', formatAmount(amount));
  }
  
  // Country Code (ID: 58) - TH
  payload += formatTLV('58', 'TH');
  
  // CRC (ID: 63) - will be calculated
  payload += '6304';
  
  // Calculate and append CRC
  const crc = crc16(payload);
  payload = payload.slice(0, -4) + formatTLV('63', crc);
  
  return payload;
}

// Generate QR Code data URL using a simple QR library approach
// This creates a URL for an external QR code service as fallback
export function generatePromptPayQRUrl(options: PromptPayQROptions, size: number = 300): string {
  const payload = generatePromptPayPayload(options);
  // Use Google Charts API for QR code generation (works offline too with cached response)
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(payload)}`;
}

// For displaying the payload (debugging)
export function getPromptPayDebugInfo(options: PromptPayQROptions) {
  const payload = generatePromptPayPayload(options);
  return {
    payload,
    length: payload.length,
    qrUrl: generatePromptPayQRUrl(options),
  };
}
