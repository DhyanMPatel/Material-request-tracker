import { useMemo, useState } from "react";
import { Download, Filter, ListPlus, Sparkles, RefreshCw } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  MATERIAL_REQUEST_PRIORITIES,
  MATERIAL_REQUEST_PRIORITY_LABELS,
  MATERIAL_REQUEST_STATUSES,
  MATERIAL_REQUEST_STATUS_LABELS,
  MATERIAL_REQUEST_STATUS_TRANSITIONS,
  type MaterialRequest,
  type MaterialRequestPriority,
  type MaterialRequestStatus,
} from "@/types/material-request";
import { StatusBadge } from "@/components/material-request/status-badge";
import {
  useMaterialRequests,
  useUpdateMaterialRequestStatus,
  useUpsertMaterialRequest,
} from "@/hooks/use-material-requests";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Papa from "papaparse";
import { suggestMaterialNotes } from "@/lib/ai";
import { cn } from "@/lib/utils";

const formSchema = z.object({
  material_name: z.string().min(2),
  quantity: z.coerce.number().min(1),
  unit: z.string().min(1),
  priority: z.enum(MATERIAL_REQUEST_PRIORITIES),
  notes: z
    .string()
    .max(400)
    .optional()
    .transform((val) => (val?.trim() === "" ? undefined : val)),
});

type FormValues = z.infer<typeof formSchema>;

const defaultUnits = ["pcs", "kg", "m", "m3", "liters"];

export function MaterialRequestsPage() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const { toast } = useToast();
  const { data, isLoading, refetch } = useMaterialRequests(statusFilter);
  const upsertMutation = useUpsertMaterialRequest();
  const statusMutation = useUpdateMaterialRequestStatus();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver<FormValues>(formSchema),
    defaultValues: {
      material_name: "",
      quantity: 1,
      unit: "pcs",
      priority: "medium",
      notes: "",
    },
  });

  const activePriority = watch("priority");

  const onSubmit = handleSubmit(async (values) => {
    try {
      const payload = {
        material_name: values.material_name,
        quantity: values.quantity,
        unit: values.unit,
        priority: values.priority,
        notes: values.notes ?? null,
        status: "pending" as MaterialRequestStatus,
      };
      await upsertMutation.mutateAsync(payload);
      toast({ title: "Request submitted" });
      reset();
      setDialogOpen(false);
    } catch (error) {
      toast({
        title: "Failed to submit",
        description:
          error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    }
  });

  const filteredData = useMemo(() => data ?? [], [data]);

  const handleExport = () => {
    if (!filteredData.length) {
      toast({
        title: "No rows to export",
        description: "Adjust filters to export data.",
      });
      return;
    }
    const csv = Papa.unparse(
      filteredData.map((request) => ({
        Material: request.material_name,
        Quantity: request.quantity,
        Unit: request.unit,
        Status: request.status,
        Priority: request.priority,
        Requested_By: request.requested_by,
        Requested_At: request.requested_at,
        Notes: request.notes ?? "",
      }))
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "material-requests.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSuggestNotes = async () => {
    const current = getValues();
    try {
      setAiLoading(true);
      const suggestion = await suggestMaterialNotes({
        materialName: current.material_name,
        quantity: current.quantity,
        unit: current.unit,
        priority: current.priority,
        notes: current.notes,
      });
      setValue("notes", suggestion);
      toast({
        title: "AI suggestion ready",
        description: "Review and tweak if needed.",
      });
    } catch (error) {
      toast({
        title: "AI unavailable",
        description:
          error instanceof Error ? error.message : "Try manual notes instead.",
        variant: "destructive",
      });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Material Requests</h1>
          <p className="text-sm text-muted-foreground">
            Track procurement needs per project, manage approvals, and keep
            crews unblocked.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <ListPlus className="mr-2 h-4 w-4" /> New Request
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create material request</DialogTitle>
              </DialogHeader>
              <form className="space-y-4" onSubmit={onSubmit}>
                <div className="space-y-2">
                  <label
                    className="text-sm font-medium"
                    htmlFor="material_name"
                  >
                    Material name
                  </label>
                  <Input
                    id="material_name"
                    placeholder="Rebar T16 galvanized"
                    {...register("material_name")}
                  />
                  {errors.material_name ? (
                    <p className="text-xs text-destructive">
                      {errors.material_name.message}
                    </p>
                  ) : null}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium" htmlFor="quantity">
                      Quantity
                    </label>
                    <Input
                      id="quantity"
                      type="number"
                      min={1}
                      step={1}
                      {...register("quantity")}
                    />
                    {errors.quantity ? (
                      <p className="text-xs text-destructive">
                        {errors.quantity.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium" htmlFor="unit">
                      Unit
                    </label>
                    <Input
                      list="unit-options"
                      id="unit"
                      {...register("unit")}
                    />
                    <datalist id="unit-options">
                      {defaultUnits.map((unit) => (
                        <option key={unit} value={unit} />
                      ))}
                    </datalist>
                    {errors.unit ? (
                      <p className="text-xs text-destructive">
                        {errors.unit.message}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Priority</label>
                  <div className="flex flex-wrap gap-2">
                    {MATERIAL_REQUEST_PRIORITIES.map((priority) => (
                      <Button
                        key={priority}
                        type="button"
                        variant={
                          priority === activePriority ? "default" : "outline"
                        }
                        onClick={() =>
                          setValue(
                            "priority",
                            priority as MaterialRequestPriority
                          )
                        }
                      >
                        {MATERIAL_REQUEST_PRIORITY_LABELS[priority]}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="notes">
                    Notes / justification
                  </label>
                  <Textarea
                    id="notes"
                    rows={4}
                    placeholder="Required for slab pour sequence…"
                    {...register("notes")}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    {errors.notes ? (
                      <span className="text-destructive">
                        {errors.notes.message}
                      </span>
                    ) : (
                      <span>Optional</span>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={aiLoading}
                      onClick={() => handleSuggestNotes()}
                    >
                      <Sparkles className="mr-1 h-4 w-4" />
                      {aiLoading ? "Thinking…" : "Suggest via AI"}
                    </Button>
                  </div>
                </div>
                <Button
                  className="w-full"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Submitting…" : "Submit request"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Requests</CardTitle>
            <CardDescription>
              {filteredData.length} tracked items
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <div className="flex flex-wrap gap-2">
              {(["all", ...MATERIAL_REQUEST_STATUSES] as StatusFilter[]).map(
                (status) => (
                  <Badge
                    key={status}
                    variant={statusFilter === status ? "default" : "outline"}
                    className={cn(
                      "cursor-pointer capitalize",
                      status === "all" &&
                        "bg-secondary text-secondary-foreground"
                    )}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status === "all"
                      ? "All"
                      : MATERIAL_REQUEST_STATUS_LABELS[
                          status as MaterialRequestStatus
                        ]}
                  </Badge>
                )
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? <TableSkeleton /> : <RequestTable data={filteredData} />}
        </CardContent>
      </Card>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, idx) => (
        <Skeleton key={idx} className="h-14 w-full" />
      ))}
    </div>
  );
}

function RequestTable({ data }: { data: MaterialRequest[] }) {
  if (!data.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
        <p className="text-sm">
          No requests found. Try creating a new one or clear filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Material</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Requested by</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((request) => (
            <MaterialRequestRow key={request.id} request={request} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function MaterialRequestRow({ request }: { request: MaterialRequest }) {
  const statusMutation = useUpdateMaterialRequestStatus();
  const [confirmStatus, setConfirmStatus] =
    useState<MaterialRequestStatus | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const nextStatuses = MATERIAL_REQUEST_STATUS_TRANSITIONS[request.status];
  const { toast } = useToast();

  const handleStatusChange = async () => {
    if (!confirmStatus) return;
    try {
      await statusMutation.mutateAsync({
        id: request.id,
        status: confirmStatus,
      });
      toast({ title: "Status updated" });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Try again later",
        variant: "destructive",
      });
    } finally {
      setConfirmStatus(null);
      setDialogOpen(false);
    }
  };

  return (
    <TableRow>
      <TableCell className="font-medium">{request.material_name}</TableCell>
      <TableCell>
        {request.quantity} {request.unit}
      </TableCell>
      <TableCell>
        <StatusBadge status={request.status} />
      </TableCell>
      <TableCell>
        <Badge variant="secondary" className="capitalize">
          {request.priority}
        </Badge>
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {request.requested_by.slice(0, 6)}…
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {format(new Date(request.requested_at), "MMM d, HH:mm")}
      </TableCell>
      <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
        {request.notes ?? "—"}
      </TableCell>
      <TableCell className="text-right">
        {nextStatuses.length ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDialogOpen(true)}
          >
            Update status
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Complete</span>
        )}
        <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Update status</AlertDialogTitle>
              <AlertDialogDescription>
                Choose the next state for{" "}
                <strong>{request.material_name}</strong>.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex flex-col gap-2">
              {nextStatuses.map((status) => (
                <Button
                  key={status}
                  variant={confirmStatus === status ? "default" : "outline"}
                  onClick={() => setConfirmStatus(status)}
                >
                  {MATERIAL_REQUEST_STATUS_LABELS[status]}
                </Button>
              ))}
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={!confirmStatus}
                onClick={handleStatusChange}
              >
                Confirm update
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}
