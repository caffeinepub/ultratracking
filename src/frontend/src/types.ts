// Re-export backend types directly — backend.ts already has generated types
export type {
  Device,
  TelemetryEntry,
  TheftAlert,
  Customer,
  EngineHoursResult,
  DeviceStatusInfo,
} from "./backend";
export { SubscriptionStatus, UserRole } from "./backend";

// Calibration point — [voltage, liters]
export type CalibrationPoint = [number, number];

// Nav item for sidebar
export interface NavItem {
  label: string;
  path: string;
  icon: string;
  adminOnly?: boolean;
}
