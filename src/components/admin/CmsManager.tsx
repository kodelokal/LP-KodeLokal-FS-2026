"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Save, Star } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import type { SiteSettings, Service, Testimonial, Faq } from "@/db/schema";
import {
  updateSiteSettingsAction,
  createServiceAction,
  updateServiceAction,
  deleteServiceAction,
  createTestimonialAction,
  updateTestimonialAction,
  deleteTestimonialAction,
  createFaqAction,
  updateFaqAction,
  deleteFaqAction,
} from "@/actions/cms";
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
} from "@/components/admin/AdminFields";

type DeleteTarget =
  | { kind: "service"; item: Service }
  | { kind: "testimonial"; item: Testimonial }
  | { kind: "faq"; item: Faq };

const ICON_OPTIONS = ["Rocket", "Code2", "Layers", "Sparkles", "Globe", "Database", "Smartphone"].map(
  (value) => ({ value, label: value })
);

const ACCENT_OPTIONS = [
  { value: "blue", label: "Biru KodeLokal" },
  { value: "orange", label: "Oranye KodeLokal" },
];

export function CmsManager({
  settings,
  services,
  testimonials,
  faqs,
  canWrite,
}: {
  settings: SiteSettings;
  services: Service[];
  testimonials: Testimonial[];
  faqs: Faq[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const { toast, showToast, clearToast } = useAdminToast();

  const [savingSettings, setSavingSettings] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  // Service modals
  const [serviceModal, setServiceModal] = React.useState<"create" | Service | null>(null);
  // Testimonial modals
  const [testimonialModal, setTestimonialModal] = React.useState<"create" | Testimonial | null>(null);
  // FAQ modals
  const [faqModal, setFaqModal] = React.useState<"create" | Faq | null>(null);
  // Unified Delete confirm modal
  const [deleteTarget, setDeleteTarget] = React.useState<DeleteTarget | null>(null);

  const stats =
    settings.stats && settings.stats.length >= 4
      ? settings.stats
      : [
          { value: "25+", label: "Project udah live" },
          { value: "18+", label: "Klien & partner hepi" },
          { value: "99%", label: "Puas & repeat order" },
          { value: "100%", label: "Progres transparan" },
        ];

  async function handleSaveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await updateSiteSettingsAction(fd);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleServiceSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res =
        serviceModal === "create"
          ? await createServiceAction(fd)
          : await updateServiceAction(fd);
      if (res.ok) {
        setServiceModal(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTestimonialSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res =
        testimonialModal === "create"
          ? await createTestimonialAction(fd)
          : await updateTestimonialAction(fd);
      if (res.ok) {
        setTestimonialModal(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFaqSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res =
        faqModal === "create" ? await createFaqAction(fd) : await updateFaqAction(fd);
      if (res.ok) {
        setFaqModal(null);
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
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res =
        deleteTarget.kind === "service"
          ? await deleteServiceAction(deleteTarget.item.id)
          : deleteTarget.kind === "testimonial"
            ? await deleteTestimonialAction(deleteTarget.item.id)
            : await deleteFaqAction(deleteTarget.item.id);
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

  return (
    <VStack gap={8}>
      <VStack gap={1}>
        <Text type="label" color="accent" weight="bold">
          Content Management System
        </Text>
        <Heading level={1}>Kelola Konten Landing Page</Heading>
        <Text type="body" color="secondary">
          Perubahan yang disimpan di sini langsung memperbarui tampilan publik di{" "}
          <span className="font-mono font-semibold text-ink">kodelokal.store</span>.
        </Text>
      </VStack>

      <form onSubmit={handleSaveSettings}>
        <Card>
          <VStack gap={5}>
            <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
              <Heading level={2}>Identitas, Hero, Statistik &amp; Kontak</Heading>
              {canWrite && (
                <Button
                  label="Simpan Pengaturan"
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Save className="h-4 w-4" />}
                  isLoading={savingSettings}
                />
              )}
            </HStack>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Nama Brand"
                name="brandName"
                defaultValue={settings.brandName}
                isDisabled={!canWrite}
              />
              <TextField
                label="Tagline"
                name="tagline"
                defaultValue={settings.tagline}
                isDisabled={!canWrite}
              />
              <div className="sm:col-span-2">
                <TextField
                  label="Judul Utama Hero (H1)"
                  name="heroTitle"
                  defaultValue={settings.heroTitle}
                  isDisabled={!canWrite}
                />
              </div>
              <div className="sm:col-span-2">
                <TextAreaField
                  label="Subjudul Hero"
                  name="heroSubtitle"
                  rows={2}
                  defaultValue={settings.heroSubtitle}
                  isDisabled={!canWrite}
                />
              </div>
              <TextField
                label="Teks Tombol Utama"
                name="heroCtaPrimary"
                defaultValue={settings.heroCtaPrimary}
                isDisabled={!canWrite}
              />
              <TextField
                label="Teks Tombol Sekunder"
                name="heroCtaSecondary"
                defaultValue={settings.heroCtaSecondary}
                isDisabled={!canWrite}
              />
              <div className="sm:col-span-2">
                <TextAreaField
                  label="Deskripsi Singkat Studio (Footer)"
                  name="aboutDescription"
                  rows={2}
                  defaultValue={settings.aboutDescription}
                  isDisabled={!canWrite}
                />
                <input type="hidden" name="aboutTitle" value={settings.aboutTitle} />
              </div>
              <TextField
                label="No. WhatsApp (format 628...)"
                name="whatsappNumber"
                defaultValue={settings.whatsappNumber}
                isDisabled={!canWrite}
              />
              <TextField
                label="Email Kontak"
                name="contactEmail"
                defaultValue={settings.contactEmail}
                isDisabled={!canWrite}
              />
              <div className="sm:col-span-2">
                <TextField
                  label="Alamat / Lokasi Studio"
                  name="officeAddress"
                  defaultValue={settings.officeAddress}
                  isDisabled={!canWrite}
                />
              </div>
              <TextField
                label="Instagram URL"
                name="instagram"
                defaultValue={settings.socialLinks?.instagram ?? ""}
                isDisabled={!canWrite}
              />
              <TextField
                label="GitHub URL"
                name="github"
                defaultValue={settings.socialLinks?.github ?? ""}
                isDisabled={!canWrite}
              />
              <div className="sm:col-span-2">
                <TextField
                  label="LinkedIn URL"
                  name="linkedin"
                  defaultValue={settings.socialLinks?.linkedin ?? ""}
                  isDisabled={!canWrite}
                />
              </div>
            </div>

            <VStack gap={3} className="border-t border-line pt-5">
              <Text type="label" color="secondary" weight="bold">
                Statistik Ringkasan (4 Kartu)
              </Text>
              <Grid columns={{ minWidth: 200 }} gap={3}>
                {[0, 1, 2, 3].map((idx) => (
                  <Card key={idx} variant="muted" padding={3}>
                    <VStack gap={2}>
                      <TextField
                        label={`Nilai statistik ${idx + 1}`}
                        isLabelHidden
                        name={`statValue_${idx}`}
                        defaultValue={stats[idx]?.value ?? ""}
                        isDisabled={!canWrite}
                      />
                      <TextField
                        label={`Label statistik ${idx + 1}`}
                        isLabelHidden
                        name={`statLabel_${idx}`}
                        defaultValue={stats[idx]?.label ?? ""}
                        isDisabled={!canWrite}
                      />
                    </VStack>
                  </Card>
                ))}
              </Grid>
            </VStack>
          </VStack>
        </Card>
      </form>

      <Card>
        <VStack gap={4}>
          <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
            <Heading level={2}>Daftar Layanan ({services.length})</Heading>
            {canWrite && (
              <Button
                label="Tambah Layanan"
                variant="brand-blue"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setServiceModal("create")}
              />
            )}
          </HStack>

          {services.length === 0 ? (
            <EmptyState
              title="Belum ada layanan"
              description="Tambahkan layanan untuk menampilkannya di bagian Layanan landing page."
              headingLevel={3}
              isCompact
            />
          ) : (
            <Grid columns={{ minWidth: 280 }} gap={3}>
              {services.map((srv) => (
                <Card key={srv.id} variant="muted" padding={4}>
                  <VStack gap={3} justify="between" height="100%">
                    <VStack gap={1}>
                      <HStack gap={2} hAlign="between" vAlign="start">
                        <Text type="body" weight="bold">
                          {srv.title}
                        </Text>
                        <span className="shrink-0 rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-orange">
                          {srv.startingPrice}
                        </span>
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {srv.shortDescription}
                      </Text>
                    </VStack>
                    {canWrite && (
                      <HStack
                        gap={2}
                        justify="end"
                        className="border-t border-line pt-3"
                      >
                        <Button
                          label="Edit"
                          variant="secondary"
                          size="sm"
                          icon={<Pencil className="h-3 w-3" />}
                          onClick={() => setServiceModal(srv)}
                        />
                        <IconButton
                          label={`Hapus layanan ${srv.title}`}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget({ kind: "service", item: srv })}
                        />
                      </HStack>
                    )}
                  </VStack>
                </Card>
              ))}
            </Grid>
          )}
        </VStack>
      </Card>

      <Grid columns={{ minWidth: 380 }} gap={6}>
        <Card>
          <VStack gap={4}>
            <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
              <Heading level={2}>Testimoni ({testimonials.length})</Heading>
              {canWrite && (
                <Button
                  label="Tambah"
                  variant="brand-blue"
                  size="sm"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setTestimonialModal("create")}
                />
              )}
            </HStack>
            {testimonials.length === 0 ? (
              <EmptyState
                title="Belum ada testimoni"
                description="Tambahkan testimoni klien untuk ditampilkan di landing page."
                headingLevel={3}
                isCompact
              />
            ) : (
              <VStack gap={3}>
                {testimonials.map((t) => (
                  <Card key={t.id} variant="muted" padding={4}>
                    <VStack gap={2}>
                      <HStack gap={2} hAlign="between" vAlign="start">
                        <VStack gap={1}>
                          <HStack gap={0.5}>
                            {Array.from({ length: Math.min(5, Math.max(1, t.rating)) }).map((_, i) => (
                              <Star
                                key={i}
                                className="h-3 w-3 fill-brand-amber text-brand-amber"
                                aria-hidden="true"
                              />
                            ))}
                            <span className="sr-only">Rating {t.rating} dari 5</span>
                          </HStack>
                          <Text type="supporting" weight="bold">
                            {t.clientName} ·{" "}
                            <span className="font-normal text-ink-secondary">
                              {t.clientRole}, {t.companyName}
                            </span>
                          </Text>
                        </VStack>
                        {canWrite && (
                          <HStack gap={1.5}>
                            <IconButton
                              label="Edit testimoni"
                              icon={<Pencil className="h-3 w-3" />}
                              variant="secondary"
                              size="sm"
                              onClick={() => setTestimonialModal(t)}
                            />
                            <IconButton
                              label="Hapus testimoni"
                              icon={<Trash2 className="h-3 w-3" />}
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeleteTarget({ kind: "testimonial", item: t })}
                            />
                          </HStack>
                        )}
                      </HStack>
                      <Text type="supporting" color="secondary">
                        “{t.quote}”
                      </Text>
                    </VStack>
                  </Card>
                ))}
              </VStack>
            )}
          </VStack>
        </Card>

        <Card>
          <VStack gap={4}>
            <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
              <Heading level={2}>FAQ ({faqs.length})</Heading>
              {canWrite && (
                <Button
                  label="Tambah"
                  variant="brand-blue"
                  size="sm"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setFaqModal("create")}
                />
              )}
            </HStack>
            {faqs.length === 0 ? (
              <EmptyState
                title="Belum ada FAQ"
                description="Tambahkan pertanyaan yang sering ditanyakan klien."
                headingLevel={3}
                isCompact
              />
            ) : (
              <VStack gap={3}>
                {faqs.map((f) => (
                  <Card key={f.id} variant="muted" padding={4}>
                    <VStack gap={2}>
                      <HStack gap={2} hAlign="between" vAlign="start">
                        <Text type="supporting" weight="bold">
                          {f.question}
                        </Text>
                        {canWrite && (
                          <HStack gap={1.5} className="shrink-0">
                            <IconButton
                              label="Edit FAQ"
                              icon={<Pencil className="h-3 w-3" />}
                              variant="secondary"
                              size="sm"
                              onClick={() => setFaqModal(f)}
                            />
                            <IconButton
                              label="Hapus FAQ"
                              icon={<Trash2 className="h-3 w-3" />}
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeleteTarget({ kind: "faq", item: f })}
                            />
                          </HStack>
                        )}
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {f.answer}
                      </Text>
                    </VStack>
                  </Card>
                ))}
              </VStack>
            )}
          </VStack>
        </Card>
      </Grid>

      <AdminModal
        open={Boolean(serviceModal)}
        onClose={() => !submitting && setServiceModal(null)}
        title={serviceModal === "create" ? "Tambah Layanan Baru" : "Edit Layanan"}
        maxWidth="max-w-xl"
      >
        {serviceModal && (
          <form
            key={serviceModal === "create" ? "new-srv" : serviceModal.id}
            onSubmit={handleServiceSubmit}
            className="grid gap-4 sm:grid-cols-2"
          >
            {serviceModal !== "create" && <input type="hidden" name="id" value={serviceModal.id} />}
            <div className="sm:col-span-2">
              <TextField
                label="Nama Layanan"
                name="title"
                required
                defaultValue={serviceModal === "create" ? "" : serviceModal.title}
              />
            </div>
            <TextField
              label="Harga Mulai"
              name="startingPrice"
              defaultValue={serviceModal === "create" ? "Mulai Rp 3,5 Jt" : serviceModal.startingPrice}
            />
            <NumberField
              label="Urutan"
              name="sortOrder"
              min={0}
              defaultValue={serviceModal === "create" ? services.length + 1 : serviceModal.sortOrder}
            />
            <SelectField
              label="Ikon"
              name="iconName"
              options={ICON_OPTIONS}
              defaultValue={serviceModal === "create" ? "Code2" : serviceModal.iconName}
            />
            <SelectField
              label="Warna Aksen"
              name="accentColor"
              options={ACCENT_OPTIONS}
              defaultValue={serviceModal === "create" ? "blue" : serviceModal.accentColor}
            />
            <div className="sm:col-span-2">
              <TextAreaField
                label="Deskripsi Singkat"
                name="shortDescription"
                required
                rows={2}
                defaultValue={serviceModal === "create" ? "" : serviceModal.shortDescription}
              />
            </div>
            <div className="sm:col-span-2">
              <TextAreaField
                label="Fitur Unggulan (1 baris per poin)"
                name="features"
                rows={4}
                defaultValue={
                  serviceModal === "create" ? "" : (serviceModal.features ?? []).join("\n")
                }
              />
            </div>
            <HStack gap={2} justify="end" className="border-t border-line pt-4 sm:col-span-2">
              <Button
                label="Batal"
                variant="secondary"
                size="sm"
                isDisabled={submitting}
                onClick={() => setServiceModal(null)}
              />
              <Button
                label="Simpan Layanan"
                type="submit"
                variant="primary"
                size="sm"
                isLoading={submitting}
              />
            </HStack>
          </form>
        )}
      </AdminModal>

      <AdminModal
        open={Boolean(testimonialModal)}
        onClose={() => !submitting && setTestimonialModal(null)}
        title={testimonialModal === "create" ? "Tambah Testimoni Baru" : "Edit Testimoni"}
        maxWidth="max-w-lg"
      >
        {testimonialModal && (
          <form
            key={testimonialModal === "create" ? "new-testi" : testimonialModal.id}
            onSubmit={handleTestimonialSubmit}
            className="space-y-4"
          >
            {testimonialModal !== "create" && (
              <input type="hidden" name="id" value={testimonialModal.id} />
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Nama Klien"
                name="clientName"
                required
                defaultValue={testimonialModal === "create" ? "" : testimonialModal.clientName}
              />
              <TextField
                label="Perusahaan"
                name="companyName"
                required
                defaultValue={testimonialModal === "create" ? "" : testimonialModal.companyName}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Jabatan"
                name="clientRole"
                defaultValue={testimonialModal === "create" ? "Founder" : testimonialModal.clientRole}
              />
              <NumberField
                label="Rating (1-5)"
                name="rating"
                min={1}
                max={5}
                defaultValue={testimonialModal === "create" ? 5 : testimonialModal.rating}
              />
            </div>
            <TextAreaField
              label="Kutipan Testimoni"
              name="quote"
              required
              rows={3}
              defaultValue={testimonialModal === "create" ? "" : testimonialModal.quote}
            />
            <HStack gap={2} justify="end" className="border-t border-line pt-4">
              <Button
                label="Batal"
                variant="secondary"
                size="sm"
                isDisabled={submitting}
                onClick={() => setTestimonialModal(null)}
              />
              <Button
                label="Simpan Testimoni"
                type="submit"
                variant="primary"
                size="sm"
                isLoading={submitting}
              />
            </HStack>
          </form>
        )}
      </AdminModal>

      <AdminModal
        open={Boolean(faqModal)}
        onClose={() => !submitting && setFaqModal(null)}
        title={faqModal === "create" ? "Tambah FAQ Baru" : "Edit FAQ"}
        maxWidth="max-w-lg"
      >
        {faqModal && (
          <form
            key={faqModal === "create" ? "new-faq" : faqModal.id}
            onSubmit={handleFaqSubmit}
            className="space-y-4"
          >
            {faqModal !== "create" && <input type="hidden" name="id" value={faqModal.id} />}
            <TextField
              label="Pertanyaan"
              name="question"
              required
              defaultValue={faqModal === "create" ? "" : faqModal.question}
            />
            <TextAreaField
              label="Jawaban"
              name="answer"
              required
              rows={4}
              defaultValue={faqModal === "create" ? "" : faqModal.answer}
            />
            <NumberField
              label="Urutan"
              name="sortOrder"
              min={0}
              defaultValue={faqModal === "create" ? faqs.length + 1 : faqModal.sortOrder}
            />
            <HStack gap={2} justify="end" className="border-t border-line pt-4">
              <Button
                label="Batal"
                variant="secondary"
                size="sm"
                isDisabled={submitting}
                onClick={() => setFaqModal(null)}
              />
              <Button
                label="Simpan FAQ"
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
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={submitting}
        title="Konfirmasi Hapus"
        description={
          deleteTarget?.kind === "service"
            ? `Hapus layanan "${deleteTarget.item.title}" dari landing page?`
            : deleteTarget?.kind === "testimonial"
              ? `Hapus testimoni dari "${deleteTarget.item.clientName}"?`
              : deleteTarget?.kind === "faq"
                ? `Hapus pertanyaan "${deleteTarget.item.question}"?`
                : "Yakin ingin menghapus data ini?"
        }
      />

      <AdminToast toast={toast} onClose={clearToast} />
    </VStack>
  );
}
