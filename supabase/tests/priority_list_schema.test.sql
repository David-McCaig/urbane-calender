BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

-- Supabase's local Postgres 17 image currently omits auth.jwt(), although the
-- hosted runtime and this repository's tenant helpers provide/expect it.
CREATE OR REPLACE FUNCTION auth.jwt()
RETURNS JSONB
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    NULLIF(current_setting('request.jwt.claims', TRUE), ''),
    '{}'
  )::JSONB;
$$;

CREATE FUNCTION pg_temp.authenticate(p_user_id UUID, p_shop_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', p_user_id::TEXT, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  PERFORM set_config(
    'request.jwt.claims',
    jsonb_build_object(
      'sub', p_user_id,
      'role', 'authenticated',
      'user_metadata', jsonb_build_object('active_shop_id', p_shop_id)
    )::TEXT,
    TRUE
  );
END;
$$;

GRANT EXECUTE ON FUNCTION pg_temp.authenticate(UUID, UUID)
  TO authenticated;

SELECT extensions.plan(38);

SELECT extensions.has_table('public', 'priority_lists', 'priority_lists exists');
SELECT extensions.has_table('public', 'priority_list_items', 'priority_list_items exists');
SELECT extensions.ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.priority_lists'::regclass),
  'priority_lists has RLS enabled'
);
SELECT extensions.ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.priority_list_items'::regclass),
  'priority_list_items has RLS enabled'
);
SELECT extensions.is(
  (SELECT relreplident::TEXT FROM pg_class WHERE oid = 'public.priority_lists'::regclass),
  'f',
  'priority_lists uses replica identity full'
);
SELECT extensions.is(
  (SELECT relreplident::TEXT FROM pg_class WHERE oid = 'public.priority_list_items'::regclass),
  'f',
  'priority_list_items uses replica identity full'
);
SELECT extensions.ok(
  EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
      AND tablename = 'priority_lists'
  ),
  'priority_lists is published to Realtime'
);
SELECT extensions.ok(
  EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
      AND tablename = 'priority_list_items'
  ),
  'priority_list_items is published to Realtime'
);
SELECT extensions.ok(
  has_table_privilege('authenticated', 'public.priority_lists', 'SELECT,INSERT,DELETE')
  AND has_column_privilege('authenticated', 'public.priority_lists', 'name', 'UPDATE')
  AND has_column_privilege('authenticated', 'public.priority_lists', 'description', 'UPDATE')
  AND NOT has_column_privilege('authenticated', 'public.priority_lists', 'created_by', 'UPDATE')
  AND has_table_privilege('authenticated', 'public.priority_list_items', 'SELECT,INSERT,UPDATE,DELETE'),
  'authenticated has required CRUD grants without creator updates'
);
SELECT extensions.ok(
  NOT has_table_privilege('authenticated', 'public.priority_lists', 'TRUNCATE')
  AND NOT has_table_privilege('authenticated', 'public.priority_list_items', 'TRUNCATE'),
  'authenticated cannot bypass RLS with truncate'
);
SELECT extensions.ok(
  NOT has_table_privilege('anon', 'public.priority_lists', 'SELECT')
  AND NOT has_table_privilege('anon', 'public.priority_list_items', 'SELECT'),
  'anonymous users have no table grants'
);
SELECT extensions.ok(
  (SELECT condeferrable FROM pg_constraint
   WHERE conname = 'priority_list_items_list_position_key'
     AND conrelid = 'public.priority_list_items'::regclass),
  'ordered-position uniqueness can be deferred for atomic reordering'
);

INSERT INTO auth.users (
  id, instance_id, email, aud, role, raw_user_meta_data, raw_app_meta_data,
  created_at, updated_at
) VALUES
  ('d1000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'priority-owner@test.local', 'authenticated', 'authenticated', '{}', '{}', NOW(), NOW()),
  ('d1000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'priority-manager@test.local', 'authenticated', 'authenticated', '{}', '{}', NOW(), NOW()),
  ('d1000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000',
   'priority-sales@test.local', 'authenticated', 'authenticated', '{}', '{}', NOW(), NOW()),
  ('d1000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000',
   'priority-mechanic@test.local', 'authenticated', 'authenticated', '{}', '{}', NOW(), NOW()),
  ('d1000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000',
   'priority-deleted@test.local', 'authenticated', 'authenticated', '{}', '{}', NOW(), NOW());
INSERT INTO public.shops (id, name) VALUES
  ('e1000000-0000-4000-8000-000000000001', 'Priority test shop'),
  ('e1000000-0000-4000-8000-000000000009', 'Other test shop');
INSERT INTO public.user_shop_memberships (user_id, shop_id, role) VALUES
  ('d1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'owner'),
  ('d1000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000001', 'manager'),
  ('d1000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000001', 'sales'),
  ('d1000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000001', 'mechanic'),
  ('d1000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000009', 'owner'),
  ('d1000000-0000-4000-8000-000000000005', 'e1000000-0000-4000-8000-000000000001', 'manager');

SET LOCAL ROLE authenticated;
SELECT pg_temp.authenticate(
  'd1000000-0000-4000-8000-000000000001',
  'e1000000-0000-4000-8000-000000000001'
);
SELECT extensions.lives_ok(
  $$INSERT INTO public.priority_lists (id, shop_id, name)
    VALUES ('a1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'Owner Queue')$$,
  'owner can create a queue'
);
SELECT extensions.is(
  (SELECT created_by FROM public.priority_lists
   WHERE id = 'a1000000-0000-4000-8000-000000000001'),
  'd1000000-0000-4000-8000-000000000001'::UUID,
  'created_by defaults to the authenticated user'
);
INSERT INTO public.priority_lists (id, shop_id, name, created_by)
VALUES (
  'a1000000-0000-4000-8000-000000000004',
  'e1000000-0000-4000-8000-000000000001',
  'Forged Creator Queue',
  'd1000000-0000-4000-8000-000000000002'
);
SELECT extensions.is(
  (SELECT created_by FROM public.priority_lists
   WHERE id = 'a1000000-0000-4000-8000-000000000004'),
  'd1000000-0000-4000-8000-000000000001'::UUID,
  'editors cannot forge creator attribution on insert'
);
SELECT extensions.throws_ok(
  $$UPDATE public.priority_lists
    SET created_by = 'd1000000-0000-4000-8000-000000000002'
    WHERE id = 'a1000000-0000-4000-8000-000000000001'$$,
  '42501',
  'permission denied for table priority_lists',
  'editors cannot update creator attribution'
);
DELETE FROM public.priority_lists
WHERE id = 'a1000000-0000-4000-8000-000000000004';

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT pg_temp.authenticate(
  'd1000000-0000-4000-8000-000000000002',
  'e1000000-0000-4000-8000-000000000001'
);
SELECT extensions.lives_ok(
  $$INSERT INTO public.priority_lists (id, shop_id, name)
    VALUES ('a1000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000001', 'Manager Queue')$$,
  'manager can create a queue'
);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT pg_temp.authenticate(
  'd1000000-0000-4000-8000-000000000005',
  'e1000000-0000-4000-8000-000000000001'
);
INSERT INTO public.priority_lists (id, shop_id, name)
VALUES ('a1000000-0000-4000-8000-000000000005', 'e1000000-0000-4000-8000-000000000001', 'Deleted Creator Queue');
RESET ROLE;
SELECT extensions.lives_ok(
  $$DELETE FROM auth.users WHERE id = 'd1000000-0000-4000-8000-000000000005'$$,
  'creator deletion succeeds'
);
SELECT extensions.is(
  (SELECT created_by FROM public.priority_lists
   WHERE id = 'a1000000-0000-4000-8000-000000000005'),
  NULL::UUID,
  'deleting a creator clears queue attribution'
);
DELETE FROM public.priority_lists
WHERE id = 'a1000000-0000-4000-8000-000000000005';

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT pg_temp.authenticate(
  'd1000000-0000-4000-8000-000000000004',
  'e1000000-0000-4000-8000-000000000001'
);
SELECT extensions.lives_ok(
  $$INSERT INTO public.priority_lists (id, shop_id, name)
    VALUES ('a1000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000001', 'Mechanic Queue')$$,
  'mechanic can create a queue'
);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT pg_temp.authenticate(
  'd1000000-0000-4000-8000-000000000003',
  'e1000000-0000-4000-8000-000000000001'
);
SELECT extensions.is(
  (SELECT COUNT(*)::INTEGER FROM public.priority_lists),
  3,
  'sales can read queues in their shop'
);
SELECT extensions.throws_ok(
  $$INSERT INTO public.priority_lists (shop_id, name)
    VALUES ('e1000000-0000-4000-8000-000000000001', 'Sales Queue')$$,
  '42501',
  'new row violates row-level security policy for table "priority_lists"',
  'sales cannot create queues'
);
UPDATE public.priority_lists
SET name = 'Changed by sales'
WHERE id = 'a1000000-0000-4000-8000-000000000001';
SELECT extensions.is(
  (SELECT name FROM public.priority_lists
   WHERE id = 'a1000000-0000-4000-8000-000000000001'),
  'Owner Queue',
  'sales cannot update queues'
);
DELETE FROM public.priority_lists
WHERE id = 'a1000000-0000-4000-8000-000000000001';
SELECT extensions.is(
  (SELECT COUNT(*)::INTEGER FROM public.priority_lists
   WHERE id = 'a1000000-0000-4000-8000-000000000001'),
  1,
  'sales cannot delete queues'
);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT pg_temp.authenticate(
  'd1000000-0000-4000-8000-000000000004',
  'e1000000-0000-4000-8000-000000000009'
);
SELECT extensions.lives_ok(
  $$INSERT INTO public.priority_lists (id, shop_id, name)
    VALUES ('a2000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000009', 'Other Shop Queue')$$,
  'an owner can create a queue in the active shop'
);
SELECT extensions.is(
  (SELECT COUNT(*)::INTEGER FROM public.priority_lists),
  1,
  'queues from another shop are hidden'
);
SELECT extensions.throws_ok(
  $$INSERT INTO public.priority_lists (shop_id, name)
    VALUES ('e1000000-0000-4000-8000-000000000001', 'Cross-shop Queue')$$,
  '42501',
  'new row violates row-level security policy for table "priority_lists"',
  'cross-shop inserts are rejected'
);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT pg_temp.authenticate(
  'd1000000-0000-4000-8000-000000000001',
  'e1000000-0000-4000-8000-000000000001'
);
SELECT extensions.lives_ok(
  $$INSERT INTO public.priority_list_items
      (id, shop_id, priority_list_id, workorder_id, position)
    VALUES
      ('c1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'WO-1', 0),
      ('c1000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'WO-2', 1)$$,
  'an editor can add ordered queue items'
);
SELECT extensions.throws_ok(
  $$INSERT INTO public.priority_list_items
      (shop_id, priority_list_id, workorder_id, position)
    VALUES
      ('e1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000002', 'WO-1', 0)$$,
  '23505',
  'duplicate key value violates unique constraint "priority_list_items_shop_workorder_key"',
  'one work order cannot belong to two queues in the same shop'
);
SELECT extensions.throws_ok(
  $$INSERT INTO public.priority_lists (shop_id, name)
    VALUES ('e1000000-0000-4000-8000-000000000001', ' Padded Queue ')$$,
  '23514',
  'new row for relation "priority_lists" violates check constraint "priority_lists_name_check"',
  'queue names must be trimmed'
);
SELECT extensions.throws_ok(
  $$INSERT INTO public.priority_list_items
      (shop_id, priority_list_id, workorder_id, position)
    VALUES
      ('e1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', ' ', 2)$$,
  '23514',
  'new row for relation "priority_list_items" violates check constraint "priority_list_items_workorder_check"',
  'work-order IDs must be nonblank and trimmed'
);
SET CONSTRAINTS priority_list_items_list_position_key DEFERRED;
UPDATE public.priority_list_items
SET position = CASE workorder_id WHEN 'WO-1' THEN 1 ELSE 0 END
WHERE priority_list_id = 'a1000000-0000-4000-8000-000000000001';
SET CONSTRAINTS priority_list_items_list_position_key IMMEDIATE;
SELECT extensions.is(
  (SELECT workorder_id FROM public.priority_list_items
   WHERE priority_list_id = 'a1000000-0000-4000-8000-000000000001'
   ORDER BY position LIMIT 1),
  'WO-2',
  'positions can be atomically reordered'
);
DELETE FROM public.priority_lists
WHERE id = 'a1000000-0000-4000-8000-000000000001';
SELECT extensions.is(
  (SELECT COUNT(*)::INTEGER FROM public.priority_list_items
   WHERE priority_list_id = 'a1000000-0000-4000-8000-000000000001'),
  0,
  'deleting a queue cascades only to its membership rows'
);

RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', TRUE);
SELECT set_config('request.jwt.claim.role', 'anon', TRUE);
SELECT set_config('request.jwt.claims', '{"role":"anon"}', TRUE);
SELECT extensions.throws_ok(
  $$SELECT * FROM public.priority_lists$$,
  '42501',
  'permission denied for table priority_lists',
  'anonymous queue access is rejected'
);

RESET ROLE;
SELECT extensions.ok(
  has_table_privilege('service_role', 'public.priority_lists', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
  AND has_table_privilege('service_role', 'public.priority_list_items', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'),
  'service_role retains full table privileges'
);
SELECT extensions.ok(
  (SELECT COUNT(*) = 4 FROM pg_policy
   WHERE polrelid = 'public.priority_lists'::regclass)
  AND (SELECT COUNT(*) = 4 FROM pg_policy
       WHERE polrelid = 'public.priority_list_items'::regclass),
  'both tables define select and editor mutation policies'
);
SELECT extensions.ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'priority_list_items_list_shop_fkey'
      AND conrelid = 'public.priority_list_items'::regclass
      AND confdeltype = 'c'
  ),
  'queue item list references cascade on queue deletion'
);
SELECT extensions.ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'priority_list_items_shop_workorder_key'
      AND conrelid = 'public.priority_list_items'::regclass
  ),
  'queue membership is unique per shop and work order'
);

SELECT * FROM extensions.finish();
ROLLBACK;
