import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNavigate } from "@tanstack/react-router";
import { AlertTriangle, RefreshCw, ShieldAlert, Zap } from "lucide-react";
import { useCallback } from "react";
import { Layout } from "../components/Layout";
import { LoadingState } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth, useBackend } from "../hooks/useBackend";
import { usePolling } from "../hooks/usePolling";
import type { Device, DeviceStatusInfo, TheftAlert } from "../types";
import { SubscriptionStatus } from "../types";

// ── helpers ──────────────────────────────────────────────────────────────────

function fuelPercent(liters: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.round((liters / capacity) * 100));
}

function formatHours(h: number): string {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function dropMagnitude(alert: TheftAlert): string {
  const diff = alert.fuel_before - alert.fuel_after;
  return `${diff.toFixed(1)} L (${alert.drop_percent.toFixed(0)}%)`;
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface FuelCellProps {
  liters: number;
  capacity: number;
}

function FuelCell({ liters, capacity }: FuelCellProps) {
  const pct = fuelPercent(liters, capacity);
  const isLow = pct < 20;
  return (
    <span
      className={cn(
        "font-mono text-xs tabular-nums",
        isLow ? "text-[oklch(0.78_0.16_75)] font-semibold" : "text-foreground",
      )}
    >
      {liters.toFixed(1)} L
      <span
        className={cn(
          "ml-1 text-[10px]",
          isLow ? "text-[oklch(0.78_0.16_75)]" : "text-muted-foreground",
        )}
      >
        ({pct}%)
      </span>
    </span>
  );
}

function IgnitionCell({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-mono text-xs font-semibold",
        on ? "text-[oklch(0.72_0.17_145)]" : "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          on
            ? "bg-[oklch(0.72_0.17_145)] shadow-[0_0_6px_oklch(0.72_0.17_145)]"
            : "bg-muted-foreground",
        )}
      />
      {on ? "ON" : "OFF"}
    </span>
  );
}

function TheftBadge({ active }: { active: boolean }) {
  if (!active)
    return <span className="text-muted-foreground text-xs font-mono">—</span>;
  return (
    <Badge
      className="bg-[oklch(0.55_0.22_25/0.2)] text-[oklch(0.75_0.18_25)] border border-[oklch(0.55_0.22_25/0.4)] font-mono text-[10px] px-1.5 py-0 rounded-sm"
      data-ocid="badge-theft"
    >
      <AlertTriangle size={9} className="mr-0.5" />
      THEFT
    </Badge>
  );
}

function subStatusToType(
  s: SubscriptionStatus,
): "Active" | "Expired" | "Disabled" {
  if (s === SubscriptionStatus.Active) return "Active";
  if (s === SubscriptionStatus.Expired) return "Expired";
  return "Disabled";
}

// ── Table row ─────────────────────────────────────────────────────────────────

const TABLE_COL_IDS = [
  "tc-dev",
  "tc-veh",
  "tc-fuel",
  "tc-spd",
  "tc-ign",
  "tc-eng",
  "tc-alrt",
  "tc-stat",
] as const;

interface DeviceRowProps {
  status: DeviceStatusInfo;
  device?: Device;
  onClick: () => void;
  index: number;
}

function DeviceRow({ status, device, onClick, index }: DeviceRowProps) {
  const tele = status.last_telemetry;
  const capacity = device?.fuel_capacity_liters ?? 100;
  const fuelLiters = tele?.fuel_liters ?? 0;
  const speed = tele?.speed ?? 0;
  const ignition = tele?.ignition_status ?? false;

  return (
    <tr
      className={cn(
        "group border-b border-border/50 cursor-pointer transition-colors duration-150",
        "hover:bg-primary/5",
        index % 2 === 0 ? "bg-background" : "bg-card/30",
      )}
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      tabIndex={0}
      data-ocid={`device-row-${status.device_id}`}
    >
      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground whitespace-nowrap">
        {status.device_id.slice(0, 8)}…
      </td>
      <td className="px-3 py-2.5 font-mono text-xs font-medium text-foreground whitespace-nowrap">
        {device?.vehicle_number ?? "—"}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <FuelCell liters={fuelLiters} capacity={capacity} />
      </td>
      <td className="px-3 py-2.5 font-mono text-xs tabular-nums text-foreground whitespace-nowrap">
        {speed.toFixed(0)} km/h
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <IgnitionCell on={ignition} />
      </td>
      <td className="px-3 py-2.5 font-mono text-xs tabular-nums text-foreground whitespace-nowrap">
        {formatHours(status.engine_hours_today)}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <TheftBadge active={status.has_theft_alert} />
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <StatusBadge status={subStatusToType(status.subscription_status)} />
      </td>
    </tr>
  );
}

// ── Table header ──────────────────────────────────────────────────────────────

const TABLE_HEADERS = [
  "Device ID",
  "Vehicle #",
  "Fuel",
  "Speed",
  "Ignition",
  "Engine Hrs",
  "Alert",
  "Status",
] as const;

function TableHead() {
  return (
    <thead>
      <tr className="border-b border-border">
        {TABLE_HEADERS.map((h, i) => (
          <th
            key={TABLE_COL_IDS[i]}
            className="px-3 py-2.5 text-left text-[10px] font-semibold font-mono uppercase tracking-wider text-muted-foreground whitespace-nowrap"
          >
            {h}
          </th>
        ))}
      </tr>
    </thead>
  );
}

// ── Active Theft Alerts Section ───────────────────────────────────────────────

const ALERT_COL_IDS = [
  "ac-dev",
  "ac-before",
  "ac-after",
  "ac-drop",
  "ac-time",
] as const;

interface TheftAlertsSectionProps {
  statuses: DeviceStatusInfo[];
  allAlerts: TheftAlert[];
  onMarkSafe: (alertId: string) => void;
  onDelete: (alertId: string) => void;
}

function TheftAlertsSection({
  statuses,
  allAlerts,
  onMarkSafe,
  onDelete,
}: TheftAlertsSectionProps) {
  const activeDeviceIds = new Set(
    statuses.filter((s) => s.has_theft_alert).map((s) => s.device_id),
  );
  const activeAlerts = allAlerts.filter(
    (a) => !a.is_safe && activeDeviceIds.has(a.device_id),
  );

  if (activeAlerts.length === 0) return null;

  return (
    <section className="mt-6" data-ocid="theft-alerts-section">
      <div className="flex items-center gap-2 mb-3">
        <ShieldAlert
          size={14}
          className="text-[oklch(0.75_0.18_25)] animate-pulse"
        />
        <h2 className="text-sm font-semibold font-display text-[oklch(0.75_0.18_25)] uppercase tracking-wide">
          Active Theft Alerts
        </h2>
        <Badge className="bg-[oklch(0.55_0.22_25/0.2)] text-[oklch(0.75_0.18_25)] border border-[oklch(0.55_0.22_25/0.4)] font-mono text-[10px] px-1.5 rounded-sm ml-1">
          {activeAlerts.length}
        </Badge>
      </div>

      <div className="device-card overflow-hidden">
        <table className="w-full data-table">
          <thead>
            <tr className="border-b border-border">
              {(
                [
                  "Device ID",
                  "Fuel Before",
                  "Fuel After",
                  "Drop",
                  "Detected At",
                ] as const
              ).map((h, i) => (
                <th
                  key={ALERT_COL_IDS[i]}
                  className="px-3 py-2 text-left text-[10px] font-semibold font-mono uppercase tracking-wider text-muted-foreground"
                >
                  {h}
                </th>
              ))}
              <th className="px-3 py-2 text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {activeAlerts.map((alert, i) => (
              <tr
                key={alert.alert_id}
                className={cn(
                  "border-b border-border/40",
                  i % 2 === 0 ? "bg-background" : "bg-card/30",
                )}
              >
                <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                  {alert.device_id.slice(0, 8)}…
                </td>
                <td className="px-3 py-2 font-mono text-xs tabular-nums text-foreground">
                  {alert.fuel_before.toFixed(1)} L
                </td>
                <td className="px-3 py-2 font-mono text-xs tabular-nums text-foreground">
                  {alert.fuel_after.toFixed(1)} L
                </td>
                <td className="px-3 py-2 font-mono text-xs tabular-nums text-[oklch(0.75_0.18_25)] font-semibold">
                  {dropMagnitude(alert)}
                </td>
                <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                  {new Date(
                    Number(alert.detected_at / 1_000_000n),
                  ).toLocaleString()}
                </td>
                <td className="px-3 py-2">
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-[10px] font-mono text-[oklch(0.72_0.17_145)] hover:bg-[oklch(0.72_0.17_145/0.1)]"
                      onClick={() => onMarkSafe(alert.alert_id)}
                      data-ocid={`btn-mark-safe-${alert.alert_id}`}
                    >
                      Mark Safe
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-[10px] font-mono text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => onDelete(alert.alert_id)}
                      data-ocid={`btn-delete-alert-${alert.alert_id}`}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Admin Dashboard ───────────────────────────────────────────────────────────

function AdminDashboard() {
  const { actor } = useBackend();
  const navigate = useNavigate();

  const {
    data: statuses,
    isLoading,
    isError,
    lastRefreshed,
    refetch,
  } = usePolling<DeviceStatusInfo[]>(
    ["deviceStatusAll"],
    async () => {
      if (!actor) return [];
      return actor.getDeviceStatusAll();
    },
    30_000,
  );

  const { data: devices } = usePolling<Device[]>(
    ["allDevices"],
    async () => {
      if (!actor) return [];
      return actor.getAllDevices();
    },
    60_000,
  );

  const { data: allAlerts, refetch: refetchAlerts } = usePolling<TheftAlert[]>(
    ["allTheftAlerts"],
    async () => {
      if (!actor) return [];
      return actor.getTheftAlerts(null);
    },
    30_000,
  );

  const deviceMap = new Map((devices ?? []).map((d) => [d.device_id, d]));

  const handleMarkSafe = useCallback(
    async (alertId: string) => {
      if (!actor) return;
      await actor.markAlertSafe(alertId);
      refetch();
      refetchAlerts();
    },
    [actor, refetch, refetchAlerts],
  );

  const handleDelete = useCallback(
    async (alertId: string) => {
      if (!actor) return;
      await actor.deleteAlert(alertId);
      refetch();
      refetchAlerts();
    },
    [actor, refetch, refetchAlerts],
  );

  const activeTheftCount = (statuses ?? []).filter(
    (s) => s.has_theft_alert,
  ).length;

  return (
    <Layout
      lastRefreshed={lastRefreshed}
      onRefresh={refetch}
      isRefreshing={isLoading}
    >
      <div data-ocid="page-dashboard-admin">
        {/* Page header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-base font-semibold font-display text-foreground tracking-tight">
              Fleet Dashboard
            </h1>
            <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
              {lastRefreshed
                ? `Last refreshed: ${lastRefreshed.toLocaleTimeString()}`
                : "Awaiting first refresh…"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeTheftCount > 0 && (
              <span className="flex items-center gap-1.5 text-[11px] font-mono text-[oklch(0.75_0.18_25)] bg-[oklch(0.55_0.22_25/0.12)] border border-[oklch(0.55_0.22_25/0.3)] px-2.5 py-1 rounded-sm">
                <ShieldAlert size={11} className="animate-pulse" />
                {activeTheftCount} alert{activeTheftCount > 1 ? "s" : ""}
              </span>
            )}
            <Button
              size="sm"
              className="h-7 px-3 text-xs font-mono bg-[oklch(0.75_0.15_200/0.15)] text-[oklch(0.75_0.15_200)] border border-[oklch(0.75_0.15_200/0.4)] hover:bg-[oklch(0.75_0.15_200/0.25)] rounded-sm"
              onClick={refetch}
              disabled={isLoading}
              data-ocid="btn-manual-refresh"
            >
              <RefreshCw
                size={11}
                className={cn("mr-1.5", isLoading && "animate-spin")}
              />
              Refresh
            </Button>
          </div>
        </div>

        {/* Summary stats */}
        {!isLoading && statuses && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            {STAT_KEYS.map((key) => {
              const { label, value } = getStatValue(key, statuses);
              return (
                <div
                  key={key}
                  className="device-card px-3 py-2.5 flex flex-col gap-0.5"
                >
                  <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    {label}
                  </span>
                  <span
                    className={cn(
                      "text-xl font-display font-semibold tabular-nums",
                      getStatColor(key, value as number),
                    )}
                  >
                    {String(value)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Fleet table */}
        <div className="device-card overflow-hidden" data-ocid="fleet-table">
          {isLoading && !statuses ? (
            <div className="p-4">
              <LoadingState rows={8} columns={8} />
            </div>
          ) : isError ? (
            <div className="p-8 text-center text-sm font-mono text-destructive">
              Failed to load fleet data. Check connection.
            </div>
          ) : !statuses || statuses.length === 0 ? (
            <div className="p-10 text-center" data-ocid="empty-state-fleet">
              <Zap
                size={28}
                className="mx-auto mb-3 text-muted-foreground/30"
              />
              <p className="text-sm font-mono text-muted-foreground">
                No devices registered yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full data-table">
                <TableHead />
                <tbody>
                  {statuses.map((s, i) => (
                    <DeviceRow
                      key={s.device_id}
                      status={s}
                      device={deviceMap.get(s.device_id)}
                      index={i}
                      onClick={() =>
                        void navigate({
                          to: "/devices/$deviceId",
                          params: { deviceId: s.device_id },
                        })
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Active theft alerts */}
        {!isLoading && statuses && allAlerts && (
          <TheftAlertsSection
            statuses={statuses}
            allAlerts={allAlerts}
            onMarkSafe={(id) => void handleMarkSafe(id)}
            onDelete={(id) => void handleDelete(id)}
          />
        )}
      </div>
    </Layout>
  );
}

// ── Summary stat helpers ──────────────────────────────────────────────────────

const STAT_KEYS = ["total", "active", "ignitionOn", "alerts"] as const;
type StatKey = (typeof STAT_KEYS)[number];

function getStatValue(
  key: StatKey,
  statuses: DeviceStatusInfo[],
): { label: string; value: number | string } {
  switch (key) {
    case "total":
      return { label: "Total Devices", value: statuses.length };
    case "active":
      return {
        label: "Active Subs",
        value: statuses.filter(
          (s) => s.subscription_status === SubscriptionStatus.Active,
        ).length,
      };
    case "ignitionOn":
      return {
        label: "Ignition ON",
        value: statuses.filter((s) => s.last_telemetry?.ignition_status).length,
      };
    case "alerts":
      return {
        label: "Theft Alerts",
        value: statuses.filter((s) => s.has_theft_alert).length,
      };
  }
}

function getStatColor(key: StatKey, value: number): string {
  if (key === "alerts" && value > 0) return "text-[oklch(0.75_0.18_25)]";
  if (key === "ignitionOn" && value > 0) return "text-[oklch(0.72_0.17_145)]";
  return "text-foreground";
}

// ── Customer Dashboard ────────────────────────────────────────────────────────

function CustomerDashboard() {
  const { actor } = useBackend();
  const navigate = useNavigate();

  const {
    data: myDevices,
    isLoading: devicesLoading,
    lastRefreshed,
    refetch,
  } = usePolling<Device[]>(
    ["myDevices"],
    async () => {
      if (!actor) return [];
      return actor.getMyDevices();
    },
    30_000,
  );

  const { data: statuses, isLoading: statusesLoading } = usePolling<
    DeviceStatusInfo[]
  >(
    ["myDeviceStatuses", ...(myDevices?.map((d) => d.device_id) ?? [])],
    async () => {
      if (!actor || !myDevices || myDevices.length === 0) return [];
      const results = await Promise.all(
        myDevices.map((d) => actor.getDeviceStatus(d.device_id)),
      );
      return results;
    },
    30_000,
  );

  const deviceMap = new Map((myDevices ?? []).map((d) => [d.device_id, d]));
  const isLoading = devicesLoading || statusesLoading;

  return (
    <Layout
      lastRefreshed={lastRefreshed}
      onRefresh={refetch}
      isRefreshing={isLoading}
    >
      <div data-ocid="page-dashboard-customer">
        {/* Page header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-base font-semibold font-display text-foreground tracking-tight">
              My Vehicles
            </h1>
            <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
              {lastRefreshed
                ? `Last refreshed: ${lastRefreshed.toLocaleTimeString()}`
                : "Awaiting first refresh…"}
            </p>
          </div>
          <Button
            size="sm"
            className="h-7 px-3 text-xs font-mono bg-[oklch(0.75_0.15_200/0.15)] text-[oklch(0.75_0.15_200)] border border-[oklch(0.75_0.15_200/0.4)] hover:bg-[oklch(0.75_0.15_200/0.25)] rounded-sm"
            onClick={refetch}
            disabled={isLoading}
            data-ocid="btn-manual-refresh-customer"
          >
            <RefreshCw
              size={11}
              className={cn("mr-1.5", isLoading && "animate-spin")}
            />
            Refresh
          </Button>
        </div>

        {/* Table */}
        <div
          className="device-card overflow-hidden"
          data-ocid="my-vehicles-table"
        >
          {isLoading && !statuses ? (
            <div className="p-4">
              <LoadingState rows={5} columns={8} />
            </div>
          ) : !statuses || statuses.length === 0 ? (
            <div
              className="p-10 text-center"
              data-ocid="empty-state-my-vehicles"
            >
              <Zap
                size={28}
                className="mx-auto mb-3 text-muted-foreground/30"
              />
              <p className="text-sm font-mono text-muted-foreground">
                No vehicles linked to your account yet.
              </p>
              <p className="text-xs font-mono text-muted-foreground/60 mt-1">
                Contact your fleet administrator to assign vehicles.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full data-table">
                <TableHead />
                <tbody>
                  {statuses.map((s, i) => (
                    <DeviceRow
                      key={s.device_id}
                      status={s}
                      device={deviceMap.get(s.device_id)}
                      index={i}
                      onClick={() =>
                        void navigate({
                          to: "/devices/$deviceId",
                          params: { deviceId: s.device_id },
                        })
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

// ── Entry point ───────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { isAdmin, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Layout>
        <div className="p-4">
          <LoadingState rows={8} columns={8} />
        </div>
      </Layout>
    );
  }

  return isAdmin ? <AdminDashboard /> : <CustomerDashboard />;
}
