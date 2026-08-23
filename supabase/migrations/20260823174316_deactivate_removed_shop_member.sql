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

  UPDATE public.mechanics AS mechanic
  SET is_active = FALSE
  FROM public.shop_profiles AS profile
  WHERE profile.shop_id = p_shop_id
    AND profile.user_id = p_user_id
    AND mechanic.shop_id = p_shop_id
    AND mechanic.profile_id = profile.id;

  DELETE FROM public.user_shop_memberships
  WHERE shop_id = p_shop_id
    AND user_id = p_user_id;
END;
$$;
