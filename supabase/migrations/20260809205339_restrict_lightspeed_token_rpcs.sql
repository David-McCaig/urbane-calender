-- Token encryption requires owner privileges, but decrypted credentials must
-- only cross the database boundary through trusted server code.
CREATE OR REPLACE FUNCTION public.get_decrypted_lightspeed_integration(
  p_shop_id UUID
)
RETURNS TABLE(
  id UUID,
  shop_id UUID,
  integration_type TEXT,
  access_token TEXT,
  refresh_token TEXT,
  expires_at TIMESTAMPTZ,
  account_id TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
  v_key TEXT;
BEGIN
  v_key := public.get_lightspeed_encryption_key();

  RETURN QUERY
  SELECT
    li.id,
    li.shop_id,
    li.integration_type,
    extensions.pgp_sym_decrypt(li.access_token_encrypted, v_key)::TEXT,
    CASE
      WHEN li.refresh_token_encrypted IS NOT NULL
      THEN extensions.pgp_sym_decrypt(li.refresh_token_encrypted, v_key)::TEXT
      ELSE NULL
    END,
    li.expires_at,
    li.account_id,
    li.created_at,
    li.updated_at
  FROM public.lightspeed_integrations AS li
  WHERE li.shop_id = p_shop_id
    AND li.integration_type = 'lightspeed';
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_lightspeed_integration(
  p_shop_id UUID,
  p_access_token TEXT,
  p_refresh_token TEXT,
  p_expires_at TIMESTAMPTZ,
  p_account_id TEXT
)
RETURNS VOID
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
  v_key TEXT;
BEGIN
  v_key := public.get_lightspeed_encryption_key();

  INSERT INTO public.lightspeed_integrations (
    shop_id,
    integration_type,
    access_token_encrypted,
    refresh_token_encrypted,
    expires_at,
    account_id
  )
  VALUES (
    p_shop_id,
    'lightspeed',
    extensions.pgp_sym_encrypt(p_access_token, v_key),
    CASE
      WHEN p_refresh_token IS NOT NULL
      THEN extensions.pgp_sym_encrypt(p_refresh_token, v_key)
      ELSE NULL
    END,
    p_expires_at,
    p_account_id
  )
  ON CONFLICT (shop_id, integration_type)
  DO UPDATE SET
    access_token_encrypted = EXCLUDED.access_token_encrypted,
    refresh_token_encrypted = EXCLUDED.refresh_token_encrypted,
    expires_at = EXCLUDED.expires_at,
    account_id = EXCLUDED.account_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_decrypted_lightspeed_integration(UUID)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_decrypted_lightspeed_integration(UUID)
  TO service_role;

REVOKE EXECUTE ON FUNCTION public.upsert_lightspeed_integration(
  UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_lightspeed_integration(
  UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT
) TO service_role;

DO $$
BEGIN
  IF has_function_privilege(
    'anon',
    'public.get_decrypted_lightspeed_integration(uuid)',
    'EXECUTE'
  ) OR has_function_privilege(
    'authenticated',
    'public.get_decrypted_lightspeed_integration(uuid)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'service_role',
    'public.get_decrypted_lightspeed_integration(uuid)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Unexpected get_decrypted_lightspeed_integration privileges';
  END IF;

  IF has_function_privilege(
    'anon',
    'public.upsert_lightspeed_integration(uuid,text,text,timestamp with time zone,text)',
    'EXECUTE'
  ) OR has_function_privilege(
    'authenticated',
    'public.upsert_lightspeed_integration(uuid,text,text,timestamp with time zone,text)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'service_role',
    'public.upsert_lightspeed_integration(uuid,text,text,timestamp with time zone,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Unexpected upsert_lightspeed_integration privileges';
  END IF;
END;
$$;
