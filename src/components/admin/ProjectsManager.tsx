"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Compass, ArrowRight, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { ClientProject } from "@/db/schema";
import {
  createClientProjectAction,
  updateClientProjectAction,
  deleteClientProjectAction,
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
import { PriorityBadge, ProjectStatusBadge } from "@/components/admin/AdminBadges";

const SERVICE_CATEGORY_OPTIONS = [
  { value: "Landing Page", label: "Landing Page" },
  { value: "Web App", label: "Web App" },
  { value: "E-Commerce", label: "E-Commerce" },
  { value: "Sistem Informasi", label: "Sistem Informasi" },
  { value: "UI/UX & Maintenance", label: "UI/UX & Maintenance" },
];

const CREATE_STATUS_OPTIONS = [
  { value: "INQUIRY", label: "Diskusi Awal" },
  { value: "PLANNING", label: "Perencanaan" },
  { value: "IN_PROGRESS", label: "Sedang Dikerjakan" },
  { value: "REVIEW", label: "Review & UAT" },
  { value: "COMPLETED", label: "Selesai" },
];

const EDIT_STATUS_OPTIONS = [
  ...CREATE_STATUS_OPTIONS,
  { value: "ON_HOLD", label: "Ditunda" },
];

const PRIORITY_OPTIONS = [
  { value: "LOW", label: "Rendah" },
  { value: "MEDIUM", label: "Normal" },
  { value: "HIGH", label: "Tinggi" },
  { value: "URGENT", label: "Mendesak" },
];

export function ProjectsManager({
  projects,
  canWrite,
}: {
  projects: ClientProject[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const { toast, showToast, clearToast } = useAdminToast();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ClientProject | null>(null);
  const [deleting, setDeleting] = React.useState<ClientProject | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await createClientProjectAction(fd);
      if (res.ok) {
        setCreateOpen(false);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await updateClientProjectAction(fd);
      if (res.ok) {
        setEditing(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    setSubmitting(true);
    try {
      const res = await deleteClientProjectAction(deleting.id);
      if (res.ok) {
        setDeleting(null);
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
      <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
        <VStack gap={1}>
          <Text type="label" color="accent" weight="bold">
            Manajemen Project Client
          </Text>
          <Heading level={1}>Daftar Project Klien &amp; Kode Tracking</Heading>
          <Text type="body" color="secondary">
            Setiap project memiliki kode tracking unik untuk dipantau klien di{" "}
            <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs">/track</code>.
          </Text>
        </VStack>

        {canWrite && (
          <Button
            label="Tambah Project Client"
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          />
        )}
      </HStack>

      {projects.length === 0 ? (
        <EmptyState
          title="Belum ada project client"
          description="Klik tombol Tambah Project Client di atas untuk membuat project pertama."
          headingLevel={3}
          actions={
            canWrite ? (
              <Button
                label="Tambah Project Client"
                variant="primary"
                onClick={() => setCreateOpen(true)}
              />
            ) : undefined
          }
        />
      ) : (
        <Grid columns={1} gap={4}>
          {projects.map((p) => (
            <Card key={p.id}>
              <HStack gap={5} hAlign="between" vAlign="center" wrap="wrap">
                <VStack gap={2}>
                  <HStack gap={2} wrap="wrap">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-subtle px-2.5 py-1 font-mono text-xs font-bold text-brand-blue">
                      <Compass className="h-3.5 w-3.5" />
                      {p.trackingCode}
                    </span>
                    <ProjectStatusBadge status={p.status} />
                    <PriorityBadge priority={p.priority} />
                  </HStack>

                  <Heading level={2}>{p.title}</Heading>
                  <Text type="supporting" color="secondary">
                    {p.clientName}
                    {p.clientCompany ? ` · ${p.clientCompany}` : ""} · {p.serviceCategory}
                    {p.budget ? ` · ${p.budget}` : ""}
                    {p.dueDate ? ` · Target: ${p.dueDate}` : ""}
                  </Text>

                  <div className="max-w-md">
                    <ProgressBar
                      label="Progress project"
                      value={p.progress}
                      hasValueLabel
                      variant="accent"
                    />
                  </div>
                </VStack>

                <HStack gap={2} wrap="wrap">
                  <Button
                    href={`/track?code=${encodeURIComponent(p.trackingCode)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    label="Link Klien"
                    variant="secondary"
                    size="sm"
                    icon={<ExternalLink className="h-3.5 w-3.5" />}
                  />
                  {canWrite && (
                    <Button
                      label="Edit"
                      variant="secondary"
                      size="sm"
                      icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => setEditing(p)}
                    />
                  )}
                  <Button
                    href={`/admin/projects/${p.id}`}
                    label="Milestone"
                    variant="brand-blue"
                    size="sm"
                    endContent={<ArrowRight className="h-3.5 w-3.5" />}
                  />
                  {canWrite && (
                    <IconButton
                      label={`Hapus project ${p.title}`}
                      icon={<Trash2 className="h-4 w-4" />}
                      variant="destructive"
                      onClick={() => setDeleting(p)}
                    />
                  )}
                </HStack>
              </HStack>
            </Card>
          ))}
        </Grid>
      )}

      <AdminModal
        open={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title="Tambah Project Client Baru"
        subtitle="Kode tracking otomatis dibuat jika dibiarkan kosong."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <TextField
              label="Nama Project"
              name="title"
              required
              placeholder="Contoh: Aplikasi Kasir & Katalog Toko Berkah"
            />
          </div>
          <TextField
            label="Kode Tracking (opsional)"
            name="trackingCode"
            placeholder="Auto KL-2026-XXX"
            description="Dibiarkan kosong untuk membuat kode otomatis."
          />
          <TextField
            label="Nama Klien"
            name="clientName"
            required
            placeholder="Nama PIC klien"
          />
          <TextField
            label="Email Klien"
            name="clientEmail"
            type="email"
            required
            placeholder="klien@perusahaan.com"
          />
          <TextField
            label="Perusahaan / Brand"
            name="clientCompany"
            placeholder="PT / CV / Brand"
          />
          <SelectField
            label="Kategori Layanan"
            name="serviceCategory"
            options={SERVICE_CATEGORY_OPTIONS}
          />
          <SelectField
            label="Status Awal"
            name="status"
            options={CREATE_STATUS_OPTIONS}
            defaultValue="PLANNING"
          />
          <SelectField
            label="Prioritas"
            name="priority"
            options={PRIORITY_OPTIONS}
            defaultValue="MEDIUM"
          />
          <TextField label="Budget / Kontrak" name="budget" placeholder="Rp 10.000.000" />
          <DateField label="Target Selesai" name="dueDate" />
          <TextField
            label="URL Preview Staging"
            name="stagingUrl"
            type="url"
            placeholder="https://..."
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <TextAreaField label="Catatan Internal" name="notes" rows={2} />
          </div>
          <HStack
            gap={2}
            justify="end"
            className="border-t border-line pt-4 sm:col-span-2 lg:col-span-3"
          >
            <Button
              label="Batal"
              variant="secondary"
              size="sm"
              isDisabled={submitting}
              onClick={() => setCreateOpen(false)}
            />
            <Button
              label="Simpan Project"
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
            />
          </HStack>
        </form>
      </AdminModal>

      <AdminModal
        open={Boolean(editing)}
        onClose={() => !submitting && setEditing(null)}
        title="Edit Project Client"
        subtitle={editing ? `Kode Tracking: ${editing.trackingCode}` : undefined}
        maxWidth="max-w-3xl"
      >
        {editing && (
          <form
            key={editing.id}
            onSubmit={handleUpdate}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <input type="hidden" name="id" value={editing.id} />
            <div className="sm:col-span-2 lg:col-span-3">
              <TextField label="Nama Project" name="title" required defaultValue={editing.title} />
            </div>
            <TextField
              label="Nama Klien"
              name="clientName"
              required
              defaultValue={editing.clientName}
            />
            <TextField
              label="Email Klien"
              name="clientEmail"
              type="email"
              required
              defaultValue={editing.clientEmail}
            />
            <TextField
              label="Perusahaan"
              name="clientCompany"
              defaultValue={editing.clientCompany ?? ""}
            />
            <SelectField
              label="Status"
              name="status"
              options={EDIT_STATUS_OPTIONS}
              defaultValue={editing.status}
            />
            <SelectField
              label="Prioritas"
              name="priority"
              options={PRIORITY_OPTIONS}
              defaultValue={editing.priority}
            />
            <NumberField
              label="Progress (%)"
              name="progress"
              min={0}
              max={100}
              defaultValue={editing.progress}
            />
            <TextField label="Budget" name="budget" defaultValue={editing.budget ?? ""} />
            <DateField label="Target Selesai" name="dueDate" defaultValue={editing.dueDate ?? ""} />
            <TextField
              label="URL Staging"
              name="stagingUrl"
              type="url"
              defaultValue={editing.stagingUrl ?? ""}
            />
            <div className="sm:col-span-2 lg:col-span-3">
              <TextAreaField label="Catatan" name="notes" rows={2} defaultValue={editing.notes ?? ""} />
            </div>
            <HStack
              gap={3}
              hAlign="between"
              wrap="wrap"
              className="border-t border-line pt-4 sm:col-span-2 lg:col-span-3"
            >
              <CheckboxField
                label="Aktifkan Tracking Publik (/track)"
                name="isPublicTracking"
                defaultChecked={editing.isPublicTracking}
              />
              <HStack gap={2}>
                <Button
                  label="Batal"
                  variant="secondary"
                  size="sm"
                  isDisabled={submitting}
                  onClick={() => setEditing(null)}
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
        )}
      </AdminModal>

      <ConfirmDeleteModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={submitting}
        title="Hapus Project Client?"
        description={`Project "${deleting?.title ?? ""}" beserta seluruh milestone-nya akan dihapus permanen.`}
      />

      <AdminToast toast={toast} onClose={clearToast} />
    </VStack>
  );
}
