"use client";

import type React from "react";
import { Calendar as CalendarIcon, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import DropZone from "./drop-zone";
import { ScheduledJobBlock } from "./scheduled-job-block";
import { DatePicker } from "./date-picker";
import { CalendarGridSkeleton } from "./calendar-grid-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatLocalDate,
  type PendingWorkOrderPlacement,
} from "@/components/calender/use-calendar-data";
import type { Mechanic, ScheduledJob } from "@/lib/database/calendar";
import type { LightspeedWorkOrder, WorkOrderStatusMap } from "@/lib/lightspeed/types";
import type { WorkOrderDetailsSelection } from "@/components/calender/work-order-details-dialog";
import { cn } from "@/lib/utils";
import {
  formatSlotLabel,
  getVisibleSlots,
  MINUTES_PER_SLOT,
  SLOTS_PER_HOUR,
  type CalendarHours,
} from "@/lib/calendar/slots";
import { getMechanicColor } from "@/lib/calendar/mechanic-colors";

interface CalendarGridProps {
  canEdit: boolean;
  calendarHours: CalendarHours;
  mechanics: Mechanic[];
  workingMechanicIds: Set<string>;
  scheduledJobs: ScheduledJob[];
  scheduledWorkOrders: Record<string, LightspeedWorkOrder>;
  workOrderStatusMap: WorkOrderStatusMap;
  currentDate: Date;
  loadingGrid: boolean;
  pendingWorkOrders: PendingWorkOrderPlacement[];
  showDatePicker: boolean;
  mechanicDayFilter: React.ReactNode;
  headerScrollRef: React.RefObject<HTMLDivElement | null>;
  contentScrollRef: React.RefObject<HTMLDivElement | null>;
  onNavigateDate: (direction: "prev" | "next") => void;
  onToggleDatePicker: () => void;
  onDateSelect: (date: Date) => void;
  onRemoveScheduledJob: (id: string) => void;
  onResizeScheduledJob: (id: string, duration: number) => Promise<boolean>;
  onViewWorkOrder: (selection: WorkOrderDetailsSelection) => void;
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function CalendarGrid({
  canEdit,
  calendarHours,
  mechanics,
  workingMechanicIds,
  scheduledJobs,
  scheduledWorkOrders,
  workOrderStatusMap,
  currentDate,
  loadingGrid,
  pendingWorkOrders,
  showDatePicker,
  mechanicDayFilter,
  headerScrollRef,
  contentScrollRef,
  onNavigateDate,
  onToggleDatePicker,
  onDateSelect,
  onRemoveScheduledJob,
  onResizeScheduledJob,
  onViewWorkOrder,
}: CalendarGridProps) {
  if (loadingGrid) {
    return (
      <div className="min-w-0 flex-1">
        <main className="p-6">
          <CalendarGridSkeleton calendarHours={calendarHours} />
        </main>
      </div>
    );
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    // Sync the header to match the content scroll position
    if (headerScrollRef.current) {
      headerScrollRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
  };
  const visibleSlots = getVisibleSlots(calendarHours);

  return (
    <div className="min-w-0 flex-1">
      <main className="p-6">
        {/* Date and Controls */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-semibold text-gray-900">
              {currentDate.toDateString() === new Date().toDateString()
                ? "TODAY"
                : "SCHEDULE"}
            </h1>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateDate("prev")}
                className="hover:bg-gray-100"
              >
                ←
              </Button>
              <Button
                variant="outline"
                onClick={onToggleDatePicker}
                className="min-w-[200px] justify-start text-left hover:bg-gray-50"
              >
                <CalendarIcon className="w-4 h-4 mr-2" />
                {formatDate(currentDate)}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateDate("next")}
                className="hover:bg-gray-100"
              >
                →
              </Button>
            </div>
          </div>

          {mechanicDayFilter}
        </div>

        {/* Scheduler Grid */}
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden relative">
          {/* Header Row */}
          <div className="flex border-b">
            <div className="w-20 p-4 bg-gray-50 border-r flex-shrink-0">
              <span className="text-sm font-medium text-gray-600">TIME</span>
            </div>

            <div
              ref={headerScrollRef}
              className="flex-1 min-w-0 flex overflow-hidden mechanics-scroll-container"
            >
              {mechanics.map((mechanic) => {
                const isWorking = workingMechanicIds.has(mechanic.id);
                const color = getMechanicColor(mechanic.id);
                return (
                  <div
                    key={mechanic.id}
                    className={cn(
                      "min-w-[192px] flex-1 border-r p-4 last:border-r-0",
                      isWorking ? "bg-gray-50" : "bg-amber-50",
                    )}
                  >
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-10 h-10">
                        <AvatarFallback
                          className="font-medium"
                          style={{
                            backgroundColor: color.background,
                            color: color.foreground,
                          }}
                        >
                          {mechanic.avatar}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium text-gray-900 text-sm">
                          {mechanic.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {isWorking
                            ? mechanic.specialty
                            : "Not working · scheduled jobs"}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Content Row */}
          <div className="flex">
            {/* Time slots column */}
            <div className="w-20 border-r bg-gray-50/50 flex-shrink-0">
              {visibleSlots.map((slot) => {
                const minutes = (slot * MINUTES_PER_SLOT) % 60;
                const showLabel = minutes === 0 || minutes === 30;

                return (
                  <div
                    key={slot}
                    className="h-5 border-b border-gray-100 flex items-center justify-center"
                  >
                    {showLabel && (
                      <span className="text-xs font-medium text-gray-600">
                        {formatSlotLabel(slot)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Mechanic schedule columns */}
            <div
              ref={contentScrollRef}
              className="flex-1 min-w-0 flex overflow-x-auto mechanics-scroll-container"
              onScroll={handleScroll}
            >
              {mechanics.length === 0 ? (
                <div className="flex min-h-96 flex-1 items-center justify-center bg-white p-8 text-center">
                  <div>
                    <Users className="mx-auto mb-3 h-8 w-8 text-gray-400" />
                    <p className="font-medium text-gray-900">
                      No mechanics are marked as working
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Use the Mechanics button to update this day.
                    </p>
                  </div>
                </div>
              ) : null}
              {mechanics.map((mechanic, mechanicIndex) => {
                const isWorking = workingMechanicIds.has(mechanic.id);
                const color = getMechanicColor(mechanic.id);
                return (
                  <div
                    key={mechanic.id}
                    className={cn(
                      "min-w-[192px] flex-1 border-r last:border-r-0 relative",
                      !isWorking && "bg-amber-50/30",
                    )}
                  >
                    {visibleSlots.map((slot) => (
                      <DropZone
                        key={slot}
                        id={`slot-${mechanicIndex}-${slot}`}
                        disabled={!canEdit || !isWorking}
                        className={cn(
                          "h-5 border-b border-gray-100 transition-colors relative",
                          isWorking
                            ? "bg-white hover:bg-gray-50"
                            : "bg-amber-50/30",
                        )}
                      />
                    ))}

                    {scheduledJobs
                      .filter(
                      (scheduledJob) =>
                        scheduledJob.mechanic_id === mechanic.id &&
                        scheduledJob.time_slot >= calendarHours.startSlot &&
                        scheduledJob.time_slot < calendarHours.endSlot
                    )
                      .map((scheduledJob) => (
                      <ScheduledJobBlock
                        disabled={!canEdit}
                        key={scheduledJob.id}
                        scheduledJob={scheduledJob}
                        calendarHours={calendarHours}
                        color={color}
                        cardData={(() => {
                          const workOrder =
                            scheduledWorkOrders[scheduledJob.job.workorder_id];
                          return {
                            hookIn:
                              workOrder?.hookIn ||
                              scheduledJob.job.hook_in ||
                              `Work order #${scheduledJob.job.workorder_id}`,
                            customerName:
                              workOrder?.Customer
                                ? `${workOrder.Customer.firstName} ${workOrder.Customer.lastName}`
                                : scheduledJob.job.customer_id,
                            customerItem:
                              workOrder?.Serialized?.description ||
                              "Customer item unavailable",
                            status:
                              workOrderStatusMap[
                                workOrder?.workorderStatusID ||
                                  scheduledJob.job.workorder_status_id
                              ] || "Unknown",
                            workOrderId: scheduledJob.job.workorder_id,
                            duration: scheduledJob.job.duration,
                          };
                        })()}
                        onRemove={() =>
                          onRemoveScheduledJob(scheduledJob.id)
                        }
                        onResize={(duration) =>
                          onResizeScheduledJob(scheduledJob.id, duration)
                        }
                        onViewDetails={() => {
                          const workOrder =
                            scheduledWorkOrders[scheduledJob.job.workorder_id];
                          const statusName =
                            workOrderStatusMap[
                              workOrder?.workorderStatusID ||
                                scheduledJob.job.workorder_status_id
                            ] || "Unknown";
                          onViewWorkOrder({
                            workOrderId: scheduledJob.job.workorder_id,
                            initialWorkOrder: workOrder,
                            statusName,
                            assignedEmployee: scheduledJob.mechanic.name,
                          });
                        }}
                      />
                      ))}
                    {pendingWorkOrders
                      .filter(
                        (item) =>
                          item.mechanicId === mechanic.id &&
                          item.date === formatLocalDate(currentDate) &&
                          !scheduledJobs.some(
                            (job) => job.job.workorder_id === item.workorderId,
                          ),
                      )
                      .map((item) => (
                        <div
                          key={item.key}
                          role="status"
                          aria-label="Scheduling work order"
                          className="absolute left-1 right-1 overflow-hidden rounded-lg border border-gray-200 border-l-4 p-2 shadow-sm"
                          style={{
                            top: `${(item.timeSlot - calendarHours.startSlot) * 20}px`,
                            height: `${SLOTS_PER_HOUR * 20}px`,
                            backgroundColor: `${color.background}40`,
                            borderLeftColor: color.background,
                          }}
                        >
                          <Skeleton
                            className="h-4 w-3/4"
                            style={{ backgroundColor: `${color.background}99` }}
                          />
                          <Skeleton
                            className="mt-2 h-3 w-full"
                            style={{ backgroundColor: `${color.background}99` }}
                          />
                          <Skeleton
                            className="mt-1.5 h-3 w-2/3"
                            style={{ backgroundColor: `${color.background}99` }}
                          />
                        </div>
                      ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Date Picker Modal */}
        {showDatePicker && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-80">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Select Date
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onToggleDatePicker}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <DatePicker
                selectedDate={currentDate}
                onDateSelect={onDateSelect}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
