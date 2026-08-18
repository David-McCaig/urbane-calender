-- Functions are private by default; Data API access must be granted explicitly.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.accept_invitation(TEXT)
  TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_lightspeed_encryption_key()
  TO service_role;
GRANT EXECUTE ON FUNCTION public.get_decrypted_lightspeed_integration(UUID)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.upsert_lightspeed_integration(
  UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT
) TO service_role;

-- Prove both the explicit grants above and the default for future functions.
CREATE OR REPLACE FUNCTION public.verify_default_function_privileges()
RETURNS VOID
LANGUAGE sql
AS 'SELECT';

DO $$
BEGIN
  IF has_function_privilege(
    'anon',
    'public.verify_default_function_privileges()',
    'EXECUTE'
  ) OR has_function_privilege(
    'authenticated',
    'public.verify_default_function_privileges()',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'New public functions must not be executable by Data API roles';
  END IF;

  IF has_function_privilege(
    'anon',
    'public.accept_invitation(text)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'authenticated',
    'public.accept_invitation(text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Unexpected accept_invitation privileges';
  END IF;

  IF has_function_privilege(
    'authenticated',
    'public.get_lightspeed_encryption_key()',
    'EXECUTE'
  ) OR has_function_privilege(
    'authenticated',
    'public.get_decrypted_lightspeed_integration(uuid)',
    'EXECUTE'
  ) OR has_function_privilege(
    'authenticated',
    'public.upsert_lightspeed_integration(uuid,text,text,timestamp with time zone,text)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'service_role',
    'public.get_lightspeed_encryption_key()',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'service_role',
    'public.get_decrypted_lightspeed_integration(uuid)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'service_role',
    'public.upsert_lightspeed_integration(uuid,text,text,timestamp with time zone,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Unexpected Lightspeed function privileges';
  END IF;
END;
$$;

DROP FUNCTION public.verify_default_function_privileges();
