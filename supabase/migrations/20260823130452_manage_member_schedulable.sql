CREATE UNIQUE INDEX IF NOT EXISTS mechanics_shop_profile_key
  ON public.mechanics (shop_id, profile_id);

CREATE OR REPLACE FUNCTION public.update_member_role(
  p_shop_id UUID,
  p_user_id UUID,
  p_role public.membership_role
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_current_role public.membership_role;
  v_profile_id UUID;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  PERFORM 1
  FROM public.user_shop_memberships
  WHERE shop_id = p_shop_id
  FOR UPDATE;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_shop_memberships
    WHERE shop_id = p_shop_id
      AND user_id = v_caller_id
      AND role = 'owner'
  ) THEN
    RAISE EXCEPTION 'Only shop owners can change member roles';
  END IF;

  SELECT role
  INTO v_current_role
  FROM public.user_shop_memberships
  WHERE shop_id = p_shop_id
    AND user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  IF v_current_role = 'owner'
     AND p_role <> 'owner'
     AND NOT EXISTS (
       SELECT 1
       FROM public.user_shop_memberships
       WHERE shop_id = p_shop_id
         AND user_id <> p_user_id
         AND role = 'owner'
     ) THEN
    RAISE EXCEPTION 'Cannot change the role of the last owner. Promote another member first.';
  END IF;

  UPDATE public.user_shop_memberships
  SET role = p_role
  WHERE shop_id = p_shop_id
    AND user_id = p_user_id;

  -- Sales can never receive scheduled work. Other role changes leave the
  -- independent schedulable setting untouched.
  IF p_role = 'sales' THEN
    SELECT id
    INTO v_profile_id
    FROM public.shop_profiles
    WHERE shop_id = p_shop_id
      AND user_id = p_user_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Member profile not found';
    END IF;

    UPDATE public.mechanics
    SET is_active = FALSE
    WHERE shop_id = p_shop_id
      AND profile_id = v_profile_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_member_schedulable(
  p_shop_id UUID,
  p_user_id UUID,
  p_schedulable BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_target_role public.membership_role;
  v_profile_id UUID;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_schedulable IS NULL THEN
    RAISE EXCEPTION 'Schedulable state is required';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_shop_memberships
    WHERE shop_id = p_shop_id
      AND user_id = v_caller_id
      AND role = 'owner'
  ) THEN
    RAISE EXCEPTION 'Only shop owners can manage schedulable members';
  END IF;

  SELECT role
  INTO v_target_role
  FROM public.user_shop_memberships
  WHERE shop_id = p_shop_id
    AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  IF p_schedulable AND v_target_role = 'sales' THEN
    RAISE EXCEPTION 'Sales members cannot be schedulable';
  END IF;

  SELECT id
  INTO v_profile_id
  FROM public.shop_profiles
  WHERE shop_id = p_shop_id
    AND user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member profile not found';
  END IF;

  UPDATE public.mechanics
  SET is_active = p_schedulable
  WHERE shop_id = p_shop_id
    AND profile_id = v_profile_id;

  IF p_schedulable AND NOT FOUND THEN
    INSERT INTO public.mechanics (shop_id, profile_id, specialty, is_active)
    VALUES (p_shop_id, v_profile_id, 'Service', TRUE);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.set_member_schedulable(
  UUID, UUID, BOOLEAN
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_member_schedulable(
  UUID, UUID, BOOLEAN
) TO authenticated;

DROP POLICY IF EXISTS "Users can insert mechanics for their shop"
  ON public.mechanics;
DROP POLICY IF EXISTS "Users can update mechanics from their shop"
  ON public.mechanics;
DROP POLICY IF EXISTS "Users can delete mechanics from their shop"
  ON public.mechanics;
REVOKE INSERT, UPDATE, DELETE ON public.mechanics FROM authenticated;

DO $$
BEGIN
  IF has_function_privilege(
    'anon',
    'public.set_member_schedulable(uuid,uuid,boolean)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'authenticated',
    'public.set_member_schedulable(uuid,uuid,boolean)',
    'EXECUTE'
  ) OR has_table_privilege(
    'authenticated',
    'public.mechanics',
    'INSERT'
  ) OR has_table_privilege(
    'authenticated',
    'public.mechanics',
    'UPDATE'
  ) OR has_table_privilege(
    'authenticated',
    'public.mechanics',
    'DELETE'
  ) THEN
    RAISE EXCEPTION 'Unexpected schedulable mutation privileges';
  END IF;
END;
$$;
