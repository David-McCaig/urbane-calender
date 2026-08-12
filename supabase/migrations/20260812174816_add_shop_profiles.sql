CREATE TABLE IF NOT EXISTS public.shop_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  avatar TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS shop_profiles_shop_user_key
  ON public.shop_profiles (shop_id, user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS shop_profiles_shop_id_idx ON public.shop_profiles (shop_id);

INSERT INTO public.shop_profiles (shop_id, user_id, display_name, avatar, created_at, updated_at)
SELECT DISTINCT ON (mechanic.shop_id, mechanic.user_id)
  mechanic.shop_id,
  mechanic.user_id,
  mechanic.name,
  COALESCE(NULLIF(mechanic.avatar, ''), UPPER(LEFT(mechanic.name, 1))),
  mechanic.created_at,
  mechanic.updated_at
FROM public.mechanics AS mechanic
WHERE mechanic.user_id IS NOT NULL
ORDER BY mechanic.shop_id, mechanic.user_id, mechanic.created_at
ON CONFLICT (shop_id, user_id) WHERE user_id IS NOT NULL DO NOTHING;

INSERT INTO public.shop_profiles (id, shop_id, display_name, avatar, created_at, updated_at)
SELECT
  mechanic.id,
  mechanic.shop_id,
  mechanic.name,
  COALESCE(NULLIF(mechanic.avatar, ''), UPPER(LEFT(mechanic.name, 1))),
  mechanic.created_at,
  mechanic.updated_at
FROM public.mechanics AS mechanic
WHERE mechanic.user_id IS NULL
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.shop_profiles (shop_id, user_id, display_name, avatar)
SELECT
  membership.shop_id,
  membership.user_id,
  COALESCE(
    NULLIF(BTRIM(auth_user.raw_user_meta_data ->> 'display_name'), ''),
    NULLIF(SPLIT_PART(auth_user.email, '@', 1), ''),
    'Shop Member'
  ),
  UPPER(LEFT(COALESCE(
    NULLIF(BTRIM(auth_user.raw_user_meta_data ->> 'display_name'), ''),
    NULLIF(SPLIT_PART(auth_user.email, '@', 1), ''),
    'M'
  ), 1))
FROM public.user_shop_memberships AS membership
JOIN auth.users AS auth_user ON auth_user.id = membership.user_id
WHERE NOT EXISTS (
  SELECT 1
  FROM public.shop_profiles AS profile
  WHERE profile.shop_id = membership.shop_id
    AND profile.user_id = membership.user_id
);

ALTER TABLE public.mechanics ADD COLUMN IF NOT EXISTS profile_id UUID;

UPDATE public.mechanics AS mechanic
SET profile_id = profile.id
FROM public.shop_profiles AS profile
WHERE profile.shop_id = mechanic.shop_id
  AND (
    (mechanic.user_id IS NOT NULL AND profile.user_id = mechanic.user_id)
    OR (mechanic.user_id IS NULL AND profile.id = mechanic.id)
  );

ALTER TABLE public.mechanics ALTER COLUMN profile_id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'mechanics_profile_shop_fkey'
      AND conrelid = 'public.mechanics'::regclass
  ) THEN
    ALTER TABLE public.mechanics
      ADD CONSTRAINT mechanics_profile_shop_fkey
      FOREIGN KEY (shop_id, profile_id)
      REFERENCES public.shop_profiles(shop_id, id)
      ON DELETE RESTRICT;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS mechanics_profile_id_idx ON public.mechanics (profile_id);

DROP TRIGGER IF EXISTS update_shop_profiles_updated_at ON public.shop_profiles;
CREATE TRIGGER update_shop_profiles_updated_at
  BEFORE UPDATE ON public.shop_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.shop_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view shop profiles" ON public.shop_profiles;
CREATE POLICY "Members can view shop profiles"
  ON public.shop_profiles
  FOR SELECT
  TO authenticated
  USING (shop_id = (SELECT private.get_user_shop_id()));

DROP POLICY IF EXISTS "Managers can insert shop profiles" ON public.shop_profiles;
CREATE POLICY "Managers can insert shop profiles"
  ON public.shop_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager')
  );

DROP POLICY IF EXISTS "Managers or profile owners can update shop profiles" ON public.shop_profiles;
CREATE POLICY "Managers or profile owners can update shop profiles"
  ON public.shop_profiles
  FOR UPDATE
  TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (
      (SELECT private.get_user_shop_role()) IN ('owner', 'manager')
      OR user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (
      (SELECT private.get_user_shop_role()) IN ('owner', 'manager')
      OR user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Managers can delete shop profiles" ON public.shop_profiles;
CREATE POLICY "Managers can delete shop profiles"
  ON public.shop_profiles
  FOR DELETE
  TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager')
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.shop_profiles TO authenticated;
GRANT ALL ON public.shop_profiles TO service_role;

CREATE OR REPLACE FUNCTION public.accept_invitation(p_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_user_email TEXT;
  v_invitation public.invitations%ROWTYPE;
  v_display_name TEXT;
  v_profile_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT email, COALESCE(
    NULLIF(BTRIM(raw_user_meta_data ->> 'display_name'), ''),
    SPLIT_PART(email, '@', 1),
    'Shop Member'
  )
  INTO v_user_email, v_display_name
  FROM auth.users
  WHERE id = v_user_id;

  SELECT * INTO v_invitation
  FROM public.invitations
  WHERE token = p_token
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired invitation link.';
  END IF;

  IF v_user_email IS NULL OR
     LOWER(BTRIM(v_invitation.email)) <> LOWER(BTRIM(v_user_email)) THEN
    RAISE EXCEPTION 'This invitation was sent to a different email address.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_shop_memberships
    WHERE user_id = v_user_id AND shop_id = v_invitation.shop_id
  ) THEN
    UPDATE public.invitations
    SET accepted_at = COALESCE(accepted_at, NOW())
    WHERE id = v_invitation.id;
    RETURN v_invitation.shop_id;
  END IF;

  IF v_invitation.accepted_at IS NOT NULL OR v_invitation.expires_at <= NOW() THEN
    RAISE EXCEPTION 'Invalid or expired invitation link.';
  END IF;

  INSERT INTO public.user_shop_memberships (user_id, shop_id, role)
  VALUES (v_user_id, v_invitation.shop_id, v_invitation.role);

  INSERT INTO public.shop_profiles (shop_id, user_id, display_name, avatar)
  VALUES (
    v_invitation.shop_id,
    v_user_id,
    v_display_name,
    UPPER(LEFT(v_display_name, 1))
  )
  ON CONFLICT (shop_id, user_id) WHERE user_id IS NOT NULL
  DO UPDATE SET display_name = EXCLUDED.display_name
  RETURNING id INTO v_profile_id;

  IF v_invitation.role = 'mechanic' THEN
    INSERT INTO public.mechanics (
      shop_id, profile_id, user_id, name, avatar, specialty, is_active
    )
    SELECT
      v_invitation.shop_id,
      v_profile_id,
      v_user_id,
      v_display_name,
      UPPER(LEFT(v_display_name, 1)),
      'Mechanic',
      TRUE
    WHERE NOT EXISTS (
      SELECT 1 FROM public.mechanics WHERE profile_id = v_profile_id
    );
  END IF;

  UPDATE public.invitations SET accepted_at = NOW() WHERE id = v_invitation.id;
  RETURN v_invitation.shop_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_invitation(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accept_invitation(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.accept_invitation(TEXT) TO authenticated;

DROP POLICY IF EXISTS "Users can insert jobs for their shop" ON public.jobs;
DROP POLICY IF EXISTS "Editors can insert jobs for their shop" ON public.jobs;
CREATE POLICY "Editors can insert jobs for their shop" ON public.jobs
  FOR INSERT TO authenticated
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Users can update jobs from their shop" ON public.jobs;
DROP POLICY IF EXISTS "Editors can update jobs from their shop" ON public.jobs;
CREATE POLICY "Editors can update jobs from their shop" ON public.jobs
  FOR UPDATE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  )
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Users can delete jobs from their shop" ON public.jobs;
DROP POLICY IF EXISTS "Editors can delete jobs from their shop" ON public.jobs;
CREATE POLICY "Editors can delete jobs from their shop" ON public.jobs
  FOR DELETE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Users can insert scheduled jobs for their shop" ON public.scheduled_jobs;
DROP POLICY IF EXISTS "Editors can insert scheduled jobs for their shop" ON public.scheduled_jobs;
CREATE POLICY "Editors can insert scheduled jobs for their shop" ON public.scheduled_jobs
  FOR INSERT TO authenticated
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Users can update scheduled jobs from their shop" ON public.scheduled_jobs;
DROP POLICY IF EXISTS "Editors can update scheduled jobs from their shop" ON public.scheduled_jobs;
CREATE POLICY "Editors can update scheduled jobs from their shop" ON public.scheduled_jobs
  FOR UPDATE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  )
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Users can delete scheduled jobs from their shop" ON public.scheduled_jobs;
DROP POLICY IF EXISTS "Editors can delete scheduled jobs from their shop" ON public.scheduled_jobs;
CREATE POLICY "Editors can delete scheduled jobs from their shop" ON public.scheduled_jobs
  FOR DELETE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Members can insert mechanic day statuses" ON public.mechanic_day_statuses;
DROP POLICY IF EXISTS "Editors can insert mechanic day statuses" ON public.mechanic_day_statuses;
CREATE POLICY "Editors can insert mechanic day statuses" ON public.mechanic_day_statuses
  FOR INSERT TO authenticated
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Members can update mechanic day statuses" ON public.mechanic_day_statuses;
DROP POLICY IF EXISTS "Editors can update mechanic day statuses" ON public.mechanic_day_statuses;
CREATE POLICY "Editors can update mechanic day statuses" ON public.mechanic_day_statuses
  FOR UPDATE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  )
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Members can delete mechanic day statuses" ON public.mechanic_day_statuses;
DROP POLICY IF EXISTS "Editors can delete mechanic day statuses" ON public.mechanic_day_statuses;
CREATE POLICY "Editors can delete mechanic day statuses" ON public.mechanic_day_statuses
  FOR DELETE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );
