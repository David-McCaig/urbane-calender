-- Keep scheduled job references inside the row's tenant.
CREATE UNIQUE INDEX IF NOT EXISTS jobs_shop_id_id_key
  ON public.jobs (shop_id, id);

ALTER TABLE public.scheduled_jobs
  DROP CONSTRAINT IF EXISTS scheduled_jobs_job_id_fkey;

ALTER TABLE public.scheduled_jobs
  DROP CONSTRAINT IF EXISTS scheduled_jobs_mechanic_id_fkey;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'scheduled_jobs_job_shop_fkey'
      AND conrelid = 'public.scheduled_jobs'::regclass
  ) THEN
    ALTER TABLE public.scheduled_jobs
      ADD CONSTRAINT scheduled_jobs_job_shop_fkey
      FOREIGN KEY (shop_id, job_id)
      REFERENCES public.jobs(shop_id, id)
      ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'scheduled_jobs_mechanic_shop_fkey'
      AND conrelid = 'public.scheduled_jobs'::regclass
  ) THEN
    ALTER TABLE public.scheduled_jobs
      ADD CONSTRAINT scheduled_jobs_mechanic_shop_fkey
      FOREIGN KEY (shop_id, mechanic_id)
      REFERENCES public.mechanics(shop_id, id)
      ON DELETE CASCADE;
  END IF;
END;
$$;

-- Sales needs its own membership to resolve the active shop, but not the
-- shop-wide member list or invitation tokens.
DROP POLICY IF EXISTS "Users can view members in their shops"
  ON public.user_shop_memberships;
CREATE POLICY "Users can view members in their shops"
  ON public.user_shop_memberships
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (
      shop_id = (SELECT private.get_user_shop_id())
      AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
    )
  );

DROP POLICY IF EXISTS "Members can view invitations for their shop"
  ON public.invitations;
CREATE POLICY "Members can view invitations for their shop"
  ON public.invitations
  FOR SELECT
  TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );
