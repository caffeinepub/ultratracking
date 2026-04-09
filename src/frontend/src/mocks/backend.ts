import type { backendInterface, Device, Customer, TelemetryEntry, DeviceStatusInfo, TheftAlert, EngineHoursResult, SubscriptionStatus } from "../backend";
import { UserRole } from "../backend";

const now = BigInt(Date.now()) * BigInt(1_000_000);
const oneDay = BigInt(86400) * BigInt(1_000_000_000);

const sampleDevices: Device[] = [
  {
    device_id: "dev-001",
    imei: "359876543210001",
    vehicle_number: "TRK-001",
    device_model: "GT06N",
    fuel_capacity_liters: 200,
    created_at: now - oneDay * BigInt(30),
    customer_id: "cust-001",
    calibration_data: [[0.5, 0], [1.0, 50], [1.5, 100], [2.0, 150], [2.5, 200]],
  },
  {
    device_id: "dev-002",
    imei: "359876543210002",
    vehicle_number: "TRK-002",
    device_model: "GT06N",
    fuel_capacity_liters: 150,
    created_at: now - oneDay * BigInt(20),
    customer_id: "cust-001",
    calibration_data: [[0.5, 0], [1.5, 75], [2.5, 150]],
  },
  {
    device_id: "dev-003",
    imei: "359876543210003",
    vehicle_number: "TRK-003",
    device_model: "Teltonika FMB140",
    fuel_capacity_liters: 300,
    created_at: now - oneDay * BigInt(10),
    customer_id: "cust-002",
    calibration_data: [[0.5, 0], [1.0, 75], [2.0, 200], [2.5, 300]],
  },
];

const sampleTelemetry: TelemetryEntry[] = [
  {
    device_id: "dev-001",
    time: now - BigInt(60_000_000_000),
    latitude: 6.5244,
    longitude: 3.3792,
    speed: 72.5,
    ignition_status: true,
    fuel_level_raw: 1.85,
    fuel_liters: 148.0,
  },
  {
    device_id: "dev-002",
    time: now - BigInt(120_000_000_000),
    latitude: 6.4550,
    longitude: 3.3900,
    speed: 0,
    ignition_status: false,
    fuel_level_raw: 1.20,
    fuel_liters: 72.0,
  },
  {
    device_id: "dev-003",
    time: now - BigInt(30_000_000_000),
    latitude: 6.6018,
    longitude: 3.3515,
    speed: 95.0,
    ignition_status: true,
    fuel_level_raw: 2.15,
    fuel_liters: 215.0,
  },
];

const sampleDeviceStatuses: DeviceStatusInfo[] = [
  {
    device_id: "dev-001",
    has_theft_alert: false,
    engine_hours_today: 6.5,
    subscription_status: "Active" as unknown as SubscriptionStatus,
    last_telemetry: sampleTelemetry[0],
  },
  {
    device_id: "dev-002",
    has_theft_alert: true,
    engine_hours_today: 3.2,
    subscription_status: "Active" as unknown as SubscriptionStatus,
    last_telemetry: sampleTelemetry[1],
  },
  {
    device_id: "dev-003",
    has_theft_alert: false,
    engine_hours_today: 8.1,
    subscription_status: "Expired" as unknown as SubscriptionStatus,
    last_telemetry: sampleTelemetry[2],
  },
];

const sampleAlerts: TheftAlert[] = [
  {
    alert_id: "alert-001",
    device_id: "dev-002",
    detected_at: now - BigInt(3600_000_000_000),
    fuel_before: 98.0,
    fuel_after: 42.0,
    drop_percent: 57.1,
    time_window_seconds: 600,
    is_safe: false,
  },
];

const sampleCustomers: Customer[] = [
  {
    customer_id: "cust-001",
    name: "Apex Logistics Ltd",
    contact: "ops@apexlogistics.com",
    subscription_expiry: now + oneDay * BigInt(180),
    auto_disable: true,
    device_ids: ["dev-001", "dev-002"],
    principal_id: undefined,
  },
  {
    customer_id: "cust-002",
    name: "TransHaul Nigeria",
    contact: "fleet@transhaul.ng",
    subscription_expiry: now - oneDay * BigInt(5),
    auto_disable: false,
    device_ids: ["dev-003"],
    principal_id: undefined,
  },
];

export const mockBackend: backendInterface = {
  _initializeAccessControl: async () => undefined,
  addDeviceToCustomer: async (_customer_id, _device_id) => true,
  assignCallerUserRole: async (_user, _role) => undefined,
  calculateEngineHours: async (device_id, from_time, to_time): Promise<EngineHoursResult> => ({
    device_id,
    date_range_start: from_time,
    date_range_end: to_time,
    total_hours: 6.5,
  }),
  createCustomer: async (name, contact, subscription_expiry): Promise<Customer> => ({
    customer_id: "cust-new",
    name,
    contact,
    subscription_expiry,
    auto_disable: false,
    device_ids: [],
    principal_id: undefined,
  }),
  createDevice: async (imei, vehicle_number, device_model, fuel_capacity_liters): Promise<Device> => ({
    device_id: "dev-new",
    imei,
    vehicle_number,
    device_model,
    fuel_capacity_liters,
    created_at: now,
    customer_id: undefined,
    calibration_data: [],
  }),
  deleteAlert: async (_alert_id) => true,
  deleteCustomer: async (_customer_id) => true,
  deleteDevice: async (_device_id) => true,
  getAllCustomers: async () => sampleCustomers,
  getAllDevices: async () => sampleDevices,
  getCallerUserRole: async () => UserRole.admin,
  getCustomer: async (customer_id) => sampleCustomers.find(c => c.customer_id === customer_id) ?? null,
  getDevice: async (device_id) => sampleDevices.find(d => d.device_id === device_id) ?? null,
  getDeviceStatus: async (device_id) =>
    sampleDeviceStatuses.find(s => s.device_id === device_id) ?? sampleDeviceStatuses[0],
  getDeviceStatusAll: async () => sampleDeviceStatuses,
  getLatestTelemetry: async (device_id) => sampleTelemetry.find(t => t.device_id === device_id) ?? null,
  getLogsForDevice: async (device_id) => sampleTelemetry.filter(t => t.device_id === device_id),
  getMovingAverageFuel: async () => 145.2,
  getMyDevices: async () => sampleDevices.slice(0, 2),
  getSubscriptionStatus: async () => "Active" as unknown as SubscriptionStatus,
  getTheftAlerts: async () => sampleAlerts,
  ingestTelemetry: async () => undefined,
  isCallerAdmin: async () => true,
  linearInterpolateFuel: async () => 148.0,
  linkDeviceToCustomer: async () => true,
  linkMyPrincipal: async () => true,
  markAlertSafe: async () => true,
  removeDeviceFromCustomer: async () => true,
  testInterpolation: async () => 148.0,
  updateCalibration: async () => true,
  updateSubscription: async () => true,
};
