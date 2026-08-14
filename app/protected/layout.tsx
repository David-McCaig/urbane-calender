import { ShopProvider } from '@/lib/context/shop-context';
import { Navbar } from '@/components/navbar';
import { getCurrentAccountIdentity } from '@/lib/actions/membership';

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await getCurrentAccountIdentity();

  return (
    <ShopProvider>
      <div className="min-h-screen w-full flex flex-col">
        <Navbar {...account} />
        <main className="flex-1">{children}</main>
      </div>
    </ShopProvider>
  );
}
