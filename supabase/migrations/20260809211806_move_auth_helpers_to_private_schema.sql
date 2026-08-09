-- Keep RLS authorization helpers callable by policies but out of PostgREST's
-- exposed public schema.
CREATE SCHEMA IF NOT EXISTS private;

DO $$
BEGIN
  IF to_regprocedure('public.get_user_shop_id()') IS NOT NULL THEN
    ALTER FUNCTION public.get_user_shop_id() SET SCHEMA private;
  END IF;

  IF to_regprocedure('public.get_user_shop_role()') IS NOT NULL THEN
    ALTER FUNCTION public.get_user_shop_role() SET SCHEMA private;
  END IF;
END;
$$;

-- The function body is parsed independently of ALTER FUNCTION, so replace its
-- old schema-qualified reference after moving it.
CREATE OR REPLACE FUNCTION private.get_user_shop_role()
RETURNS public.membership_role
STABLE
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
  role_value public.membership_role;
  uid UUID := auth.uid();
  active_shop_id UUID := private.get_user_shop_id();
BEGIN
  IF uid IS NOT NULL AND active_shop_id IS NOT NULL THEN
    SELECT membership.role
    INTO role_value
    FROM public.user_shop_memberships AS membership
    WHERE membership.user_id = uid
      AND membership.shop_id = active_shop_id;
  END IF;

  RETURN role_value;
END;
$$;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION private.get_user_shop_id() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION private.get_user_shop_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.get_user_shop_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.get_user_shop_role() TO authenticated, service_role;
