import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getExistingWorkorderIds: vi.fn(),
  getJobByWorkorderId: vi.fn(),
  createJob: vi.fn(),
  getMechanics: vi.fn(),
  getMechanicDayStatuses: vi.fn(),
  setMechanicDayStatuses: vi.fn(),
  getScheduledJobs: vi.fn(),
  createScheduledJob: vi.fn(),
  updateScheduledJob: vi.fn(),
  deleteScheduledJob: vi.fn(),
  deleteJob: vi.fn(),
  deleteJobIfUnscheduled: vi.fn(),
  subscribeToJobs: vi.fn(),
  subscribeToScheduledJobs: vi.fn(),
  subscribeToMechanics: vi.fn(),
  subscribeToMechanicDayStatuses: vi.fn(),
  getSchedulingConflicts: vi.fn(),
  getWorkOrdersByDate: vi.fn(),
  getWorkOrdersByIds: vi.fn(),
  getWorkOrderDetails: vi.fn(),
  getWorkorderStatuses: vi.fn(),
}));

vi.mock("@/lib/database/calendar", () => ({
  getExistingWorkorderIds: mocks.getExistingWorkorderIds,
  getJobByWorkorderId: mocks.getJobByWorkorderId,
  createJob: mocks.createJob,
  getMechanics: mocks.getMechanics,
  getMechanicDayStatuses: mocks.getMechanicDayStatuses,
  setMechanicDayStatuses: mocks.setMechanicDayStatuses,
  getScheduledJobs: mocks.getScheduledJobs,
  createScheduledJob: mocks.createScheduledJob,
  updateScheduledJob: mocks.updateScheduledJob,
  deleteScheduledJob: mocks.deleteScheduledJob,
  deleteJob: mocks.deleteJob,
  deleteJobIfUnscheduled: mocks.deleteJobIfUnscheduled,
  subscribeToJobs: mocks.subscribeToJobs,
  subscribeToScheduledJobs: mocks.subscribeToScheduledJobs,
  subscribeToMechanics: mocks.subscribeToMechanics,
  subscribeToMechanicDayStatuses: mocks.subscribeToMechanicDayStatuses,
  getSchedulingConflicts: mocks.getSchedulingConflicts,
}));

vi.mock("@/lib/actions/light-speed", () => ({
  getWorkOrdersByDate: mocks.getWorkOrdersByDate,
  getWorkOrdersByIds: mocks.getWorkOrdersByIds,
  getWorkOrderDetails: mocks.getWorkOrderDetails,
  getWorkorderStatuses: mocks.getWorkorderStatuses,
}));

import { useCalendarData } from "@/components/calender/use-calendar-data";
import type { WorkOrderHydrationResult } from "@/lib/actions/light-speed";

describe("useCalendarData hydration cleanup", () => {
  let jobsCallback: (() => void) | undefined;
  let mechanicDayStatusCallback: (() => void) | undefined;

  beforeEach(() => {
    const subscription = () => ({ unsubscribe: vi.fn() });

    mocks.getMechanics.mockResolvedValue([]);
    mocks.getMechanicDayStatuses.mockResolvedValue([]);
    mocks.getScheduledJobs.mockResolvedValue([
      {
        id: "scheduled-1",
        job: {
          id: "job-1",
          workorder_id: "123",
        },
      },
    ]);
    mocks.getWorkOrdersByDate.mockResolvedValue([]);
    mocks.getWorkorderStatuses.mockResolvedValue({});
    mocks.getExistingWorkorderIds.mockResolvedValue(new Set());
    mocks.subscribeToJobs.mockImplementation(
      (_shopId: string, callback: () => void) => {
        jobsCallback = callback;
        return subscription();
      },
    );
    mocks.subscribeToScheduledJobs.mockImplementation(subscription);
    mocks.subscribeToMechanics.mockImplementation(subscription);
    mocks.subscribeToMechanicDayStatuses.mockImplementation(
      (_shopId: string, callback: () => void) => {
        mechanicDayStatusCallback = callback;
        return subscription();
      },
    );
    mocks.getSchedulingConflicts.mockReturnValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("cancels a pending rate-limit retry when the calendar unmounts", async () => {
    let resolveHydration!: (result: WorkOrderHydrationResult) => void;
    mocks.getWorkOrdersByIds.mockReturnValue(
      new Promise<WorkOrderHydrationResult>((resolve) => {
        resolveHydration = resolve;
      }),
    );

    const activeShop = { id: "shop-1" };
    const { unmount } = renderHook(() => useCalendarData(activeShop));

    await waitFor(() => {
      expect(mocks.getWorkOrdersByIds).toHaveBeenCalledTimes(1);
    });

    vi.useFakeTimers();
    await act(async () => {
      resolveHydration({
        status: "rate_limited",
        orders: [],
        retryAfter: "30",
        retryable: true,
      });
      await Promise.resolve();
    });

    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(31_000);
    });

    expect(mocks.getWorkOrdersByIds).toHaveBeenCalledTimes(1);
  });

  it("discards a realtime status response after navigating to another day", async () => {
    mocks.getScheduledJobs.mockResolvedValue([]);
    mocks.getWorkOrdersByIds.mockResolvedValue({
      status: "ok",
      orders: [],
      retryAfter: null,
      retryable: false,
    });
    const activeShop = { id: "shop-1" };
    const { result } = renderHook(() => useCalendarData(activeShop));

    await waitFor(() => {
      expect(mechanicDayStatusCallback).toBeTypeOf("function");
      expect(mocks.getMechanicDayStatuses).toHaveBeenCalledTimes(1);
    });

    let resolveOldRequest!: (statuses: never[]) => void;
    mocks.getMechanicDayStatuses.mockImplementationOnce(
      () => new Promise<never[]>((resolve) => {
        resolveOldRequest = resolve;
      }),
    );
    act(() => mechanicDayStatusCallback?.());

    const nextDayStatus = {
      id: "next-day",
      shop_id: "shop-1",
      mechanic_id: "mechanic-1",
      date: "2099-01-02",
      is_working: false,
      source: "manual",
      created_at: "2099-01-02T00:00:00Z",
      updated_at: "2099-01-02T00:00:00Z",
    };
    mocks.getMechanicDayStatuses.mockResolvedValueOnce([nextDayStatus]);
    act(() => result.current.setCurrentDate(new Date(2099, 0, 2)));

    await waitFor(() => {
      expect(result.current.mechanicDayStatuses).toEqual([nextDayStatus]);
    });

    await act(async () => {
      resolveOldRequest([]);
      await Promise.resolve();
    });

    expect(result.current.mechanicDayStatuses).toEqual([nextDayStatus]);
  });

  it("unschedules a work order even when the sidebar is showing another date", async () => {
    mocks.getWorkOrdersByIds.mockResolvedValue({
      status: "ok",
      orders: [],
      retryAfter: null,
      retryable: false,
    });
    mocks.deleteJob.mockResolvedValue(undefined);

    const activeShop = { id: "shop-1" };
    const { result } = renderHook(() => useCalendarData(activeShop));

    await waitFor(() => {
      expect(result.current.scheduledJobs).toHaveLength(1);
    });
    expect(result.current.workOrders).toEqual([]);

    await act(async () => {
      await result.current.handleDragEnd({
        active: { id: "scheduled-1" },
        over: { id: "unscheduled-jobs" },
      } as never);
    });

    expect(mocks.deleteJob).toHaveBeenCalledWith("job-1");
    expect(mocks.deleteScheduledJob).not.toHaveBeenCalled();
    expect(result.current.scheduledJobs).toEqual([]);
  });

  it("shows a dropped work order immediately and reconciles the saved record", async () => {
    const mechanic = {
      id: "mechanic-1",
      shop_id: "shop-1",
      profile_id: "profile-1",
      name: "Alex",
      avatar: "",
      specialty: "",
      is_active: true,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };
    const workOrder = {
      workorderID: "456",
      timeIn: "2099-01-01T09:00:00Z",
      etaOut: "2099-01-01T10:00:00Z",
      note: "",
      hookIn: "Brake service",
      warranty: "false",
      archived: "false",
      customerID: "customer-1",
      employeeID: "employee-1",
      serializedID: "serialized-1",
      shopID: "shop-1",
      workorderStatusID: "status-1",
      Customer: { customerID: "customer-1", firstName: "Sam", lastName: "Lee" },
    };
    let resolveDetails!: (value: { workOrder: null }) => void;

    mocks.getMechanics.mockResolvedValue([mechanic]);
    mocks.getScheduledJobs.mockResolvedValue([]);
    mocks.getWorkOrdersByDate.mockResolvedValue([workOrder]);
    mocks.getWorkOrderDetails.mockReturnValue(
      new Promise((resolve) => {
        resolveDetails = resolve;
      }),
    );
    const savedJob = {
      id: "job-456",
      shop_id: "shop-1",
      workorder_id: "456",
      time_in: workOrder.timeIn,
      eta_out: workOrder.etaOut,
      customer_id: "Sam Lee",
      hook_in: "Brake service",
      workorder_status_id: "status-1",
      sale_id: "0",
      sale_line_id: "0",
      duration: 1,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };
    const savedScheduledJob = {
      id: "scheduled-456",
      job_id: savedJob.id,
      shop_id: "shop-1",
      mechanic_id: mechanic.id,
      time_slot: 40,
      date: expect.any(String),
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
      job: savedJob,
      mechanic,
    };
    mocks.createJob.mockResolvedValue(savedJob);
    mocks.createScheduledJob.mockResolvedValue(savedScheduledJob);

    const activeShop = { id: "shop-1" };
    const { result } = renderHook(() => useCalendarData(activeShop));
    await waitFor(() => expect(result.current.workOrders).toEqual([workOrder]));

    act(() => {
      result.current.handleDragEnd({
        active: { id: "ls-456", data: { current: { workorder: workOrder } } },
        over: { id: "slot-0-40" },
      } as never);
    });

    await waitFor(() => {
      expect(result.current.scheduledJobs[0]?.job.workorder_id).toBe("456");
      expect(result.current.scheduledJobs[0]?.id).toMatch(/^optimistic-scheduled-/);
      expect(result.current.workOrders).toEqual([]);
    });
    expect(mocks.createJob).not.toHaveBeenCalled();

    act(() => resolveDetails({ workOrder: null }));

    await waitFor(() => {
      expect(result.current.scheduledJobs).toHaveLength(1);
      expect(result.current.scheduledJobs[0]?.id).toBe("scheduled-456");
    });
  });

  it("blocks removal while an optimistic schedule is being saved", async () => {
    const mechanic = {
      id: "mechanic-1",
      shop_id: "shop-1",
      profile_id: "profile-1",
      name: "Alex",
      avatar: "",
      specialty: "",
      is_active: true,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };
    const workOrder = {
      workorderID: "456",
      timeIn: "2099-01-01T09:00:00Z",
      etaOut: "2099-01-01T10:00:00Z",
      note: "",
      hookIn: "Brake service",
      warranty: "false",
      archived: "false",
      customerID: "customer-1",
      employeeID: "employee-1",
      serializedID: "serialized-1",
      shopID: "shop-1",
      workorderStatusID: "status-1",
      Customer: { customerID: "customer-1", firstName: "Sam", lastName: "Lee" },
    };
    let resolveDetails!: (value: { workOrder: null }) => void;

    mocks.getMechanics.mockResolvedValue([mechanic]);
    mocks.getScheduledJobs.mockResolvedValue([]);
    mocks.getWorkOrdersByDate.mockResolvedValue([workOrder]);
    mocks.getWorkOrderDetails.mockReturnValue(
      new Promise((resolve) => {
        resolveDetails = resolve;
      }),
    );
    const savedJob = {
      id: "job-456",
      shop_id: "shop-1",
      workorder_id: "456",
      time_in: workOrder.timeIn,
      eta_out: workOrder.etaOut,
      customer_id: "Sam Lee",
      hook_in: "Brake service",
      workorder_status_id: "status-1",
      sale_id: "0",
      sale_line_id: "0",
      duration: 1,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };
    mocks.createJob.mockResolvedValue(savedJob);
    mocks.createScheduledJob.mockResolvedValue({
      id: "scheduled-456",
      job_id: savedJob.id,
      shop_id: "shop-1",
      mechanic_id: mechanic.id,
      time_slot: 40,
      date: "2099-01-01",
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
      job: savedJob,
      mechanic,
    });

    const activeShop = { id: "shop-1" };
    const { result } = renderHook(() => useCalendarData(activeShop));
    await waitFor(() => expect(result.current.workOrders).toEqual([workOrder]));

    act(() => {
      result.current.handleDragEnd({
        active: { id: "ls-456", data: { current: { workorder: workOrder } } },
        over: { id: "slot-0-40" },
      } as never);
    });
    await waitFor(() =>
      expect(result.current.scheduledJobs[0]?.id).toMatch(/^optimistic-scheduled-/),
    );

    await act(async () => {
      await result.current.removeScheduledJob(result.current.scheduledJobs[0].id);
    });

    expect(mocks.deleteJob).not.toHaveBeenCalled();
    expect(result.current.scheduledJobs[0]?.id).toMatch(/^optimistic-scheduled-/);

    act(() => resolveDetails({ workOrder: null }));
    await waitFor(() =>
      expect(result.current.scheduledJobs[0]?.id).toBe("scheduled-456"),
    );
  });

  it("ignores stale reconciliation after rolling back a failed schedule", async () => {
    const mechanic = {
      id: "mechanic-1",
      shop_id: "shop-1",
      profile_id: "profile-1",
      name: "Alex",
      avatar: "",
      specialty: "",
      is_active: true,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };
    const workOrder = {
      workorderID: "789",
      timeIn: "2099-01-01T09:00:00Z",
      etaOut: "2099-01-01T10:00:00Z",
      note: "",
      warranty: "false",
      archived: "false",
      customerID: "customer-1",
      employeeID: "employee-1",
      serializedID: "serialized-1",
      shopID: "shop-1",
      workorderStatusID: "status-1",
    };
    mocks.getMechanics.mockResolvedValue([mechanic]);
    mocks.getScheduledJobs.mockResolvedValue([]);
    mocks.getWorkOrdersByDate.mockResolvedValue([workOrder]);
    mocks.getWorkOrdersByIds.mockResolvedValue({
      status: "ok",
      orders: [],
      retryAfter: null,
      retryable: false,
    });
    mocks.getWorkOrderDetails.mockResolvedValue({ workOrder: null });
    mocks.createJob.mockResolvedValue({
      id: "job-789",
      shop_id: "shop-1",
      workorder_id: "789",
      time_in: workOrder.timeIn,
      eta_out: workOrder.etaOut,
      customer_id: "Customer #customer-1",
      hook_in: "Work Order #789",
      workorder_status_id: "status-1",
      sale_id: "0",
      sale_line_id: "0",
      duration: 1,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    });
    let resolveStaleReconciliation!: (ids: Set<string>) => void;
    mocks.getExistingWorkorderIds
      .mockResolvedValueOnce(new Set())
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveStaleReconciliation = resolve;
        }),
      );
    mocks.createScheduledJob.mockImplementation(() => {
      jobsCallback?.();
      return Promise.reject(new Error("insert failed"));
    });
    mocks.deleteJobIfUnscheduled.mockResolvedValue(true);
    vi.spyOn(window, "alert").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const activeShop = { id: "shop-1" };
    const { result } = renderHook(() => useCalendarData(activeShop));
    await waitFor(() => expect(result.current.workOrders).toEqual([workOrder]));

    act(() => {
      result.current.handleDragEnd({
        active: { id: "ls-789", data: { current: { workorder: workOrder } } },
        over: { id: "slot-0-40" },
      } as never);
    });

    await waitFor(() => {
      expect(mocks.deleteJobIfUnscheduled).toHaveBeenCalledWith("job-789");
      expect(result.current.scheduledJobs).toEqual([]);
      expect(result.current.workOrders).toEqual([workOrder]);
    });

    await act(async () => {
      resolveStaleReconciliation(new Set(["789"]));
      await Promise.resolve();
    });

    expect(result.current.workOrders).toEqual([workOrder]);
  });

  it("preserves a work order scheduled concurrently by another client", async () => {
    const mechanic = {
      id: "mechanic-1",
      shop_id: "shop-1",
      profile_id: "profile-1",
      name: "Alex",
      avatar: "",
      specialty: "",
      is_active: true,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };
    const workOrder = {
      workorderID: "999",
      timeIn: "2099-01-01T09:00:00Z",
      etaOut: "2099-01-01T10:00:00Z",
      note: "",
      warranty: "false",
      archived: "false",
      customerID: "customer-1",
      employeeID: "employee-1",
      serializedID: "serialized-1",
      shopID: "shop-1",
      workorderStatusID: "status-1",
    };
    const existingJob = {
      id: "job-999",
      shop_id: "shop-1",
      workorder_id: "999",
      time_in: workOrder.timeIn,
      eta_out: workOrder.etaOut,
      customer_id: "Customer #customer-1",
      hook_in: "Work Order #999",
      workorder_status_id: "status-1",
      sale_id: "0",
      sale_line_id: "0",
      duration: 1,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };

    mocks.getMechanics.mockResolvedValue([mechanic]);
    mocks.getScheduledJobs.mockResolvedValue([]);
    mocks.getWorkOrdersByDate.mockResolvedValue([workOrder]);
    mocks.getWorkOrderDetails.mockResolvedValue({ workOrder: null });
    mocks.createJob.mockRejectedValue(new Error("duplicate job"));
    mocks.getJobByWorkorderId.mockResolvedValue(existingJob);
    mocks.createScheduledJob.mockRejectedValue(new Error("duplicate schedule"));
    mocks.getExistingWorkorderIds
      .mockResolvedValueOnce(new Set())
      .mockResolvedValueOnce(new Set(["999"]));
    vi.spyOn(window, "alert").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const activeShop = { id: "shop-1" };
    const { result } = renderHook(() => useCalendarData(activeShop));
    await waitFor(() => expect(result.current.workOrders).toEqual([workOrder]));

    act(() => {
      result.current.handleDragEnd({
        active: { id: "ls-999", data: { current: { workorder: workOrder } } },
        over: { id: "slot-0-40" },
      } as never);
    });

    await waitFor(() => {
      expect(mocks.getExistingWorkorderIds).toHaveBeenCalledTimes(2);
      expect(result.current.scheduledJobs).toEqual([]);
      expect(result.current.workOrders).toEqual([]);
    });
    expect(mocks.deleteJob).not.toHaveBeenCalled();
  });

  it("restores a work order locally when details fail before any write", async () => {
    const mechanic = {
      id: "mechanic-1",
      shop_id: "shop-1",
      profile_id: "profile-1",
      name: "Alex",
      avatar: "",
      specialty: "",
      is_active: true,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };
    const workOrder = {
      workorderID: "456",
      timeIn: "2099-01-01T09:00:00Z",
      etaOut: "2099-01-01T10:00:00Z",
      note: "",
      warranty: "false",
      archived: "false",
      customerID: "customer-1",
      employeeID: "employee-1",
      serializedID: "serialized-1",
      shopID: "shop-1",
      workorderStatusID: "status-1",
    };

    mocks.getMechanics.mockResolvedValue([mechanic]);
    mocks.getScheduledJobs.mockResolvedValue([]);
    mocks.getWorkOrdersByDate.mockResolvedValue([workOrder]);
    mocks.getWorkOrderDetails.mockRejectedValue(new Error("details failed"));
    vi.spyOn(window, "alert").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const activeShop = { id: "shop-1" };
    const { result } = renderHook(() => useCalendarData(activeShop));
    await waitFor(() => expect(result.current.workOrders).toEqual([workOrder]));

    act(() => {
      result.current.handleDragEnd({
        active: { id: "ls-456", data: { current: { workorder: workOrder } } },
        over: { id: "slot-0-40" },
      } as never);
    });

    await waitFor(() => {
      expect(result.current.scheduledJobs).toEqual([]);
      expect(result.current.workOrders).toEqual([workOrder]);
    });
    expect(mocks.createJob).not.toHaveBeenCalled();
    expect(mocks.getExistingWorkorderIds).toHaveBeenCalledTimes(1);
  });

  it("does not delete a newly created job scheduled concurrently", async () => {
    const mechanic = {
      id: "mechanic-1",
      shop_id: "shop-1",
      profile_id: "profile-1",
      name: "Alex",
      avatar: "",
      specialty: "",
      is_active: true,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    };
    const workOrder = {
      workorderID: "789",
      timeIn: "2099-01-01T09:00:00Z",
      etaOut: "2099-01-01T10:00:00Z",
      note: "",
      warranty: "false",
      archived: "false",
      customerID: "customer-1",
      employeeID: "employee-1",
      serializedID: "serialized-1",
      shopID: "shop-1",
      workorderStatusID: "status-1",
    };

    mocks.getMechanics.mockResolvedValue([mechanic]);
    mocks.getScheduledJobs.mockResolvedValue([]);
    mocks.getWorkOrdersByDate.mockResolvedValue([workOrder]);
    mocks.getWorkOrdersByIds.mockResolvedValue({
      status: "ok",
      orders: [],
      retryAfter: null,
      retryable: false,
    });
    mocks.getWorkOrderDetails.mockResolvedValue({ workOrder: null });
    mocks.createJob.mockResolvedValue({
      id: "job-789",
      shop_id: "shop-1",
      workorder_id: "789",
      time_in: workOrder.timeIn,
      eta_out: workOrder.etaOut,
      customer_id: "Customer #customer-1",
      hook_in: "Work Order #789",
      workorder_status_id: "status-1",
      sale_id: "0",
      sale_line_id: "0",
      duration: 1,
      created_at: "2099-01-01T00:00:00Z",
      updated_at: "2099-01-01T00:00:00Z",
    });
    mocks.createScheduledJob.mockRejectedValue(new Error("duplicate schedule"));
    mocks.deleteJobIfUnscheduled.mockResolvedValue(false);
    mocks.getExistingWorkorderIds
      .mockResolvedValueOnce(new Set())
      .mockResolvedValue(new Set(["789"]));
    vi.spyOn(window, "alert").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const activeShop = { id: "shop-1" };
    const { result } = renderHook(() => useCalendarData(activeShop));
    await waitFor(() => expect(result.current.mechanics).toEqual([mechanic]));

    act(() => {
      result.current.handleDragEnd({
        active: { id: "ls-789", data: { current: { workorder: workOrder } } },
        over: { id: "slot-0-40" },
      } as never);
    });

    await waitFor(() => {
      expect(mocks.deleteJobIfUnscheduled).toHaveBeenCalledWith("job-789");
      expect(result.current.workOrders).toEqual([]);
    });
    expect(mocks.deleteJob).not.toHaveBeenCalled();
  });
});
