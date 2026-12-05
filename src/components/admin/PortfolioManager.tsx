"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Eye, EyeOff, Trash2, ExternalLink } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Badge } from "@astryxdesign/core/Badge";
import type { Portfolio } from "@/db/schema";
import {
  createPortfolioAction,
  updatePortfolioAction,
  togglePortfolioPublishAction,
  deletePortfolioAction,
} from "@/actions/portfolio";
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
  CheckboxField,
} from "@/components/admin/AdminFields";
import {
  CloudinarySingleUpload,
  CloudinaryMultiUpload,
} from "@/components/admin/CloudinaryImageUpload";

const CATEGORY_OPTIONS = [
  { value: "Web App", label: "Web App" },
  { value: "Landing Page", label: "Landing Page" },
  { value: "E-Commerce", label: "E-Commerce" },
  { value: "Sistem Informasi", label: "Sistem Informasi" },
  { value: "Mobile App", label: "Mobile App" },
];

export function PortfolioManager({
  items,
  canWrite,
}: {
  items: Portfolio[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const { toast, showToast, clearToast } = useAdminToast();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Portfolio | null>(null);
  const [deleting, setDeleting] = React.useState<Portfolio | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await createPortfolioAction(fd);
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
      const res = await updatePortfolioAction(fd);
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

  async function handleTogglePublish(item: Portfolio) {
    setBusyId(item.id);
    try {
      const res = await togglePortfolioPublishAction(item.id, item.isPublished, item.slug);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    setSubmitting(true);
    try {
      const res = await deletePortfolioAction(deleting.id);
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
            CMS Portofolio · Cloudinary Storage
          </Text>
          <Heading level={1}>Kelola Hasil Portofolio KodeLokal</Heading>
          <Text type="body" color="secondary">
            Tambah, edit lengkap, dan unggah galeri studi kasus ke Cloudinary untuk halaman{" "}
            <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs">
              /portfolio/[slug]
            </code>
            .
          </Text>
        </VStack>

        {canWrite && (
          <Button
            label="Tambah Portofolio"
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          />
        )}
      </HStack>

      {items.length === 0 ? (
        <EmptyState
          title="Belum ada karya portofolio"
          description="Tambahkan karya pertama untuk mulai menampilkannya di halaman publik."
          headingLevel={3}
          actions={
            canWrite ? (
              <Button
                label="Tambah Portofolio"
                variant="primary"
                onClick={() => setCreateOpen(true)}
              />
            ) : undefined
          }
        />
      ) : (
        <Grid columns={{ minWidth: 380 }} gap={5}>
          {items.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <Card key={item.id} padding={0}>
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-elevated">
                  <Image
                    src={item.imageUrl}
                    alt={item.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <Badge
                      variant={item.isPublished ? "success" : "neutral"}
                      label={item.isPublished ? "Terpublikasi" : "Draft"}
                    />
                    <span className="rounded-lg bg-slate-900/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                      {(item.galleryImages ?? []).length + 1} foto
                    </span>
                  </div>
                </div>

                <VStack gap={5} justify="between" className="flex-1 p-5">
                  <VStack gap={2}>
                    <HStack gap={2} hAlign="between">
                      <Text type="supporting" color="accent" weight="semibold">
                        {item.clientName}
                      </Text>
                      <Text type="code" color="secondary">
                        {item.category} · {item.projectYear}
                      </Text>
                    </HStack>

                    <a
                      href={`/portfolio/${item.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-lg font-bold text-ink hover:text-brand-blue"
                    >
                      {item.title}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    </a>

                    <Text type="supporting" color="secondary" maxLines={2}>
                      {item.summary}
                    </Text>

                    {(item.techStack ?? []).length > 0 && (
                      <HStack gap={1.5} wrap="wrap">
                        {item.techStack.slice(0, 4).map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-ink-secondary"
                          >
                            {t}
                          </span>
                        ))}
                      </HStack>
                    )}
                  </VStack>

                  {canWrite && (
                    <HStack
                      gap={2}
                      hAlign="between"
                      vAlign="center"
                      wrap="wrap"
                      className="border-t border-line pt-4"
                    >
                      <HStack gap={2} wrap="wrap">
                        <Button
                          label="Edit"
                          variant="brand-blue"
                          size="sm"
                          icon={<Pencil className="h-3.5 w-3.5" />}
                          onClick={() => setEditing(item)}
                        />
                        <Button
                          label={item.isPublished ? "Jadikan Draft" : "Publikasikan"}
                          variant="secondary"
                          size="sm"
                          icon={
                            item.isPublished ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )
                          }
                          isLoading={isBusy}
                          onClick={() => handleTogglePublish(item)}
                        />
                      </HStack>

                      <IconButton
                        label={`Hapus portofolio ${item.title}`}
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleting(item)}
                      />
                    </HStack>
                  )}
                </VStack>
              </Card>
            );
          })}
        </Grid>
      )}

      <AdminModal
        open={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title="Tambah Karya Portofolio Baru"
        subtitle="Isi detail karya & upload gambar cover + galeri langsung ke Cloudinary."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Judul Karya"
            name="title"
            required
            placeholder="Contoh: Sistem ERP & Gudang PT Nusantara"
          />
          <TextField label="Nama Klien" name="clientName" required placeholder="Nama klien / brand" />
          <SelectField label="Kategori" name="category" options={CATEGORY_OPTIONS} />
          <NumberField label="Tahun Project" name="projectYear" defaultValue={2026} min={2000} />
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-ink">
              Gambar Cover Utama (Cloudinary)
            </label>
            <CloudinarySingleUpload
              name="imageUrl"
              folder="portfolio"
              label="Upload Cover Portofolio"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-ink">
              Galeri Gambar Tambahan (Cloudinary — tampil di /portfolio/[slug])
            </label>
            <CloudinaryMultiUpload name="galleryImages" folder="portfolio" />
          </div>
          <TextField label="URL Live / Demo" name="liveUrl" type="url" placeholder="https://..." />
          <TextField
            label="Tech Stack (pisahkan dengan koma)"
            name="techStack"
            placeholder="Next.js, TypeScript, Tailwind CSS, Neon DB"
          />
          <div className="sm:col-span-2">
            <TextField
              label="Ringkasan Singkat"
              name="summary"
              required
              placeholder="1-2 kalimat singkat untuk kartu portofolio"
            />
          </div>
          <div className="sm:col-span-2">
            <TextAreaField
              label="Deskripsi Studi Kasus"
              name="description"
              rows={3}
              placeholder="Ceritakan tantangan klien, solusi yang dibangun KodeLokal, dan dampaknya..."
            />
          </div>
          <HStack
            gap={3}
            hAlign="between"
            wrap="wrap"
            className="border-t border-line pt-4 sm:col-span-2"
          >
            <CheckboxField label="Portofolio Unggulan" name="featured" defaultChecked />
            <HStack gap={2}>
              <Button
                label="Batal"
                variant="secondary"
                size="sm"
                isDisabled={submitting}
                onClick={() => setCreateOpen(false)}
              />
              <Button
                label="Simpan Portofolio"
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
        open={Boolean(editing)}
        onClose={() => !submitting && setEditing(null)}
        title="Edit Portofolio"
        subtitle={editing ? `Memperbarui studi kasus: ${editing.title}` : undefined}
        maxWidth="max-w-3xl"
      >
        {editing && (
          <form key={editing.id} onSubmit={handleUpdate} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={editing.id} />
            <input type="hidden" name="slug" value={editing.slug} />

            <TextField label="Judul Karya" name="title" required defaultValue={editing.title} />
            <TextField
              label="Nama Klien"
              name="clientName"
              required
              defaultValue={editing.clientName}
            />
            <SelectField
              label="Kategori"
              name="category"
              options={CATEGORY_OPTIONS}
              defaultValue={editing.category}
            />
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Tahun"
                name="projectYear"
                defaultValue={editing.projectYear}
                min={2000}
              />
              <NumberField
                label="Urutan"
                name="sortOrder"
                defaultValue={editing.sortOrder}
                min={0}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-ink">
                Gambar Cover Utama (Cloudinary)
              </label>
              <CloudinarySingleUpload
                name="imageUrl"
                folder="portfolio"
                defaultValue={editing.imageUrl}
                label="Ganti Cover"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-ink">
                Galeri Gambar Tambahan (Cloudinary)
              </label>
              <CloudinaryMultiUpload
                name="galleryImages"
                folder="portfolio"
                defaultValues={editing.galleryImages ?? []}
              />
            </div>

            <TextField
              label="URL Live / Demo"
              name="liveUrl"
              type="url"
              defaultValue={editing.liveUrl ?? ""}
              placeholder="https://..."
            />
            <TextField
              label="Tech Stack (pisahkan dengan koma)"
              name="techStack"
              defaultValue={(editing.techStack ?? []).join(", ")}
            />

            <div className="sm:col-span-2">
              <TextField
                label="Ringkasan Singkat"
                name="summary"
                required
                defaultValue={editing.summary}
              />
            </div>

            <div className="sm:col-span-2">
              <TextAreaField
                label="Deskripsi Studi Kasus"
                name="description"
                rows={4}
                defaultValue={editing.description}
              />
            </div>

            <HStack
              gap={4}
              hAlign="between"
              wrap="wrap"
              className="border-t border-line pt-4 sm:col-span-2"
            >
              <HStack gap={4} wrap="wrap">
                <CheckboxField label="Unggulan" name="featured" defaultChecked={editing.featured} />
                <CheckboxField
                  label="Terpublikasi"
                  name="isPublished"
                  defaultChecked={editing.isPublished}
                />
              </HStack>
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
        title="Hapus Portofolio?"
        description={`Yakin ingin menghapus portofolio "${deleting?.title ?? ""}"? Halaman detailnya tidak akan bisa diakses lagi.`}
      />

      <AdminToast toast={toast} onClose={clearToast} />
    </VStack>
  );
}
