import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { JobsPanel } from "@/components/calender/JobsPanel";

const { useDroppableMock } = vi.hoisted(() => ({
  useDroppableMock: vi.fn(() => ({ isOver: false, setNodeRef: vi.fn() })),
}));

vi.mock("@dnd-kit/core", () => ({ useDroppable: useDroppableMock }));

afterEach(cleanup);

describe("JobsPanel", () => {
  it("keeps the unschedule target registered before a drag starts", () => {
    render(
      <JobsPanel
        canEdit
        workOrders={[]}
        workOrderStatusMap={{}}
        loadingWorkOrders={false}
        currentDate={new Date(2026, 7, 13)}
        onNavigateDate={() => {}}
        onDateSelect={() => {}}
        isDraggingScheduledJob={false}
        isCollapsed={false}
        onCollapse={() => {}}
        onViewWorkOrder={() => {}}
      />,
    );

    expect(useDroppableMock).toHaveBeenCalledWith({
      id: "unscheduled-jobs",
      disabled: false,
    });
  });

  it("collapses and expands the work orders area", async () => {
    const user = userEvent.setup();
    function TestPanel() {
      const [isCollapsed, setIsCollapsed] = useState(false);

      return <JobsPanel
        canEdit
        workOrders={[]}
        workOrderStatusMap={{}}
        loadingWorkOrders={false}
        currentDate={new Date(2026, 7, 13)}
        onNavigateDate={() => {}}
        onDateSelect={() => {}}
        isDraggingScheduledJob={false}
        isCollapsed={isCollapsed}
        onCollapse={() => setIsCollapsed(true)}
        onViewWorkOrder={() => {}}
      />;
    }

    render(<TestPanel />);

    await user.click(screen.getByRole("button", { name: "Hide work orders" }));
    expect(screen.queryByRole("heading", { name: "Work Orders" })).not.toBeInTheDocument();
    expect(screen.getByTestId("work-orders-panel")).toHaveClass("w-0");
  });
});
