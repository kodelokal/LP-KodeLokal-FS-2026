"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  CircleDashed,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import type { ClientProject, ProjectMilestone, TaskStatus, UserRole } from "@/db/schema";
import { formatRupiah } from "@/lib/rbac";
import {
  updateClientProjectAction,
  createMilestoneAction,
  updateMilestoneAction,
  updateMilestoneStatusAction,
  deleteMilestoneAction,
} from "@/actions/projects";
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
  CheckboxField,
} from "@/components/admin/AdminFields";
import { PriorityBadge, ProjectStatusBadge, TaskStatusBadge } from "@/components/admin/AdminBadges";

const EDIT_STATUS_OPTIONS = [
  { value: "INQUIRY", label: "Diskusi Awal" },
  { value: "PLANNING", label: "Perencanaan" },
  { value: "IN_PROGRESS", label: "Sedang Dikerjakan" },
  { value: "REVIEW", label: "Review & UAT" },
  { value: "COMPLETED", label: "Selesai" },
  { value: "ON_HOLD", label: "Ditunda" },
];

const PRIORITY_OPTIONS = [
  { value: "LOW", label: "Rendah" },
  { value: "MEDIUM", label: "Normal" },
  { value: "HIGH", label: "Tinggi" },
  { value: "URGENT", label: "Mendesak" },
];

const TASK_STATUS_OPTIONS = [
  { value: "TODO", label: "Menunggu" },
  { value: "IN_PROGRESS", label: "Dikerjakan" },
  { value: "REVIEW", label: "Review" },
  { value: "DONE", label: "Selesai" },
];

export function ProjectDetailManager({
  project,
  milestones,
  workers = [],
  canWrite,
}: {
  project: ClientProject;
  milestones: ProjectMilestone[];
  workers?: { id: string; name: string; role: UserRole }[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const { toast, showToast, clearToast } = useAdminToast();
  const workerNameById = React.useMemo(
    () => new Map(workers.map((w) => [w.id, w.name])),
    [workers]
  );

  const assigneeOptions = React.useMemo(
    () => [
      { value: "", label: "— Belum Ditugaskan —" },
      ...workers.map((w) => ({ value: w.id, label: `${w.name} (${w.role})` })),
    ],
    [workers]
  );

  const [editProjectOpen, setEditProjectOpen] = React.useState(false);
  const [addMilestoneOpen, setAddMilestoneOpen] = React.useState(false);
  const [editingMilestone, setEditingMilestone] = React.useState<ProjectMilestone | null>(null);
  const [deletingMilestone, setDeletingMilestone] = React.useState<ProjectMilestone | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [busyMilestoneId, setBusyMilestoneId] = React.useState<string | null>(null);

  async function handleUpdateProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await updateClientProjectAction(fd);
      if (res.ok) {
        setEditProjectOpen(false);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddMilestone(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await createMilestoneAction(fd);
      if (res.ok) {
        setAddMilestoneOpen(false);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditMilestone(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await updateMilestoneAction(fd);
      if (res.ok) {
        setEditingMilestone(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickStatus(m: ProjectMilestone, nextStatus: TaskStatus) {
    setBusyMilestoneId(m.id);
    try {
      const res = await updateMilestoneStatusAction(m.id, project.id, nextStatus);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setBusyMilestoneId(null);
    }
  }

  async function handleDeleteMilestone() {
    if (!deletingMilestone) return;
    setSubmitting(true);
    try {
      const res = await deleteMilestoneAction(deletingMilestone.id, project.id);
      if (res.ok) {
        setDeletingMilestone(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <VStack gap={8}>
      <HStack gap={4} hAlign="between" vAlign="start" wrap="wrap">
        <VStack gap={2}>
          <Link
            href="/admin/projects"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Daftar Project
          </Link>
          <Heading level={1}>{project.title}</Heading>
          <Text type="supporting" color="secondary">
            Kode Tracking:{" "}
            <span className="font-mono font-bold text-brand-orange">{project.trackingCode}</span> ·
            Klien: {project.clientName} ({project.clientEmail})
          </Text>
        </VStack>

        <HStack gap={2} wrap="wrap">
          <Button
            href={`/track?code=${encodeURIComponent(project.trackingCode)}`}
            target="_blank"
            rel="noopener noreferrer"
            label="Halaman Tracking Klien"
            variant="secondary"
            size="sm"
            icon={<ExternalLink className="h-4 w-4" />}
          />
          {canWrite && (
            <Button
              label="Edit Info Project"
              variant="brand-blue"
              size="sm"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => setEditProjectOpen(true)}
            />
          )}
        </HStack>
      </HStack>

      <Card>
        <VStack gap={4}>
          <HStack gap={2} wrap="wrap">
            <ProjectStatusBadge status={project.status} />
            <PriorityBadge priority={project.priority} />
            {project.dueDate && (
              <span className="rounded-full bg-subtle px-3 py-1 font-mono text-xs text-ink-secondary">
                Target: {project.dueDate}
              </span>
            )}
            {project.budget && (
              <span className="rounded-full bg-subtle px-3 py-1 font-mono text-xs font-bold text-ink">
                {project.budget}
              </span>
            )}
          </HStack>

          <ProgressBar
            label="Progress Keseluruhan"
            value={project.progress}
            hasValueLabel
            variant="accent"
          />

          {project.notes && (
            <Card variant="muted" padding={3}>
              <Text type="supporting" color="secondary">
                {project.notes}
              </Text>
            </Card>
          )}
        </VStack>
      </Card>

      <Card>
        <VStack gap={5}>
          <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
            <VStack gap={0.5}>
              <Heading level={2}>Milestone &amp; Deliverable ({milestones.length})</Heading>
              <Text type="supporting" color="secondary">
                Mengubah status milestone otomatis menghitung ulang persentase progress project.
              </Text>
            </VStack>
            {canWrite && (
              <Button
                label="Tambah Milestone"
                variant="primary"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setAddMilestoneOpen(true)}
              />
            )}
          </HStack>

          {milestones.length === 0 ? (
            <EmptyState
              title="Belum ada milestone"
              description="Klik Tambah Milestone untuk memulai pembagian deliverable."
              headingLevel={3}
              isCompact
            />
          ) : (
            <VStack gap={3}>
              {milestones.map((m) => {
                const isBusy = busyMilestoneId === m.id;
                return (
                  <Card key={m.id} variant="muted" padding={4}>
                    <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
                      <HStack gap={3} vAlign="start">
                        <div className="mt-0.5 shrink-0">
                          {isBusy ? (
                            <Spinner size="sm" />
                          ) : m.status === "DONE" ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : m.status === "IN_PROGRESS" || m.status === "REVIEW" ? (
                            <Clock className="h-5 w-5 text-brand-orange" />
                          ) : (
                            <CircleDashed className="h-5 w-5 text-ink-muted" />
                          )}
                        </div>
                        <VStack gap={1}>
                          <Text type="body" weight="bold">
                            {m.title}
                          </Text>
                          {m.description && (
                            <Text type="supporting" color="secondary">
                              {m.description}
                            </Text>
                          )}
                          <HStack gap={2} wrap="wrap">
                            <TaskStatusBadge status={m.status} />
                            {m.assigneeId && workerNameById.has(m.assigneeId) && (
                              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-brand-blue dark:bg-sky-500/20">
                                Worker: {workerNameById.get(m.assigneeId)}
                              </span>
                            )}
                            {m.feeAmount > 0 && (
                              <Text type="code" color="accent">
                                {formatRupiah(m.feeAmount)}
                              </Text>
                            )}
                            {m.dueDate && (
                              <Text type="code" color="secondary">
                                Target: {m.dueDate}
                              </Text>
                            )}
                          </HStack>
                        </VStack>
                      </HStack>

                      {canWrite && (
                        <HStack gap={2} vAlign="center">
                          <div className="min-w-[150px]">
                            <Selector
                              label={`Ubah status ${m.title}`}
                              isLabelHidden
                              size="sm"
                              options={TASK_STATUS_OPTIONS}
                              value={m.status}
                              isDisabled={isBusy}
                              onChange={(next) =>
                                handleQuickStatus(m, (next ?? "TODO") as TaskStatus)
                              }
                            />
                          </div>
                          <IconButton
                            label={`Edit milestone ${m.title}`}
                            icon={<Pencil className="h-3.5 w-3.5" />}
                            variant="secondary"
                            size="sm"
                            onClick={() => setEditingMilestone(m)}
                          />
                          <IconButton
                            label={`Hapus milestone ${m.title}`}
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeletingMilestone(m)}
                          />
                        </HStack>
                      )}
                    </HStack>
                  </Card>
                );
              })}
            </VStack>
          )}
        </VStack>
      </Card>

      <AdminModal
        open={editProjectOpen}
        onClose={() => !submitting && setEditProjectOpen(false)}
        title="Edit Informasi Project"
        subtitle={`Kode Tracking: ${project.trackingCode}`}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleUpdateProject} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={project.id} />
          <div className="sm:col-span-2">
            <TextField label="Nama Project" name="title" required defaultValue={project.title} />
          </div>
          <SelectField
            label="Status"
            name="status"
            options={EDIT_STATUS_OPTIONS}
            defaultValue={project.status}
          />
          <SelectField
            label="Prioritas"
            name="priority"
            options={PRIORITY_OPTIONS}
            defaultValue={project.priority}
          />
          <NumberField
            label="Progress (%)"
            name="progress"
            min={0}
            max={100}
            defaultValue={project.progress}
          />
          <DateField label="Target Selesai" name="dueDate" defaultValue={project.dueDate ?? ""} />
          <TextField
            label="URL Staging"
            name="stagingUrl"
            type="url"
            defaultValue={project.stagingUrl ?? ""}
          />
          <TextField
            label="URL Repository GitHub"
            name="repositoryUrl"
            type="url"
            defaultValue={project.repositoryUrl ?? ""}
          />
          <div className="sm:col-span-2">
            <TextAreaField label="Catatan" name="notes" rows={3} defaultValue={project.notes ?? ""} />
          </div>
          <HStack
            gap={3}
            hAlign="between"
            wrap="wrap"
            className="border-t border-line pt-4 sm:col-span-2"
          >
            <CheckboxField
              label="Pelacakan Publik Aktif"
              name="isPublicTracking"
              defaultChecked={project.isPublicTracking}
            />
            <HStack gap={2}>
              <Button
                label="Batal"
                variant="secondary"
                size="sm"
                isDisabled={submitting}
                onClick={() => setEditProjectOpen(false)}
              />
              <Button
                label="Simpan Perubahan"
                type="submit"
                variant="primary"
                size="sm"
                isLoading={submitting}
              />
            </HStack>
          </HStack>
        </form>
      </AdminModal>

      <AdminModal
        open={addMilestoneOpen}
        onClose={() => !submitting && setAddMilestoneOpen(false)}
        title="Tambah Milestone Baru"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAddMilestone} className="space-y-4">
          <input type="hidden" name="projectId" value={project.id} />
          <TextField
            label="Judul Milestone"
            name="title"
            required
            placeholder="Contoh: Integrasi Payment Gateway"
          />
          <TextAreaField label="Deskripsi (opsional)" name="description" rows={2} />
          <SelectField
            label="Tugaskan ke Worker (opsional)"
            name="assigneeId"
            options={assigneeOptions}
            defaultValue=""
          />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Status"
              name="status"
              options={TASK_STATUS_OPTIONS}
              defaultValue="TODO"
            />
            <DateField label="Target Tanggal" name="dueDate" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Fee Worker (Rp)" name="feeAmount" min={0} defaultValue={0} />
            <NumberField label="Estimasi Jam" name="estimatedHours" min={0} defaultValue={0} />
          </div>
          <HStack gap={2} justify="end" className="border-t border-line pt-4">
            <Button
              label="Batal"
              variant="secondary"
              size="sm"
              isDisabled={submitting}
              onClick={() => setAddMilestoneOpen(false)}
            />
            <Button
              label="Simpan Milestone"
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
            />
          </HStack>
        </form>
      </AdminModal>

      <AdminModal
        open={Boolean(editingMilestone)}
        onClose={() => !submitting && setEditingMilestone(null)}
        title="Edit Milestone"
        maxWidth="max-w-lg"
      >
        {editingMilestone && (
          <form key={editingMilestone.id} onSubmit={handleEditMilestone} className="space-y-4">
            <input type="hidden" name="id" value={editingMilestone.id} />
            <input type="hidden" name="projectId" value={project.id} />
            <TextField
              label="Judul Milestone"
              name="title"
              required
              defaultValue={editingMilestone.title}
            />
            <TextAreaField
              label="Deskripsi"
              name="description"
              rows={2}
              defaultValue={editingMilestone.description ?? ""}
            />
            <SelectField
              label="Tugaskan ke Worker"
              name="assigneeId"
              options={assigneeOptions}
              defaultValue={editingMilestone.assigneeId ?? ""}
            />
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label="Status"
                name="status"
                options={TASK_STATUS_OPTIONS}
                defaultValue={editingMilestone.status}
              />
              <DateField
                label="Target Tanggal"
                name="dueDate"
                defaultValue={editingMilestone.dueDate ?? ""}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Fee Worker (Rp)"
                name="feeAmount"
                min={0}
                defaultValue={editingMilestone.feeAmount}
              />
              <NumberField
                label="Estimasi Jam"
                name="estimatedHours"
                min={0}
                defaultValue={editingMilestone.estimatedHours}
              />
            </div>
            <HStack gap={2} justify="end" className="border-t border-line pt-4">
              <Button
                label="Batal"
                variant="secondary"
                size="sm"
                isDisabled={submitting}
                onClick={() => setEditingMilestone(null)}
              />
              <Button
                label="Simpan Perubahan"
                type="submit"
                variant="primary"
                size="sm"
                isLoading={submitting}
              />
            </HStack>
          </form>
        )}
      </AdminModal>

      <ConfirmDeleteModal
        open={Boolean(deletingMilestone)}
        onClose={() => setDeletingMilestone(null)}
        onConfirm={handleDeleteMilestone}
        loading={submitting}
        title="Hapus Milestone?"
        description={`Yakin ingin menghapus milestone "${deletingMilestone?.title ?? ""}"? Persentase progress project akan dihitung ulang otomatis.`}
      />

      <AdminToast toast={toast} onClose={clearToast} />
    </VStack>
  );
}
