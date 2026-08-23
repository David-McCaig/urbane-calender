import { redirect } from 'next/navigation';
import { resolveActiveShop } from '@/lib/actions/membership';

export default async function OnboardingPage() {
  let shopId: string | null;
  try {
    shopId = await resolveActiveShop();
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'Not authenticated') {
      redirect('/auth/login');
    }
    throw err;
  }

  redirect(shopId ? '/protected' : '/onboarding/shop');
}
