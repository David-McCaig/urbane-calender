import Link from "next/link";
import { Logo } from "@/components/landing-page/logo";
import { pageWidth } from "@/components/landing-page/styles";

export function Footer() {
  return (
    <footer className={`${pageWidth} border-t py-8 text-foreground`}>
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <Logo />
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground"
        >
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
          <Link href="/auth/login">Sign in</Link>
        </nav>
        <span className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Cycle Works
        </span>
      </div>
    </footer>
  );
}
