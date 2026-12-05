import Image from "next/image";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";

export default function NotFound() {
  return (
    <main className="hero-backdrop flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
      <Card padding={8} maxWidth={448}>
        <div className="mx-auto mb-6 flex h-36 w-36 items-center justify-center">
          <Image
            src="/mascot/confused.png"
            alt="Maskot KodeLokal bingung mencari halaman"
            width={140}
            height={156}
            className="h-auto w-32 drop-shadow-md"
          />
        </div>
        <p className="font-mono text-sm font-semibold tracking-wider text-brand-orange">
          ERROR 404
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          Sepertinya tautan yang kamu buka sudah berpindah atau belum tersedia. Yuk kembali ke
          beranda KodeLokal atau lacak progress project kamu.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button href="/" label="Ke Beranda" variant="primary" icon={<ArrowLeft className="h-4 w-4" />} />
          <Button href="/track" label="Lacak Project" variant="secondary" icon={<Search className="h-4 w-4" />} />
        </div>
      </Card>
    </main>
  );
}
