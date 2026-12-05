"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  KanbanSquare,
  Users,
  Clock,
  Wallet,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Coins,
  ExternalLink,
  Calendar,
  Building2,
  UserPlus,
  MessageCircle,
  XCircle,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Badge } from "@astryxdesign/core/Badge";
import type {
  ClientProject,
  ProjectMilestone,
  WorkerProfile,
  WorkerWorkLog,
  WorkerPayout,
  WorkerApplication,
  TaskStatus,
  PayoutStatus,
  UserRole,
} from "@/db/schema";
import { AVAILABILITY_META, formatRupiah } from "@/lib/rbac";
import {
  onboardWorkerAction,
  upsertWorkerProfileAction,
  assignWorkerTaskAction,
  workerUpdateTaskStatusAction,
  createWorkLogAction,
  deleteWorkLogAction,
  createPayoutAction,
  generatePayoutFromMilestoneAction,
  updatePayoutStatusAction,
  deletePayoutAction,
  approveWorkerApplicationAction,
  updateWorkerApplicationStatusAction,
  deleteWorkerApplicationAction,
} from "@/actions/workers";
import { deleteMilestoneAction } from "@/actions/projects";
import {
  AdminModal,
  ConfirmDeleteModal,
  AdminToast,
  useAdminToast,
} from "@/components/admin/AdminModal";
import {
  TextField,
  TextAreaField,
  SelectField,
  NumberField,
  DateField,
} from "@/components/admin/AdminFields";
import {
  ApplicationStatusBadge,
  AvailabilityBadge,
  PayoutStatusBadge,
  RoleBadge,
} from "@/components/admin/AdminBadges";

export type WorkerDirectoryEntry = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  isActive: boolean;
  profile: WorkerProfile | null;
};

export type SafeWorkerApplication = Omit<WorkerApplication, "passwordHash">;

type HubTab = "tasks" | "directory" | "timesheet" | "payouts" | "applications";

const TASK_COLUMNS: { key: TaskStatus; label: string; accent: string }[] = [
  { key: "TODO", label: "Menunggu", accent: "bg-slate-400" },
  { key: "IN_PROGRESS", label: "Dikerjakan", accent: "bg-brand-blue" },
  { key: "REVIEW", label: "Review", accent: "bg-brand-amber" },
  { key: "DONE", label: "Selesai", accent: "bg-emerald-500" },
];

const TASK_STATUS_OPTIONS = [
  { value: "TODO", label: "Menunggu" },
  { value: "IN_PROGRESS", label: "Dikerjakan" },
  { value: "REVIEW", label: "Review" },
  { value: "DONE", label: "Selesai" },
];

const AVAILABILITY_OPTIONS = [
  { value: "AVAILABLE", label: "Tersedia" },
  { value: "BUSY", label: "Fokus Project" },
  { value: "ON_LEAVE", label: "Cuti / Off" },
];

const PAYOUT_STATUS_OPTIONS = [
  { value: "PENDING", label: "Menunggu Review" },
  { value: "APPROVED", label: "Disetujui · Siap Cair" },
  { value: "PAID", label: "Sudah Dicairkan" },
];

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}j`;
  return `${h}j ${m}m`;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
}

export function WorkerHubManager({
  actorId,
  actorRole,
  canManage,
  workers,
  projects,
  milestones,
  workLogs,
  payouts,
  applications = [],
}: {
  actorId: string;
  actorRole: UserRole;
  canManage: boolean;
  workers: WorkerDirectoryEntry[];
  projects: ClientProject[];
  milestones: ProjectMilestone[];
  workLogs: WorkerWorkLog[];
  payouts: WorkerPayout[];
  applications?: SafeWorkerApplication[];
}) {
  const router = useRouter();
  const { toast, showToast, clearToast } = useAdminToast();

  const [activeTab, setActiveTab] = React.useState<HubTab>("tasks");
  const [filterWorkerId, setFilterWorkerId] = React.useState<string>("ALL");
  const [filterProjectId, setFilterProjectId] = React.useState<string>("ALL");

  // Modal states
  const [onboardOpen, setOnboardOpen] = React.useState(false);
  const [editingProfile, setEditingProfile] = React.useState<WorkerDirectoryEntry | null>(null);
  const [taskModal, setTaskModal] = React.useState<"create" | ProjectMilestone | null>(null);
  const [workLogOpen, setWorkLogOpen] = React.useState(false);
  const [payoutOpen, setPayoutOpen] = React.useState(false);
  const [reviewingApp, setReviewingApp] = React.useState<SafeWorkerApplication | null>(null);
  const [reviewNote, setReviewNote] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<
    | { kind: "milestone"; item: ProjectMilestone }
    | { kind: "worklog"; item: WorkerWorkLog }
    | { kind: "payout"; item: WorkerPayout }
    | { kind: "application"; item: SafeWorkerApplication }
    | null
  >(null);

  // Loading states
  const [submitting, setSubmitting] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [selectedLogProjectId, setSelectedLogProjectId] = React.useState<string>(
    projects[0]?.id ?? ""
  );

  // Quick lookup maps
  const workerMap = React.useMemo(() => new Map(workers.map((w) => [w.id, w])), [workers]);
  const projectMap = React.useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const milestoneMap = React.useMemo(
    () => new Map(milestones.map((m) => [m.id, m])),
    [milestones]
  );
  const payoutMilestoneIds = React.useMemo(
    () => new Set(payouts.map((p) => p.milestoneId).filter(Boolean) as string[]),
    [payouts]
  );

  // Filtered tasks for Task Board
  const visibleMilestones = React.useMemo(() => {
    return milestones.filter((m) => {
      if (!canManage && m.assigneeId !== actorId) return false;
      if (filterProjectId !== "ALL" && m.projectId !== filterProjectId) return false;
      if (canManage && filterWorkerId !== "ALL") {
        if (filterWorkerId === "UNASSIGNED") return !m.assigneeId;
        return m.assigneeId === filterWorkerId;
      }
      return true;
    });
  }, [milestones, canManage, actorId, filterProjectId, filterWorkerId]);

  // Scoped work logs & payouts
  const visibleWorkLogs = React.useMemo(
    () => (canManage ? workLogs : workLogs.filter((l) => l.workerId === actorId)),
    [workLogs, canManage, actorId]
  );
  const visiblePayouts = React.useMemo(
    () => (canManage ? payouts : payouts.filter((p) => p.workerId === actorId)),
    [payouts, canManage, actorId]
  );

  // Summary metrics
  const activeTaskCount = visibleMilestones.filter((m) => m.status !== "DONE").length;
  const totalLoggedMinutes = visibleWorkLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const totalPendingAmount = visiblePayouts
    .filter((p) => p.status === "PENDING")
    .reduce((acc, p) => acc + p.amount, 0);
  const totalApprovedAmount = visiblePayouts
    .filter((p) => p.status === "APPROVED")
    .reduce((acc, p) => acc + p.amount, 0);
  const totalPaidAmount = visiblePayouts
    .filter((p) => p.status === "PAID")
    .reduce((acc, p) => acc + p.amount, 0);

  const actorWorkerEntry = workerMap.get(actorId) ?? null;

  const projectFilterOptions = React.useMemo(
    () => [
      { value: "ALL", label: `Semua Project (${projects.length})` },
      ...projects.map((p) => ({ value: p.id, label: `[${p.trackingCode}] ${p.title}` })),
    ],
    [projects]
  );

  const workerFilterOptions = React.useMemo(
    () => [
      { value: "ALL", label: "Semua Worker" },
      { value: "UNASSIGNED", label: "Belum Ditugaskan" },
      ...workers.map((w) => ({ value: w.id, label: `${w.name} (${w.role})` })),
    ],
    [workers]
  );

  const workerSelectOptions = React.useMemo(
    () => workers.map((w) => ({ value: w.id, label: `${w.name} (${w.role})` })),
    [workers]
  );

  const assigneeOptions = React.useMemo(
    () => [
      { value: "", label: "— Belum Ditugaskan —" },
      ...workers.map((w) => ({ value: w.id, label: `${w.name} (${w.role})` })),
    ],
    [workers]
  );

  const milestoneOptions = React.useMemo(
    () => [
      { value: "", label: "— Aktivitas Umum Project —" },
      ...milestones
        .filter((m) => m.projectId === selectedLogProjectId)
        .map((m) => ({ value: m.id, label: m.title })),
    ],
    [milestones, selectedLogProjectId]
  );

  const payoutProjectOptions = React.useMemo(
    () => [
      { value: "", label: "— Tanpa Project Spesifik —" },
      ...projects.map((p) => ({ value: p.id, label: `[${p.trackingCode}] ${p.title}` })),
    ],
    [projects]
  );

  // Handlers
  async function handleOnboard(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await onboardWorkerAction(new FormData(e.currentTarget));
      if (res.ok) {
        setOnboardOpen(false);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await upsertWorkerProfileAction(new FormData(e.currentTarget));
      if (res.ok) {
        setEditingProfile(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await assignWorkerTaskAction(new FormData(e.currentTarget));
      if (res.ok) {
        setTaskModal(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickTaskStatus(m: ProjectMilestone, nextStatus: TaskStatus) {
    setBusyId(m.id);
    try {
      const res = await workerUpdateTaskStatusAction(m.id, nextStatus);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleGeneratePayout(m: ProjectMilestone) {
    setBusyId(`payout-${m.id}`);
    try {
      const res = await generatePayoutFromMilestoneAction(m.id);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddWorkLog(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await createWorkLogAction(new FormData(e.currentTarget));
      if (res.ok) {
        setWorkLogOpen(false);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreatePayout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await createPayoutAction(new FormData(e.currentTarget));
      if (res.ok) {
        setPayoutOpen(false);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePayoutStatus(p: WorkerPayout, status: PayoutStatus) {
    setBusyId(`paystat-${p.id}`);
    try {
      const res = await updatePayoutStatusAction(p.id, status);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleApproveApp(app: SafeWorkerApplication, note?: string) {
    setSubmitting(true);
    try {
      const res = await approveWorkerApplicationAction(app.id, note);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) {
        setReviewingApp(null);
        setReviewNote("");
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateAppStatus(
    app: SafeWorkerApplication,
    status: "PENDING" | "INTERVIEW" | "REJECTED",
    note?: string
  ) {
    setSubmitting(true);
    try {
      const res = await updateWorkerApplicationStatusAction(app.id, status, note);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) {
        setReviewingApp(null);
        setReviewNote("");
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res =
        deleteTarget.kind === "milestone"
          ? await deleteMilestoneAction(deleteTarget.item.id, deleteTarget.item.projectId)
          : deleteTarget.kind === "worklog"
            ? await deleteWorkLogAction(deleteTarget.item.id)
            : deleteTarget.kind === "payout"
              ? await deletePayoutAction(deleteTarget.item.id)
              : await deleteWorkerApplicationAction(deleteTarget.item.id);
      if (res.ok) {
        setDeleteTarget(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const pendingAppsCount = applications.filter(
    (a) => a.status === "PENDING" || a.status === "INTERVIEW"
  ).length;

  const tabs: {
    id: HubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    highlight?: boolean;
  }[] = [
    { id: "tasks", label: "Task Board", icon: KanbanSquare, count: activeTaskCount },
    { id: "directory", label: "Direktori & Beban Kerja", icon: Users, count: workers.length },
    { id: "timesheet", label: "Timesheet", icon: Clock, count: visibleWorkLogs.length },
    { id: "payouts", label: "Komisi & Payout", icon: Wallet, count: visiblePayouts.length },
    ...(canManage
      ? [
          {
            id: "applications" as HubTab,
            label: "Pendaftar Baru",
            icon: UserPlus,
            count: pendingAppsCount > 0 ? pendingAppsCount : applications.length,
            highlight: pendingAppsCount > 0,
          },
        ]
      : []),
  ];

  return (
    <VStack gap={8}>
      {/* Header */}
      <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
        <VStack gap={1}>
          <Text type="label" color="accent" weight="bold">
            KodeLokal Worker Hub · {actorRole}
          </Text>
          <Heading level={1}>
            {canManage ? "Pusat Manajemen Worker & Tugas" : "Ruang Kerja Worker"}
          </Heading>
          <Text type="body" color="secondary">
            {canManage
              ? "Bagi tugas milestone ke worker, pantau beban kerja, catat timesheet, dan kelola pencairan komisi dalam satu dashboard."
              : "Pantau tugas milestone kamu, catat jam kerja harian, dan cek status pencairan komisi secara transparan."}
          </Text>
        </VStack>

        <HStack gap={2} wrap="wrap">
          {!canManage && actorWorkerEntry && (
            <Button
              label="Profil & Rekening Saya"
              variant="secondary"
              size="sm"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => setEditingProfile(actorWorkerEntry)}
            />
          )}
          <Button
            label="Catat Jam Kerja"
            variant="secondary"
            size="sm"
            icon={<Clock className="h-3.5 w-3.5" />}
            onClick={() => setWorkLogOpen(true)}
          />
          {canManage && (
            <>
              <Button
                label="Tambah Worker"
                variant="brand-blue"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setOnboardOpen(true)}
              />
              <Button
                label="Tugaskan Milestone"
                variant="primary"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setTaskModal("create")}
              />
            </>
          )}
        </HStack>
      </HStack>

      {/* KPI Strip */}
      <Grid columns={{ minWidth: 220 }} gap={4}>
        <Card>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">
              Tugas Aktif
            </Text>
            <Text type="display-3" color="accent" hasTabularNumbers>
              {activeTaskCount}
            </Text>
            <Text type="supporting" color="secondary">
              dari {visibleMilestones.length} total milestone
            </Text>
          </VStack>
        </Card>
        <Card>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">
              Total Jam Tercatat
            </Text>
            <Text type="display-3" hasTabularNumbers>
              {formatDuration(totalLoggedMinutes)}
            </Text>
            <Text type="supporting" color="secondary">
              {visibleWorkLogs.length} entri timesheet
            </Text>
          </VStack>
        </Card>
        <Card>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">
              Komisi Pending &amp; Siap Cair
            </Text>
            <Text type="body" weight="bold" hasTabularNumbers>
              {formatRupiah(totalPendingAmount + totalApprovedAmount)}
            </Text>
            <Text type="supporting" color="secondary">
              Disetujui: {formatRupiah(totalApprovedAmount)}
            </Text>
          </VStack>
        </Card>
        <Card>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">
              Total Komisi Dicairkan
            </Text>
            <Text type="body" weight="bold" hasTabularNumbers>
              {formatRupiah(totalPaidAmount)}
            </Text>
            <Text type="supporting" color="secondary">
              {visiblePayouts.filter((p) => p.status === "PAID").length} transaksi selesai
            </Text>
          </VStack>
        </Card>
      </Grid>

      {/* Tab Navigation */}
      <TabList
        value={activeTab}
        onChange={(next) => setActiveTab(next as HubTab)}
        aria-label="Bagian Worker Hub"
        hasDivider
        overflow="auto"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Tab
              key={tab.id}
              value={tab.id}
              label={tab.label}
              icon={<Icon className="h-3.5 w-3.5" />}
              endContent={
                typeof tab.count === "number" ? (
                  <Badge
                    variant={tab.highlight ? "orange" : "neutral"}
                    label={String(tab.count)}
                  />
                ) : undefined
              }
            />
          );
        })}
      </TabList>

      {/* ==================== TAB 1: TASK BOARD ==================== */}
      {activeTab === "tasks" && (
        <VStack gap={5}>
          {/* Filters */}
          <HStack gap={3} wrap="wrap">
            <div className="min-w-[220px]">
              <Selector
                label="Filter berdasarkan project"
                isLabelHidden
                size="sm"
                options={projectFilterOptions}
                value={filterProjectId}
                onChange={(next) => setFilterProjectId(next ?? "ALL")}
              />
            </div>

            {canManage && (
              <div className="min-w-[200px]">
                <Selector
                  label="Filter berdasarkan worker"
                  isLabelHidden
                  size="sm"
                  options={workerFilterOptions}
                  value={filterWorkerId}
                  onChange={(next) => setFilterWorkerId(next ?? "ALL")}
                />
              </div>
            )}
          </HStack>

          {/* 4-Column Kanban Status Board */}
          <Grid columns={{ minWidth: 260 }} gap={4}>
            {TASK_COLUMNS.map((col) => {
              const colTasks = visibleMilestones.filter((m) => m.status === col.key);
              return (
                <Card key={col.key} variant="muted" padding={3}>
                  <VStack gap={3}>
                    <HStack gap={2} hAlign="between" vAlign="center">
                      <HStack gap={2} vAlign="center">
                        <span className={`h-2.5 w-2.5 rounded-full ${col.accent}`} />
                        <Text type="label" weight="bold">
                          {col.label}
                        </Text>
                      </HStack>
                      <Badge variant="neutral" label={String(colTasks.length)} />
                    </HStack>

                    <VStack gap={3}>
                      {colTasks.map((m) => {
                        const proj = projectMap.get(m.projectId);
                        const assignee = m.assigneeId ? workerMap.get(m.assigneeId) : null;
                        const isBusy = busyId === m.id;
                        const isGeneratingPayout = busyId === `payout-${m.id}`;
                        const alreadyHasPayout = payoutMilestoneIds.has(m.id);

                        return (
                          <Card key={m.id}>
                            <VStack gap={2}>
                              <HStack gap={2} hAlign="between" vAlign="start">
                                {proj ? (
                                  <Link
                                    href={`/admin/projects/${proj.id}`}
                                    className="inline-flex items-center gap-1 rounded-md bg-subtle px-2 py-0.5 font-mono text-[10px] font-bold text-brand-blue hover:underline"
                                  >
                                    {proj.trackingCode}
                                  </Link>
                                ) : (
                                  <span />
                                )}
                                {m.feeAmount > 0 && (
                                  <Text type="code" color="accent">
                                    {formatRupiah(m.feeAmount)}
                                  </Text>
                                )}
                              </HStack>

                              <Text type="body" weight="bold">
                                {m.title}
                              </Text>
                              {m.description && (
                                <Text type="supporting" color="secondary" maxLines={2}>
                                  {m.description}
                                </Text>
                              )}

                              <HStack gap={1.5} wrap="wrap">
                                {assignee ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100/80 px-2 py-0.5 text-[10px] font-semibold text-sky-900 dark:bg-sky-500/20 dark:text-sky-200">
                                    {assignee.name}
                                  </span>
                                ) : (
                                  <span className="rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[10px] italic text-ink-muted">
                                    Belum ditugaskan
                                  </span>
                                )}
                                {m.estimatedHours > 0 && (
                                  <Text type="code" color="secondary">
                                    Est. {m.estimatedHours}j
                                  </Text>
                                )}
                                {m.dueDate && (
                                  <HStack gap={0.5} vAlign="center">
                                    <Calendar className="h-2.5 w-2.5" />
                                    <Text type="code" color="secondary">
                                      {m.dueDate}
                                    </Text>
                                  </HStack>
                                )}
                              </HStack>

                              {/* Quick status switcher & actions */}
                              <HStack gap={1.5} vAlign="center" className="border-t border-line pt-2.5">
                                <div className="flex-1">
                                  <Selector
                                    label={`Ubah status ${m.title}`}
                                    isLabelHidden
                                    size="sm"
                                    options={TASK_STATUS_OPTIONS}
                                    value={m.status}
                                    isDisabled={isBusy}
                                    onChange={(next) =>
                                      handleQuickTaskStatus(m, (next ?? "TODO") as TaskStatus)
                                    }
                                  />
                                </div>

                                {canManage && (
                                  <>
                                    <IconButton
                                      label={`Edit tugas ${m.title}`}
                                      icon={<Pencil className="h-3 w-3" />}
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => setTaskModal(m)}
                                    />
                                    <IconButton
                                      label={`Hapus tugas ${m.title}`}
                                      icon={<Trash2 className="h-3 w-3" />}
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => setDeleteTarget({ kind: "milestone", item: m })}
                                    />
                                  </>
                                )}
                              </HStack>

                              {/* 1-click Generate Payout button when milestone is DONE & has fee */}
                              {canManage &&
                                m.status === "DONE" &&
                                m.assigneeId &&
                                m.feeAmount > 0 && (
                                  <div>
                                    {alreadyHasPayout ? (
                                      <span className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-emerald-100/80 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Komisi Sudah Tercatat
                                      </span>
                                    ) : (
                                      <Button
                                        label={`Buat Komisi (${formatRupiah(m.feeAmount)})`}
                                        variant="primary"
                                        size="sm"
                                        width="100%"
                                        icon={<Coins className="h-3 w-3" />}
                                        isLoading={isGeneratingPayout}
                                        onClick={() => handleGeneratePayout(m)}
                                      />
                                    )}
                                  </div>
                                )}
                            </VStack>
                          </Card>
                        );
                      })}

                      {colTasks.length === 0 && (
                        <EmptyState
                          title="Belum ada tugas"
                          description="Tugas yang masuk ke kolom ini akan muncul di sini."
                          headingLevel={3}
                          isCompact
                        />
                      )}
                    </VStack>
                  </VStack>
                </Card>
              );
            })}
          </Grid>
        </VStack>
      )}

      {/* ==================== TAB 2: DIRECTORY & WORKLOAD ==================== */}
      {activeTab === "directory" && (
        <Grid columns={{ minWidth: 380 }} gap={5}>
          {workers.map((w) => {
            const avail = w.profile?.availability ?? "AVAILABLE";
            const availMeta = AVAILABILITY_META[avail];
            const workerTasks = milestones.filter((m) => m.assigneeId === w.id);
            const openTasks = workerTasks.filter((m) => m.status !== "DONE").length;
            const doneTasks = workerTasks.filter((m) => m.status === "DONE").length;
            const loggedMins = workLogs
              .filter((l) => l.workerId === w.id)
              .reduce((acc, l) => acc + l.durationMinutes, 0);
            const workloadPct = Math.min(100, Math.round((openTasks / 5) * 100));
            const canEditThis = canManage || w.id === actorId;

            return (
              <Card key={w.id}>
                <VStack gap={5} justify="between" height="100%">
                  <VStack gap={4}>
                    <HStack gap={3} hAlign="between" vAlign="start">
                      <HStack gap={3} vAlign="center">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-blue/15 text-sm font-extrabold text-brand-blue">
                          {getInitials(w.name)}
                        </div>
                        <VStack gap={1}>
                          <HStack gap={1.5} wrap="wrap" vAlign="center">
                            <Text type="body" weight="bold">
                              {w.name}
                            </Text>
                            <RoleBadge role={w.role} />
                          </HStack>
                          <Text type="supporting" color="accent">
                            {w.profile?.specialty || w.title}
                          </Text>
                          <Text type="supporting" color="secondary">
                            {w.email}
                          </Text>
                        </VStack>
                      </HStack>

                      <HStack gap={1.5} vAlign="center">
                        <span className={`h-1.5 w-1.5 rounded-full ${availMeta.dotClass}`} />
                        <AvailabilityBadge availability={avail} />
                      </HStack>
                    </HStack>

                    {/* Skills */}
                    {(w.profile?.skills ?? []).length > 0 && (
                      <HStack gap={1.5} wrap="wrap">
                        {w.profile!.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg bg-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary"
                          >
                            {skill}
                          </span>
                        ))}
                      </HStack>
                    )}

                    {/* Workload Monitor */}
                    <Card variant="muted" padding={3}>
                      <VStack gap={2}>
                        <HStack gap={2} hAlign="between">
                          <Text type="supporting" color="secondary">
                            Beban Kerja Aktif ({openTasks} tugas · {doneTasks} selesai)
                          </Text>
                          <Text type="code" color="accent">
                            {formatDuration(loggedMins)} logged
                          </Text>
                        </HStack>
                        <ProgressBar
                          label="Beban kerja"
                          value={workloadPct}
                          isLabelHidden
                          variant={workloadPct >= 80 ? "warning" : "accent"}
                        />
                      </VStack>
                    </Card>

                    {/* Rate & Bank info (visible to Manager or Owner) */}
                    {canEditThis && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Card variant="transparent" padding={3} className="border border-line">
                          <VStack gap={0.5}>
                            <Text type="supporting" color="secondary">
                              Rate / Jam
                            </Text>
                            <Text type="code">
                              {w.profile?.hourlyRate
                                ? `${formatRupiah(w.profile.hourlyRate)}/jam`
                                : "Per Milestone"}
                            </Text>
                          </VStack>
                        </Card>
                        <Card variant="transparent" padding={3} className="border border-line">
                          <VStack gap={0.5}>
                            <Text type="supporting" color="secondary">
                              Rekening Payout
                            </Text>
                            <Text type="code" maxLines={1}>
                              {w.profile?.bankName
                                ? `${w.profile.bankName} · ${w.profile.bankAccountNumber ?? "-"}`
                                : "Belum diisi"}
                            </Text>
                          </VStack>
                        </Card>
                      </div>
                    )}
                  </VStack>

                  <HStack
                    gap={2}
                    hAlign="between"
                    vAlign="center"
                    wrap="wrap"
                    className="border-t border-line pt-4"
                  >
                    {w.profile?.portfolioUrl ? (
                      <a
                        href={w.profile.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
                      >
                        Portofolio / GitHub
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <Text type="supporting" color="secondary">
                        {w.isActive ? "Akun aktif" : "Akun nonaktif"}
                      </Text>
                    )}

                    {canEditThis && (
                      <Button
                        label="Edit Profil & Skill"
                        variant="brand-blue"
                        size="sm"
                        icon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => setEditingProfile(w)}
                      />
                    )}
                  </HStack>
                </VStack>
              </Card>
            );
          })}
        </Grid>
      )}

      {/* ==================== TAB 3: TIMESHEET WORK LOGS ==================== */}
      {activeTab === "timesheet" && (
        <Card>
          <VStack gap={5}>
            <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={2}>
                  Riwayat Timesheet &amp; Log Kerja ({visibleWorkLogs.length})
                </Heading>
                <Text type="supporting" color="secondary">
                  Total akumulasi tercatat:{" "}
                  <strong className="font-mono text-brand-blue">
                    {formatDuration(totalLoggedMinutes)}
                  </strong>
                </Text>
              </VStack>
              <Button
                label="Catat Jam Kerja"
                variant="primary"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setWorkLogOpen(true)}
              />
            </HStack>

            {visibleWorkLogs.length === 0 ? (
              <EmptyState
                title="Belum ada log jam kerja tercatat"
                description="Klik Catat Jam Kerja untuk mulai mencatat progres harian."
                headingLevel={3}
              />
            ) : (
              <VStack gap={3}>
                {visibleWorkLogs.map((log) => {
                  const worker = workerMap.get(log.workerId);
                  const project = projectMap.get(log.projectId);
                  const ms = log.milestoneId ? milestoneMap.get(log.milestoneId) : null;
                  const canDelete = canManage || log.workerId === actorId;

                  return (
                    <Card key={log.id} variant="muted" padding={4}>
                      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                        <VStack gap={1}>
                          <HStack gap={2} wrap="wrap" vAlign="center">
                            <span className="rounded-lg bg-sky-100 px-2.5 py-0.5 font-mono font-bold text-brand-blue dark:bg-sky-500/20">
                              {formatDuration(log.durationMinutes)}
                            </span>
                            <Text type="code" color="secondary">
                              {log.workDate}
                            </Text>
                            <Text type="supporting" weight="bold">
                              {worker?.name ?? "Worker"}
                            </Text>
                            {project && (
                              <HStack gap={1} vAlign="center">
                                <Building2 className="h-3 w-3 text-brand-orange" />
                                <Text type="code" color="secondary">
                                  {project.trackingCode}
                                </Text>
                              </HStack>
                            )}
                          </HStack>
                          <Text type="body">{log.summary}</Text>
                          {ms && (
                            <Text type="supporting" color="secondary">
                              Milestone: <span className="font-semibold">{ms.title}</span>
                            </Text>
                          )}
                        </VStack>

                        {canDelete && (
                          <IconButton
                            label="Hapus log kerja"
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteTarget({ kind: "worklog", item: log })}
                          />
                        )}
                      </HStack>
                    </Card>
                  );
                })}
              </VStack>
            )}
          </VStack>
        </Card>
      )}

      {/* ==================== TAB 4: PAYOUTS & COMMISSIONS ==================== */}
      {activeTab === "payouts" && (
        <Card>
          <VStack gap={5}>
            <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={2}>
                  Daftar Komisi, Fee &amp; Pencairan ({visiblePayouts.length})
                </Heading>
                <Text type="supporting" color="secondary">
                  Alur pencairan transparan: Menunggu Review → Disetujui → Sudah Dicairkan.
                </Text>
              </VStack>
              {canManage && (
                <Button
                  label="Catat Komisi / Payout"
                  variant="primary"
                  size="sm"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setPayoutOpen(true)}
                />
              )}
            </HStack>

            {visiblePayouts.length === 0 ? (
              <EmptyState
                title="Belum ada riwayat komisi atau payout"
                description="Selesaikan milestone ber-fee di Task Board atau klik Catat Komisi / Payout."
                headingLevel={3}
              />
            ) : (
              <VStack gap={3}>
                {visiblePayouts.map((p) => {
                  const worker = workerMap.get(p.workerId);
                  const project = p.projectId ? projectMap.get(p.projectId) : null;
                  const isBusy = busyId === `paystat-${p.id}`;

                  return (
                    <Card key={p.id} variant="muted" padding={4}>
                      <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
                        <VStack gap={1}>
                          <HStack gap={2} wrap="wrap" vAlign="center">
                            <PayoutStatusBadge status={p.status} />
                            {project && (
                              <Text type="code" color="accent">
                                {project.trackingCode}
                              </Text>
                            )}
                            {p.paymentMethod && (
                              <Text type="code" color="secondary">
                                {p.paymentMethod}
                              </Text>
                            )}
                          </HStack>
                          <Text type="body" weight="bold">
                            {p.title}
                          </Text>
                          <Text type="supporting" color="secondary">
                            Penerima: <strong className="text-ink">{worker?.name ?? "Worker"}</strong>
                            {p.notes ? ` · ${p.notes}` : ""}
                          </Text>
                        </VStack>

                        <HStack gap={3} wrap="wrap" vAlign="center">
                          <Text type="body" weight="bold" color="accent" hasTabularNumbers>
                            {formatRupiah(p.amount)}
                          </Text>

                          {canManage && (
                            <>
                              {p.status === "PENDING" && (
                                <Button
                                  label="Setujui"
                                  variant="brand-blue"
                                  size="sm"
                                  isLoading={isBusy}
                                  onClick={() => handlePayoutStatus(p, "APPROVED")}
                                />
                              )}
                              {p.status !== "PAID" && (
                                <Button
                                  label="Tandai Cair"
                                  variant="primary"
                                  size="sm"
                                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                                  isLoading={isBusy}
                                  onClick={() => handlePayoutStatus(p, "PAID")}
                                />
                              )}
                              <IconButton
                                label={`Hapus payout ${p.title}`}
                                icon={<Trash2 className="h-3.5 w-3.5" />}
                                variant="destructive"
                                size="sm"
                                onClick={() => setDeleteTarget({ kind: "payout", item: p })}
                              />
                            </>
                          )}
                        </HStack>
                      </HStack>
                    </Card>
                  );
                })}
              </VStack>
            )}
          </VStack>
        </Card>
      )}

      {/* ==================== TAB 5: PENDAFTAR WORKER BARU ==================== */}
      {activeTab === "applications" && canManage && (
        <Card>
          <VStack gap={5}>
            <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={2}>Daftar Pendaftar Worker ({applications.length})</Heading>
                <Text type="supporting" color="secondary">
                  Calon worker yang mendaftar dari halaman publik{" "}
                  <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px]">/join</code>{" "}
                  masuk ke sini. Klik <strong>Review &amp; Setujui</strong> untuk mengaktifkan akun
                  login Worker mereka dalam 1 klik.
                </Text>
              </VStack>
              <Button
                href="/join"
                target="_blank"
                rel="noopener noreferrer"
                label="Buka Halaman Daftar (/join)"
                variant="secondary"
                size="sm"
                icon={<ExternalLink className="h-3.5 w-3.5" />}
              />
            </HStack>

            {applications.length === 0 ? (
              <EmptyState
                title="Belum ada pendaftar worker baru"
                description="Bagikan tautan kodelokal.store/join ke calon developer atau desainer."
                headingLevel={3}
                actions={
                  <Button
                    href="/join"
                    target="_blank"
                    rel="noopener noreferrer"
                    label="Buka Halaman /join"
                    variant="primary"
                  />
                }
              />
            ) : (
              <VStack gap={4}>
                {applications.map((app) => {
                  const waClean = app.phone.replace(/\D/g, "").replace(/^0/, "62");
                  const waLink = `https://wa.me/${waClean}?text=${encodeURIComponent(
                    `Halo ${app.name}, ini mimin dari KodeLokal terkait pendaftaran Worker kamu (${app.applicationCode}).`
                  )}`;

                  return (
                    <Card key={app.id} variant="muted" padding={5}>
                      <HStack gap={4} hAlign="between" vAlign="start" wrap="wrap">
                        <VStack gap={3}>
                          <HStack gap={2} wrap="wrap" vAlign="center">
                            <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[11px] font-bold text-brand-blue">
                              {app.applicationCode}
                            </span>
                            <ApplicationStatusBadge status={app.status} />
                            <span className="rounded-md bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink-secondary">
                              {app.experienceLevel}
                            </span>
                            {app.expectedHourlyRate > 0 && (
                              <Text type="code" color="accent">
                                Harapan: {formatRupiah(app.expectedHourlyRate)}/jam
                              </Text>
                            )}
                          </HStack>

                          <Heading level={3}>
                            {app.name}{" "}
                            <span className="text-xs font-semibold text-brand-orange">
                              · {app.specialty}
                            </span>
                          </Heading>
                          <Text type="supporting" color="secondary">
                            {app.email} · WA: {app.phone}
                          </Text>

                          {(app.skills ?? []).length > 0 && (
                            <HStack gap={1.5} wrap="wrap">
                              {app.skills.map((s) => (
                                <span
                                  key={s}
                                  className="rounded-md bg-surface px-2 py-0.5 font-mono text-[10px] font-medium text-ink-secondary"
                                >
                                  {s}
                                </span>
                              ))}
                            </HStack>
                          )}

                          <Card variant="default" padding={3}>
                            <Text type="supporting">{app.bio}</Text>
                          </Card>

                          <HStack gap={3} wrap="wrap">
                            {app.githubUrl && (
                              <a
                                href={app.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
                              >
                                GitHub <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {app.portfolioUrl && (
                              <a
                                href={app.portfolioUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange hover:underline"
                              >
                                Portofolio <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {app.linkedinUrl && (
                              <a
                                href={app.linkedinUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
                              >
                                LinkedIn <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </HStack>
                        </VStack>

                        <HStack gap={2} wrap="wrap">
                          <Button
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            label="Chat WA"
                            variant="secondary"
                            size="sm"
                            icon={<MessageCircle className="h-3.5 w-3.5" />}
                          />

                          {app.status !== "APPROVED" && (
                            <Button
                              label="Review & Keputusan"
                              variant="primary"
                              size="sm"
                              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                              onClick={() => {
                                setReviewingApp(app);
                                setReviewNote(app.reviewNote ?? "");
                              }}
                            />
                          )}

                          <IconButton
                            label={`Hapus pendaftar ${app.name}`}
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteTarget({ kind: "application", item: app })}
                          />
                        </HStack>
                      </HStack>
                    </Card>
                  );
                })}
              </VStack>
            )}
          </VStack>
        </Card>
      )}

      {/* ==================== MODAL 1: ONBOARD WORKER ==================== */}
      <AdminModal
        open={onboardOpen}
        onClose={() => !submitting && setOnboardOpen(false)}
        title="Tambah Worker Baru"
        subtitle="Otomatis membuat akun login role WORKER beserta profil skill & rekening payout."
      >
        <form onSubmit={handleOnboard} className="grid gap-4 sm:grid-cols-2">
          <TextField label="Nama Lengkap" name="name" required placeholder="Mis. Dimas Pratama" />
          <TextField
            label="Email Login"
            name="email"
            type="email"
            required
            placeholder="worker@kodelokal.store"
          />
          <TextField
            label="Password Awal (min. 8 karakter)"
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Minimal 8 karakter"
          />
          <TextField
            label="Spesialisasi"
            name="specialty"
            required
            defaultValue="Full-Stack Developer"
            placeholder="Frontend / UI-UX / Backend / QA"
          />
          <SelectField
            label="Status Ketersediaan"
            name="availability"
            options={AVAILABILITY_OPTIONS}
            defaultValue="AVAILABLE"
          />
          <NumberField
            label="Rate / Jam (Rp, opsional)"
            name="hourlyRate"
            min={0}
            defaultValue={0}
            placeholder="75000"
          />
          <div className="sm:col-span-2">
            <TextField
              label="Keahlian / Tech Stack (pisahkan koma)"
              name="skills"
              placeholder="Next.js, TypeScript, Tailwind CSS, Figma"
            />
          </div>
          <TextField label="Bank / E-Wallet" name="bankName" placeholder="BCA / Mandiri / SeaBank" />
          <TextField
            label="Nomor Rekening"
            name="bankAccountNumber"
            placeholder="1234567890"
          />
          <TextField
            label="Atas Nama Rekening"
            name="bankAccountHolder"
            placeholder="Nama pemilik rekening"
          />
          <TextField
            label="URL GitHub / Portofolio"
            name="portfolioUrl"
            type="url"
            placeholder="https://github.com/..."
          />
          <HStack gap={2} justify="end" className="border-t border-line pt-4 sm:col-span-2">
            <Button
              label="Batal"
              variant="secondary"
              size="sm"
              isDisabled={submitting}
              onClick={() => setOnboardOpen(false)}
            />
            <Button
              label="Daftarkan Worker"
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
            />
          </HStack>
        </form>
      </AdminModal>

      {/* ==================== MODAL 2: EDIT WORKER PROFILE ==================== */}
      <AdminModal
        open={Boolean(editingProfile)}
        onClose={() => !submitting && setEditingProfile(null)}
        title="Edit Profil & Skill Worker"
        subtitle={editingProfile ? `${editingProfile.name} (${editingProfile.email})` : undefined}
      >
        {editingProfile && (
          <form
            key={editingProfile.id}
            onSubmit={handleSaveProfile}
            className="grid gap-4 sm:grid-cols-2"
          >
            <input type="hidden" name="userId" value={editingProfile.id} />
            <TextField
              label="Spesialisasi"
              name="specialty"
              required
              defaultValue={editingProfile.profile?.specialty || editingProfile.title}
            />
            <SelectField
              label="Ketersediaan"
              name="availability"
              options={AVAILABILITY_OPTIONS}
              defaultValue={editingProfile.profile?.availability ?? "AVAILABLE"}
            />
            <div className="sm:col-span-2">
              <TextField
                label="Skill Matrix (pisahkan koma)"
                name="skills"
                defaultValue={(editingProfile.profile?.skills ?? []).join(", ")}
                placeholder="Next.js, PostgreSQL, Tailwind CSS, QA"
              />
            </div>
            {canManage && (
              <NumberField
                label="Rate / Jam (Rp)"
                name="hourlyRate"
                min={0}
                defaultValue={editingProfile.profile?.hourlyRate ?? 0}
              />
            )}
            <TextField
              label="URL GitHub / Portofolio"
              name="portfolioUrl"
              type="url"
              defaultValue={editingProfile.profile?.portfolioUrl ?? ""}
              placeholder="https://github.com/..."
            />
            <TextField
              label="Bank / E-Wallet"
              name="bankName"
              defaultValue={editingProfile.profile?.bankName ?? ""}
              placeholder="BCA / Mandiri / SeaBank"
            />
            <TextField
              label="Nomor Rekening"
              name="bankAccountNumber"
              defaultValue={editingProfile.profile?.bankAccountNumber ?? ""}
            />
            <div className="sm:col-span-2">
              <TextField
                label="Atas Nama Rekening"
                name="bankAccountHolder"
                defaultValue={editingProfile.profile?.bankAccountHolder ?? ""}
              />
            </div>
            <div className="sm:col-span-2">
              <TextAreaField
                label="Catatan"
                name="notes"
                rows={2}
                defaultValue={editingProfile.profile?.notes ?? ""}
              />
            </div>
            <HStack gap={2} justify="end" className="border-t border-line pt-4 sm:col-span-2">
              <Button
                label="Batal"
                variant="secondary"
                size="sm"
                isDisabled={submitting}
                onClick={() => setEditingProfile(null)}
              />
              <Button
                label="Simpan Profil"
                type="submit"
                variant="primary"
                size="sm"
                isLoading={submitting}
              />
            </HStack>
          </form>
        )}
      </AdminModal>

      {/* ==================== MODAL 3: CREATE / EDIT TASK ASSIGNMENT ==================== */}
      <AdminModal
        open={Boolean(taskModal)}
        onClose={() => !submitting && setTaskModal(null)}
        title={taskModal === "create" ? "Tugaskan Milestone ke Worker" : "Edit Penugasan Milestone"}
        subtitle="Status milestone ini terhubung langsung ke progress Project Client & halaman /track."
      >
        {taskModal && (
          <form
            key={taskModal === "create" ? "new-task" : taskModal.id}
            onSubmit={handleSaveTask}
            className="grid gap-4 sm:grid-cols-2"
          >
            {taskModal !== "create" && <input type="hidden" name="id" value={taskModal.id} />}
            <div className="sm:col-span-2">
              <SelectField
                label="Project Client"
                name="projectId"
                isRequired
                options={projectFilterOptions.filter((o) => o.value !== "ALL")}
                defaultValue={taskModal === "create" ? projects[0]?.id ?? "" : taskModal.projectId}
              />
            </div>
            <div className="sm:col-span-2">
              <TextField
                label="Judul Milestone / Tugas"
                name="title"
                required
                defaultValue={taskModal === "create" ? "" : taskModal.title}
                placeholder="Contoh: Slicing Halaman Checkout & Integrasi Midtrans"
              />
            </div>
            <SelectField
              label="Ditugaskan ke Worker"
              name="assigneeId"
              options={assigneeOptions}
              defaultValue={taskModal === "create" ? "" : taskModal.assigneeId ?? ""}
            />
            <SelectField
              label="Status"
              name="status"
              options={TASK_STATUS_OPTIONS}
              defaultValue={taskModal === "create" ? "TODO" : taskModal.status}
            />
            <NumberField
              label="Fee Milestone (Rp)"
              name="feeAmount"
              min={0}
              defaultValue={taskModal === "create" ? 0 : taskModal.feeAmount}
              placeholder="500000"
            />
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Est. Jam"
                name="estimatedHours"
                min={0}
                defaultValue={taskModal === "create" ? 4 : taskModal.estimatedHours}
              />
              <DateField
                label="Deadline"
                name="dueDate"
                defaultValue={taskModal === "create" ? "" : taskModal.dueDate ?? ""}
              />
            </div>
            <div className="sm:col-span-2">
              <TextAreaField
                label="Detail Brief / Deskripsi"
                name="description"
                rows={3}
                defaultValue={taskModal === "create" ? "" : taskModal.description ?? ""}
              />
            </div>
            <HStack gap={2} justify="end" className="border-t border-line pt-4 sm:col-span-2">
              <Button
                label="Batal"
                variant="secondary"
                size="sm"
                isDisabled={submitting}
                onClick={() => setTaskModal(null)}
              />
              <Button
                label="Simpan Penugasan"
                type="submit"
                variant="primary"
                size="sm"
                isLoading={submitting}
              />
            </HStack>
          </form>
        )}
      </AdminModal>

      {/* ==================== MODAL 4: LOG TIMESHEET ==================== */}
      <AdminModal
        open={workLogOpen}
        onClose={() => !submitting && setWorkLogOpen(false)}
        title="Catat Jam Kerja (Timesheet)"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAddWorkLog} className="space-y-4">
          {canManage && (
            <SelectField
              label="Worker"
              name="workerId"
              options={workerSelectOptions}
              defaultValue={actorId}
            />
          )}
          <SelectField
            label="Project Client"
            name="projectId"
            isRequired
            options={projectFilterOptions.filter((o) => o.value !== "ALL")}
            value={selectedLogProjectId}
            onChange={setSelectedLogProjectId}
          />
          <SelectField
            label="Milestone (opsional)"
            name="milestoneId"
            options={milestoneOptions}
            defaultValue=""
          />
          <div className="grid grid-cols-3 gap-3">
            <DateField
              label="Tanggal"
              name="workDate"
              defaultValue={new Date().toISOString().slice(0, 10)}
            />
            <NumberField label="Jam" name="hours" min={0} max={24} defaultValue={2} />
            <NumberField label="Menit" name="minutes" min={0} max={59} defaultValue={0} />
          </div>
          <TextAreaField
            label="Ringkasan Pekerjaan"
            name="summary"
            required
            rows={3}
            placeholder="Contoh: Implementasi API checkout dan perbaikan tampilan responsif mobile."
          />
          <HStack gap={2} justify="end" className="border-t border-line pt-4">
            <Button
              label="Batal"
              variant="secondary"
              size="sm"
              isDisabled={submitting}
              onClick={() => setWorkLogOpen(false)}
            />
            <Button
              label="Simpan Timesheet"
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
            />
          </HStack>
        </form>
      </AdminModal>

      {/* ==================== MODAL 5: CREATE PAYOUT ==================== */}
      <AdminModal
        open={payoutOpen}
        onClose={() => !submitting && setPayoutOpen(false)}
        title="Catat Komisi / Fee Worker"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreatePayout} className="space-y-4">
          <SelectField
            label="Worker Penerima"
            name="workerId"
            isRequired
            options={workerSelectOptions}
          />
          <SelectField
            label="Project Terkait (opsional)"
            name="projectId"
            options={payoutProjectOptions}
            defaultValue=""
          />
          <TextField
            label="Judul Komisi / Fee"
            name="title"
            required
            placeholder="Contoh: Fee Slicing Landing Page Batch 1"
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Nominal (Rp)"
              name="amount"
              min={1000}
              isRequired
              placeholder="750000"
            />
            <SelectField
              label="Status"
              name="status"
              options={PAYOUT_STATUS_OPTIONS}
              defaultValue="PENDING"
            />
          </div>
          <TextField
            label="Metode Transfer"
            name="paymentMethod"
            placeholder="Transfer BCA / SeaBank / GoPay"
          />
          <TextAreaField label="Catatan" name="notes" rows={2} />
          <HStack gap={2} justify="end" className="border-t border-line pt-4">
            <Button
              label="Batal"
              variant="secondary"
              size="sm"
              isDisabled={submitting}
              onClick={() => setPayoutOpen(false)}
            />
            <Button
              label="Simpan Komisi"
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
            />
          </HStack>
        </form>
      </AdminModal>

      {/* ==================== MODAL 6: REVIEW WORKER APPLICATION ==================== */}
      <AdminModal
        open={Boolean(reviewingApp)}
        onClose={() => !submitting && setReviewingApp(null)}
        title="Review Pendaftar Worker"
        subtitle={
          reviewingApp
            ? `${reviewingApp.name} (${reviewingApp.applicationCode}) · ${reviewingApp.specialty}`
            : undefined
        }
        maxWidth="max-w-lg"
      >
        {reviewingApp && (
          <VStack gap={4}>
            <Card variant="muted" padding={4}>
              <VStack gap={1}>
                <Text type="body" weight="bold">
                  {reviewingApp.name}
                </Text>
                <Text type="supporting" color="secondary">
                  {reviewingApp.email} · {reviewingApp.phone}
                </Text>
                <Text type="supporting">{reviewingApp.bio}</Text>
              </VStack>
            </Card>

            <TextAreaField
              label="Catatan untuk Pendaftar"
              description="Tampil saat pendaftar cek status di /join."
              rows={3}
              value={reviewNote}
              onChange={setReviewNote}
              placeholder="Mis. Jadwal ngobrol via Google Meet hari Kamis jam 19.00 WIB, atau pesan selamat bergabung!"
            />

            <HStack gap={2} hAlign="between" wrap="wrap" className="border-t border-line pt-4">
              <Button
                label="Tolak"
                variant="destructive"
                size="sm"
                icon={<XCircle className="h-3.5 w-3.5" />}
                isDisabled={submitting}
                onClick={() => handleUpdateAppStatus(reviewingApp, "REJECTED", reviewNote)}
              />

              <HStack gap={2} wrap="wrap">
                <Button
                  label="Tahap Interview"
                  variant="brand-blue"
                  size="sm"
                  isDisabled={submitting}
                  onClick={() => handleUpdateAppStatus(reviewingApp, "INTERVIEW", reviewNote)}
                />
                <Button
                  label="Setujui & Aktifkan Akun"
                  variant="primary"
                  size="sm"
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  isLoading={submitting}
                  onClick={() => handleApproveApp(reviewingApp, reviewNote)}
                />
              </HStack>
            </HStack>
          </VStack>
        )}
      </AdminModal>

      {/* ==================== DELETE CONFIRM MODAL ==================== */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={submitting}
        title="Konfirmasi Hapus"
        description={
          deleteTarget?.kind === "milestone"
            ? `Hapus tugas milestone "${deleteTarget.item.title}"?`
            : deleteTarget?.kind === "worklog"
              ? "Hapus entri timesheet jam kerja ini?"
              : deleteTarget?.kind === "payout"
                ? `Hapus catatan komisi "${deleteTarget.item.title}"?`
                : deleteTarget?.kind === "application"
                  ? `Hapus data pendaftaran dari "${deleteTarget.item.name}"?`
                  : "Yakin ingin menghapus data ini?"
        }
      />

      <AdminToast toast={toast} onClose={clearToast} />
    </VStack>
  );
}
