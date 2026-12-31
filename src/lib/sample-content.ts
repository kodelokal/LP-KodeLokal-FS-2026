/**
 * Konten contoh bawaan seed awal yang mungkin masih tersimpan di database.
 * Halaman publik menyembunyikannya; panel admin tetap menampilkannya supaya
 * bisa diganti atau dihapus. Pencocokan memakai isi asli contoh, jadi data
 * langsung tampil lagi begitu diganti dengan data sungguhan.
 */

const SAMPLE_WHATSAPP_NUMBER = "6281234567890";

/** slug -> nama klien contoh */
const SAMPLE_PORTFOLIOS: Record<string, string> = {
  "kriya-marketplace-umkm": "Kriya Nusantara Collective",
  "shopflow-pos-inventaris": "PT Ritel Maju Bersama",
  "nexaflow-corporate-logistics": "NexaFlow Global Logistics",
  "learnhub-edutech-lms": "Akademi Digital Indonesia",
};

/** kode tracking -> email klien contoh */
const SAMPLE_PROJECTS: Record<string, string> = {
  "KL-2026-001": "andi@kopinusantara.id",
  "KL-2026-002": "nadia@kliniksehat.co.id",
};

const SAMPLE_TESTIMONIAL_QUOTES = new Set([
  "Komunikasi tim KodeLokal super jelas. Fitur lacak progress project bikin kami selalu tenang karena tahu persis apa yang sedang dikerjakan tiap minggu.",
  "Sistem inventaris yang dibuat benar-benar memangkas waktu rekap stok harian kami. Tampilannya bersih, cepat, dan karyawan toko langsung paham cara pakainya.",
  "Desainnya terasa premium dan tidak kaku. Setelah migrasi ke website baru buatan KodeLokal, rasio pendaftar kelas dari mobile naik signifikan.",
]);

export function isSamplePortfolio(item: { slug: string; clientName: string }): boolean {
  return SAMPLE_PORTFOLIOS[item.slug] === item.clientName.trim();
}

export function isSampleTestimonial(item: { quote: string }): boolean {
  return SAMPLE_TESTIMONIAL_QUOTES.has(item.quote.trim());
}

export function isSampleProject(item: {
  trackingCode: string;
  clientEmail: string | null;
}): boolean {
  const sampleEmail = SAMPLE_PROJECTS[item.trackingCode];
  return sampleEmail !== undefined && sampleEmail === item.clientEmail?.trim();
}

/** Digit nomor WhatsApp, atau null kalau kosong / masih nomor contoh. */
export function getWhatsappDigits(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits && digits !== SAMPLE_WHATSAPP_NUMBER ? digits : null;
}

/** Link live contoh mengarah balik ke bagian portofolio website ini sendiri. */
export function isSelfPortfolioLink(url: string): boolean {
  return /^https?:\/\/(www\.)?kodelokal\.store\/?#portofolio$/i.test(url.trim());
}
