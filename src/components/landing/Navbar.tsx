"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Compass, ShieldCheck, ArrowUpRight, LogOut } from "lucide-react";
import { TopNav, TopNavItem } from "@astryxdesign/core/TopNav";
import { MobileNav } from "@astryxdesign/core/MobileNav";
import { SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const NAV_LINKS = [
  { href: "/#layanan", label: "Layanan" },
  { href: "/#portofolio", label: "Portofolio" },
  { href: "/#alur-kerja", label: "Cara Kerja" },
  { href: "/#tim", label: "Tim Kami" },
  { href: "/#faq", label: "FAQ" },
];

export function Navbar({
  isLoggedIn = false,
  canAccessAdmin = true,
}: {
  isLoggedIn?: boolean;
  canAccessAdmin?: boolean;
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const close = () => setMobileOpen(false);

  // Portal / logout links are plain <a>: they hit route handlers, not pages.
  const portal = isLoggedIn
    ? canAccessAdmin
      ? { href: "/admin", label: "Dashboard", mobileLabel: "Buka Dashboard Admin", icon: ShieldCheck, plain: false }
      : { href: "/api/auth/logout", label: "Keluar", mobileLabel: "Keluar Akun", icon: LogOut, plain: true }
    : { href: "/api/auth/login", label: "Portal Tim", mobileLabel: "Portal Tim & CMS", icon: ShieldCheck, plain: true };
  const PortalIcon = portal.icon;

  return (
    <header className="glass-nav sticky top-0 z-50 w-full">
      <div className="mx-auto max-w-7xl px-2 sm:px-4 lg:px-6">
        <TopNav
          label="Navigasi utama"
          heading={
            <Link href="/" id="nav-brand-link" aria-label="KodeLokal — Mitra Digital Anda" className="flex items-center rounded-lg">
              <BrandLogo className="h-10 w-auto sm:h-11" priority />
            </Link>
          }
          centerContent={
            <div className="hidden items-center gap-1 lg:flex">
              {NAV_LINKS.map((item) => (
                <TopNavItem key={item.href} href={item.href} label={item.label} />
              ))}
              <TopNavItem
                id="nav-track-link"
                href="/track"
                label="Lacak Project"
                icon={<Compass className="h-4 w-4 text-brand-blue" />}
              />
            </div>
          }
          endContent={
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <div className="hidden items-center gap-2 lg:flex">
                <Button
                  id="nav-portal-link"
                  href={portal.href}
                  as={portal.plain ? "a" : undefined}
                  label={portal.label}
                  variant="secondary"
                  icon={<PortalIcon className="h-4 w-4" />}
                />
                <Button
                  id="nav-cta-btn"
                  href="/#kontak"
                  label="Chat Mimin"
                  variant="primary"
                  endContent={<ArrowUpRight className="h-4 w-4" />}
                />
              </div>
              <span className="lg:hidden">
                <IconButton
                  id="mobile-menu-toggle"
                  label="Buka menu navigasi"
                  aria-expanded={mobileOpen}
                  icon={<Menu className="h-5 w-5" />}
                  onClick={() => setMobileOpen(true)}
                />
              </span>
            </div>
          }
        />
      </div>

      <MobileNav isOpen={mobileOpen} onOpenChange={setMobileOpen} label="Menu navigasi" side="end">
        <SideNavSection title="Menu" isHeaderHidden>
          {NAV_LINKS.map((item) => (
            <SideNavItem key={item.href} href={item.href} label={item.label} onClick={close} />
          ))}
          <SideNavItem
            href="/track"
            label="Lacak Project Client"
            icon={<Compass className="h-4 w-4 text-brand-blue" />}
            onClick={close}
          />
        </SideNavSection>
        <div className="mt-3 flex flex-col gap-2 border-t border-line px-2 pt-3">
          <Button
            href={portal.href}
            as={portal.plain ? "a" : undefined}
            label={portal.mobileLabel}
            variant="secondary"
            width="100%"
            icon={<PortalIcon className="h-4 w-4" />}
            onClick={close}
          />
          <Button
            href="/#kontak"
            label="Mulai Project Sekarang"
            variant="primary"
            width="100%"
            endContent={<ArrowUpRight className="h-4 w-4" />}
            onClick={close}
          />
        </div>
      </MobileNav>
    </header>
  );
}
