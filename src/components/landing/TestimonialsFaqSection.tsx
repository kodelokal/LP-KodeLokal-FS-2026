"use client";

import { Star } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import type { Testimonial, Faq } from "@/db/schema";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StaggerGrid, StaggerCard } from "@/components/ui/MotionPrimitives";

export function TestimonialsFaqSection({
  testimonials,
  faqs,
}: {
  testimonials: Testimonial[];
  faqs: Faq[];
}) {
  return (
    <div className="border-t border-line">
      {/* TESTIMONI */}
      {testimonials.length > 0 && (
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              watermark="TESTIMONI"
              titlePrefix="Apa Kata"
              titleHighlight="Mereka?"
              highlightColor="orange"
              subtitle="Review jujur dari klien & founder yang udah mempercayakan website dan sistem bisnisnya bareng mimin KodeLokal."
            />

            <StaggerGrid className="mt-12 grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <StaggerCard key={t.id}>
                  <Card padding={6} height="100%">
                  <blockquote className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex gap-1">
                          {Array.from({ length: Math.min(5, Math.max(1, t.rating)) }).map((_, i) => (
                            <Star
                              key={i}
                              className="h-4 w-4 fill-brand-amber text-brand-amber"
                            />
                          ))}
                        </div>
                        <Badge variant="blue" label="Verified Client" />
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-ink">“{t.quote}”</p>
                    </div>
                    <footer className="mt-6 flex items-center gap-3 border-t border-line pt-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-blue/15 text-xs font-extrabold text-brand-blue">
                        {t.clientName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-ink">{t.clientName}</p>
                        <p className="text-xs text-ink-secondary">
                          {t.clientRole}, {t.companyName}
                        </p>
                      </div>
                    </footer>
                  </blockquote>
                  </Card>
                </StaggerCard>
              ))}
            </StaggerGrid>
          </div>
        </section>
      )}

      {/* FAQ (Centered stacked cards like bilcode.id) */}
      {faqs.length > 0 && (
        <section id="faq" className="border-t border-line py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              watermark="FAQ"
              titlePrefix="Pertanyaan yang Sering"
              titleHighlight="Ditanyain ke Mimin"
              highlightColor="blue"
              subtitle="Masih bingung soal estimasi waktu, budget, atau cara pantau project? Cek jawaban cepatnya di bawah ya."
            />

            <div className="mt-10">
              <CollapsibleGroup type="single" defaultValue={faqs[0]?.id} hasDividers>
                {faqs.map((faq) => (
                  <Collapsible
                    key={faq.id}
                    value={faq.id}
                    trigger={<span className="text-sm font-bold text-ink sm:text-base">{faq.question}</span>}
                  >
                    <p className="text-sm leading-relaxed text-ink-secondary">{faq.answer}</p>
                  </Collapsible>
                ))}
              </CollapsibleGroup>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
