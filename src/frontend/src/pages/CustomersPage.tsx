import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Eye, Plus, Trash2, UserSquare2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Layout } from "../components/Layout";
import { LoadingState } from "../components/LoadingState";
import { StatusBadge } from "../components/StatusBadge";
import { useBackend } from "../hooks/useBackend";
import type { Customer } from "../types";
import { SubscriptionStatus } from "../types";

function getSubscriptionStatus(customer: Customer): SubscriptionStatus {
  if (customer.auto_disable) return SubscriptionStatus.Disabled;
  const expiryMs = Number(customer.subscription_expiry) / 1_000_000;
  if (Date.now() > expiryMs) return SubscriptionStatus.Expired;
  return SubscriptionStatus.Active;
}

function formatExpiry(expiry: bigint): string {
  const ms = Number(expiry) / 1_000_000;
  if (ms === 0) return "—";
  return new Date(ms).toLocaleDateString();
}

const STATUS_MAP: Record<
  SubscriptionStatus,
  "Active" | "Expired" | "Disabled"
> = {
  [SubscriptionStatus.Active]: "Active",
  [SubscriptionStatus.Expired]: "Expired",
  [SubscriptionStatus.Disabled]: "Disabled",
};

interface AddCustomerModalProps {
  open: boolean;
  onClose: () => void;
}

function AddCustomerModal({ open, onClose }: AddCustomerModalProps) {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [expiry, setExpiry] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      const expiryNs = expiry
        ? BigInt(new Date(expiry).getTime()) * 1_000_000n
        : 0n;
      return actor.createCustomer(name.trim(), contact.trim(), expiryNs);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Customer created");
      setName("");
      setContact("");
      setExpiry("");
      onClose();
    },
    onError: () => toast.error("Failed to create customer"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-sm">
            Add New Customer
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cust-name" className="text-xs font-mono">
              Name
            </Label>
            <Input
              id="cust-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Logistics"
              className="font-mono text-xs bg-background border-input"
              required
              data-ocid="input-customer-name"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cust-contact" className="text-xs font-mono">
              Contact
            </Label>
            <Input
              id="cust-contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="contact@acme.com"
              className="font-mono text-xs bg-background border-input"
              data-ocid="input-customer-contact"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cust-expiry" className="text-xs font-mono">
              Subscription Expiry
            </Label>
            <Input
              id="cust-expiry"
              type="date"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="font-mono text-xs bg-background border-input"
              data-ocid="input-customer-expiry"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending || !name.trim()}
              className="text-xs"
              data-ocid="btn-submit-customer"
            >
              {mutation.isPending ? "Creating…" : "Create Customer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function CustomersPage() {
  const { actor, isFetching } = useBackend();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [addOpen, setAddOpen] = useState(false);

  const { data: customers, isLoading } = useQuery<Customer[]>({
    queryKey: ["customers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllCustomers();
    },
    enabled: !!actor && !isFetching,
  });

  const deleteMutation = useMutation({
    mutationFn: async (customerId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteCustomer(customerId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Customer deleted");
    },
    onError: () => toast.error("Failed to delete customer"),
  });

  const isEmpty = !isLoading && (!customers || customers.length === 0);

  return (
    <Layout>
      <div className="space-y-4" data-ocid="page-customers">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserSquare2 size={18} className="text-primary" />
            <h1 className="font-display text-sm font-semibold tracking-tight">
              Customers
            </h1>
            {customers && (
              <Badge
                variant="secondary"
                className="font-mono text-[10px] px-1.5 py-0"
              >
                {customers.length}
              </Badge>
            )}
          </div>
          <Button
            size="sm"
            className="gap-1.5 text-xs h-7"
            onClick={() => setAddOpen(true)}
            data-ocid="btn-add-customer"
          >
            <Plus size={12} />
            Add Customer
          </Button>
        </div>

        {/* Table */}
        <div className="device-card overflow-hidden">
          {isLoading ? (
            <div className="p-4">
              <LoadingState rows={6} columns={7} />
            </div>
          ) : isEmpty ? (
            <div
              className="flex flex-col items-center justify-center py-16 gap-3"
              data-ocid="customers-empty-state"
            >
              <UserSquare2 size={32} className="text-muted-foreground/40" />
              <p className="text-sm font-mono text-muted-foreground">
                No customers yet
              </p>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-xs"
                onClick={() => setAddOpen(true)}
              >
                <Plus size={12} />
                Add first customer
              </Button>
            </div>
          ) : (
            <Table className="data-table">
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider w-32">
                    Customer ID
                  </TableHead>
                  <TableHead className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                    Name
                  </TableHead>
                  <TableHead className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                    Contact
                  </TableHead>
                  <TableHead className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                    Expiry
                  </TableHead>
                  <TableHead className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider text-right">
                    Devices
                  </TableHead>
                  <TableHead className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                    Status
                  </TableHead>
                  <TableHead className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers?.map((c) => {
                  const status = getSubscriptionStatus(c);
                  return (
                    <TableRow
                      key={c.customer_id}
                      className="border-border/50 hover:bg-muted/20 transition-colors"
                      data-ocid="customer-row"
                    >
                      <TableCell className="font-mono text-[11px] text-muted-foreground truncate max-w-[8rem]">
                        {c.customer_id.slice(0, 8)}…
                      </TableCell>
                      <TableCell className="font-mono text-xs font-medium">
                        {c.name}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {c.contact || "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {formatExpiry(c.subscription_expiry)}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-right">
                        {c.device_ids.length}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={STATUS_MAP[status]} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:text-primary"
                            onClick={() =>
                              navigate({
                                to: "/customers/$customerId",
                                params: { customerId: c.customer_id },
                              })
                            }
                            aria-label="View customer"
                            data-ocid="btn-view-customer"
                          >
                            <Eye size={12} />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                aria-label="Delete customer"
                                data-ocid="btn-delete-customer"
                              >
                                <Trash2 size={12} />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="bg-card border-border">
                              <AlertDialogHeader>
                                <AlertDialogTitle className="font-display text-sm">
                                  Delete Customer
                                </AlertDialogTitle>
                                <AlertDialogDescription className="font-mono text-xs text-muted-foreground">
                                  Delete{" "}
                                  <span className="text-foreground font-medium">
                                    {c.name}
                                  </span>
                                  ? This cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="text-xs font-mono">
                                  Cancel
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  className="text-xs font-mono bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  onClick={() =>
                                    deleteMutation.mutate(c.customer_id)
                                  }
                                  data-ocid="btn-confirm-delete"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      <AddCustomerModal open={addOpen} onClose={() => setAddOpen(false)} />
    </Layout>
  );
}
