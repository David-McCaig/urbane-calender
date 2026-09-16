"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ClipboardList, PanelRightOpen } from "lucide-react";
import {
  type CollisionDetection,
  DndContext,
  DragOverlay,
  type Modifier,
  pointerWithin,
  rectIntersection,
} from "@dnd-kit/core";
import { useActiveShop } from "@/lib/context/shop-context";
import { canEditCalendar } from "@/lib/types/membership";
import { isVisibleDropTarget } from "@/lib/calendar/collision-detection";
import { DEFAULT_CALENDAR_HOURS } from "@/lib/calendar/slots";
import { useCalendarData } from "./use-calendar-data";
import { CalendarGrid } from "./calendar-grid";
import { CalendarGridSkeleton } from "./calendar-grid-skeleton";
import { JobsSidebarSkeleton } from "./jobs-sidebar-skeleton";
import { JobsPanel } from "./JobsPanel";
import { MechanicDayFilter } from "./mechanic-day-filter";
import { Button } from "@/components/ui/button";
import {
  WorkOrderDetailsDialog,
  type WorkOrderDetailsSelection,
} from "./work-order-details-dialog";

const alignOverlayTopToPointer: Modifier = ({
  activatorEvent,
  activeNodeRect,
  transform,
}) => {
  if (!(activatorEvent instanceof PointerEvent) || !activeNodeRect) return transform;

  return {
    ...transform,
    y: transform.y + activatorEvent.clientY - activeNodeRect.top,
  };
};

interface CalendarProps {
  priorityListsEnabled: boolean;
}

export default function Calendar({
  priorityListsEnabled,
}: CalendarProps) {
  const { activeShop, role, isLoading: shopLoading } = useActiveShop();
  const canEdit = canEditCalendar(role);

  const {
    mechanics,
    workingMechanicIds,
    allMechanics,
    mechanicDayStatuses,
    scheduledJobs,
    scheduledWorkOrders,
    workOrders,
    workOrderStatusMap,
    loadingGrid,
    loadingWorkOrders,
    pendingWorkOrders,
    currentDate,
    setCurrentDate,
    navigateDate,
    workOrdersDate,
    setWorkOrdersDate,
    navigateWorkOrdersDate,
    activeDragOverlay,
    isDraggingScheduledJob,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    removeScheduledJob,
    resizeScheduledJob,
    saveMechanicDayStatuses,
  } = useCalendarData(activeShop, DEFAULT_CALENDAR_HOURS);

  // UI-only local state
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [workOrdersCollapsed, setWorkOrdersCollapsed] = useState(false);
  const [detailsSelection, setDetailsSelection] =
    useState<WorkOrderDetailsSelection | null>(null);

  // Refs for scroll syncing
  const headerScrollRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const collisionDetection: CollisionDetection = (args) => {
    const pointer = args.pointerCoordinates;
    const grid = contentScrollRef.current?.getBoundingClientRect();
    const collisions = pointer ? pointerWithin(args) : rectIntersection(args);

    return collisions.filter(({ id }) =>
      isVisibleDropTarget(id, pointer ?? args.droppableRects.get(id) ?? null, grid),
    );
  };

  // Loading state — shop context still resolving
  if (shopLoading) {
    return (
      <div className="h-[calc(100vh-3.5rem)] bg-gray-50 flex">
        <div className="min-w-0 flex-1">
          <main className="p-6">
            <CalendarGridSkeleton calendarHours={DEFAULT_CALENDAR_HOURS} />
          </main>
        </div>
        <JobsSidebarSkeleton />
      </div>
    );
  }

  // No shop set up
  if (!activeShop) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No Shop Set Up</h2>
          <p className="text-gray-600 mb-4">
            You need to create or join a shop before you can use the calendar.
          </p>
          <Link
            href="/onboarding"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Set Up Your Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <DndContext
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div
        className="h-[calc(100vh-3.5rem)] bg-gray-50 flex"
        data-priority-lists-enabled={priorityListsEnabled}
      >
        <CalendarGrid
          canEdit={canEdit}
          calendarHours={DEFAULT_CALENDAR_HOURS}
          mechanics={mechanics}
          workingMechanicIds={workingMechanicIds}
          scheduledJobs={scheduledJobs}
          scheduledWorkOrders={scheduledWorkOrders}
          workOrderStatusMap={workOrderStatusMap}
          currentDate={currentDate}
          loadingGrid={loadingGrid}
          pendingWorkOrders={pendingWorkOrders}
          showDatePicker={showDatePicker}
          mechanicDayFilter={
            <div className="flex items-center gap-2">
              {canEdit ? (
                <MechanicDayFilter
                  mechanics={allMechanics}
                  statuses={mechanicDayStatuses}
                  currentDate={currentDate}
                  onSave={saveMechanicDayStatuses}
                />
              ) : (
                <span className="rounded-md border px-3 py-1.5 text-sm text-gray-500">
                  View only
                </span>
              )}
              {workOrdersCollapsed && (
                <Button
                  onClick={() => setWorkOrdersCollapsed(false)}
                  aria-label="Show work orders"
                  title="Show work orders"
                >
                  <ClipboardList className="h-4 w-4" />
                  Work Orders
                  <PanelRightOpen className="h-4 w-4" />
                </Button>
              )}
            </div>
          }
          headerScrollRef={headerScrollRef}
          contentScrollRef={contentScrollRef}
          onNavigateDate={navigateDate}
          onToggleDatePicker={() => setShowDatePicker(!showDatePicker)}
          onDateSelect={(date) => {
            setCurrentDate(date);
            setShowDatePicker(false);
          }}
          onRemoveScheduledJob={removeScheduledJob}
          onResizeScheduledJob={resizeScheduledJob}
          onViewWorkOrder={setDetailsSelection}
        />

        <JobsPanel
          canEdit={canEdit}
          workOrders={workOrders}
          workOrderStatusMap={workOrderStatusMap}
          loadingWorkOrders={loadingWorkOrders}
          currentDate={workOrdersDate}
          onNavigateDate={navigateWorkOrdersDate}
          onDateSelect={setWorkOrdersDate}
          isDraggingScheduledJob={isDraggingScheduledJob}
          isCollapsed={workOrdersCollapsed}
          onCollapse={() => setWorkOrdersCollapsed(true)}
          onViewWorkOrder={(workOrder, statusName) =>
            setDetailsSelection({
              workOrderId: String(workOrder.workorderID),
              initialWorkOrder: workOrder,
              statusName,
            })
          }
        />

        <DragOverlay modifiers={[alignOverlayTopToPointer]}>
          {activeDragOverlay ? (
            <div className="rounded-lg border-2 border-[#1b214f]/30 bg-[#ebe7f2] p-3 shadow-lg">
              <div className="text-sm font-medium text-[#1b214f]">
                {activeDragOverlay.title}
              </div>
              <div className="text-xs text-[#1b214f]/75">
                {activeDragOverlay.subtitle}
              </div>
            </div>
          ) : null}
        </DragOverlay>
        <WorkOrderDetailsDialog
          shopId={activeShop.id}
          selection={detailsSelection}
          onClose={() => setDetailsSelection(null)}
        />
      </div>
    </DndContext>
  );
}
