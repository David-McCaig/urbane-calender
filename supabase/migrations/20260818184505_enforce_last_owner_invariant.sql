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

  -- Serialize role changes for this shop before making authorization or
  -- last-owner decisions.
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

  IF p_role IN ('mechanic', 'sales') THEN
    SELECT id
    INTO v_profile_id
    FROM public.shop_profiles
    WHERE shop_id = p_shop_id
      AND user_id = p_user_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Member profile not found';
    END IF;
  END IF;

  IF p_role = 'mechanic' THEN
    UPDATE public.mechanics
    SET is_active = TRUE
    WHERE shop_id = p_shop_id
      AND profile_id = v_profile_id;

    IF NOT FOUND THEN
      INSERT INTO public.mechanics (shop_id, profile_id, specialty, is_active)
      VALUES (p_shop_id, v_profile_id, 'Mechanic', TRUE);
    END IF;
  ELSIF p_role = 'sales' THEN
    UPDATE public.mechanics
    SET is_active = FALSE
    WHERE shop_id = p_shop_id
      AND profile_id = v_profile_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_shop_member(
  p_shop_id UUID,
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_target_role public.membership_role;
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
    RAISE EXCEPTION 'Only shop owners can remove members';
  END IF;

  IF p_user_id = v_caller_id THEN
    RAISE EXCEPTION 'You cannot remove yourself. Transfer ownership first or delete the shop.';
  END IF;

  SELECT role
  INTO v_target_role
  FROM public.user_shop_memberships
  WHERE shop_id = p_shop_id
    AND user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  IF v_target_role = 'owner'
     AND NOT EXISTS (
       SELECT 1
       FROM public.user_shop_memberships
       WHERE shop_id = p_shop_id
         AND user_id <> p_user_id
         AND role = 'owner'
     ) THEN
    RAISE EXCEPTION 'Cannot remove the last owner. Promote another member first.';
  END IF;

  DELETE FROM public.user_shop_memberships
  WHERE shop_id = p_shop_id
    AND user_id = p_user_id;
END;
$$;

DROP POLICY IF EXISTS "Owners can update memberships"
  ON public.user_shop_memberships;
DROP POLICY IF EXISTS "Owners can delete memberships"
  ON public.user_shop_memberships;
REVOKE UPDATE ON public.user_shop_memberships FROM authenticated;
REVOKE DELETE ON public.user_shop_memberships FROM authenticated;

REVOKE ALL ON FUNCTION public.update_member_role(
  UUID, UUID, public.membership_role
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_member_role(
  UUID, UUID, public.membership_role
) TO authenticated;

REVOKE ALL ON FUNCTION public.remove_shop_member(
  UUID, UUID
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.remove_shop_member(
  UUID, UUID
) TO authenticated;

DO $$
BEGIN
  IF has_table_privilege(
    'authenticated',
    'public.user_shop_memberships',
    'UPDATE'
  ) OR has_table_privilege(
    'authenticated',
    'public.user_shop_memberships',
    'DELETE'
  ) OR has_function_privilege(
    'anon',
    'public.update_member_role(uuid,uuid,public.membership_role)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'authenticated',
    'public.update_member_role(uuid,uuid,public.membership_role)',
    'EXECUTE'
  ) OR has_function_privilege(
    'anon',
    'public.remove_shop_member(uuid,uuid)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'authenticated',
    'public.remove_shop_member(uuid,uuid)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Unexpected membership mutation privileges';
  END IF;
END;
$$;
