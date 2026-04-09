import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Link, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calculator,
  ChevronDown,
  ChevronUp,
  Flame,
  Plus,
  Save,
  Trash2,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { Layout } from "../components/Layout";
import { useBackend } from "../hooks/useBackend";
import type { Device } from "../types";

// Stable row IDs to avoid array-index keys
const MAX_ROWS = 50;
const ROW_IDS = Array.from({ length: MAX_ROWS }, (_, i) => `row-${i}`);

interface CalibrationRow {
  rowId: string;
  voltage: string;
  liters: string;
}

function makeRow(rowId: string): CalibrationRow {
  return { rowId, voltage: "", liters: "" };
}

function parseRows(data: Array<[number, number]>): CalibrationRow[] {
  return data.map((pt, i) => ({
    rowId: ROW_IDS[i] ?? `row-${i}`,
    voltage: String(pt[0]),
    liters: String(pt[1]),
  }));
}

function validateRows(rows: CalibrationRow[]): string | null {
  if (rows.length < 2) return "At least 2 calibration points required.";
  for (const row of rows) {
    const v = Number.parseFloat(row.voltage);
    const l = Number.parseFloat(row.liters);
    if (!row.voltage || Number.isNaN(v) || v <= 0)
      return `Voltage must be a positive number (got "${row.voltage}").`;
    if (!row.liters || Number.isNaN(l) || l <= 0)
      return `Liters must be a positive number (got "${row.liters}").`;
  }
  return null;
}

export default function CalibrationPage() {
  const params = useParams({ strict: false });
  const deviceId = (params as Record<string, string | undefined>).deviceId;

  const { actor, isFetching } = useBackend();

  const [device, setDevice] = useState<Device | null>(null);
  const [deviceLoading, setDeviceLoading] = useState(true);
  const [deviceError, setDeviceError] = useState<string | null>(null);

  const [rows, setRows] = useState<CalibrationRow[]>([]);
  const [nextRowIndex, setNextRowIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  const [testVoltage, setTestVoltage] = useState("");
  const [testResult, setTestResult] = useState<number | null | "empty">(null);
  const [calculating, setCalculating] = useState(false);

  const voltageInputId = useId();

  // Load device + calibration data
  useEffect(() => {
    if (!actor || isFetching) return;
    if (!deviceId) {
      setDeviceLoading(false);
      return;
    }
    let cancelled = false;
    setDeviceLoading(true);
    setDeviceError(null);
    actor
      .getDevice(deviceId)
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          setDeviceError("Device not found.");
          setDeviceLoading(false);
          return;
        }
        setDevice(result);
        const initialRows = parseRows(result.calibration_data);
        setRows(initialRows);
        setNextRowIndex(initialRows.length);
        setDeviceLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDeviceError("Failed to load device.");
        setDeviceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [actor, isFetching, deviceId]);

  const addRow = useCallback(() => {
    const rowId = ROW_IDS[nextRowIndex] ?? `row-extra-${nextRowIndex}`;
    setRows((prev) => [...prev, makeRow(rowId)]);
    setNextRowIndex((n) => n + 1);
  }, [nextRowIndex]);

  const deleteRow = useCallback((rowId: string) => {
    setRows((prev) => prev.filter((r) => r.rowId !== rowId));
  }, []);

  const updateRow = useCallback(
    (rowId: string, field: "voltage" | "liters", value: string) => {
      setRows((prev) =>
        prev.map((r) => (r.rowId === rowId ? { ...r, [field]: value } : r)),
      );
    },
    [],
  );

  const moveRow = useCallback((rowId: string, direction: "up" | "down") => {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.rowId === rowId);
      if (idx < 0) return prev;
      const next = direction === "up" ? idx - 1 : idx + 1;
      if (next < 0 || next >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return copy;
    });
  }, []);

  const handleSave = async () => {
    const err = validateRows(rows);
    if (err) {
      toast.error(err);
      return;
    }
    if (!actor || !deviceId) return;

    const points: Array<[number, number]> = rows
      .map(
        (r) =>
          [Number.parseFloat(r.voltage), Number.parseFloat(r.liters)] as [
            number,
            number,
          ],
      )
      .sort((a, b) => a[0] - b[0]);

    setSaving(true);
    try {
      const ok = await actor.updateCalibration(deviceId, points);
      if (ok) {
        toast.success("Calibration saved successfully.");
        // Refresh device state to reflect backend
        const updated = await actor.getDevice(deviceId);
        if (updated) {
          setDevice(updated);
          setRows(parseRows(updated.calibration_data));
          setNextRowIndex(updated.calibration_data.length);
        }
      } else {
        toast.error("Save failed — device not found.");
      }
    } catch {
      toast.error("An error occurred while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleCalculate = async () => {
    if (!actor || !deviceId) return;
    const v = Number.parseFloat(testVoltage);
    if (!testVoltage || Number.isNaN(v)) {
      toast.error("Enter a valid voltage value.");
      return;
    }
    setCalculating(true);
    setTestResult(null);
    try {
      const result = await actor.testInterpolation(deviceId, v);
      setTestResult(result ?? "empty");
    } catch {
      toast.error("Interpolation failed.");
      setTestResult("empty");
    } finally {
      setCalculating(false);
    }
  };

  // No deviceId selected — show picker prompt
  if (!deviceId) {
    return (
      <Layout>
        <div className="flex flex-col gap-6" data-ocid="page-calibration">
          <div className="flex items-center gap-3">
            <Link to="/devices">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-muted-foreground hover:text-foreground h-7 px-2"
              >
                <ArrowLeft size={13} />
                Devices
              </Button>
            </Link>
            <span className="text-muted-foreground text-xs">/</span>
            <span className="text-xs font-mono text-foreground">
              Fuel Calibration
            </span>
          </div>
          <Card className="bg-card border-border">
            <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
              <Flame size={32} className="text-accent opacity-60" />
              <p className="text-sm text-muted-foreground font-mono">
                No device selected. Navigate to a device and open its
                calibration editor.
              </p>
              <Link to="/devices">
                <Button size="sm" variant="outline" className="mt-1">
                  Browse Devices
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col gap-6" data-ocid="page-calibration">
        {/* Header breadcrumb */}
        <div className="flex items-center gap-3 flex-wrap">
          <Link to="/devices/$deviceId" params={{ deviceId }}>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-muted-foreground hover:text-foreground h-7 px-2"
              data-ocid="btn-back-device"
            >
              <ArrowLeft size={13} />
              Device
            </Button>
          </Link>
          <span className="text-muted-foreground text-xs">/</span>
          <span className="text-xs font-mono text-foreground">
            Fuel Calibration
          </span>

          {device && (
            <div className="ml-auto flex items-center gap-2">
              <span className="font-display text-xs text-muted-foreground truncate max-w-[120px] sm:max-w-xs">
                {device.vehicle_number}
              </span>
              <Badge
                variant="outline"
                className="font-mono text-[10px] text-accent border-accent/30 bg-accent/10"
              >
                {device.imei}
              </Badge>
            </div>
          )}
        </div>

        {deviceLoading && (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {deviceError && (
          <Card className="bg-card border-destructive/40">
            <CardContent className="py-8 text-center">
              <p className="text-sm text-destructive font-mono">
                {deviceError}
              </p>
            </CardContent>
          </Card>
        )}

        {!deviceLoading && !deviceError && device && (
          <>
            {/* Calibration Table */}
            <Card
              className="bg-card border-border"
              data-ocid="calibration-table-card"
            >
              <CardHeader className="pb-3 border-b border-border">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-sm font-display flex items-center gap-2">
                    <Zap size={14} className="text-accent" />
                    Voltage → Liter Mapping
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {rows.length} point{rows.length !== 1 ? "s" : ""}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1.5 text-xs border-primary/30 text-primary hover:bg-primary/10"
                      onClick={addRow}
                      disabled={saving}
                      data-ocid="btn-add-row"
                    >
                      <Plus size={12} />
                      Add Row
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {rows.length === 0 ? (
                  <div className="py-10 flex flex-col items-center gap-2 text-center px-4">
                    <Flame size={24} className="text-accent/50" />
                    <p className="text-xs font-mono text-muted-foreground">
                      No calibration points yet. Add at least 2 points.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1 h-7 gap-1.5 text-xs border-primary/30 text-primary hover:bg-primary/10"
                      onClick={addRow}
                      data-ocid="btn-add-first-row"
                    >
                      <Plus size={12} />
                      Add First Point
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="text-left px-4 py-2.5 text-muted-foreground font-medium w-8">
                            #
                          </th>
                          <th className="text-left px-3 py-2.5 text-muted-foreground font-medium">
                            Voltage (V)
                          </th>
                          <th className="text-left px-3 py-2.5 text-muted-foreground font-medium">
                            Liters (L)
                          </th>
                          <th className="text-right px-4 py-2.5 text-muted-foreground font-medium">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, idx) => (
                          <tr
                            key={row.rowId}
                            className="border-b border-border/50 hover:bg-muted/20 transition-colors"
                            data-ocid={`calibration-row-${idx}`}
                          >
                            <td className="px-4 py-2 text-muted-foreground/60 text-[10px] select-none">
                              {idx + 1}
                            </td>
                            <td className="px-3 py-1.5">
                              <Input
                                type="number"
                                step="0.001"
                                min="0"
                                placeholder="0.000"
                                value={row.voltage}
                                onChange={(e) =>
                                  updateRow(
                                    row.rowId,
                                    "voltage",
                                    e.target.value,
                                  )
                                }
                                className={cn(
                                  "h-7 w-28 font-mono text-xs bg-background border-border focus:border-accent/60 focus:ring-accent/20",
                                  "text-accent placeholder:text-muted-foreground/40",
                                )}
                                data-ocid={`input-voltage-${idx}`}
                              />
                            </td>
                            <td className="px-3 py-1.5">
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                value={row.liters}
                                onChange={(e) =>
                                  updateRow(row.rowId, "liters", e.target.value)
                                }
                                className={cn(
                                  "h-7 w-28 font-mono text-xs bg-background border-border focus:border-primary/60 focus:ring-primary/20",
                                  "text-primary placeholder:text-muted-foreground/40",
                                )}
                                data-ocid={`input-liters-${idx}`}
                              />
                            </td>
                            <td className="px-4 py-1.5">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveRow(row.rowId, "up")}
                                  disabled={idx === 0}
                                  className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-20 transition-colors"
                                  aria-label="Move row up"
                                >
                                  <ChevronUp size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveRow(row.rowId, "down")}
                                  disabled={idx === rows.length - 1}
                                  className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-20 transition-colors"
                                  aria-label="Move row down"
                                >
                                  <ChevronDown size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteRow(row.rowId)}
                                  className="p-1 rounded text-muted-foreground hover:text-destructive transition-colors"
                                  aria-label="Delete row"
                                  data-ocid={`btn-delete-row-${idx}`}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-[10px] font-mono text-muted-foreground">
                    Points are sorted ascending by voltage on save.
                  </p>
                  <Button
                    size="sm"
                    className="h-7 gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={handleSave}
                    disabled={saving || rows.length < 2}
                    data-ocid="btn-save-calibration"
                  >
                    <Save size={12} />
                    {saving ? "Saving…" : "Save Calibration"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Test Interpolation */}
            <Card
              className="bg-card border-border"
              data-ocid="interpolation-test-card"
            >
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-display flex items-center gap-2">
                  <Calculator size={14} className="text-primary" />
                  Test Calibration
                </CardTitle>
              </CardHeader>

              <CardContent className="pt-4 pb-5 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-end gap-3">
                  <div className="flex flex-col gap-1.5 flex-1 min-w-0 max-w-xs">
                    <Label
                      htmlFor={voltageInputId}
                      className="text-xs font-mono text-muted-foreground"
                    >
                      Enter raw voltage (V)
                    </Label>
                    <Input
                      id={voltageInputId}
                      type="number"
                      step="0.001"
                      min="0"
                      placeholder="e.g. 2.500"
                      value={testVoltage}
                      onChange={(e) => {
                        setTestVoltage(e.target.value);
                        setTestResult(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleCalculate();
                      }}
                      className="h-8 font-mono text-xs bg-background border-border focus:border-primary/60 text-accent placeholder:text-muted-foreground/40"
                      data-ocid="input-test-voltage"
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 text-xs border-primary/40 text-primary hover:bg-primary/10 shrink-0"
                    onClick={handleCalculate}
                    disabled={calculating || !testVoltage}
                    data-ocid="btn-calculate"
                  >
                    <Calculator size={12} />
                    {calculating ? "Calculating…" : "Calculate"}
                  </Button>
                </div>

                {/* Result box */}
                {testResult !== null && (
                  <div
                    className={cn(
                      "rounded-sm border px-4 py-3 font-mono text-sm",
                      testResult === "empty"
                        ? "border-border bg-muted/30 text-muted-foreground"
                        : "border-primary/30 bg-primary/10 text-primary",
                    )}
                    data-ocid="interpolation-result"
                  >
                    {testResult === "empty" ? (
                      <span>No calibration data available.</span>
                    ) : (
                      <span>
                        Interpolated value:{" "}
                        <strong className="text-accent">
                          {(testResult as number).toFixed(2)} liters
                        </strong>
                      </span>
                    )}
                  </div>
                )}

                {calculating && (
                  <div className="rounded-sm border border-border bg-muted/20 px-4 py-3">
                    <Skeleton className="h-4 w-48" />
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
}
