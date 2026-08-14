import { ShopProvider } from '@/lib/context/shop-context';
import { Navbar } from '@/components/navbar';
import { createClient } from '@/lib/supabase/server';

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims.email === 'string' ? data.claims.email : '';
  const userId = typeof data?.claims.sub === 'string' ? data.claims.sub : '';
  const { data: profile } = userId
    ? await supabase
        .from('shop_profiles')
        .select('display_name, avatar')
        .eq('user_id', userId)
        .maybeSingle()
    : { data: null };

  return (
    <ShopProvider>
      <div className="min-h-screen w-full flex flex-col">
        <Navbar
          email={email}
          displayName={profile?.display_name || email.split('@')[0] || 'Account'}
          avatar={profile?.avatar || email.charAt(0).toUpperCase()}
        />
        <main className="flex-1">{children}</main>
      </div>
    </ShopProvider>
  );
}
