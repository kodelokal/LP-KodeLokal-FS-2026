import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, AlertTriangle, LogIn, LogOut, ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeNextPath } from "@/lib/sso";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, { title: string; description: string }> = {
  forbidden: {
    title: "Akses Portal Tim Ditolak",
    description:
      "Akun KodeLokal SSO Anda berhasil masuk, namun role aplikasi Anda saat ini belum memiliki izin akses ke Dashboard Admin / Portal Tim.",
  },
  inactive: {
    title: "Akun Dinonaktifkan",
    description:
      "Akun Anda saat ini berstatus nonaktif di aplikasi KodeLokal. Hubungi Admin / CTO untuk mengaktifkan kembali.",
  },
  invalid_state: {
    title: "Sesi Autentikasi Tidak Valid",
    description:
      "Validasi keamanan OAuth (state/PKCE) gagal atau sudah kedaluwarsa. Silakan ulangi proses masuk melalui KodeLokal SSO.",
  },
  access_denied: {
    title: "Login Dibatalkan",
    description:
      "Anda membatalkan proses otorisasi di KodeLokal Auth. Klik tombol di bawah jika ingin mencoba masuk kembali.",
  },
  sso_failed: {
    title: "Gagal Terhubung ke KodeLokal SSO",
    description:
      "Terjadi kendala saat menukar token atau mengambil profil dari server KodeLokal Auth. Silakan coba lagi.",
  },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; message?: string }>;
}) {
  const params = await searchParams;
  const safeNext = sanitizeNextPath(params.next);
  const errorCode = params.error;

  // No duplicate login form — redirect straight to KodeLokal SSO unless showing an auth error/status
  if (!errorCode) {
    const ssoStart = safeNext
      ? `/api/auth/login?next=${encodeURIComponent(safeNext)}`
      : "/api/auth/login";
    redirect(ssoStart);
  }

  const currentUser = await getCurrentUser();
  const errorInfo = ERROR_MESSAGES[errorCode] ?? {
    title: "Autentikasi SSO Bermasalah",
    description:
      params.message ||
      "Proses masuk melalui KodeLokal SSO belum berhasil. Silakan coba kembali.",
  };

  const retryHref = safeNext
    ? `/api/auth/login?next=${encodeURIComponent(safeNext)}`
    : "/api/auth/login";

  return (
    <div className="hero-backdrop flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-brand-blue"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Link>
        <ThemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="surface-card w-full max-w-lg rounded-3xl p-8 text-center sm:p-10">
          <div className="flex justify-center">
            <BrandLogo className="h-10 w-auto" priority />
          </div>

          <div className="mx-auto mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
            {errorCode === "forbidden" ? (
              <ShieldAlert className="h-7 w-7" />
            ) : (
              <AlertTriangle className="h-7 w-7" />
            )}
          </div>

          <h1 className="mt-5 text-xl font-extrabold tracking-tight text-ink">
            {errorInfo.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            {errorInfo.description}
          </p>

          {currentUser && (
            <div className="mt-5 rounded-2xl border border-line bg-elevated px-4 py-3 text-left text-xs">
              <p className="font-bold text-ink">{currentUser.name}</p>
              <p className="text-ink-muted">{currentUser.email}</p>
              <p className="mt-1 font-mono text-[11px] text-brand-blue">
                app_role: {currentUser.appRole ?? "member"}
              </p>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {currentUser ? (
              <a
                href="/api/auth/logout"
                className="btn-secondary inline-flex items-center justify-center gap-2 text-sm"
              >
                <LogOut className="h-4 w-4" />
                Keluar Akun
              </a>
            ) : (
              <a
                href={retryHref}
                className="btn-primary inline-flex items-center justify-center gap-2 text-sm"
              >
                <LogIn className="h-4 w-4" />
                Masuk dengan KodeLokal SSO
              </a>
            )}
            <Link href="/" className="btn-secondary inline-flex items-center justify-center text-sm">
              Ke Beranda
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
