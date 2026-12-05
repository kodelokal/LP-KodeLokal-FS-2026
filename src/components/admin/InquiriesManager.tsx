"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Mail, Phone, Building2, FolderPlus, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Spinner } from "@astryxdesign/core/Spinner";
import type { Inquiry, InquiryStatus } from "@/db/schema";
import {
  updateInquiryStatusAction,
  convertInquiryToProjectAction,
  deleteInquiryAction,
} from "@/actions/projects";
import {
  ConfirmDeleteModal,
  AdminToast,
  useAdminToast,
} from "@/components/admin/AdminModal";
import { InquiryStatusBadge } from "@/components/admin/AdminBadges";

const STATUS_OPTIONS = [
  { value: "NEW", label: "Baru" },
  { value: "CONTACTED", label: "Sudah Dihubungi" },
  { value: "PROPOSAL", label: "Proposal Dikirim" },
  { value: "CONVERTED", label: "Jadi Project" },
  { value: "ARCHIVED", label: "Diarsipkan" },
];

export function InquiriesManager({
  list,
  canWrite,
  canConvert,
}: {
  list: Inquiry[];
  canWrite: boolean;
  canConvert: boolean;
}) {
  const router = useRouter();
  const { toast, showToast, clearToast } = useAdminToast();

  const [busyStatusId, setBusyStatusId] = React.useState<string | null>(null);
  const [convertingId, setConvertingId] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState<Inquiry | null>(null);
  const [deletingLoading, setDeletingLoading] = React.useState(false);

  async function handleStatusChange(inq: Inquiry, status: InquiryStatus) {
    setBusyStatusId(inq.id);
    try {
      const res = await updateInquiryStatusAction(inq.id, status);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setBusyStatusId(null);
    }
  }

  async function handleConvert(inq: Inquiry) {
    setConvertingId(inq.id);
    try {
      const res = await convertInquiryToProjectAction(inq.id);
      showToast(res.ok ? "success" : "error", res.message);
      if (res.ok) router.refresh();
    } finally {
      setConvertingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    setDeletingLoading(true);
    try {
      const res = await deleteInquiryAction(deleting.id);
      if (res.ok) {
        setDeleting(null);
        showToast("success", res.message);
        router.refresh();
      } else {
        showToast("error", res.message);
      }
    } finally {
      setDeletingLoading(false);
    }
  }

  return (
    <VStack gap={8}>
      <VStack gap={1}>
        <Text type="label" color="accent" weight="bold">
          Prospek &amp; Konsultasi Masuk
        </Text>
        <Heading level={1}>Inbox Inquiry Landing Page</Heading>
        <Text type="body" color="secondary">
          Semua pesan dari formulir konsultasi di beranda langsung masuk ke sini dan bisa
          dikonversi 1-klik menjadi Project Client.
        </Text>
      </VStack>

      {list.length === 0 ? (
        <EmptyState
          title="Belum ada pesan konsultasi masuk"
          description="Pesan dari formulir konsultasi di beranda akan muncul di sini."
          headingLevel={3}
        />
      ) : (
        <VStack gap={4}>
          {list.map((inq) => {
            const isStatusBusy = busyStatusId === inq.id;
            const isConverting = convertingId === inq.id;

            return (
              <Card key={inq.id}>
                <VStack gap={4}>
                  <HStack gap={4} hAlign="between" vAlign="start" wrap="wrap">
                    <VStack gap={2}>
                      <HStack gap={2} wrap="wrap">
                        <InquiryStatusBadge status={inq.status} />
                        <span className="rounded-lg bg-subtle px-2.5 py-0.5 text-xs font-semibold text-brand-blue">
                          {inq.serviceInterest}
                        </span>
                        {inq.budgetRange && (
                          <span className="rounded-lg bg-elevated px-2.5 py-0.5 font-mono text-xs text-ink-secondary">
                            {inq.budgetRange}
                          </span>
                        )}
                      </HStack>

                      <Heading level={2}>{inq.name}</Heading>
                      <HStack gap={4} wrap="wrap">
                        <HStack gap={1}>
                          <Mail className="h-3.5 w-3.5 text-brand-blue" />
                          <Text type="supporting" color="secondary">
                            {inq.email}
                          </Text>
                        </HStack>
                        {inq.phone && (
                          <HStack gap={1}>
                            <Phone className="h-3.5 w-3.5 text-brand-orange" />
                            <Text type="supporting" color="secondary">
                              {inq.phone}
                            </Text>
                          </HStack>
                        )}
                        {inq.company && (
                          <HStack gap={1}>
                            <Building2 className="h-3.5 w-3.5 text-ink-muted" />
                            <Text type="supporting" color="secondary">
                              {inq.company}
                            </Text>
                          </HStack>
                        )}
                      </HStack>
                    </VStack>

                    <HStack gap={2} wrap="wrap">
                      {canWrite && (
                        <HStack gap={2} vAlign="center">
                          {isStatusBusy && <Spinner size="sm" />}
                          <div className="min-w-[180px]">
                            <Selector
                              label={`Ubah status inquiry ${inq.name}`}
                              isLabelHidden
                              size="sm"
                              options={STATUS_OPTIONS}
                              value={inq.status}
                              isDisabled={isStatusBusy}
                              onChange={(next) => handleStatusChange(inq, (next ?? "NEW") as InquiryStatus)}
                            />
                          </div>
                        </HStack>
                      )}

                      {canConvert && inq.status !== "CONVERTED" && (
                        <Button
                          label="Konversi jadi Project"
                          variant="primary"
                          size="sm"
                          icon={<FolderPlus className="h-3.5 w-3.5" />}
                          isLoading={isConverting}
                          onClick={() => handleConvert(inq)}
                        />
                      )}

                      {canWrite && (
                        <IconButton
                          label={`Hapus inquiry ${inq.name}`}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleting(inq)}
                        />
                      )}
                    </HStack>
                  </HStack>

                  <Card variant="muted" padding={4}>
                    <Text type="body">{inq.message}</Text>
                  </Card>
                </VStack>
              </Card>
            );
          })}
        </VStack>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={deletingLoading}
        title="Hapus Inquiry?"
        description={`Yakin ingin menghapus pesan konsultasi dari "${deleting?.name ?? ""}"?`}
      />

      <AdminToast toast={toast} onClose={clearToast} />
    </VStack>
  );
}
