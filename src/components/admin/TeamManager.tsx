"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import type { TeamMember } from "@/db/schema";
import {
  createTeamMemberAction,
  updateTeamMemberAction,
  deleteTeamMemberAction,
} from "@/actions/team";
import {
  AdminModal,
  ConfirmDeleteModal,
  AdminToast,
  useAdminToast,
} from "@/components/admin/AdminModal";
import { TextField, SelectField, NumberField } from "@/components/admin/AdminFields";
import { CloudinarySingleUpload } from "@/components/admin/CloudinaryImageUpload";

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
}

export function TeamManager({
  members,
  canWrite,
}: {
  members: TeamMember[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const { toast, showToast, clearToast } = useAdminToast();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TeamMember | null>(null);
  const [deleting, setDeleting] = React.useState<TeamMember | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const memberNameById = React.useMemo(
    () => new Map(members.map((m) => [m.id, `${m.name} (${m.positionTitle})`])),
    [members]
  );

  const parentOptions = React.useMemo(
    () => [
      { value: "", label: "— Puncak Struktur (Root) —" },
      ...members.map((m) => ({ value: m.id, label: `${m.name} — ${m.positionTitle}` })),
    ],
    [members]
  );

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await createTeamMemberAction(fd);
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
      const res = await updateTeamMemberAction(fd);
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
      const res = await deleteTeamMemberAction(deleting.id);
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
            Struktur Tim Pengembang · Cloudinary Storage
          </Text>
          <Heading level={1}>Kelola Anggota &amp; Bagan Struktur Tim</Heading>
          <Text type="body" color="secondary">
            Atur Foto, Nama, Jabatan, Atasan (Bagan Struktur), dan link opsional GitHub, LinkedIn,
            Instagram lewat pop-up card.
          </Text>
        </VStack>

        {canWrite && (
          <Button
            label="Tambah Anggota Tim"
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          />
        )}
      </HStack>

      {members.length === 0 ? (
        <EmptyState
          title="Belum ada anggota tim"
          description="Tambahkan anggota tim untuk mulai menyusun bagan struktur."
          headingLevel={3}
          actions={
            canWrite ? (
              <Button
                label="Tambah Anggota Tim"
                variant="primary"
                onClick={() => setCreateOpen(true)}
              />
            ) : undefined
          }
        />
      ) : (
        <Grid columns={{ minWidth: 280 }} gap={4}>
          {members.map((m) => (
            <Card key={m.id}>
              <VStack gap={5} hAlign="stretch" justify="between" height="100%">
                <VStack gap={4}>
                  <HStack gap={3} vAlign="center">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-line bg-subtle">
                      {m.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.avatarUrl} alt={m.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-brand-blue/15 text-sm font-extrabold text-brand-blue">
                          {getInitials(m.name)}
                        </div>
                      )}
                    </div>
                    <VStack gap={0.5}>
                      <Text type="body" weight="bold" maxLines={1}>
                        {m.name}
                      </Text>
                      <Text type="supporting" color="accent" maxLines={1}>
                        {m.positionTitle}
                      </Text>
                      {m.parentId && memberNameById.has(m.parentId) && (
                        <Text type="supporting" color="secondary" maxLines={1}>
                          Atasan: {memberNameById.get(m.parentId)}
                        </Text>
                      )}
                    </VStack>
                  </HStack>

                  <HStack gap={1.5} wrap="wrap">
                    {m.githubUrl && (
                      <a
                        href={m.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-ink-secondary hover:text-brand-blue"
                      >
                        GitHub <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                    {m.linkedinUrl && (
                      <a
                        href={m.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-ink-secondary hover:text-brand-blue"
                      >
                        LinkedIn <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                    {m.instagramUrl && (
                      <a
                        href={m.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-ink-secondary hover:text-brand-orange"
                      >
                        Instagram <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                    {!m.githubUrl && !m.linkedinUrl && !m.instagramUrl && (
                      <Text type="supporting" color="secondary">
                        Tanpa tautan sosial media
                      </Text>
                    )}
                  </HStack>
                </VStack>

                {canWrite && (
                  <HStack
                    gap={2}
                    hAlign="between"
                    vAlign="center"
                    className="border-t border-line pt-4"
                  >
                    <Button
                      label="Edit"
                      variant="brand-blue"
                      size="sm"
                      icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => setEditing(m)}
                    />
                    <IconButton
                      label={`Hapus ${m.name}`}
                      icon={<Trash2 className="h-3.5 w-3.5" />}
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeleting(m)}
                    />
                  </HStack>
                )}
              </VStack>
            </Card>
          ))}
        </Grid>
      )}

      <AdminModal
        open={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title="Tambah Anggota Tim"
        subtitle="Upload foto ke Cloudinary dan lengkapi nama, jabatan, serta sosmed opsional."
      >
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
          <TextField label="Nama" name="name" required placeholder="Contoh: Ahmad Fauzi" />
          <TextField
            label="Jabatan"
            name="positionTitle"
            required
            placeholder="Contoh: Full-Stack Developer"
          />
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-ink">
              Foto Profil (Cloudinary — opsional)
            </label>
            <CloudinarySingleUpload
              name="avatarUrl"
              folder="team"
              label="Upload Foto Anggota"
              shape="circle"
            />
          </div>
          <TextField label="GitHub (opsional)" name="githubUrl" placeholder="https://github.com/..." />
          <TextField
            label="LinkedIn (opsional)"
            name="linkedinUrl"
            placeholder="https://linkedin.com/in/..."
          />
          <TextField
            label="Instagram (opsional)"
            name="instagramUrl"
            placeholder="https://instagram.com/..."
          />
          <NumberField
            label="Urutan Tampil"
            name="sortOrder"
            defaultValue={members.length + 1}
            min={0}
          />
          <div className="sm:col-span-2">
            <SelectField
              label="Atasan (Bagan Struktur)"
              name="parentId"
              options={parentOptions}
              defaultValue=""
            />
          </div>
          <HStack gap={2} justify="end" className="border-t border-line pt-4 sm:col-span-2">
            <Button
              label="Batal"
              variant="secondary"
              size="sm"
              isDisabled={submitting}
              onClick={() => setCreateOpen(false)}
            />
            <Button
              label="Simpan Anggota"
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
        title="Edit Anggota Tim"
        subtitle={editing ? `Memperbarui profil ${editing.name}` : undefined}
      >
        {editing && (
          <form key={editing.id} onSubmit={handleUpdate} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={editing.id} />
            <TextField label="Nama" name="name" required defaultValue={editing.name} />
            <TextField
              label="Jabatan"
              name="positionTitle"
              required
              defaultValue={editing.positionTitle}
            />
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-ink">
                Foto Profil (Cloudinary)
              </label>
              <CloudinarySingleUpload
                name="avatarUrl"
                folder="team"
                defaultValue={editing.avatarUrl ?? ""}
                label="Upload Foto"
                shape="circle"
              />
            </div>
            <TextField
              label="GitHub (opsional)"
              name="githubUrl"
              defaultValue={editing.githubUrl ?? ""}
              placeholder="https://github.com/..."
            />
            <TextField
              label="LinkedIn (opsional)"
              name="linkedinUrl"
              defaultValue={editing.linkedinUrl ?? ""}
              placeholder="https://linkedin.com/in/..."
            />
            <TextField
              label="Instagram (opsional)"
              name="instagramUrl"
              defaultValue={editing.instagramUrl ?? ""}
              placeholder="https://instagram.com/..."
            />
            <NumberField
              label="Urutan Tampil"
              name="sortOrder"
              defaultValue={editing.sortOrder}
              min={0}
            />
            <div className="sm:col-span-2">
              <SelectField
                label="Atasan (Bagan Struktur)"
                name="parentId"
                options={parentRowOptions(parentOptions, editing.id)}
                defaultValue={editing.parentId ?? ""}
              />
            </div>
            <HStack gap={2} justify="end" className="border-t border-line pt-4 sm:col-span-2">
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
          </form>
        )}
      </AdminModal>

      <ConfirmDeleteModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={submitting}
        title="Hapus Anggota Tim?"
        description={`Yakin ingin menghapus "${deleting?.name ?? ""}" dari Struktur Tim Pengembang?`}
      />

      <AdminToast toast={toast} onClose={clearToast} />
    </VStack>
  );
}

// A member cannot report to itself, so the edit form drops its own row.
function parentRowOptions(
  options: { value: string; label: string }[],
  selfId: string
): { value: string; label: string }[] {
  return options.filter((opt) => opt.value !== selfId);
}
