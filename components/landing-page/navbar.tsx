import Link from "next/link";
import { MobileNav } from "@/components/landing-page/mobile-nav";
import { Logo } from "@/components/landing-page/logo";
import { pageWidth } from "@/components/landing-page/styles";
import { Button } from "@/components/ui/button";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div
        className={`${pageWidth} flex items-center justify-between gap-1 py-3 [&>a]:shrink-0 [&>a]:whitespace-nowrap [&>a>span]:text-sm sm:[&>a>span]:text-xl`}
      >
        <Logo large />
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-9 whitespace-nowrap text-sm font-medium md:flex"
        >
          <a className="py-2" href="#features">
            Features
          </a>
          <a className="py-2" href="#how-it-works">
            How it works
          </a>
          <a className="py-2" href="#faq">
            FAQ
          </a>
        </nav>
        <div className="flex items-center gap-1 md:gap-6">
          <Link
            className="hidden py-2 text-sm font-medium md:inline-flex"
            href="/auth/login"
          >
            Sign in
          </Link>
          <Button
            asChild
            className="rounded-full px-3 text-xs sm:px-6 sm:text-sm"
          >
            <Link href="/auth/sign-up">Get started</Link>
          </Button>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
