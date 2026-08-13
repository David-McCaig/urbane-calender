CREATE OR REPLACE FUNCTION public.delete_job_if_unscheduled(p_job_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  PERFORM 1
  FROM public.jobs AS job
  WHERE job.id = p_job_id
  FOR UPDATE;

  DELETE FROM public.jobs AS job
  WHERE job.id = p_job_id
    AND NOT EXISTS (
      SELECT 1
      FROM public.scheduled_jobs AS scheduled_job
      WHERE scheduled_job.job_id = job.id
    );

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_job_if_unscheduled(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_job_if_unscheduled(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_job_if_unscheduled(UUID) TO service_role;
