CREATE OR REPLACE FUNCTION public.delete_job_if_unscheduled(p_job_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH deleted AS (
    DELETE FROM public.jobs AS job
    WHERE job.id = p_job_id
      AND NOT EXISTS (
        SELECT 1
        FROM public.scheduled_jobs AS scheduled_job
        WHERE scheduled_job.job_id = job.id
      )
    RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM deleted);
$$;

REVOKE ALL ON FUNCTION public.delete_job_if_unscheduled(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_job_if_unscheduled(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_job_if_unscheduled(UUID) TO service_role;
