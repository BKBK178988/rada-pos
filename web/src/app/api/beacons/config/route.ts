import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - ดึง Beacon Configuration สำหรับ Mobile App
export async function GET() {
  try {
    // Get all active beacons
    const beacons = await prisma.beacon.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        type: true,
        uuid: true,
        major: true,
        minor: true,
        namespaceId: true,
        instanceId: true,
        eddystoneUrl: true,
        txPower: true,
        zoneId: true,
        tableId: true,
        zone: { select: { id: true, name: true } },
        table: { select: { id: true, name: true } },
      },
    });

    // Extract unique UUIDs for iBeacon monitoring
    const iBeaconUUIDs = [
      ...new Set(
        beacons
          .filter((b) => b.uuid && (b.type === "ibeacon" || b.type === "both"))
          .map((b) => b.uuid as string)
      ),
    ];

    // Extract unique namespace IDs for Eddystone monitoring
    const eddystoneNamespaces = [
      ...new Set(
        beacons
          .filter(
            (b) =>
              b.namespaceId && (b.type === "eddystone" || b.type === "both")
          )
          .map((b) => b.namespaceId as string)
      ),
    ];

    // Get beacon settings from Settings table
    const settings = await prisma.settings.findMany({
      where: {
        key: {
          in: [
            "beacon_scan_interval",
            "beacon_scan_duration",
            "beacon_background_enabled",
            "beacon_background_interval",
            "beacon_notifications_enabled",
            "beacon_sound_enabled",
            "beacon_vibration_enabled",
          ],
        },
      },
    });

    const settingsMap = settings.reduce((acc, s) => {
      acc[s.key] = JSON.parse(s.value);
      return acc;
    }, {} as Record<string, unknown>);

    const config = {
      // Beacon identifiers
      iBeaconUUIDs,
      eddystoneNamespaces,

      // All beacons with details
      beacons: beacons.map((b) => ({
        id: b.id,
        name: b.name,
        type: b.type,
        ...(b.uuid && {
          uuid: b.uuid,
          major: b.major,
          minor: b.minor,
        }),
        ...(b.namespaceId && {
          namespaceId: b.namespaceId,
          instanceId: b.instanceId,
        }),
        ...(b.eddystoneUrl && { url: b.eddystoneUrl }),
        txPower: b.txPower,
        zone: b.zone,
        table: b.table,
      })),

      // Scanning settings
      scanInterval: settingsMap.beacon_scan_interval ?? 1000,
      scanDuration: settingsMap.beacon_scan_duration ?? 5000,

      // Background mode
      backgroundEnabled: settingsMap.beacon_background_enabled ?? true,
      backgroundInterval: settingsMap.beacon_background_interval ?? 15000,

      // Notification settings
      notificationsEnabled: settingsMap.beacon_notifications_enabled ?? true,
      soundEnabled: settingsMap.beacon_sound_enabled ?? true,
      vibrationEnabled: settingsMap.beacon_vibration_enabled ?? true,
    };

    return NextResponse.json(config);
  } catch (error) {
    console.error("Error fetching beacon config:", error);
    return NextResponse.json(
      { error: "Failed to fetch beacon config" },
      { status: 500 }
    );
  }
}
