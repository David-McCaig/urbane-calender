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
  v_mechanic_name TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT email, COALESCE(
    NULLIF(BTRIM(raw_user_meta_data ->> 'display_name'), ''),
    SPLIT_PART(email, '@', 1),
    'Shop Member'
  )
  INTO v_user_email, v_mechanic_name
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
    SELECT 1
    FROM public.user_shop_memberships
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

  INSERT INTO public.mechanics (
    shop_id, user_id, name, avatar, specialty, is_active
  )
  SELECT
    v_invitation.shop_id,
    v_user_id,
    v_mechanic_name,
    UPPER(LEFT(v_mechanic_name, 1)),
    CASE v_invitation.role
      WHEN 'manager' THEN 'Shop Manager'
      WHEN 'owner' THEN 'Shop Owner'
      ELSE 'Service Writer'
    END,
    TRUE
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.mechanics
    WHERE shop_id = v_invitation.shop_id AND user_id = v_user_id
  );

  UPDATE public.invitations
  SET accepted_at = NOW()
  WHERE id = v_invitation.id;

  RETURN v_invitation.shop_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_invitation(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accept_invitation(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.accept_invitation(TEXT) TO authenticated;
