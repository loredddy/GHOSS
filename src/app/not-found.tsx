import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <p className="text-[10px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] uppercase tracking-widest mb-2">
        404
      </p>
      <h1 className="text-[13px] font-[family-name:var(--font-mono-display)] font-bold tracking-[0.2em] uppercase text-[var(--ink)] mb-2">
        Page not found
      </h1>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[11px] font-[family-name:var(--font-mono-display)] font-medium
          bg-[var(--ink)] text-[var(--paper)] px-3 py-1.5 rounded hover:opacity-90 transition-opacity"
      >
        Back to home
      </Link>
    </div>
  );
}
