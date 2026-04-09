import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Clock,
  Flame,
  Gauge,
  MapPin,
  Navigation,
  Shield,
  ShieldCheck,
  Trash2,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Layout } from "../components/Layout";
import { CardSkeleton } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { useBackend } from "../hooks/useBackend";
import type { Customer, Device, TelemetryEntry, TheftAlert } from "../types";
import { SubscriptionStatus } from "../types";

// ── Data hooks ─────────────────────────────────────────────────────────────

function useDevice(deviceId: string) {
  const { actor, isFetching } = useBackend();
  return useQuery<Device | null>({
    queryKey: ["device", deviceId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getDevice(deviceId);
    },
    enabled: !!actor && !isFetching,
  });
}

function useLatestTelemetry(deviceId: string) {
  const { actor, isFetching } = useBackend();
  return useQuery<TelemetryEntry | null>({
    queryKey: ["telemetry-latest", deviceId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getLatestTelemetry(deviceId);
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

function useTheftAlerts(deviceId: string) {
  const { actor, isFetching } = useBackend();
  return useQuery<TheftAlert[]>({
    queryKey: ["theftAlerts", deviceId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTheftAlerts(deviceId);
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

function useAllCustomers() {
  const { actor, isFetching } = useBackend();
  return useQuery<Customer[]>({
    queryKey: ["customers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllCustomers();
    },
    enabled: !!actor && !isFetching,
  });
}

function useDeviceStatus(deviceId: string) {
  const { actor, isFetching } = useBackend();
  return useQuery({
    queryKey: ["deviceStatus", deviceId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getDeviceStatus(deviceId);
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

// ── Helper ──────────────────────────────────────────────────────────────────

function formatTimestamp(ns: bigint): string {
  const ms = Number(ns / 1_000_000n);
  return new Date(ms).toLocaleString();
}

// ── Sub-sections ────────────────────────────────────────────────────────────

interface TelemetryCardProps {
  deviceId: string;
}

function TelemetryCard({ deviceId }: TelemetryCardProps) {
  const { data: telemetry, isLoading } = useLatestTelemetry(deviceId);

  if (isLoading) return <CardSkeleton />;

  return (
    <div className="device-card p-4 space-y-3" data-ocid="telemetry-card">
      <h2 className="font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Latest Telemetry
      </h2>
      {telemetry ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Flame size={10} className="text-accent" />
                Fuel
              </p>
              <p className="font-mono text-lg font-semibold text-accent">
                {telemetry.fuel_liters.toFixed(1)}
                <span className="text-xs text-muted-foreground ml-1">L</span>
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Navigation size={10} />
                Speed
              </p>
              <p className="font-mono text-lg font-semibold">
                {telemetry.speed.toFixed(0)}
                <span className="text-xs text-muted-foreground ml-1">km/h</span>
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Zap size={10} />
                Ignition
              </p>
              <p className="font-mono text-sm font-semibold">
                {telemetry.ignition_status ? (
                  <span className="engine-running">ON</span>
                ) : (
                  <span className="text-muted-foreground">OFF</span>
                )}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <MapPin size={10} />
                Latitude
              </p>
              <p className="font-mono text-xs text-foreground">
                {telemetry.latitude.toFixed(5)}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Longitude
              </p>
              <p className="font-mono text-xs text-foreground">
                {telemetry.longitude.toFixed(5)}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Clock size={10} />
                Timestamp
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                {formatTimestamp(telemetry.time)}
              </p>
            </div>
          </div>
        </>
      ) : (
        <p className="text-xs text-muted-foreground py-4 text-center">
          No telemetry data received yet.
        </p>
      )}
    </div>
  );
}

interface EngineHoursCardProps {
  deviceId: string;
}

function EngineHoursCard({ deviceId }: EngineHoursCardProps) {
  const { actor } = useBackend();
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0] ?? "";
  });
  const [toDate, setToDate] = useState(
    () => new Date().toISOString().split("T")[0] ?? "",
  );
  const [result, setResult] = useState<number | null>(null);
  const [isCalc, setIsCalc] = useState(false);

  const calculate = async () => {
    if (!actor) return;
    setIsCalc(true);
    try {
      const from = BigInt(new Date(fromDate).getTime()) * 1_000_000n;
      const to = BigInt(new Date(toDate).getTime()) * 1_000_000n;
      const res = await actor.calculateEngineHours(deviceId, from, to);
      setResult(res.total_hours);
    } catch {
      toast.error("Failed to calculate engine hours");
    } finally {
      setIsCalc(false);
    }
  };

  return (
    <div className="device-card p-4 space-y-3" data-ocid="engine-hours-card">
      <h2 className="font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Engine Hours Calculator
      </h2>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label
            htmlFor="from-date"
            className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1"
          >
            <Calendar size={9} />
            From
          </label>
          <input
            id="from-date"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-8 px-2 text-xs font-mono bg-background border border-input rounded-sm text-foreground"
            data-ocid="input-from-date"
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor="to-date"
            className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1"
          >
            <Calendar size={9} />
            To
          </label>
          <input
            id="to-date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-8 px-2 text-xs font-mono bg-background border border-input rounded-sm text-foreground"
            data-ocid="input-to-date"
          />
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-8 font-mono text-xs gap-1.5"
          onClick={() => void calculate()}
          disabled={isCalc}
          data-ocid="btn-calculate-engine-hours"
        >
          <Clock size={11} />
          {isCalc ? "Calculating…" : "Calculate"}
        </Button>
        {result !== null && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-sm bg-primary/10 border border-primary/20">
            <Clock size={11} className="text-primary" />
            <span className="font-mono text-sm font-semibold text-primary">
              {result.toFixed(2)}
            </span>
            <span className="text-xs text-muted-foreground">hours</span>
          </div>
        )}
      </div>
    </div>
  );
}

const ALERT_COL_IDS = ["time", "before", "after", "drop", "actions"] as const;

interface TheftAlertsCardProps {
  deviceId: string;
}

function TheftAlertsCard({ deviceId }: TheftAlertsCardProps) {
  const queryClient = useQueryClient();
  const { actor } = useBackend();
  const { data: alerts, isLoading } = useTheftAlerts(deviceId);

  const markSafeMutation = useMutation({
    mutationFn: async (alertId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.markAlertSafe(alertId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["theftAlerts", deviceId],
      });
      toast.success("Alert marked as safe");
    },
    onError: () => toast.error("Failed to mark alert safe"),
  });

  const deleteAlertMutation = useMutation({
    mutationFn: async (alertId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteAlert(alertId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["theftAlerts", deviceId],
      });
      toast.success("Alert deleted");
    },
    onError: () => toast.error("Failed to delete alert"),
  });

  const activeAlerts = (alerts ?? []).filter((a) => !a.is_safe);
  const safeAlerts = (alerts ?? []).filter((a) => a.is_safe);

  return (
    <div className="device-card overflow-hidden" data-ocid="theft-alerts-card">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h2 className="font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Theft Alerts
        </h2>
        {activeAlerts.length > 0 && (
          <Badge
            variant="destructive"
            className="font-mono text-[10px] h-4 px-1.5"
          >
            {activeAlerts.length} active
          </Badge>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full data-table">
          <thead>
            <tr className="border-b border-border/60">
              {ALERT_COL_IDS.map((id) => (
                <th
                  key={id}
                  className="px-4 py-2 text-left text-[10px] font-medium uppercase tracking-widest text-muted-foreground whitespace-nowrap"
                >
                  {id === "time"
                    ? "Time"
                    : id === "before"
                      ? "Fuel Before"
                      : id === "after"
                        ? "Fuel After"
                        : id === "drop"
                          ? "Drop %"
                          : "Actions"}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-xs text-muted-foreground"
                >
                  Loading alerts…
                </td>
              </tr>
            ) : alerts && alerts.length > 0 ? (
              [...activeAlerts, ...safeAlerts].map((alert) => (
                <tr
                  key={alert.alert_id}
                  className={
                    alert.is_safe
                      ? "border-b border-border/30 opacity-50"
                      : "border-b border-border/50 hover:bg-muted/20 transition-smooth"
                  }
                  data-ocid={`alert-row-${alert.alert_id}`}
                >
                  <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                    {alert.is_safe ? (
                      <span className="line-through text-muted-foreground">
                        {formatTimestamp(alert.detected_at)}
                      </span>
                    ) : (
                      formatTimestamp(alert.detected_at)
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-right whitespace-nowrap">
                    {alert.fuel_before.toFixed(1)} L
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-right whitespace-nowrap">
                    {alert.fuel_after.toFixed(1)} L
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-right whitespace-nowrap">
                    <span
                      className={
                        alert.is_safe
                          ? "text-muted-foreground"
                          : "text-destructive font-semibold"
                      }
                    >
                      {alert.drop_percent.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {!alert.is_safe && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 text-xs text-muted-foreground hover:text-[oklch(0.72_0.17_145)] hover:bg-[oklch(0.72_0.17_145/0.1)] font-mono"
                          onClick={() =>
                            markSafeMutation.mutate(alert.alert_id)
                          }
                          disabled={markSafeMutation.isPending}
                          data-ocid={`btn-mark-safe-${alert.alert_id}`}
                        >
                          <ShieldCheck size={11} />
                          Safe
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 font-mono"
                        onClick={() =>
                          deleteAlertMutation.mutate(alert.alert_id)
                        }
                        disabled={deleteAlertMutation.isPending}
                        data-ocid={`btn-del-alert-${alert.alert_id}`}
                      >
                        <Trash2 size={11} />
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center"
                  data-ocid="alerts-empty"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Shield size={18} className="text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      No theft alerts detected
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function DeviceDetailPage() {
  const params = useParams({ from: "/devices/$deviceId" });
  const deviceId = params.deviceId;
  const queryClient = useQueryClient();
  const { actor } = useBackend();

  const { data: device, isLoading: deviceLoading } = useDevice(deviceId);
  const { data: customers } = useAllCustomers();
  const { data: status } = useDeviceStatus(deviceId);

  const [selectedCustomer, setSelectedCustomer] = useState("");

  const linkMutation = useMutation({
    mutationFn: async (customerId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.linkDeviceToCustomer(deviceId, customerId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["device", deviceId] });
      void queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Device linked to customer");
      setSelectedCustomer("");
    },
    onError: () => toast.error("Failed to link device"),
  });

  if (deviceLoading) {
    return (
      <Layout>
        <div className="space-y-4">
          <CardSkeleton className="h-32" />
          <CardSkeleton className="h-48" />
          <CardSkeleton className="h-32" />
        </div>
      </Layout>
    );
  }

  if (!device) {
    return (
      <Layout>
        <div
          className="flex flex-col items-center gap-3 py-16 text-center"
          data-ocid="device-not-found"
        >
          <p className="text-sm text-muted-foreground">Device not found.</p>
          <Link to="/devices">
            <Button variant="outline" size="sm" className="font-mono text-xs">
              Back to Devices
            </Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const linkedCustomer = customers?.find(
    (c) => c.customer_id === device.customer_id,
  );
  const subStatus = status?.subscription_status ?? SubscriptionStatus.Active;

  const toDisplay = (
    s: SubscriptionStatus,
  ): "Active" | "Expired" | "Disabled" => {
    if (s === SubscriptionStatus.Active) return "Active";
    if (s === SubscriptionStatus.Expired) return "Expired";
    return "Disabled";
  };

  return (
    <Layout>
      <div className="space-y-5" data-ocid="page-device-detail">
        {/* Back + heading */}
        <div className="flex items-center gap-2">
          <Link to="/devices">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
              data-ocid="btn-back-devices"
            >
              <ArrowLeft size={12} />
              Devices
            </Button>
          </Link>
          <ChevronRight size={12} className="text-muted-foreground/40" />
          <span className="font-mono text-sm font-medium">
            {device.vehicle_number}
          </span>
          <StatusBadge status={toDisplay(subStatus)} className="ml-1" />
        </div>

        {/* Device info card */}
        <div className="device-card p-4" data-ocid="device-info-card">
          <h2 className="font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
            Device Information
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                IMEI
              </p>
              <p className="font-mono text-xs text-foreground">{device.imei}</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Vehicle #
              </p>
              <p className="font-mono text-xs text-foreground">
                {device.vehicle_number}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Model
              </p>
              <p className="font-mono text-xs text-foreground">
                {device.device_model || "—"}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Fuel Capacity
              </p>
              <p className="font-mono text-xs text-foreground">
                {device.fuel_capacity_liters.toFixed(0)} L
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Customer
              </p>
              {linkedCustomer ? (
                <Link
                  to="/customers/$customerId"
                  params={{ customerId: linkedCustomer.customer_id }}
                  className="font-mono text-xs text-primary hover:underline"
                  data-ocid="link-linked-customer"
                >
                  {linkedCustomer.name}
                </Link>
              ) : (
                <p className="font-mono text-xs text-muted-foreground">
                  Unlinked
                </p>
              )}
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Calibration Points
              </p>
              <p className="font-mono text-xs text-foreground">
                {device.calibration_data.length > 0
                  ? `${device.calibration_data.length} points`
                  : "—"}
              </p>
            </div>
          </div>

          <Separator className="my-4" />

          {/* Link to customer */}
          <div className="flex items-end gap-3 flex-wrap">
            <div className="space-y-1">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Link to Customer
              </p>
              <select
                value={selectedCustomer}
                onChange={(e) => setSelectedCustomer(e.target.value)}
                className="h-8 px-2 text-xs font-mono bg-background border border-input rounded-sm text-foreground min-w-[180px]"
                data-ocid="select-customer"
              >
                <option value="">— Select customer —</option>
                {(customers ?? []).map((c) => (
                  <option key={c.customer_id} value={c.customer_id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-8 font-mono text-xs"
              disabled={!selectedCustomer || linkMutation.isPending}
              onClick={() =>
                selectedCustomer && linkMutation.mutate(selectedCustomer)
              }
              data-ocid="btn-link-customer"
            >
              {linkMutation.isPending ? "Linking…" : "Link"}
            </Button>
          </div>
        </div>

        {/* Telemetry */}
        <TelemetryCard deviceId={deviceId} />

        {/* Engine hours */}
        <EngineHoursCard deviceId={deviceId} />

        {/* Theft alerts */}
        <TheftAlertsCard deviceId={deviceId} />

        {/* Calibration link */}
        <div
          className="device-card p-4 flex items-center justify-between"
          data-ocid="calibration-link-card"
        >
          <div>
            <h2 className="font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-0.5">
              Fuel Calibration
            </h2>
            <p className="text-xs text-muted-foreground">
              {device.calibration_data.length > 0
                ? `${device.calibration_data.length} voltage-to-liter mapping points configured`
                : "No calibration data — voltage readings will not be converted"}
            </p>
          </div>
          <Link
            to="/calibration/$deviceId"
            params={{ deviceId: device.device_id }}
            data-ocid="btn-open-calibration"
          >
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 font-mono text-xs shrink-0"
            >
              <Gauge size={12} />
              {device.calibration_data.length > 0
                ? "Edit Calibration"
                : "Set Up Calibration"}
            </Button>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
