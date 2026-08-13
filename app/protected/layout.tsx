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

  return (
    <ShopProvider>
      <div className="min-h-screen w-full flex flex-col">
        <Navbar email={email} />
        <main className="flex-1">{children}</main>
      </div>
    </ShopProvider>
  );
}
