import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface TheftAlert {
    is_safe: boolean;
    time_window_seconds: number;
    detected_at: bigint;
    fuel_after: number;
    device_id: string;
    drop_percent: number;
    alert_id: string;
    fuel_before: number;
}
export interface EngineHoursResult {
    date_range_start: bigint;
    device_id: string;
    date_range_end: bigint;
    total_hours: number;
}
export interface TelemetryEntry {
    latitude: number;
    ignition_status: boolean;
    time: bigint;
    device_id: string;
    speed: number;
    longitude: number;
    fuel_level_raw: number;
    fuel_liters: number;
}
export interface DeviceStatusInfo {
    device_id: string;
    has_theft_alert: boolean;
    engine_hours_today: number;
    subscription_status: SubscriptionStatus;
    last_telemetry?: TelemetryEntry;
}
export interface Device {
    fuel_capacity_liters: number;
    device_model: string;
    imei: string;
    device_id: string;
    created_at: bigint;
    customer_id?: string;
    calibration_data: Array<[number, number]>;
    vehicle_number: string;
}
export interface Customer {
    contact: string;
    name: string;
    auto_disable: boolean;
    customer_id: string;
    subscription_expiry: bigint;
    device_ids: Array<string>;
    principal_id?: string;
}
export enum SubscriptionStatus {
    Active = "Active",
    Disabled = "Disabled",
    Expired = "Expired"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addDeviceToCustomer(customer_id: string, device_id: string): Promise<boolean>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    calculateEngineHours(device_id: string, from_time: bigint, to_time: bigint): Promise<EngineHoursResult>;
    createCustomer(name: string, contact: string, subscription_expiry: bigint): Promise<Customer>;
    createDevice(imei: string, vehicle_number: string, device_model: string, fuel_capacity_liters: number): Promise<Device>;
    deleteAlert(alert_id: string): Promise<boolean>;
    deleteCustomer(customer_id: string): Promise<boolean>;
    deleteDevice(device_id: string): Promise<boolean>;
    getAllCustomers(): Promise<Array<Customer>>;
    getAllDevices(): Promise<Array<Device>>;
    getCallerUserRole(): Promise<UserRole>;
    getCustomer(customer_id: string): Promise<Customer | null>;
    getDevice(device_id: string): Promise<Device | null>;
    getDeviceStatus(device_id: string): Promise<DeviceStatusInfo>;
    getDeviceStatusAll(): Promise<Array<DeviceStatusInfo>>;
    getLatestTelemetry(device_id: string): Promise<TelemetryEntry | null>;
    getLogsForDevice(device_id: string, from_time: bigint, to_time: bigint): Promise<Array<TelemetryEntry>>;
    getMovingAverageFuel(device_id: string, window: bigint): Promise<number>;
    getMyDevices(): Promise<Array<Device>>;
    getSubscriptionStatus(customer_id: string): Promise<SubscriptionStatus>;
    getTheftAlerts(device_id: string | null): Promise<Array<TheftAlert>>;
    ingestTelemetry(entry: TelemetryEntry): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    linearInterpolateFuel(device_id: string, raw_voltage: number): Promise<number>;
    linkDeviceToCustomer(device_id: string, customer_id: string): Promise<boolean>;
    linkMyPrincipal(customer_id: string): Promise<boolean>;
    markAlertSafe(alert_id: string): Promise<boolean>;
    removeDeviceFromCustomer(customer_id: string, device_id: string): Promise<boolean>;
    testInterpolation(device_id: string, test_voltage: number): Promise<number | null>;
    updateCalibration(device_id: string, points: Array<[number, number]>): Promise<boolean>;
    updateSubscription(customer_id: string, expiry: bigint, auto_disable: boolean): Promise<boolean>;
}
