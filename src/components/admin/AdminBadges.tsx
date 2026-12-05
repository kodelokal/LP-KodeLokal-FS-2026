"use client";

import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import {
  APPLICATION_STATUS_META,
  AVAILABILITY_META,
  INQUIRY_STATUS_META,
  PAYOUT_STATUS_META,
  PRIORITY_META,
  PROJECT_STATUS_META,
  ROLE_META,
  TASK_STATUS_META,
} from "@/lib/rbac";
import type {
  ApplicationStatus,
  InquiryStatus,
  PayoutStatus,
  ProjectPriority,
  ProjectStatus,
  TaskStatus,
  UserRole,
  WorkerAvailability,
} from "@/db/schema";

/**
 * Astryx Badge variants for the status metadata in `@/lib/rbac`.
 *
 * `rbac.ts` keeps its Tailwind `badgeClass` strings: the public tracker and the
 * /join status checker still render them, so they are not ours to change. The
 * admin screens map each status to an Astryx Badge instead, keeping the same
 * colour meaning (green = done, orange/amber = waiting, blue = in flight,
 * red = blocked or rejected, neutral = idle). Labels come from the same maps,
 * so the wording stays in one place.
 */

const PROJECT_STATUS_VARIANT: Record<ProjectStatus, BadgeVariant> = {
  INQUIRY: "neutral",
  PLANNING: "blue",
  IN_PROGRESS: "orange",
  REVIEW: "warning",
  COMPLETED: "success",
  ON_HOLD: "error",
};

const PRIORITY_VARIANT: Record<ProjectPriority, BadgeVariant> = {
  LOW: "neutral",
  MEDIUM: "blue",
  HIGH: "orange",
  URGENT: "error",
};

const INQUIRY_STATUS_VARIANT: Record<InquiryStatus, BadgeVariant> = {
  NEW: "orange",
  CONTACTED: "blue",
  PROPOSAL: "warning",
  CONVERTED: "success",
  ARCHIVED: "neutral",
};

const TASK_STATUS_VARIANT: Record<TaskStatus, BadgeVariant> = {
  TODO: "neutral",
  IN_PROGRESS: "blue",
  REVIEW: "warning",
  DONE: "success",
};

const AVAILABILITY_VARIANT: Record<WorkerAvailability, BadgeVariant> = {
  AVAILABLE: "success",
  BUSY: "orange",
  ON_LEAVE: "neutral",
};

const PAYOUT_STATUS_VARIANT: Record<PayoutStatus, BadgeVariant> = {
  PENDING: "warning",
  APPROVED: "blue",
  PAID: "success",
};

const APPLICATION_STATUS_VARIANT: Record<ApplicationStatus, BadgeVariant> = {
  PENDING: "warning",
  INTERVIEW: "blue",
  APPROVED: "success",
  REJECTED: "error",
};

const ROLE_VARIANT: Record<UserRole, BadgeVariant> = {
  CEO: "orange",
  CTO: "blue",
  ADMIN: "blue",
  PM: "warning",
  MARKETING: "success",
  WORKER: "neutral",
  CLIENT: "cyan",
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <Badge variant={PROJECT_STATUS_VARIANT[status]} label={PROJECT_STATUS_META[status].label} />
  );
}

export function PriorityBadge({ priority }: { priority: ProjectPriority }) {
  return (
    <Badge variant={PRIORITY_VARIANT[priority]} label={`Prioritas: ${PRIORITY_META[priority].label}`} />
  );
}

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  return <Badge variant={INQUIRY_STATUS_VARIANT[status]} label={INQUIRY_STATUS_META[status].label} />;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge variant={TASK_STATUS_VARIANT[status]} label={TASK_STATUS_META[status].label} />;
}

export function AvailabilityBadge({ availability }: { availability: WorkerAvailability }) {
  return (
    <Badge variant={AVAILABILITY_VARIANT[availability]} label={AVAILABILITY_META[availability].label} />
  );
}

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  return <Badge variant={PAYOUT_STATUS_VARIANT[status]} label={PAYOUT_STATUS_META[status].label} />;
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <Badge
      variant={APPLICATION_STATUS_VARIANT[status]}
      label={APPLICATION_STATUS_META[status].label}
    />
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  return <Badge variant={ROLE_VARIANT[role]} label={ROLE_META[role].label} />;
}

export function roleBadgeVariant(role: UserRole): BadgeVariant {
  return ROLE_VARIANT[role];
}
