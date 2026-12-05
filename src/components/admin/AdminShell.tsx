"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Inbox,
  FileEdit,
  Briefcase,
  Network,
  Shield,
  HardHat,
  ExternalLink,
  LogOut,
} from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav } from "@astryxdesign/core/TopNav";
import { SideNav, SideNavSection, SideNavItem } from "@astryxdesign/core/SideNav";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import type { SafeUser } from "@/lib/auth";
import { ROLE_META, hasPermission } from "@/lib/rbac";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  show?: boolean;
};

export function AdminShell({
  user,
  newInquiryCount,
  pendingWorkerAppsCount = 0,
  children,
}: {
  user: SafeUser;
  newInquiryCount: number;
  pendingWorkerAppsCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const isWorkerOnly = user.role === "WORKER";

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: "Utama",
      items: [{ href: "/admin", label: "Ringkasan", icon: LayoutDashboard, show: true }],
    },
    {
      title: "Operasional Klien",
      items: [
        {
          href: "/admin/projects",
          label: "Project Client",
          icon: FolderKanban,
          show: true,
        },
        {
          href: "/admin/inquiries",
          label: "Inbox Inquiry",
          icon: Inbox,
          badge: newInquiryCount > 0 ? String(newInquiryCount) : undefined,
          show: !isWorkerOnly,
        },
        {
          href: "/admin/workers",
          label: "Worker Hub",
          icon: HardHat,
          badge: pendingWorkerAppsCount > 0 ? String(pendingWorkerAppsCount) : undefined,
          show: true,
        },
      ],
    },
    {
      title: "CMS Website",
      items: [
        {
          href: "/admin/cms",
          label: "Konten & Pengaturan",
          icon: FileEdit,
          show: !isWorkerOnly,
        },
        {
          href: "/admin/portfolio",
          label: "Portofolio",
          icon: Briefcase,
          show: !isWorkerOnly,
        },
        {
          href: "/admin/team",
          label: "Struktur Tim",
          icon: Network,
          show: !isWorkerOnly,
        },
      ],
    },
    {
      title: "Akses & Organisasi",
      items: [
        {
          href: "/admin/roles",
          label: "User & RBAC",
          icon: Shield,
          show: hasPermission(user.role, "users:manage") || !isWorkerOnly,
        },
      ],
    },
  ].filter((g) => g.items.some((i) => i.show !== false));

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { redirectUrl?: string } | null;
      if (data?.redirectUrl && data.redirectUrl.startsWith("http")) {
        window.location.href = data.redirectUrl;
        return;
      }
      router.push(data?.redirectUrl || "/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const roleMeta = ROLE_META[user.role];

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const sideNav = (
    <SideNav
      header={
        <Link href="/admin" className="flex items-center gap-2 px-2 py-1" aria-label="KodeLokal Admin">
          <BrandLogo className="h-8 w-auto" />
        </Link>
      }
      footer={
        <div className="rounded-2xl bg-elevated p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${roleMeta.badgeClass}`}>
              {user.role}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-muted">{user.email}</p>
          <div className="mt-3 flex flex-col gap-2">
            <Button
              href="/"
              as="a"
              target="_blank"
              label="Website"
              size="sm"
              variant="secondary"
              width="100%"
              icon={<ExternalLink className="h-3.5 w-3.5 text-brand-blue" />}
            />
            <Button
              id="admin-logout-btn"
              label={loggingOut ? "Keluar..." : "Keluar"}
              size="sm"
              variant="destructive"
              width="100%"
              isLoading={loggingOut}
              icon={<LogOut className="h-3.5 w-3.5" />}
              onClick={handleLogout}
            />
          </div>
        </div>
      }
    >
      {navGroups.map((group) => (
        <SideNavSection key={group.title} title={group.title}>
          {group.items
            .filter((i) => i.show !== false)
            .map((item) => {
              const Icon = item.icon;
              return (
                <SideNavItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  isSelected={isActive(item.href)}
                  icon={<Icon className="h-4 w-4" />}
                  endContent={item.badge ? <Badge variant="orange" label={item.badge} /> : undefined}
                />
              );
            })}
        </SideNavSection>
      ))}
    </SideNav>
  );

  const topNav = (
    <TopNav
      label="Navigasi atas admin"
      heading={
        <div>
          <p className="text-xs font-semibold text-ink-muted">KodeLokal Control Center</p>
          <p className="text-sm font-bold text-ink">Portal CMS & Project Client</p>
        </div>
      }
      endContent={
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex">
            <Button href="/track" label="Halaman Tracking Publik" size="sm" variant="secondary" />
          </span>
          <ThemeToggle />
        </div>
      }
    />
  );

  return (
    <AppShell topNav={topNav} sideNav={sideNav} height="auto" variant="surface">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</div>
    </AppShell>
  );
}
