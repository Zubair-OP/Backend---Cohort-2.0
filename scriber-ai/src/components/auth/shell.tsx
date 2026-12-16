import Image from "next/image";

import { AtsScoreCard } from "@/components/home/fragments";
import { Logo } from "@/components/site/logo";
import { TEMPLATES } from "@/lib/site";

export function AuthShell({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[100svh] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main id="main" className="flex flex-col px-5 py-6 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="t-h2 enter">{title}</h1>
          <p className="mt-3 text-muted enter" style={{ ["--d" as string]: "80ms" }}>
            {lead}
          </p>
          <div className="mt-8 enter" style={{ ["--d" as string]: "160ms" }}>
            {children}
          </div>
        </div>
      </main>

      <aside aria-hidden="true" className="glow relative hidden overflow-hidden border-l border-line bg-surface lg:block">
        <div className="absolute left-[14%] top-[12%] w-[46%] overflow-hidden rounded-lg bg-paper shadow-2xl shadow-black/40 enter-settle" style={{ ["--d" as string]: "120ms" }}>
          <Image src={TEMPLATES[0].image} alt="" width={480} height={672} priority className="aspect-[1/1.4] h-auto w-full object-cover object-top" />
        </div>
        <div className="absolute right-[10%] top-[24%] w-[40%] overflow-hidden rounded-lg bg-paper shadow-2xl shadow-black/40 enter-settle" style={{ ["--d" as string]: "240ms" }}>
          <Image src={TEMPLATES[3].image} alt="" width={480} height={672} className="aspect-[1/1.4] h-auto w-full object-cover object-top" />
        </div>
        <AtsScoreCard className="absolute bottom-[10%] left-[22%] w-[min(320px,44%)] enter-settle" />
      </aside>
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mb-5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}

export function apiMessage(err: unknown, fallback: string) {
  const res = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
  if (res?.status === 429) return "Too many attempts. Please wait a minute and try again.";
  return res?.data?.message && res.data.message !== "Something went wrong" ? res.data.message : fallback;
}

/** only same-site paths are allowed as a redirect target */
export function safeNext(value: string | null, fallback = "/builder") {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
