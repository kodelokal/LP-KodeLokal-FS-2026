"use client";

import * as React from "react";
import { Send, Mail, MessageCircle, CheckCircle2 } from "lucide-react";
import { Theme } from "@astryxdesign/core/theme";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Banner } from "@astryxdesign/core/Banner";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { themes, defaultThemeSlug } from "@/astryx-themes";
import type { SiteSettings, Service } from "@/db/schema";
import { getWhatsappDigits } from "@/lib/sample-content";
import { FadeIn } from "@/components/ui/MotionPrimitives";
import { MascotPose } from "@/components/ui/MascotPose";

export function ContactSection({
  settings,
  services,
}: {
  settings: SiteSettings;
  services: Service[];
}) {
  const serviceChoices = React.useMemo(() => {
    const names = services.map((s) => s.title);
    return names.length > 0
      ? names
      : ["Landing Page", "Aplikasi Web Custom", "E-Commerce", "Sistem & CMS"];
  }, [services]);

  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    serviceInterest: serviceChoices[0],
    budgetRange: "Diskusi bareng mimin",
    message: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Astryx inputs set aria-required, not native `required`: block empty sends here.
    const missing = !form.name.trim()
      ? "Nama kamu wajib diisi ya."
      : !form.email.trim()
        ? "Email kamu wajib diisi ya."
        : !form.message.trim()
          ? "Ceritain dulu kebutuhan project kamu ya."
          : null;
    if (missing) {
      setError(missing);
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal kirim pesan, cek lagi isiannya ya!");
      } else {
        setSubmitted(true);
        setForm({
          name: "",
          email: "",
          phone: "",
          company: "",
          serviceInterest: serviceChoices[0],
          budgetRange: "Diskusi bareng mimin",
          message: "",
        });
      }
    } catch {
      setError("Lagi ada gangguan jaringan, coba sebentar lagi ya.");
    } finally {
      setSubmitting(false);
    }
  }

  const waDigits = getWhatsappDigits(settings.whatsappNumber);
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    "Halo mimin KodeLokal! Aku mau tanya-tanya soal bikin website / aplikasi nih."
  )}`;

  return (
    <section
      id="kontak"
      className="relative overflow-hidden bg-[#0b1929] py-20 text-white sm:py-24 dark:border-t dark:border-line dark:bg-[#050d17]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left High-Contrast Editorial Column (matching bilcode.id dark CTA section) */}
          <FadeIn className="flex flex-col justify-between lg:col-span-5">
            <div>
              <h2 className="text-4xl leading-[1.1] font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
                Siap mulai project bareng mimin?{" "}
                <span className="text-brand-orange">Yuk diskusi.</span>
              </h2>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
                Nggak harus udah mateng banget konsepnya. Spill aja dulu ide atau kendala bisnismu,
                nanti mimin bantu kasih rekomendasi teknis &amp; estimasinya gratis.
              </p>

              <div className="mt-8 hidden sm:block">
                <MascotPose pose="idea" size={125} />
              </div>
            </div>

            <div className="mt-10 space-y-2 border-t border-white/10 pt-6 text-sm">
              <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Atau Langsung Hubungi Mimin
              </p>
              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="inline-flex items-center gap-2 font-semibold text-sky-300 hover:text-white"
                >
                  <Mail className="h-4 w-4" />
                  {settings.contactEmail}
                </a>
                {waDigits && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-semibold text-orange-300 hover:text-white"
                >
                  <MessageCircle className="h-4 w-4" />
                  +{waDigits}
                </a>
                )}
              </div>
            </div>
          </FadeIn>

          {/* Right Dark Form with Pill Service Selector */}
          <FadeIn delay={0.08} className="lg:col-span-7">
            <Theme theme={themes[defaultThemeSlug]} mode="dark">
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
              {submitted ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <MascotPose pose="yay" size={135} float={false} />
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Pesan Udah Masuk!
                  </div>
                  <h3 className="mt-3 text-2xl font-extrabold text-white">
                    Mantap! Mimin Segera Kabarin Kamu.
                  </h3>
                  <p className="mt-2 max-w-md text-sm text-slate-300">
                    Detail projectmu udah tercatat di dashboard KodeLokal. Mimin bakal balas lewat
                    email atau WhatsApp maksimal 1×24 jam ya!
                  </p>
                  <span className="mt-6">
                    <Button label="Kirim Pesan Lainnya" variant="secondary" onClick={() => setSubmitted(false)} />
                  </span>
                </div>
              ) : (
                <form id="contact-inquiry-form" onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextInput
                      id="inq-name"
                      label="Nama Kamu"
                      isRequired
                      placeholder="Masukkan nama kamu"
                      autoComplete="name"
                      value={form.name}
                      onChange={(v) => setForm({ ...form, name: v })}
                    />
                    <TextInput
                      id="inq-email"
                      label="Email Kamu"
                      type="email"
                      isRequired
                      placeholder="nama@email.com"
                      autoComplete="email"
                      value={form.email}
                      onChange={(v) => setForm({ ...form, email: v })}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextInput
                      id="inq-phone"
                      label="No. WhatsApp"
                      type="tel"
                      inputMode="tel"
                      placeholder="0812xxxxxxxx"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(v) => setForm({ ...form, phone: v })}
                    />
                    <TextInput
                      id="inq-company"
                      label="Brand / Usaha"
                      isOptional
                      placeholder="Nama brand / bisnis"
                      value={form.company}
                      onChange={(v) => setForm({ ...form, company: v })}
                    />
                  </div>

                  <ToggleButtonGroup
                    label="Layanan yang Lagi Dicari"
                    type="single"
                    value={form.serviceInterest}
                    onChange={(v) => {
                      if (typeof v === "string") setForm({ ...form, serviceInterest: v });
                    }}
                  >
                    <div className="flex flex-wrap gap-2">
                      {serviceChoices.map((choice) => (
                        <ToggleButton key={choice} value={choice} label={choice} size="sm" />
                      ))}
                    </div>
                  </ToggleButtonGroup>

                  <TextArea
                    id="inq-message"
                    label="Spill Kebutuhan Project Kamu"
                    isRequired
                    rows={4}
                    placeholder="Ceritain santai aja — mau bikin website atau aplikasi apa, fitur utama yang diinginkan, dan target waktu..."
                    value={form.message}
                    onChange={(v) => setForm({ ...form, message: v })}
                  />

                  {error && <Banner status="error" title={error} collapsible={false} />}

                  <Button
                    id="inq-submit-btn"
                    type="submit"
                    label={submitting ? "Lagi Dikirim ke Mimin..." : "Kirim ke Mimin"}
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={submitting}
                    icon={<Send className="h-4 w-4" />}
                  />
                </form>
              )}
            </div>
            </Theme>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
