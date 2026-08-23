import { Bike, Clock3, Eye, Link2, UserRound, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDurationHours } from "@/lib/calendar/slots";
import { cn } from "@/lib/utils";

export interface JobCardData {
  hookIn: string;
  customerName: string;
  customerItem: string;
  status: string;
  workOrderId: string;
  duration?: number;
}

export function JobCardContent({
  job,
  compact = false,
  onViewDetails,
}: {
  job: JobCardData;
  compact?: boolean;
  onViewDetails?: () => void;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-slate-900">
          <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-700" aria-hidden="true" />
          <p
            className={cn(
              "min-w-0 truncate font-semibold",
              compact ? "text-xs" : "text-sm",
            )}
            title={job.customerName}
          >
            {job.customerName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Badge
            variant="secondary"
            className="h-5 max-w-[96px] truncate px-1.5 text-[10px] font-medium"
            title={job.status}
          >
            {job.status}
          </Badge>
          <div
            className="flex overflow-hidden rounded-md bg-[#1b214f]/10"
            onContextMenu={(event) => event.stopPropagation()}
          >
            {onViewDetails && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={cn(
                  "rounded-none p-0 text-[#1b214f] hover:bg-[#1b214f]/10 hover:text-[#1b214f]",
                  compact ? "h-6 w-6" : "h-7 w-7",
                )}
                aria-label="View work order details"
                title="View details"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  onViewDetails();
                }}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
            <Button
              asChild
              variant="ghost"
              size="sm"
              className={cn(
                "rounded-none p-0 text-[#1b214f] hover:bg-[#1b214f]/10 hover:text-[#1b214f]",
                onViewDetails && "border-l border-[#1b214f]/15",
                compact ? "h-6 w-6" : "h-7 w-7",
              )}
            >
              <a
                href={`https://us.merchantos.com/?name=workbench.views.beta_workorder&form_name=view&id=${encodeURIComponent(job.workOrderId)}&tab=details`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open work order in Lightspeed"
                title="Open in Lightspeed"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => event.stopPropagation()}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
      </div>

      <div className={cn("mt-1.5 space-y-1", compact && "mt-1 space-y-0.5")}>
        <div className="flex min-w-0 items-center gap-1.5 text-slate-700">
          <Bike className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate text-xs" title={job.customerItem}>
            {job.customerItem}
          </span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5 text-slate-700">
          <Wrench className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate text-xs" title={job.hookIn}>
            {job.hookIn}
          </span>
          {job.duration !== undefined && (
            <span className="ml-auto flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-700">
              <Clock3 className="h-3 w-3" aria-hidden="true" />
              {formatDurationHours(job.duration)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
