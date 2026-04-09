import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Cpu,
  Info,
  Link2,
  Link2Off,
  Save,
  UserSquare2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Layout } from "../components/Layout";
import { LoadingState } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { useBackend } from "../hooks/useBackend";
import type { Customer, Device } from "../types";
import { SubscriptionStatus } from "../types";

function getSubscriptionStatus(customer: Customer): SubscriptionStatus {
  if (customer.auto_disable) return SubscriptionStatus.Disabled;
  const expiryMs = Number(customer.subscription_expiry) / 1_000_000;
  if (Date.now() > expiryMs) return SubscriptionStatus.Expired;
  return SubscriptionStatus.Active;
}

const STATUS_MAP: Record<
  SubscriptionStatus,
  "Active" | "Expired" | "Disabled"
> = {
  [SubscriptionStatus.Active]: "Active",
  [SubscriptionStatus.Expired]: "Expired",
  [SubscriptionStatus.Disabled]: "Disabled",
};

function toDateInputValue(ns: bigint): string {
  const ms = Number(ns) / 1_000_000;
  if (ms === 0) return "";
  return new Date(ms).toISOString().split("T")[0] ?? "";
}

export default function CustomerDetailPage() {
  const { customerId } = useParams({ from: "/customers/$customerId" });
  const navigate = useNavigate();
  const { actor, isFetching } = useBackend();
  const queryClient = useQueryClient();

  // Customer query
  const { data: customer, isLoading: customerLoading } =
    useQuery<Customer | null>({
      queryKey: ["customer", customerId],
      queryFn: async () => {
        if (!actor) return null;
        return actor.getCustomer(customerId);
      },
      enabled: !!actor && !isFetching,
    });

  // All devices query (for link dropdown)
  const { data: allDevices } = useQuery<Device[]>({
    queryKey: ["devices"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllDevices();
    },
    enabled: !!actor && !isFetching,
  });

  // Edit form state
  const [expiryDate, setExpiryDate] = useState("");
  const [autoDisable, setAutoDisable] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  useEffect(() => {
    if (customer) {
      setExpiryDate(toDateInputValue(customer.subscription_expiry));
      setAutoDisable(customer.auto_disable);
    }
  }, [customer]);

  // Linked device objects
  const linkedDeviceIds = new Set(customer?.device_ids ?? []);
  const linkedDevices = (allDevices ?? []).filter((d) =>
    linkedDeviceIds.has(d.device_id),
  );
  const unlinkedDevices = (allDevices ?? []).filter(
    (d) => !linkedDeviceIds.has(d.device_id),
  );

  // Update subscription mutation
  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !customer) throw new Error("Not connected");
      const expiryNs = expiryDate
        ? BigInt(new Date(expiryDate).getTime()) * 1_000_000n
        : customer.subscription_expiry;
      return actor.updateSubscription(customerId, expiryNs, autoDisable);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer", customerId] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Subscription updated");
    },
    onError: () => toast.error("Failed to update subscription"),
  });

  // Unlink device mutation
  const unlinkMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.removeDeviceFromCustomer(customerId, deviceId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer", customerId] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Device unlinked");
    },
    onError: () => toast.error("Failed to unlink device"),
  });

  // Link device mutation
  const linkMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.addDeviceToCustomer(customerId, deviceId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer", customerId] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setSelectedDeviceId("");
      toast.success("Device linked");
    },
    onError: () => toast.error("Failed to link device"),
  });

  if (customerLoading) {
    return (
      <Layout>
        <div className="p-4">
          <LoadingState rows={4} columns={3} />
        </div>
      </Layout>
    );
  }

  if (!customer) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <UserSquare2 size={32} className="text-muted-foreground/40" />
          <p className="font-mono text-sm text-muted-foreground">
            Customer not found
          </p>
          <Button
            variant="outline"
            size="sm"
            className="text-xs gap-1.5"
            onClick={() => navigate({ to: "/customers" })}
          >
            <ArrowLeft size={12} />
            Back to Customers
          </Button>
        </div>
      </Layout>
    );
  }

  const status = getSubscriptionStatus(customer);
  const badgeStatus = STATUS_MAP[status];

  return (
    <Layout>
      <div className="space-y-5 max-w-3xl" data-ocid="page-customer-detail">
        {/* Header row */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={() => navigate({ to: "/customers" })}
              aria-label="Back to customers"
              data-ocid="btn-back-customers"
            >
              <ArrowLeft size={14} />
            </Button>
            <UserSquare2 size={16} className="text-primary" />
            <h1 className="font-display text-sm font-semibold tracking-tight">
              {customer.name}
            </h1>
          </div>
          <StatusBadge status={badgeStatus} />
        </div>

        {/* Info card */}
        <div className="device-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-0.5">
            <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
              Customer ID
            </p>
            <p
              className="font-mono text-xs text-foreground break-all"
              title={customer.customer_id}
            >
              {customer.customer_id}
            </p>
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
              Contact
            </p>
            <p className="font-mono text-xs">{customer.contact || "—"}</p>
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-1">
              <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                Principal ID
              </p>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info
                      size={10}
                      className="text-muted-foreground cursor-help"
                    />
                  </TooltipTrigger>
                  <TooltipContent className="text-xs font-mono max-w-xs">
                    Internet Identity principal linked to this customer. The
                    customer can link their own principal via the app.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <p
              className="font-mono text-xs text-muted-foreground break-all"
              title={customer.principal_id ?? ""}
            >
              {customer.principal_id
                ? `${customer.principal_id.slice(0, 12)}…`
                : "Not linked"}
            </p>
          </div>
        </div>

        {/* Edit subscription */}
        <div className="device-card p-4 space-y-4">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Subscription Settings
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="sub-expiry" className="text-xs font-mono">
                Expiry Date
              </Label>
              <Input
                id="sub-expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="font-mono text-xs bg-background border-input"
                data-ocid="input-sub-expiry"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-mono">Auto-Disable</Label>
              <div className="flex items-center gap-2 h-9">
                <Switch
                  checked={autoDisable}
                  onCheckedChange={setAutoDisable}
                  aria-label="Auto-disable subscription"
                  data-ocid="toggle-auto-disable"
                />
                <span className="text-xs font-mono text-muted-foreground">
                  {autoDisable ? "Enabled" : "Disabled"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              className="gap-1.5 text-xs h-7"
              onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending}
              data-ocid="btn-save-subscription"
            >
              <Save size={11} />
              {updateMutation.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </div>

        {/* Linked devices */}
        <div className="device-card p-4 space-y-4">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Linked Devices
            <Badge
              variant="secondary"
              className="ml-2 font-mono text-[10px] px-1.5 py-0"
            >
              {linkedDevices.length}
            </Badge>
          </h2>

          {linkedDevices.length === 0 ? (
            <div className="py-6 flex flex-col items-center gap-2">
              <Cpu size={24} className="text-muted-foreground/40" />
              <p className="text-xs font-mono text-muted-foreground">
                No devices linked
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {linkedDevices.map((device) => (
                <div
                  key={device.device_id}
                  className="flex items-center justify-between px-3 py-2 rounded-sm bg-muted/20 border border-border/50"
                  data-ocid="linked-device-row"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Cpu size={13} className="text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-medium truncate">
                        {device.vehicle_number}
                      </p>
                      <p className="font-mono text-[10px] text-muted-foreground truncate">
                        IMEI: {device.imei}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1 text-[11px] font-mono h-6 px-2 text-muted-foreground hover:text-destructive shrink-0 ml-2"
                    onClick={() => unlinkMutation.mutate(device.device_id)}
                    disabled={unlinkMutation.isPending}
                    aria-label={`Unlink ${device.vehicle_number}`}
                    data-ocid="btn-unlink-device"
                  >
                    <Link2Off size={11} />
                    Unlink
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Add device row */}
          {unlinkedDevices.length > 0 && (
            <div className="flex items-center gap-2 pt-2 border-t border-border/50">
              <Select
                value={selectedDeviceId}
                onValueChange={setSelectedDeviceId}
              >
                <SelectTrigger
                  className="h-7 text-xs font-mono bg-background border-input flex-1"
                  data-ocid="select-device-to-link"
                >
                  <SelectValue placeholder="Select device to link…" />
                </SelectTrigger>
                <SelectContent className="font-mono text-xs bg-popover border-border">
                  {unlinkedDevices.map((d) => (
                    <SelectItem
                      key={d.device_id}
                      value={d.device_id}
                      className="text-xs"
                    >
                      {d.vehicle_number} — {d.imei}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                variant="outline"
                className="gap-1 text-xs h-7 shrink-0"
                disabled={!selectedDeviceId || linkMutation.isPending}
                onClick={() => {
                  if (selectedDeviceId) linkMutation.mutate(selectedDeviceId);
                }}
                data-ocid="btn-link-device"
              >
                <Link2 size={11} />
                {linkMutation.isPending ? "Linking…" : "Link"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
