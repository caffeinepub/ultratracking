import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Cpu, Eye, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Layout } from "../components/Layout";
import { LoadingState } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { useBackend } from "../hooks/useBackend";
import type { Device } from "../types";
import { SubscriptionStatus } from "../types";

const TABLE_COLS = [
  { key: "imei", label: "IMEI" },
  { key: "vehicle", label: "Vehicle #" },
  { key: "model", label: "Model" },
  { key: "fuel", label: "Fuel Cap (L)" },
  { key: "calib", label: "Calibration" },
  { key: "status", label: "Status" },
  { key: "actions", label: "Actions" },
] as const;

function toDisplayStatus(
  s: SubscriptionStatus,
): "Active" | "Expired" | "Disabled" {
  if (s === SubscriptionStatus.Active) return "Active";
  if (s === SubscriptionStatus.Expired) return "Expired";
  return "Disabled";
}

function useAllDevices() {
  const { actor, isFetching } = useBackend();
  return useQuery<Device[]>({
    queryKey: ["devices"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllDevices();
    },
    enabled: !!actor && !isFetching,
  });
}

function useDeviceStatuses() {
  const { actor, isFetching } = useBackend();
  return useQuery({
    queryKey: ["deviceStatusAll"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDeviceStatusAll();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

interface AddForm {
  imei: string;
  vehicleNumber: string;
  model: string;
  fuelCapacity: string;
}

const BLANK_FORM: AddForm = {
  imei: "",
  vehicleNumber: "",
  model: "",
  fuelCapacity: "",
};

export default function DevicesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { actor } = useBackend();

  const { data: devices, isLoading } = useAllDevices();
  const { data: statuses } = useDeviceStatuses();

  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Device | null>(null);
  const [form, setForm] = useState<AddForm>(BLANK_FORM);

  const statusMap = new Map(
    (statuses ?? []).map((s) => [s.device_id, s.subscription_status]),
  );

  const createMutation = useMutation({
    mutationFn: async (f: AddForm) => {
      if (!actor) throw new Error("Not connected");
      return actor.createDevice(
        f.imei.trim(),
        f.vehicleNumber.trim(),
        f.model.trim(),
        Number.parseFloat(f.fuelCapacity),
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["devices"] });
      toast.success("Device registered successfully");
      setAddOpen(false);
      setForm(BLANK_FORM);
    },
    onError: () => toast.error("Failed to register device"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteDevice(deviceId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["devices"] });
      toast.success("Device deleted");
      setDeleteTarget(null);
    },
    onError: () => toast.error("Failed to delete device"),
  });

  const handleField =
    (field: keyof AddForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.imei.trim() || !form.vehicleNumber.trim() || !form.fuelCapacity) {
      toast.error("IMEI, Vehicle Number, and Fuel Capacity are required");
      return;
    }
    createMutation.mutate(form);
  };

  return (
    <Layout>
      <div className="space-y-5" data-ocid="page-devices">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-lg font-semibold tracking-tight">
              Device Registry
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {devices?.length ?? 0} device
              {(devices?.length ?? 0) !== 1 ? "s" : ""} registered
            </p>
          </div>
          <Button
            size="sm"
            className="gap-1.5 font-mono text-xs"
            onClick={() => setAddOpen(true)}
            data-ocid="btn-add-device"
          >
            <Plus size={13} />
            Add Device
          </Button>
        </div>

        {/* Device table */}
        <div className="device-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full data-table" data-ocid="devices-table">
              <thead>
                <tr className="border-b border-border">
                  {TABLE_COLS.map((col) => (
                    <th
                      key={col.key}
                      className="px-4 py-2.5 text-left text-[10px] font-medium uppercase tracking-widest text-muted-foreground whitespace-nowrap"
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6">
                      <LoadingState rows={5} columns={6} />
                    </td>
                  </tr>
                ) : devices && devices.length > 0 ? (
                  devices.map((device) => {
                    const subStatus =
                      statusMap.get(device.device_id) ??
                      SubscriptionStatus.Active;
                    return (
                      <tr
                        key={device.device_id}
                        className="border-b border-border/50 hover:bg-muted/20 transition-smooth"
                        data-ocid={`device-row-${device.device_id}`}
                      >
                        <td className="px-4 py-3 font-mono text-xs text-foreground whitespace-nowrap">
                          {device.imei}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                          {device.vehicle_number}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                          {device.device_model || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-right whitespace-nowrap">
                          {device.fuel_capacity_liters.toFixed(0)} L
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground font-mono whitespace-nowrap">
                          {device.calibration_data.length > 0
                            ? `${device.calibration_data.length} points`
                            : "—"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={toDisplayStatus(subStatus)} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 gap-1 text-xs text-muted-foreground hover:text-primary hover:bg-primary/10 font-mono"
                              onClick={() =>
                                void navigate({
                                  to: "/devices/$deviceId",
                                  params: { deviceId: device.device_id },
                                })
                              }
                              data-ocid={`btn-view-${device.device_id}`}
                            >
                              <Eye size={11} />
                              View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 gap-1 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 font-mono"
                              onClick={() => setDeleteTarget(device)}
                              data-ocid={`btn-delete-${device.device_id}`}
                            >
                              <Trash2 size={11} />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-16 text-center"
                      data-ocid="devices-empty-state"
                    >
                      <div className="flex flex-col items-center gap-3">
                        <div className="flex items-center justify-center w-12 h-12 rounded-sm bg-muted/40 border border-border">
                          <Cpu size={22} className="text-muted-foreground" />
                        </div>
                        <p className="text-sm font-medium">No devices yet</p>
                        <p className="text-xs text-muted-foreground max-w-xs">
                          Register your first tracking device to start
                          monitoring fleet telemetry.
                        </p>
                        <Button
                          size="sm"
                          className="mt-1 gap-1.5 font-mono text-xs"
                          onClick={() => setAddOpen(true)}
                          data-ocid="btn-add-device-empty"
                        >
                          <Plus size={13} />
                          Add Device
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Device Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent
          className="bg-card border-border max-w-md"
          data-ocid="modal-add-device"
        >
          <DialogHeader>
            <DialogTitle className="font-display text-base">
              Register New Device
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                IMEI *
              </Label>
              <Input
                value={form.imei}
                onChange={handleField("imei")}
                placeholder="123456789012345"
                className="font-mono text-sm bg-background border-input"
                data-ocid="input-imei"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                Vehicle Number *
              </Label>
              <Input
                value={form.vehicleNumber}
                onChange={handleField("vehicleNumber")}
                placeholder="TRK-001"
                className="font-mono text-sm bg-background border-input"
                data-ocid="input-vehicle-number"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                Device Model
              </Label>
              <Input
                value={form.model}
                onChange={handleField("model")}
                placeholder="Teltonika FMB920"
                className="font-mono text-sm bg-background border-input"
                data-ocid="input-model"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                Fuel Capacity (liters) *
              </Label>
              <Input
                type="number"
                min="1"
                step="0.1"
                value={form.fuelCapacity}
                onChange={handleField("fuelCapacity")}
                placeholder="80"
                className="font-mono text-sm bg-background border-input"
                data-ocid="input-fuel-capacity"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAddOpen(false);
                  setForm(BLANK_FORM);
                }}
                className="font-mono text-xs"
                data-ocid="btn-cancel-add"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createMutation.isPending}
                className="font-mono text-xs"
                data-ocid="btn-submit-add-device"
              >
                {createMutation.isPending ? "Registering…" : "Register Device"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent
          className="bg-card border-border max-w-sm"
          data-ocid="modal-delete-device"
        >
          <DialogHeader>
            <DialogTitle className="font-display text-base flex items-center gap-2">
              <AlertTriangle size={15} className="text-destructive" />
              Delete Device
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            Permanently delete{" "}
            <span className="font-mono text-foreground">
              {deleteTarget?.vehicle_number}
            </span>{" "}
            (IMEI: <span className="font-mono">{deleteTarget?.imei}</span>)? All
            associated telemetry data will be lost.
          </p>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(null)}
              className="font-mono text-xs"
              data-ocid="btn-cancel-delete"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget.device_id)
              }
              className="font-mono text-xs"
              data-ocid="btn-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete Device"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
