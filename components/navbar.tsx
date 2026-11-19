"use client";

import Link from "next/link";
import { CycleWorksLogo } from "@/components/cycle-works-logo";
import { usePathname } from "next/navigation";
import { ShopSwitcher } from "@/components/shop-switcher";
import { AccountMenu } from "@/components/account-menu";
import { useActiveShop } from "@/lib/context/shop-context";
import { canViewMembers } from "@/lib/types/membership";
import { cn } from "@/lib/utils";

export function Navbar({
  email,
  displayName,
  avatar,
}: {
  email: string;
  displayName: string;
  avatar: string;
}) {
  const pathname = usePathname();
  const { role } = useActiveShop();

  const links = [
    { href: "/protected", label: "Calendar" },
    ...(canViewMembers(role)
      ? [{ href: "/protected/members", label: "Members" }]
      : []),
    { href: "/protected/integrations", label: "Integrations" },
  ];

  return (
    <nav className="w-full border-b bg-white dark:bg-gray-950">
      <div className="flex h-14 items-center px-4 md:px-6 gap-3">
        <Link
          href="/protected"
          aria-label="Cycle Works calendar"
          className="flex shrink-0 items-center"
        >
          <CycleWorksLogo markOnly className="text-sm lg:hidden" />
          <CycleWorksLogo className="hidden text-base lg:inline-flex" />
        </Link>
        <ShopSwitcher />
        <div className="flex items-center gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "px-3 py-1.5 text-sm rounded-md transition-colors",
                pathname === link.href
                  ? "bg-[#ebe7f2] text-[#1b214f] font-medium dark:bg-[#ebe7f2]/15 dark:text-[#ebe7f2]"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200",
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <AccountMenu
            email={email}
            displayName={displayName}
            avatar={avatar}
          />
        </div>
      </div>
    </nav>
  );
}
