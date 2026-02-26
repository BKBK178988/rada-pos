// Beacon Types for Rada POS
// Supports iBeacon and Eddystone protocols

export type BeaconType = 'ibeacon' | 'eddystone' | 'both';

export type BeaconEventType = 
  | 'enter'      // เข้าพื้นที่
  | 'exit'       // ออกจากพื้นที่
  | 'dwell'      // อยู่ในพื้นที่นานพอ
  | 'near'       // อยู่ใกล้ (< 1m)
  | 'far'        // อยู่ไกล (> 3m)
  | 'immediate'; // อยู่ใกล้มาก (< 0.5m)

export type TriggerType = 'enter' | 'dwell' | 'near' | 'immediate';

export type DiscountType = 'percent' | 'fixed' | 'freeItem';

export type StaffStatus = 'active' | 'idle' | 'break' | 'offline';

export type VisitStatus = 'active' | 'completed';

// Main Beacon interface
export interface Beacon {
  id: string;
  name: string;
  type: BeaconType;
  
  // iBeacon identifiers
  uuid?: string | null;
  major?: number | null;
  minor?: number | null;
  
  // Eddystone identifiers
  namespaceId?: string | null;
  instanceId?: string | null;
  eddystoneUrl?: string | null;
  
  // Location
  zoneId?: string | null;
  tableId?: string | null;
  locationDesc?: string | null;
  
  // Configuration
  txPower?: number | null;
  interval?: number | null;
  batteryLevel?: number | null;
  
  // Status
  isActive: boolean;
  lastSeen?: Date | null;
  
  createdAt: Date;
  updatedAt: Date;
  
  // Relations
  zone?: { id: string; name: string } | null;
  table?: { id: string; name: string } | null;
}

// Beacon Event interface
export interface BeaconEvent {
  id: string;
  beaconId: string;
  eventType: BeaconEventType;
  
  customerId?: string | null;
  userId?: string | null;
  deviceId?: string | null;
  
  rssi?: number | null;
  distance?: number | null;
  accuracy?: number | null;
  
  metadata?: string | null;
  
  createdAt: Date;
  
  beacon?: Beacon;
  customer?: { id: string; name: string } | null;
}

// Beacon Promotion interface
export interface BeaconPromotion {
  id: string;
  beaconId: string;
  
  title: string;
  titleEn?: string | null;
  titleZh?: string | null;
  message?: string | null;
  messageEn?: string | null;
  messageZh?: string | null;
  imageUrl?: string | null;
  
  triggerType: TriggerType;
  triggerDistance?: number | null;
  dwellTime?: number | null;
  
  discountType?: DiscountType | null;
  discountValue?: number | null;
  productId?: string | null;
  
  startDate?: Date | null;
  endDate?: Date | null;
  daysOfWeek?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  
  maxTriggerPerDay?: number | null;
  maxTotalTrigger?: number | null;
  triggerCount: number;
  
  isActive: boolean;
  priority: number;
  
  createdAt: Date;
  updatedAt: Date;
  
  beacon?: Beacon;
}

// Staff Location interface
export interface StaffLocation {
  id: string;
  userId: string;
  beaconId?: string | null;
  zoneId?: string | null;
  
  rssi?: number | null;
  distance?: number | null;
  
  status: StaffStatus;
  lastUpdate: Date;
  
  createdAt: Date;
  updatedAt: Date;
  
  user?: { id: string; name: string; role: string };
  beacon?: { id: string; name: string } | null;
  zone?: { id: string; name: string } | null;
}

// Customer Visit interface
export interface CustomerVisit {
  id: string;
  customerId?: string | null;
  deviceId?: string | null;
  
  entryBeaconId?: string | null;
  exitBeaconId?: string | null;
  currentZoneId?: string | null;
  
  entryTime: Date;
  exitTime?: Date | null;
  dwellTime?: number | null;
  
  zonesVisited?: string | null;
  tablesVisited?: string | null;
  
  status: VisitStatus;
  
  createdAt: Date;
  updatedAt: Date;
  
  customer?: { id: string; name: string } | null;
}

// ===========================================
// API Request/Response Types
// ===========================================

// Create Beacon Request
export interface CreateBeaconRequest {
  name: string;
  type: BeaconType;
  
  // iBeacon
  uuid?: string;
  major?: number;
  minor?: number;
  
  // Eddystone
  namespaceId?: string;
  instanceId?: string;
  eddystoneUrl?: string;
  
  // Location
  zoneId?: string;
  tableId?: string;
  locationDesc?: string;
  
  // Config
  txPower?: number;
  interval?: number;
  
  isActive?: boolean;
}

// Update Beacon Request
export interface UpdateBeaconRequest extends Partial<CreateBeaconRequest> {
  batteryLevel?: number;
  lastSeen?: Date;
}

// Beacon Event Request (from Mobile App)
export interface BeaconEventRequest {
  beaconId?: string;
  
  // Beacon identifiers (if beaconId not provided)
  uuid?: string;
  major?: number;
  minor?: number;
  namespaceId?: string;
  instanceId?: string;
  
  eventType: BeaconEventType;
  
  // Who
  customerId?: string;
  userId?: string;
  deviceId?: string;
  
  // Signal
  rssi?: number;
  distance?: number;
  accuracy?: number;
  
  metadata?: Record<string, unknown>;
}

// Create Promotion Request
export interface CreatePromotionRequest {
  beaconId: string;
  
  title: string;
  titleEn?: string;
  titleZh?: string;
  message?: string;
  messageEn?: string;
  messageZh?: string;
  imageUrl?: string;
  
  triggerType?: TriggerType;
  triggerDistance?: number;
  dwellTime?: number;
  
  discountType?: DiscountType;
  discountValue?: number;
  productId?: string;
  
  startDate?: Date;
  endDate?: Date;
  daysOfWeek?: number[];
  startTime?: string;
  endTime?: string;
  
  maxTriggerPerDay?: number;
  maxTotalTrigger?: number;
  
  isActive?: boolean;
  priority?: number;
}

// Staff Location Update Request
export interface StaffLocationUpdateRequest {
  userId: string;
  beaconId?: string;
  zoneId?: string;
  rssi?: number;
  distance?: number;
  status?: StaffStatus;
}

// Customer Visit Request
export interface CustomerVisitRequest {
  customerId?: string;
  deviceId?: string;
  beaconId?: string;
  zoneId?: string;
  eventType: 'enter' | 'exit' | 'move';
}

// ===========================================
// Mobile SDK Types
// ===========================================

// Detected Beacon (from mobile SDK)
export interface DetectedBeacon {
  // iBeacon
  uuid?: string;
  major?: number;
  minor?: number;
  
  // Eddystone
  namespaceId?: string;
  instanceId?: string;
  url?: string;
  
  // Signal
  rssi: number;
  txPower?: number;
  distance?: number;
  accuracy?: number;
  
  // Proximity
  proximity: 'unknown' | 'immediate' | 'near' | 'far';
  
  // Timestamps
  timestamp: number;
  lastSeen?: number;
}

// Promotion to display on mobile
export interface MobilePromotion {
  id: string;
  title: string;
  message: string;
  imageUrl?: string;
  
  discountType?: DiscountType;
  discountValue?: number;
  
  beacon: {
    id: string;
    name: string;
  };
  
  zone?: {
    id: string;
    name: string;
  };
  
  table?: {
    id: string;
    name: string;
  };
}

// Beacon configuration for mobile app
export interface BeaconConfig {
  // iBeacon UUIDs to monitor
  iBeaconUUIDs: string[];
  
  // Eddystone namespaces to monitor
  eddystoneNamespaces: string[];
  
  // Scanning settings
  scanInterval: number;
  scanDuration: number;
  
  // Background mode
  backgroundEnabled: boolean;
  backgroundInterval: number;
  
  // Notification settings
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}
