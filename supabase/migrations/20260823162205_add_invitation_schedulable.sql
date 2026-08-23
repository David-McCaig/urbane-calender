ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS schedulable BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE public.invitations
SET schedulable = FALSE
WHERE role = 'sales' AND schedulable;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'invitations_sales_not_schedulable'
      AND conrelid = 'public.invitations'::regclass
  ) THEN
    ALTER TABLE public.invitations
      ADD CONSTRAINT invitations_sales_not_schedulable
      CHECK (role <> 'sales' OR NOT schedulable);
  END IF;
END;
$$;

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

  IF v_invitation.schedulable THEN
    INSERT INTO public.mechanics (shop_id, profile_id, specialty, is_active)
    SELECT v_invitation.shop_id, v_profile_id, 'Service', TRUE
    WHERE NOT EXISTS (
      SELECT 1 FROM public.mechanics WHERE profile_id = v_profile_id
    );
  END IF;

  UPDATE public.invitations SET accepted_at = NOW() WHERE id = v_invitation.id;
  RETURN v_invitation.shop_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_invitation(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_invitation(TEXT) TO authenticated;
