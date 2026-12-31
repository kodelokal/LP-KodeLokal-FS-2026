"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Code2,
  Palette,
  Database,
  Smartphone,
  ShieldCheck,
  Wallet,
  Clock,
  KanbanSquare,
  Send,
  Search,
  CheckCircle2,
  ArrowRight,
  Copy,
  Check,
  LogIn,
} from "lucide-react";
import type { ApplicationStatus } from "@/db/schema";
import { APPLICATION_STATUS_META } from "@/lib/rbac";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MascotPose } from "@/components/ui/MascotPose";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Banner } from "@astryxdesign/core/Banner";

const OPEN_SPECIALTIES = [
  {
    name: "Full-Stack Developer",
    stack: "Next.js · TypeScript · PostgreSQL",
    icon: Code2,
    accent: "blue",
  },
  {
    name: "Frontend & UI Engineer",
    stack: "React · Tailwind CSS · Framer Motion",
    icon: Code2,
    accent: "orange",
  },
  {
    name: "UI/UX Designer",
    stack: "Figma · Design System · Prototyping",
    icon: Palette,
    accent: "blue",
  },
  {
    name: "Backend & API Engineer",
    stack: "Node.js · Drizzle · REST/Auth",
    icon: Database,
    accent: "orange",
  },
  {
    name: "Mobile Developer",
    stack: "React Native · Flutter · API",
    icon: Smartphone,
    accent: "blue",
  },
  {
    name: "QA & Testing Specialist",
    stack: "Manual QA · Playwright · Bug Report",
    icon: ShieldCheck,
    accent: "orange",
  },
];

const WORKER_STEPS = [
  {
    num: "01",
    title: "Isi Formulir",
    desc: "Isi profil, spesialisasi, dan link GitHub/portofolio di formulir bawah. Nggak perlu bikin password di sini.",
  },
  {
    num: "02",
    title: "Review Tim CTO & PM",
    desc: "Tim KodeLokal meninjau portofolio & skill kamu. Kalau cocok, mimin hubungin via WhatsApp buat ngobrol singkat.",
  },
  {
    num: "03",
    title: "Masuk Lewat KodeLokal SSO",
    desc: "Begitu disetujui, masuk lewat KodeLokal SSO pakai email yang sama. Belum punya akun SSO? Bisa langsung bikin di sana.",
  },
  {
    num: "04",
    title: "Ambil Milestone & Terima Fee",
    desc: "Kerjakan milestone di Kanban Worker Hub, catat timesheet, dan pantau pencairan komisi secara transparan.",
  },
];

type LookupResult = {
  applicationCode: string;
  name: string;
  specialty: string;
  experienceLevel: string;
  status: ApplicationStatus;
  reviewNote: string | null;
  createdAt: string;
};

export function JoinWorkerClient() {
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    specialty: "Full-Stack Developer",
    experienceLevel: "Mid-Level (1–3 thn)",
    skills: "",
    portfolioUrl: "",
    githubUrl: "",
    linkedinUrl: "",
    expectedHourlyRate: "",
    bio: "",
  });

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  // Status check widget
  const [lookupQuery, setLookupQuery] = React.useState("");
  const [lookupLoading, setLookupLoading] = React.useState(false);
  const [lookupError, setLookupError] = React.useState<string | null>(null);
  const [lookupResult, setLookupResult] = React.useState<LookupResult | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Astryx inputs set aria-required, not native `required`/`minLength`: check here.
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim() || !form.skills.trim() || !form.bio.trim()) {
      setError("Lengkapi dulu semua isian yang wajib ya.");
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/workers/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          expectedHourlyRate: Number(form.expectedHourlyRate || 0) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim pendaftaran.");
      } else {
        setSubmittedCode(data.application.applicationCode);
        setLookupQuery(data.application.applicationCode);
      }
    } catch {
      setError("Gagal terhubung ke server. Coba beberapa saat lagi ya.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    setLookupLoading(true);
    setLookupError(null);

    try {
      const res = await fetch(`/api/workers/apply?q=${encodeURIComponent(lookupQuery.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setLookupResult(null);
        setLookupError(data.error || "Data pendaftaran tidak ditemukan.");
      } else {
        setLookupResult(data.application);
      }
    } catch {
      setLookupError("Gagal memeriksa status. Coba lagi ya.");
    } finally {
      setLookupLoading(false);
    }
  }

  function selectSpecialty(name: string) {
    setForm((prev) => ({ ...prev, specialty: name }));
    const el = document.getElementById("daftar-worker");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  async function copyCode() {
    if (!submittedCode) return;
    try {
      await navigator.clipboard.writeText(submittedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div>
      {/* HERO */}
      <section className="hero-backdrop border-b border-line pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3.5 py-1 text-xs font-bold text-brand-orange dark:bg-orange-500/20">
                OPEN RECRUITMENT · KODELOKAL WORKER SQUAD
              </span>
              <h1 className="mt-4 text-4xl leading-[1.1] font-extrabold tracking-[-0.035em] text-ink sm:text-5xl">
                Gabung Jadi <span className="text-brand-blue">Worker</span> &amp; Bangun Project
                Klien Bareng <span className="text-brand-orange">KodeLokal.</span>
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary">
                Suka ngoding, desain UI/UX, atau QA secara remote? Yuk masuk ke ekosistem Worker
                KodeLokal! Kerja fleksibel berbasis milestone, alur tugas rapi di Worker Hub, dan
                fee jelas transparan.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button href="#daftar-worker" as="a" label="Daftar Jadi Worker" variant="primary" endContent={<ArrowRight className="h-4 w-4" />} />
                <Button href="#cek-status" as="a" label="Cek Status Lamaran" variant="secondary" icon={<Search className="h-4 w-4 text-brand-blue" />} />
                <a
                  href="/api/auth/login"
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-bold text-brand-blue hover:text-brand-orange"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sudah jadi Worker? Login SSO
                </a>
              </div>

              {/* 3 Quick Perks */}
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
                  <KanbanSquare className="h-4 w-4 text-brand-blue" />
                  <p className="mt-2 text-xs font-bold text-ink">Task Board Rapi</p>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    Brief jelas per milestone langsung di Worker Hub.
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
                  <Clock className="h-4 w-4 text-brand-orange" />
                  <p className="mt-2 text-xs font-bold text-ink">100% Remote Fleksibel</p>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    Atur ketersediaan (Tersedia / Fokus / Off) sendiri.
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
                  <Wallet className="h-4 w-4 text-emerald-500" />
                  <p className="mt-2 text-xs font-bold text-ink">Fee Transparan</p>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    Nominal fee &amp; status pencairan tercatat real-time.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-center lg:col-span-5">
              <MascotPose
                pose="coding"
                size={230}
                bubble="Yuk gabung ngoding bareng mimin!"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* OPEN SPECIALTIES */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            watermark="SPESIALISASI"
            titlePrefix="Peran Worker yang"
            titleHighlight="Lagi Dibutuhin"
            highlightColor="blue"
            subtitle="Klik salah satu spesialisasi di bawah buat langsung pilih peran tersebut di formulir pendaftaran."
          />

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {OPEN_SPECIALTIES.map((role) => {
              const Icon = role.icon;
              const isOrange = role.accent === "orange";
              return (
                <ClickableCard key={role.name} label={`Daftar peran ${role.name}`} onClick={() => selectSpecialty(role.name)} padding={5}>
                <div className="flex items-start gap-4 text-left">
                  <span
                    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      isOrange
                        ? "bg-orange-100 text-brand-orange dark:bg-orange-500/15"
                        : "bg-sky-100 text-brand-blue dark:bg-sky-500/15"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-ink">{role.name}</h3>
                    <p className="mt-1 font-mono text-xs text-ink-secondary">{role.stack}</p>
                    <span className="mt-2 inline-block text-xs font-bold text-brand-blue">
                      Daftar Peran Ini →
                    </span>
                  </div>
                </div>
                </ClickableCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4-STEP REGISTRATION FLOW */}
      <section className="border-t border-line bg-subtle/45 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            watermark="ALUR GABUNG"
            titlePrefix="Alur Daftar Jadi"
            titleHighlight="Worker KodeLokal"
            highlightColor="orange"
            subtitle="Dari isi formulir sampai akun Worker aktif & siap terima tugas — semua simpel dan transparan."
          />

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKER_STEPS.map((s) => (
              <Card key={s.num} padding={6}>
                <span className="font-mono text-2xl font-extrabold text-brand-blue">{s.num}</span>
                <h3 className="mt-3 text-base font-bold text-ink">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{s.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* REGISTRATION FORM */}
      <section id="daftar-worker" className="border-t border-line py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            watermark="DAFTAR"
            titlePrefix="Formulir Pendaftaran"
            titleHighlight="Worker Baru"
            highlightColor="blue"
            subtitle="Isi data diri dan portofoliomu. Kalau disetujui, kamu masuk ke Worker Hub lewat KodeLokal SSO dengan email yang kamu isi di sini."
          />

          <div className="mt-10"><Card padding={6}>
            {submittedCode ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center py-6 text-center"
              >
                <MascotPose pose="yay" size={145} float={false} />
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Pendaftaran Berhasil Dikirim!
                </span>
                <h3 className="mt-3 text-2xl font-extrabold text-ink">
                  Mantap! Data Kamu Udah Masuk ke Tim KodeLokal.
                </h3>
                <p className="mt-2 max-w-md text-sm text-ink-secondary">
                  Simpan kode pendaftaran di bawah ini untuk memantau status review lamaran kamu
                  kapan saja:
                </p>

                <div className="mt-5 flex items-center gap-2 rounded-2xl border border-line bg-elevated px-5 py-3">
                  <span className="font-mono text-lg font-extrabold text-brand-orange">
                    {submittedCode}
                  </span>
                  <Button
                    label={copied ? "Disalin" : "Salin"}
                    size="sm"
                    variant="ghost"
                    icon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    onClick={copyCode}
                  />
                </div>

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button href="#cek-status" as="a" label="Cek Status Sekarang" variant="brand-blue" size="sm" />
                  <Button label="Daftar Lagi" variant="secondary" size="sm" onClick={() => setSubmittedCode(null)} />
                </div>
              </motion.div>
            ) : (
              <form id="worker-apply-form" onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextInput
                    id="wrk-name"
                    label="Nama Lengkap"
                    isRequired
                    autoComplete="name"
                    placeholder="Contoh: Reza Mahendra"
                    value={form.name}
                    onChange={(v) => setForm({ ...form, name: v })}
                  />
                  <TextInput
                    id="wrk-phone"
                    label="No. WhatsApp Aktif"
                    type="tel"
                    isRequired
                    autoComplete="tel"
                    placeholder="0812xxxxxxxx"
                    value={form.phone}
                    onChange={(v) => setForm({ ...form, phone: v })}
                  />
                </div>

                <div>
                  <TextInput
                    id="wrk-email"
                    label="Email (dipakai untuk masuk lewat KodeLokal SSO)"
                    type="email"
                    isRequired
                    autoComplete="email"
                    placeholder="kamu@email.com"
                    value={form.email}
                    onChange={(v) => setForm({ ...form, email: v })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Selector
                    label="Spesialisasi Utama"
                    isRequired
                    options={[...OPEN_SPECIALTIES.map((s) => ({ value: s.name, label: s.name })), { value: "Lainnya", label: "Lainnya" }]}
                    value={form.specialty}
                    onChange={(v) => v && setForm({ ...form, specialty: v })}
                  />
                  <Selector
                    label="Level Pengalaman"
                    options={["Junior (< 1 thn)", "Mid-Level (1–3 thn)", "Senior (3+ thn)"]}
                    value={form.experienceLevel}
                    onChange={(v) => v && setForm({ ...form, experienceLevel: v })}
                  />
                  <TextInput
                    id="wrk-rate"
                    label="Rate Harapan / Jam (Rp)"
                    inputMode="numeric"
                    controlClassName="font-mono"
                    placeholder="75000 (opsional)"
                    value={form.expectedHourlyRate}
                    onChange={(v) => setForm({ ...form, expectedHourlyRate: v })}
                  />
                </div>

                  <TextInput
                    id="wrk-skills"
                    label="Skill / Tech Stack Utama (pisahkan dengan koma)"
                    isRequired
                    controlClassName="font-mono"
                    placeholder="Next.js, TypeScript, Tailwind CSS, PostgreSQL, Figma"
                    value={form.skills}
                    onChange={(v) => setForm({ ...form, skills: v })}
                  />

                <div className="grid gap-4 sm:grid-cols-3">
                  <TextInput
                    id="wrk-github"
                    label="Link GitHub"
                    type="url"
                    placeholder="https://github.com/..."
                    value={form.githubUrl}
                    onChange={(v) => setForm({ ...form, githubUrl: v })}
                  />
                  <TextInput
                    id="wrk-port"
                    label="Link Portofolio / Behance"
                    type="url"
                    placeholder="https://..."
                    value={form.portfolioUrl}
                    onChange={(v) => setForm({ ...form, portfolioUrl: v })}
                  />
                  <TextInput
                    id="wrk-li"
                    label="Link LinkedIn"
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    value={form.linkedinUrl}
                    onChange={(v) => setForm({ ...form, linkedinUrl: v })}
                  />
                </div>

                <TextArea
                  id="wrk-bio"
                  label="Ceritakan Pengalaman & Project Terbaikmu"
                  isRequired
                  rows={4}
                  placeholder="Ceritain santai aja — project apa yang pernah kamu bangun, peranmu di sana, dan jam kerja fleksibel yang cocok buatmu..."
                  value={form.bio}
                  onChange={(v) => setForm({ ...form, bio: v })}
                />

                {error && <Banner status="error" title={error} collapsible={false} />}

                <Button
                  id="wrk-submit-btn"
                  type="submit"
                  label={submitting ? "Mengirim Pendaftaran..." : "Kirim Pendaftaran Worker"}
                  variant="primary"
                  size="lg"
                  width="100%"
                  isLoading={submitting}
                  icon={<Send className="h-4 w-4" />}
                />
              </form>
            )}
          </Card></div>
        </div>
      </section>

      {/* CHECK APPLICATION STATUS */}
      <section id="cek-status" className="border-t border-line bg-subtle/45 py-16 sm:py-20">
        <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
          <p className="text-xs font-bold tracking-widest text-brand-blue uppercase">
            Status Pendaftaran
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Sudah Daftar? Cek Status Lamaran Kamu
          </h2>
          <p className="mt-2 text-sm text-ink-secondary">
            Masukkan Kode Pendaftaran (mis.{" "}
            <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs font-bold text-brand-orange">
              WRK-2026-XXXX
            </code>
            ) atau email yang kamu gunakan saat mendaftar.
          </p>

          <form
            onSubmit={handleLookup}
            className="mt-6 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 text-left shadow-sm sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <TextInput
                label="Kode pendaftaran atau email"
                isLabelHidden
                value={lookupQuery}
                onChange={(v) => setLookupQuery(v)}
                placeholder="Kode WRK-2026-... atau email kamu"
              />
            </div>
            <Button type="submit" label="Cek Status" variant="brand-blue" isLoading={lookupLoading} icon={<Search className="h-4 w-4" />} />
          </form>

          {lookupError && (
            <p className="mt-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {lookupError}
            </p>
          )}

          {lookupResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 rounded-3xl border border-line bg-surface p-6 text-left shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-brand-blue">
                  {lookupResult.applicationCode}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    APPLICATION_STATUS_META[lookupResult.status].badgeClass
                  }`}
                >
                  {APPLICATION_STATUS_META[lookupResult.status].label}
                </span>
              </div>
              <h3 className="mt-2.5 text-lg font-extrabold text-ink">{lookupResult.name}</h3>
              <p className="text-xs font-semibold text-brand-orange">
                {lookupResult.specialty} · {lookupResult.experienceLevel}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                {lookupResult.reviewNote || APPLICATION_STATUS_META[lookupResult.status].desc}
              </p>

              {lookupResult.status === "APPROVED" && (
                <div className="mt-5 border-t border-line pt-4">
                  <p className="text-sm font-bold text-ink">Cara masuk ke Worker Hub</p>
                  <ol className="mt-2 mb-4 list-decimal space-y-1 pl-5 text-sm text-ink-secondary">
                    <li>Klik tombol di bawah untuk membuka KodeLokal SSO.</li>
                    <li>
                      Belum punya akun SSO? Pilih <strong>Daftar sekarang</strong>. Sudah punya? Langsung masuk.
                    </li>
                    <li>Pakai email yang sama persis dengan email pendaftaranmu, termasuk kalau lewat Google atau GitHub.</li>
                    <li>Pastikan email akun SSO kamu sudah diverifikasi.</li>
                  </ol>
                  <Button href="/api/auth/login?next=/admin/workers" as="a" label="Masuk ke Ruang Kerja Worker via SSO" variant="primary" size="sm" icon={<LogIn className="h-4 w-4" />} />
                </div>
              )}
            </motion.div>
          )}
        </div>
      </section>
    </div>
  );
}
