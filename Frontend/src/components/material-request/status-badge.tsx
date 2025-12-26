import { Badge } from "@/components/ui/badge";
import type { MaterialRequestStatus } from "@/types/material-request";
import { MATERIAL_REQUEST_STATUS_LABELS } from "@/types/material-request";
import { cn } from "@/lib/utils";

const statusStyles: Record<MaterialRequestStatus, string> = {
  pending: "bg-amber-500/15 text-amber-500 border-amber-500/50",
  approved: "bg-emerald-500/15 text-emerald-500 border-emerald-500/50",
  rejected: "bg-rose-500/15 text-rose-500 border-rose-500/50",
  fulfilled: "bg-slate-500/15 text-slate-300 border-slate-500/40",
};

export function StatusBadge({ status }: { status: MaterialRequestStatus }) {
  return (
    <Badge variant="outline" className={cn("capitalize", statusStyles[status])}>
      {MATERIAL_REQUEST_STATUS_LABELS[status]}
    </Badge>
  );
}
