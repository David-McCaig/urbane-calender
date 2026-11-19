"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function MobileNav() {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Open navigation menu"
        >
          <Menu aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={12}
        className="w-52 rounded-xl p-2 md:hidden motion-reduce:animate-none"
      >
        <DropdownMenuItem asChild className="min-h-11 px-3">
          <a href="#features">Features</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 px-3">
          <a href="#how-it-works">How it works</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 px-3">
          <a href="#faq">FAQ</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 px-3">
          <Link href="/auth/login">Sign in</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
