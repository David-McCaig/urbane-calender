-- Priority Lists are queues of external Lightspeed IDs, not copies of jobs.
-- Queue/calendar transfers are implemented by the separate atomic-operations
-- ticket (86d4arg4w). Those operations must use scheduled_jobs, not merely jobs,
-- to determine calendar placement and serialize conflicting work-order moves.

CREATE TABLE IF NOT EXISTS public.priority_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_by UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT priority_lists_id_shop_key UNIQUE (id, shop_id),
  CONSTRAINT priority_lists_name_check CHECK (
    name = BTRIM(name, E' \t\n\r') AND CHAR_LENGTH(name) BETWEEN 1 AND 120
  ),
  CONSTRAINT priority_lists_description_check CHECK (CHAR_LENGTH(description) <= 2000)
);

CREATE TABLE IF NOT EXISTS public.priority_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  priority_list_id UUID NOT NULL,
  workorder_id TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT priority_list_items_list_shop_fkey
    FOREIGN KEY (priority_list_id, shop_id)
    REFERENCES public.priority_lists(id, shop_id) ON DELETE CASCADE,
  CONSTRAINT priority_list_items_shop_workorder_key UNIQUE (shop_id, workorder_id),
  -- Allows position swaps in one statement, or SET CONSTRAINTS ... DEFERRED
  -- inside the forthcoming atomic reorder function. Also indexes ordered reads.
  CONSTRAINT priority_list_items_list_position_key
    UNIQUE (priority_list_id, position) DEFERRABLE INITIALLY IMMEDIATE,
  CONSTRAINT priority_list_items_workorder_check CHECK (
    workorder_id = BTRIM(workorder_id, E' \t\n\r')
    AND CHAR_LENGTH(workorder_id) BETWEEN 1 AND 255
  )
);

CREATE INDEX IF NOT EXISTS priority_lists_shop_id_idx
  ON public.priority_lists (shop_id);
CREATE INDEX IF NOT EXISTS priority_lists_created_by_idx
  ON public.priority_lists (created_by);
-- The item uniqueness indexes already cover shop and ordered-list lookups.

DROP TRIGGER IF EXISTS update_priority_lists_updated_at ON public.priority_lists;
CREATE TRIGGER update_priority_lists_updated_at
  BEFORE UPDATE ON public.priority_lists
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION private.enforce_priority_list_creator()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.created_by := auth.uid();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.enforce_priority_list_creator()
  FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS enforce_priority_list_creator ON public.priority_lists;
CREATE TRIGGER enforce_priority_list_creator
  BEFORE INSERT ON public.priority_lists
  FOR EACH ROW EXECUTE FUNCTION private.enforce_priority_list_creator();

ALTER TABLE public.priority_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.priority_list_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view priority lists" ON public.priority_lists;
CREATE POLICY "Members can view priority lists" ON public.priority_lists
  FOR SELECT TO authenticated
  USING (shop_id = (SELECT private.get_user_shop_id()));

DROP POLICY IF EXISTS "Editors can insert priority lists" ON public.priority_lists;
CREATE POLICY "Editors can insert priority lists" ON public.priority_lists
  FOR INSERT TO authenticated
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Editors can update priority lists" ON public.priority_lists;
CREATE POLICY "Editors can update priority lists" ON public.priority_lists
  FOR UPDATE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  )
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Editors can delete priority lists" ON public.priority_lists;
CREATE POLICY "Editors can delete priority lists" ON public.priority_lists
  FOR DELETE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Members can view priority list items" ON public.priority_list_items;
CREATE POLICY "Members can view priority list items" ON public.priority_list_items
  FOR SELECT TO authenticated
  USING (shop_id = (SELECT private.get_user_shop_id()));

DROP POLICY IF EXISTS "Editors can insert priority list items" ON public.priority_list_items;
CREATE POLICY "Editors can insert priority list items" ON public.priority_list_items
  FOR INSERT TO authenticated
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Editors can update priority list items" ON public.priority_list_items;
CREATE POLICY "Editors can update priority list items" ON public.priority_list_items
  FOR UPDATE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  )
  WITH CHECK (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

DROP POLICY IF EXISTS "Editors can delete priority list items" ON public.priority_list_items;
CREATE POLICY "Editors can delete priority list items" ON public.priority_list_items
  FOR DELETE TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) IN ('owner', 'manager', 'mechanic')
  );

-- Existing default privileges grant ALL to authenticated. Narrow these tables
-- explicitly: TRUNCATE bypasses RLS and must never be available to API users.
REVOKE ALL ON public.priority_lists, public.priority_list_items
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.priority_lists TO authenticated;
GRANT UPDATE (name, description) ON public.priority_lists TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.priority_list_items TO authenticated;
GRANT ALL ON public.priority_lists, public.priority_list_items TO service_role;

ALTER TABLE public.priority_lists REPLICA IDENTITY FULL;
ALTER TABLE public.priority_list_items REPLICA IDENTITY FULL;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.priority_lists;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.priority_list_items;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
