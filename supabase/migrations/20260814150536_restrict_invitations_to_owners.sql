DROP POLICY IF EXISTS "Members can view invitations for their shop"
  ON public.invitations;
DROP POLICY IF EXISTS "Owners can view invitations for their shop"
  ON public.invitations;
CREATE POLICY "Owners can view invitations for their shop"
  ON public.invitations
  FOR SELECT
  TO authenticated
  USING (
    shop_id = (SELECT private.get_user_shop_id())
    AND (SELECT private.get_user_shop_role()) = 'owner'
  );
