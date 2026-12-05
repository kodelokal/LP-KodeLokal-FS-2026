import Link from "next/link";
import { desc } from "drizzle-orm";
import {
  FolderKanban,
  Inbox,
  Briefcase,
  Network,
  ArrowRight,
  Compass,
  HardHat,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { db } from "@/db";
import { clientProjects, inquiries, portfolios, teamMembers } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { InquiryStatusBadge, ProjectStatusBadge } from "@/components/admin/AdminBadges";

export default async function AdminOverviewPage() {
  const user = await requireAuth();

  const [allProjects, allInquiries, allPortfolios, allTeam] = await Promise.all([
    db.select().from(clientProjects).orderBy(desc(clientProjects.updatedAt)),
    db.select().from(inquiries).orderBy(desc(inquiries.createdAt)),
    db.select().from(portfolios),
    db.select().from(teamMembers),
  ]);

  const activeProjects = allProjects.filter((p) => p.status !== "COMPLETED").length;
  const newInquiriesCount = allInquiries.filter((i) => i.status === "NEW").length;

  const summaryCards = [
    {
      label: "Project Klien Aktif",
      value: activeProjects,
      sub: `${allProjects.length} total project`,
      href: "/admin/projects",
      icon: FolderKanban,
      accent: "orange" as const,
    },
    {
      label: "Inquiry Baru",
      value: newInquiriesCount,
      sub: `${allInquiries.length} total pesan`,
      href: "/admin/inquiries",
      icon: Inbox,
      accent: "blue" as const,
    },
    {
      label: "Portofolio Live",
      value: allPortfolios.filter((p) => p.isPublished).length,
      sub: `${allPortfolios.length} total karya`,
      href: "/admin/portfolio",
      icon: Briefcase,
      accent: "blue" as const,
    },
    {
      label: "Struktur Tim",
      value: allTeam.length,
      sub: `${allTeam.filter((t) => t.isOpenPosition).length} slot mendatang`,
      href: "/admin/team",
      icon: Network,
      accent: "orange" as const,
    },
  ];

  return (
    <VStack gap={8}>
      <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
        <VStack gap={1}>
          <Text type="label" color="accent" weight="bold">
            Dashboard Operasional
          </Text>
          <Heading level={1}>Halo, {user.name}</Heading>
          <Text type="body" color="secondary">
            Pantau project klien, tindak lanjuti prospek baru, dan perbarui konten website{" "}
            <span className="font-mono font-semibold text-ink">kodelokal.store</span> dari satu
            tempat.
          </Text>
        </VStack>
        <Button
          href="/admin/projects"
          label="Kelola Project Client"
          variant="primary"
          endContent={<ArrowRight className="h-4 w-4" />}
        />
      </HStack>

      <Grid columns={{ minWidth: 240 }} gap={4}>
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isOrange = card.accent === "orange";
          return (
            <ClickableCard key={card.label} label={card.label} href={card.href}>
              <VStack gap={1}>
                <HStack gap={2} hAlign="between">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                      isOrange
                        ? "bg-orange-100 text-brand-orange dark:bg-orange-500/15"
                        : "bg-sky-100 text-brand-blue dark:bg-sky-500/15"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-muted" />
                </HStack>
                <Text type="display-3" hasTabularNumbers>
                  {card.value}
                </Text>
                <Text type="body" weight="bold">
                  {card.label}
                </Text>
                <Text type="supporting" color="secondary">
                  {card.sub}
                </Text>
              </VStack>
            </ClickableCard>
          );
        })}
      </Grid>

      <Grid columns={{ minWidth: 420 }} gap={6}>
        <Card>
          <VStack gap={4}>
            <HStack gap={2} hAlign="between">
              <Heading level={2}>Project Client Terbaru</Heading>
              <Link
                href="/admin/projects"
                className="text-xs font-semibold text-brand-blue hover:underline"
              >
                Lihat Semua →
              </Link>
            </HStack>

            {allProjects.length === 0 ? (
              <EmptyState
                title="Belum ada project klien"
                description="Tambahkan project client pertama untuk mulai memantau progres di sini."
                headingLevel={3}
                isCompact
                actions={
                  <Button href="/admin/projects" label="Tambah Project" variant="primary" />
                }
              />
            ) : (
              <VStack gap={3}>
                {allProjects.slice(0, 4).map((p) => (
                  <ClickableCard key={p.id} label={p.title} href={`/admin/projects/${p.id}`}>
                    <VStack gap={2}>
                      <HStack gap={2} hAlign="between" wrap="wrap">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-brand-blue">
                          <Compass className="h-3.5 w-3.5" />
                          {p.trackingCode}
                        </span>
                        <ProjectStatusBadge status={p.status} />
                      </HStack>
                      <Text type="body" weight="bold">
                        {p.title}
                      </Text>
                      <HStack gap={2} hAlign="between">
                        <Text type="supporting" color="secondary">
                          {p.clientName}
                        </Text>
                        <Text type="code" color="accent">
                          {p.progress}%
                        </Text>
                      </HStack>
                      <ProgressBar
                        label={`Progress ${p.title}`}
                        value={p.progress}
                        isLabelHidden
                        variant="accent"
                      />
                    </VStack>
                  </ClickableCard>
                ))}
              </VStack>
            )}
          </VStack>
        </Card>

        <VStack gap={6}>
          <Card>
            <VStack gap={4}>
              <HStack gap={2} hAlign="between">
                <Heading level={2}>Inbox Inquiry Terbaru</Heading>
                <Link
                  href="/admin/inquiries"
                  className="text-xs font-semibold text-brand-blue hover:underline"
                >
                  Kelola →
                </Link>
              </HStack>

              {allInquiries.length === 0 ? (
                <EmptyState
                  title="Belum ada pesan masuk"
                  description="Pesan dari formulir konsultasi di beranda akan muncul di sini."
                  headingLevel={3}
                  isCompact
                />
              ) : (
                <VStack gap={3}>
                  {allInquiries.slice(0, 3).map((inq) => (
                    <Card key={inq.id} variant="muted" padding={3}>
                      <VStack gap={1}>
                        <HStack gap={2} hAlign="between">
                          <Text type="body" weight="bold" maxLines={1}>
                            {inq.name}
                          </Text>
                          <InquiryStatusBadge status={inq.status} />
                        </HStack>
                        <Text type="supporting" color="accent">
                          {inq.serviceInterest}
                        </Text>
                        <Text type="supporting" color="secondary" maxLines={2}>
                          {inq.message}
                        </Text>
                      </VStack>
                    </Card>
                  ))}
                </VStack>
              )}
            </VStack>
          </Card>

          <ClickableCard label="KodeLokal Worker Hub" href="/admin/workers">
            <HStack gap={4} hAlign="between">
              <HStack gap={3}>
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-brand-orange dark:bg-orange-500/20">
                  <HardHat className="h-5 w-5" />
                </span>
                <VStack gap={0.5}>
                  <Text type="body" weight="bold">
                    KodeLokal Worker Hub
                  </Text>
                  <Text type="supporting" color="secondary">
                    Kelola penugasan milestone, timesheet, workload, dan komisi worker.
                  </Text>
                </VStack>
              </HStack>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-orange" />
            </HStack>
          </ClickableCard>
        </VStack>
      </Grid>
    </VStack>
  );
}
