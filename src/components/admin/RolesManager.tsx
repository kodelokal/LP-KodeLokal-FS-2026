"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Check, Minus } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import {
  Table,
  TableHeader,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
} from "@astryxdesign/core/Table";
import type { SafeUser } from "@/lib/auth";
import { ALL_ROLES, ROLE_META, hasPermission } from "@/lib/rbac";
import {
  createUserAction,
  updateUserAction,
  toggleUserActiveAction,
} from "@/actions/users";
import { AdminModal, AdminToast, useAdminToast } from "@/components/admin/AdminModal";
import { TextField, SelectField } from "@/components/admin/AdminFields";
import { RoleBadge } from "@/components/admin/AdminBadges";

const PERMISSION_COLUMNS: { label: string; perm: Parameters<typeof hasPermission>[1] }[] = [
  { label: "CMS & Konten", perm: "cms:write" },
  { label: "Portofolio", perm: "portfolio:write" },
  { label: "Struktur Tim", perm: "team:write" },
  { label: "Project Client", perm: "projects:write" },
  { label: "Worker Hub", perm: "workers:self" },
  { label: "Inquiry", perm: "inquiries:write" },
  { label: "Kelola User", perm: "users:manage" },
];

const ROLE_OPTIONS = ALL_ROLES.map((r) => ({ value: r, label: `${r} — ${ROLE_META[r].label}` }));

export function RolesManager({
  actorId,
  allUsers,
  canManage,
}: {
  actorId: string;
  allUsers: SafeUser[];
  canManage: boolean;
}) {
  const router = useRouter();
  const { toast, showToast, clearToast } = useAdminToast();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SafeUser | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await createUserAction(fd);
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
      const res = await updateUserAction(fd);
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

  async function handleToggleActive(u: SafeUser) {
    setTogglingId(u.id);
    try {
      const res = await toggleUserActiveAction(u.id, u.isActive);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <VStack gap={8}>
      <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
        <VStack gap={1}>
          <Text type="label" color="accent" weight="bold">
            Fondasi Multi-Role &amp; RBAC
          </Text>
          <Heading level={1}>Manajemen Akun &amp; Matriks Role</Heading>
          <Text type="body" color="secondary">
            Dukungan penuh untuk struktur role KodeLokal: CEO, CTO, Admin, PM, Marketing, Worker,
            dan Client.
          </Text>
        </VStack>

        {canManage && (
          <Button
            label="Tambah Akun Tim"
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          />
        )}
      </HStack>

      <Card padding={0}>
        <VStack gap={4} className="p-6 pb-0">
          <Heading level={2}>Matriks Hak Akses Role</Heading>
        </VStack>
        <Table aria-label="Matriks hak akses role" density="compact">
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell>Role</TableHeaderCell>
              {PERMISSION_COLUMNS.map((col) => (
                <TableHeaderCell key={col.label}>{col.label}</TableHeaderCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {ALL_ROLES.map((role) => {
              const meta = ROLE_META[role];
              return (
                <TableRow key={role}>
                  <TableCell>
                    <VStack gap={1}>
                      <HStack gap={2} vAlign="center">
                        <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[11px] font-bold text-ink">
                          {role}
                        </span>
                        {meta.isSoon && (
                          <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-orange dark:bg-orange-500/20">
                            Soon
                          </span>
                        )}
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {meta.shortDesc}
                      </Text>
                    </VStack>
                  </TableCell>
                  {PERMISSION_COLUMNS.map((col) => (
                    <TableCell key={col.label}>
                      {hasPermission(role, col.perm) ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="sr-only">Diizinkan</span>
                        </span>
                      ) : (
                        <span className="inline-flex h-6 w-6 items-center justify-center">
                          <Minus className="h-4 w-4 text-line-strong" aria-hidden="true" />
                          <span className="sr-only">Tidak diizinkan</span>
                        </span>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <Card>
        <VStack gap={4}>
          <Heading level={2}>Daftar Akun Terdaftar ({allUsers.length})</Heading>
          <VStack gap={3}>
            {allUsers.map((u) => {
              const isToggling = togglingId === u.id;
              return (
                <Card key={u.id} variant="muted" padding={4}>
                  <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                    <VStack gap={1}>
                      <HStack gap={2} wrap="wrap" vAlign="center">
                        <Text type="body" weight="bold">
                          {u.name}
                        </Text>
                        <RoleBadge role={u.role} />
                        {!u.isActive && (
                          <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                            Nonaktif
                          </span>
                        )}
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {u.email} · {u.title}
                      </Text>
                    </VStack>

                    {canManage && (
                      <HStack gap={2} wrap="wrap">
                        <Button
                          label="Edit Role & Akun"
                          variant="brand-blue"
                          size="sm"
                          icon={<Pencil className="h-3.5 w-3.5" />}
                          onClick={() => setEditing(u)}
                        />

                        {u.id !== actorId && (
                          <Button
                            label={u.isActive ? "Nonaktifkan" : "Aktifkan"}
                            variant="secondary"
                            size="sm"
                            isLoading={isToggling}
                            onClick={() => handleToggleActive(u)}
                          />
                        )}
                      </HStack>
                    )}
                  </HStack>
                </Card>
              );
            })}
          </VStack>
        </VStack>
      </Card>

      <AdminModal
        open={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title="Tambah Akun Tim / Worker"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <TextField label="Nama Lengkap" name="name" required placeholder="Nama anggota tim" />
          <TextField
            label="Email"
            name="email"
            type="email"
            required
            placeholder="nama@kodelokal.store"
          />
          <TextField
            label="Password (min. 8 karakter)"
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Minimal 8 karakter"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField label="Role" name="role" options={ROLE_OPTIONS} defaultValue="PM" />
            <TextField label="Jabatan" name="title" placeholder="Project Manager" />
          </div>
          <HStack gap={2} justify="end" className="border-t border-line pt-4">
            <Button
              label="Batal"
              variant="secondary"
              size="sm"
              isDisabled={submitting}
              onClick={() => setCreateOpen(false)}
            />
            <Button
              label="Buat Akun"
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
        title="Edit Akun & Role"
        subtitle={editing?.email}
        maxWidth="max-w-lg"
      >
        {editing && (
          <form key={editing.id} onSubmit={handleUpdate} className="space-y-4">
            <input type="hidden" name="id" value={editing.id} />
            <TextField label="Nama Lengkap" name="name" required defaultValue={editing.name} />
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                label="Role"
                name="role"
                options={ROLE_OPTIONS}
                defaultValue={editing.role}
              />
              <TextField label="Jabatan" name="title" defaultValue={editing.title} />
            </div>
            <TextField
              label="Reset Password (opsional)"
              name="password"
              type="password"
              minLength={8}
              placeholder="Isi password baru minimal 8 karakter..."
              description="Kosongkan jika tidak diubah."
            />
            <HStack gap={2} justify="end" className="border-t border-line pt-4">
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

      <AdminToast toast={toast} onClose={clearToast} />
    </VStack>
  );
}
