import { createClient } from '@/lib/supabase/client';
import {
  durationHoursToSlots,
  formatSlotLabel,
  SLOTS_PER_DAY,
  type CalendarHours,
} from '@/lib/calendar/slots';

export interface Job {
  id: string;
  shop_id: string;
  workorder_id: string;
  time_in: string;
  eta_out: string;
  customer_id: string;
  hook_in: string;
  workorder_status_id: string;
  sale_id: string;
  sale_line_id: string;
  duration: number;
  created_at: string;
  updated_at: string;
}

export interface Mechanic {
  id: string;
  shop_id: string;
  profile_id: string;
  name: string;
  avatar: string;
  specialty: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

type ProfileSummary = { display_name: string; avatar: string };
type MechanicRow = Omit<Mechanic, 'name' | 'avatar'> & {
  profile: ProfileSummary | ProfileSummary[];
};

function flattenMechanic({ profile, ...mechanic }: MechanicRow): Mechanic {
  const { display_name, avatar } = Array.isArray(profile) ? profile[0] : profile;
  return { ...mechanic, name: display_name, avatar };
}

function flattenScheduledJob(
  { mechanic, ...scheduledJob }: Omit<ScheduledJob, 'mechanic'> & { mechanic: MechanicRow },
): ScheduledJob {
  return { ...scheduledJob, mechanic: flattenMechanic(mechanic) };
}

export type MechanicDayStatusSource = 'manual' | 'when_i_work';

export interface MechanicDayStatus {
  id: string;
  shop_id: string;
  mechanic_id: string;
  date: string;
  is_working: boolean;
  source: MechanicDayStatusSource;
  created_at: string;
  updated_at: string;
}

export interface MechanicDaySelection {
  mechanic_id: string;
  is_working: boolean;
}

export interface ScheduledJob {
  id: string;
  job_id: string;
  shop_id: string;
  mechanic_id: string;
  time_slot: number;
  date: string;
  created_at: string;
  updated_at: string;
  job: Job;
  mechanic: Mechanic;
}

export interface WorkOrderStatus {
  id: string;
  name: string;
  description: string | null;
  color: string;
  is_active: boolean;
  created_at: string;
}

const supabase = createClient();

// Jobs CRUD operations
export async function getJobs(): Promise<Job[]> {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching jobs:', error);
    throw error;
  }

  return data || [];
}

/** Returns a single job by its Lightspeed workorder ID, or null if none exists. */
export async function getJobByWorkorderId(workorderId: string): Promise<Job | null> {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('workorder_id', workorderId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching job by workorder ID:', error);
    throw error;
  }

  return data;
}

/** Returns only the workorder IDs from the input list that already have local job records. */
export async function getExistingWorkorderIds(
  workorderIds: string[]
): Promise<Set<string>> {
  if (workorderIds.length === 0) return new Set();

  const { data, error } = await supabase
    .from('jobs')
    .select('workorder_id')
    .in('workorder_id', workorderIds);

  if (error) {
    console.error('Error fetching existing workorder IDs:', error);
    throw error;
  }

  return new Set((data || []).map((j) => j.workorder_id));
}

export async function createJob(jobData: Omit<Job, 'id' | 'created_at' | 'updated_at'>): Promise<Job> {
  const { data, error } = await supabase
    .from('jobs')
    .insert([jobData])
    .select()
    .single();

  if (error) {
    console.error('Error creating job:', error);
    throw error;
  }

  return data;
}

export async function updateJob(id: string, updates: Partial<Job>): Promise<Job> {
  const { data, error } = await supabase
    .from('jobs')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating job:', error);
    throw error;
  }

  return data;
}

export async function deleteJob(id: string): Promise<void> {
  const { error } = await supabase
    .from('jobs')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting job:', error);
    throw error;
  }
}

export async function deleteJobIfUnscheduled(id: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('delete_job_if_unscheduled', {
    p_job_id: id,
  });

  if (error) {
    console.error('Error deleting unscheduled job:', error);
    throw error;
  }

  return data === true;
}

// Mechanics CRUD operations
export async function getMechanics(): Promise<Mechanic[]> {
  const { data, error } = await supabase
    .from('mechanics')
    .select(`
      id, shop_id, profile_id, specialty, is_active, created_at, updated_at,
      profile:shop_profiles!inner(display_name, avatar)
    `)
    .eq('is_active', true)
    .order('created_at');

  if (error) {
    console.error('Error fetching mechanics:', error);
    throw error;
  }

  return (data || []).map((mechanic) => flattenMechanic(mechanic as MechanicRow));
}

export async function getMechanicDayStatuses(
  date: string,
): Promise<MechanicDayStatus[]> {
  const { data, error } = await supabase
    .from('mechanic_day_statuses')
    .select('id, shop_id, mechanic_id, date, is_working, source, created_at, updated_at')
    .eq('date', date);

  if (error) {
    console.error('Error fetching mechanic day statuses:', error);
    throw error;
  }

  return data || [];
}

export async function setMechanicDayStatuses(
  shopId: string,
  date: string,
  selections: MechanicDaySelection[],
): Promise<MechanicDayStatus[]> {
  if (selections.length === 0) return [];

  const rows = selections.map((selection) => ({
    shop_id: shopId,
    mechanic_id: selection.mechanic_id,
    date,
    is_working: selection.is_working,
    source: 'manual' as const,
  }));
  const { data, error } = await supabase
    .from('mechanic_day_statuses')
    .upsert(rows, {
      onConflict: 'shop_id,mechanic_id,date,source',
    })
    .select('id, shop_id, mechanic_id, date, is_working, source, created_at, updated_at');

  if (error) {
    console.error('Error saving mechanic day statuses:', error);
    throw error;
  }

  return data || [];
}

// Scheduled Jobs CRUD operations
export async function getScheduledJobs(date: string): Promise<ScheduledJob[]> {
  const { data, error } = await supabase
    .from('scheduled_jobs')
    .select(`
      *,
      job:jobs(*),
      mechanic:mechanics(
        id, shop_id, profile_id, specialty, is_active, created_at, updated_at,
        profile:shop_profiles!inner(display_name, avatar)
      )
    `)
    .eq('date', date)
    .order('time_slot');

  if (error) {
    console.error('Error fetching scheduled jobs:', error);
    throw error;
  }

  return (data || []).map((scheduledJob) =>
    flattenScheduledJob(scheduledJob as Omit<ScheduledJob, 'mechanic'> & { mechanic: MechanicRow })
  );
}

export async function createScheduledJob(scheduledJobData: Omit<ScheduledJob, 'id' | 'created_at' | 'updated_at' | 'job' | 'mechanic'>): Promise<ScheduledJob> {
  const { data, error } = await supabase
    .from('scheduled_jobs')
    .insert([scheduledJobData])
    .select(`
      *,
      job:jobs(*),
      mechanic:mechanics(
        id, shop_id, profile_id, specialty, is_active, created_at, updated_at,
        profile:shop_profiles!inner(display_name, avatar)
      )
    `)
    .maybeSingle();

  if (error) {
    console.error('Error creating scheduled job:', JSON.stringify(error));
    throw error;
  }

  if (!data) {
    throw new Error('Failed to create scheduled job: no data returned');
  }

  return flattenScheduledJob(
    data as Omit<ScheduledJob, 'mechanic'> & { mechanic: MechanicRow },
  );
}

export async function updateScheduledJob(id: string, updates: Partial<ScheduledJob>): Promise<ScheduledJob> {
  const { data, error } = await supabase
    .from('scheduled_jobs')
    .update(updates)
    .eq('id', id)
    .select(`
      *,
      job:jobs(*),
      mechanic:mechanics(
        id, shop_id, profile_id, specialty, is_active, created_at, updated_at,
        profile:shop_profiles!inner(display_name, avatar)
      )
    `)
    .maybeSingle();

  if (error) {
    console.error('Error updating scheduled job:', JSON.stringify(error));
    throw error;
  }

  if (!data) {
    throw new Error(`Scheduled job ${id} not found — it may have been moved or deleted by another user`);
  }

  return flattenScheduledJob(
    data as Omit<ScheduledJob, 'mechanic'> & { mechanic: MechanicRow },
  );
}

export async function deleteScheduledJob(id: string): Promise<void> {
  const { error } = await supabase
    .from('scheduled_jobs')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting scheduled job:', error);
    throw error;
  }
}

// Work Order Status operations
export async function getWorkOrderStatuses(): Promise<WorkOrderStatus[]> {
  const { data, error } = await supabase
    .from('work_order_statuses')
    .select('*')
    .eq('is_active', true)
    .order('name');

  if (error) {
    console.error('Error fetching work order statuses:', error);
    throw error;
  }

  return data || [];
}

// Real-time subscriptions
export function subscribeToJobs(shopId: string, callback: (payload: any) => void) {
  return supabase
    .channel(`jobs_changes_${shopId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'jobs',
      filter: `shop_id=eq.${shopId}`,
    }, callback)
    .subscribe();
}

export function subscribeToScheduledJobs(shopId: string, callback: (payload: any) => void) {
  return supabase
    .channel(`scheduled_jobs_changes_${shopId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'scheduled_jobs',
      filter: `shop_id=eq.${shopId}`,
    }, callback)
    .subscribe();
}

export function subscribeToMechanics(shopId: string, callback: (payload: any) => void) {
  return supabase
    .channel(`mechanics_changes_${shopId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'mechanics',
      filter: `shop_id=eq.${shopId}`,
    }, callback)
    .subscribe();
}

export function subscribeToMechanicDayStatuses(
  shopId: string,
  callback: (payload: any) => void,
) {
  return supabase
    .channel(`mechanic_day_statuses_changes_${shopId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'mechanic_day_statuses',
      filter: `shop_id=eq.${shopId}`,
    }, callback)
    .subscribe();
}

// Utility functions
export function getSchedulingConflicts(
  job: Job,
  mechanicIndex: number,
  timeSlot: number,
  existingJobs: ScheduledJob[],
  mechanics: Mechanic[],
  calendarHours: CalendarHours,
): string[] {
  const conflicts: string[] = [];
  const jobEndTime = timeSlot + durationHoursToSlots(job.duration);

  if (timeSlot < calendarHours.startSlot) {
    conflicts.push(
      `Job starts before work hours (${formatSlotLabel(calendarHours.startSlot)})`,
    );
  }

  if (jobEndTime > calendarHours.endSlot) {
    conflicts.push(
      `Job extends beyond work hours (${formatSlotLabel(calendarHours.endSlot % SLOTS_PER_DAY)})`,
    );
  }

  const targetMechanicId = mechanics[mechanicIndex]?.id;
  const overlappingJobs = existingJobs.filter((existingJob) => {
    if (existingJob.mechanic_id !== targetMechanicId) return false;

    const existingStart = existingJob.time_slot;
    const existingEnd =
      existingJob.time_slot + durationHoursToSlots(existingJob.job.duration);

    return timeSlot < existingEnd && jobEndTime > existingStart;
  });

  if (overlappingJobs.length > 0) {
    conflicts.push(`Time slot conflicts with ${overlappingJobs[0].job.hook_in}`);
  }

  return conflicts;
}

export function getMechanicWorkload(
  mechanicId: string,
  scheduledJobs: ScheduledJob[]
): { hours: number; jobs: number } {
  const mechanicJobs = scheduledJobs.filter(
    (job) => job.mechanic_id === mechanicId
  );
  const totalHours = mechanicJobs.reduce((sum, job) => sum + job.job.duration, 0);
  return { hours: totalHours, jobs: mechanicJobs.length };
}
