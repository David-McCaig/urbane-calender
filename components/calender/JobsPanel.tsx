"use client";

import { useState, useMemo } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  Search,
  CalendarIcon,
  CalendarMinus,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  PanelRightClose,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { DraggableWorkOrder } from "./draggable-work-order";
import { DatePicker } from "./date-picker";
import type { LightspeedWorkOrder, WorkOrderStatusMap } from "@/lib/lightspeed/types";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface JobsPanelProps {
  canEdit: boolean;
  workOrders: LightspeedWorkOrder[];
  workOrderStatusMap: WorkOrderStatusMap;
  loadingWorkOrders: boolean;
  currentDate: Date;
  onNavigateDate: (direction: "prev" | "next") => void;
  onDateSelect: (date: Date) => void;
  isDraggingScheduledJob: boolean;
  isCollapsed: boolean;
  onCollapse: () => void;
  onViewWorkOrder: (
    workOrder: LightspeedWorkOrder,
    statusName: string,
  ) => void;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Hardcoded category display order. Categories not in this list appear after,
// sorted alphabetically.
const CATEGORY_ORDER: string[] = [
  "Appointment",
  "Assessment",
  "TODAY'S REPAIRS",
  "Open",
  "Assemble For Sale",
  "Test Request",
  "WFA",
  "WFP",
  "Waiting",
  "Estimate",
  "BFF",
];

function sortCategories(categories: string[]): string[] {
  const known = CATEGORY_ORDER.filter((category) =>
    categories.includes(category)
  );
  const unknown = categories
    .filter((category) => !CATEGORY_ORDER.includes(category))
    .sort();
  return [...known, ...unknown];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function JobsPanel({
  canEdit,
  workOrders,
  workOrderStatusMap,
  loadingWorkOrders,
  currentDate,
  onNavigateDate,
  onDateSelect,
  isDraggingScheduledJob,
  isCollapsed,
  onCollapse,
  onViewWorkOrder,
}: JobsPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showInlineDatePicker, setShowInlineDatePicker] = useState(false);
  const [openCategories, setOpenCategories] = useState<string[]>([]);
  const { isOver, setNodeRef } = useDroppable({
    id: "unscheduled-jobs",
    disabled: !canEdit || !isDraggingScheduledJob,
  });

  // Derive categories from Lightspeed status names + any status IDs found in data
  const effectiveCategories = useMemo(() => {
    const fromMap = Object.values(workOrderStatusMap);
    const fromData = workOrders.map(
      (wo) => workOrderStatusMap[wo.workorderStatusID] || "Unknown"
    );
    return sortCategories([...new Set([...fromMap, ...fromData])]);
  }, [workOrderStatusMap, workOrders]);

  // Group work orders by status name
  const grouped = useMemo(() => {
    const map: Record<string, LightspeedWorkOrder[]> = {};
    for (const cat of effectiveCategories) {
      map[cat] = [];
    }
    // Ensure "Unknown" bucket exists even if no data yet
    if (!map["Unknown"]) map["Unknown"] = [];
    for (const wo of workOrders) {
      const statusName = workOrderStatusMap[wo.workorderStatusID] || "Unknown";
      if (!map[statusName]) map[statusName] = [];
      map[statusName].push(wo);
    }
    return map;
  }, [workOrders, workOrderStatusMap, effectiveCategories]);

  // Search filtering
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return { grouped, hasMatches: true };

    const q = searchQuery.toLowerCase();
    const result: Record<string, LightspeedWorkOrder[]> = {};
    let hasMatches = false;

    for (const cat of effectiveCategories) {
      const items = (grouped[cat] || []).filter((wo) => {
        const desc = (wo.hookIn || "").toLowerCase();
        const customerItem = (wo.Serialized?.description || "").toLowerCase();
        const woId = String(wo.workorderID).toLowerCase();
        const cust = wo.Customer
          ? `${wo.Customer.firstName} ${wo.Customer.lastName}`.toLowerCase()
          : `customer #${wo.customerID}`.toLowerCase();
        const status = (
          workOrderStatusMap[wo.workorderStatusID] || "Unknown"
        ).toLowerCase();
        return (
          desc.includes(q) ||
          customerItem.includes(q) ||
          woId.includes(q) ||
          cust.includes(q) ||
          status.includes(q)
        );
      });
      result[cat] = items;
      if (items.length > 0) hasMatches = true;
    }

    return { grouped: result, hasMatches };
  }, [searchQuery, grouped, effectiveCategories, workOrderStatusMap]);

  // Categories start closed. Searching auto-expands matching categories below.

  // When searching, auto-expand only categories with matches
  const displayOpenCategories = useMemo(() => {
    if (!searchQuery.trim()) return openCategories;
    return effectiveCategories.filter(
      (cat) => (filtered.grouped[cat] || []).length > 0
    );
  }, [searchQuery, openCategories, effectiveCategories, filtered]);

  const isLoading = loadingWorkOrders && workOrders.length === 0;

  if (isCollapsed) {
    return (
      <div
        ref={setNodeRef}
        data-testid="work-orders-panel"
        className="w-0 flex-shrink-0"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      data-testid="work-orders-panel"
      className="relative w-[25%] flex-shrink-0 bg-white border-l shadow-lg flex flex-col h-full pt-6"
    >
      {isOver && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#1b214f]/10 p-5 backdrop-blur-[1px]">
          <div className="w-full max-w-[240px] rounded-2xl bg-white/95 p-6 text-center shadow-xl shadow-[#1b214f]/10">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#1b214f]/10">
              <CalendarMinus className="h-6 w-6 text-[#1b214f]" />
            </div>
            <p className="text-base font-semibold text-slate-900">
              Drop to unschedule
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="px-4 pb-4 border-b space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Work Orders</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onCollapse}
            aria-label="Hide work orders"
            title="Hide work orders"
            className="h-8 w-8"
          >
            <PanelRightClose className="h-4 w-4" />
          </Button>
        </div>

        {/* Date navigation */}
        <div className="flex items-center space-x-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigateDate("prev")}
            className="h-8 w-8 p-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowInlineDatePicker(!showInlineDatePicker)}
            className="flex-1 justify-start text-left h-8 px-2 text-xs"
          >
            <CalendarIcon className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
            <span className="truncate">{formatDate(currentDate)}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigateDate("next")}
            className="h-8 w-8 p-0"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Inline date picker */}
        {showInlineDatePicker && (
          <div className="p-3 bg-white border rounded-lg shadow-sm">
            <DatePicker
              selectedDate={currentDate}
              onDateSelect={(date) => {
                onDateSelect(date);
                setShowInlineDatePicker(false);
              }}
            />
          </div>
        )}

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search work orders..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9 text-sm"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Loading skeleton (first load only — no cached data) */}
        {isLoading ? (
          <div className="p-4 space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="p-3 rounded-lg border border-l-4 border-l-gray-200"
              >
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24 mt-2" />
                <Skeleton className="h-3 w-20 mt-1.5" />
              </div>
            ))}
          </div>
        ) : workOrders.length === 0 ? (
          /* No work orders at all */
          <div className="p-8 text-center text-gray-500">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No work orders for this date</p>
            <p className="text-xs text-gray-400 mt-1">
              Try selecting a different date
            </p>
          </div>
        ) : searchQuery.trim() && !filtered.hasMatches ? (
          /* Search with no matches */
          <div className="p-8 text-center text-gray-500">
            <Search className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No jobs match &quot;{searchQuery}&quot;</p>
          </div>
        ) : (
          /* Accordion with grouped work orders */
          <Accordion
            type="multiple"
            value={displayOpenCategories}
            onValueChange={(vals) => {
              // Only persist manual toggles when not searching
              if (!searchQuery.trim()) setOpenCategories(vals);
            }}
            className="px-2"
          >
            {effectiveCategories.map((category) => {
              const jobs = filtered.grouped[category] || [];
              // Hide empty categories — always when searching, also when not searching
              if (jobs.length === 0) return null;

              return (
                <AccordionItem key={category} value={category}>
                  <AccordionTrigger className="px-2 text-sm font-semibold text-gray-700 hover:no-underline">
                    <span className="flex items-center gap-2">
                      {category}
                      <Badge
                        variant="secondary"
                        className="text-xs px-1.5 py-0 h-5"
                      >
                        {jobs.length}
                      </Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    {jobs.length === 0 ? (
                      <p className="text-xs text-gray-400 px-2 py-2 italic">
                        No work orders in this category
                      </p>
                    ) : (
                      <div className="space-y-1.5 px-1">
                        {jobs.map((wo) => (
                          <DraggableWorkOrder
                            disabled={!canEdit}
                            key={wo.workorderID}
                            workorder={wo}
                            statusMap={workOrderStatusMap}
                            onViewDetails={onViewWorkOrder}
                          />
                        ))}
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}

      </div>
    </div>
  );
}
