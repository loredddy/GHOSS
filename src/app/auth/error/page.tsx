import Link from "next/link";

export default function AuthError() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <h1 className="text-[13px] font-[family-name:var(--font-mono-display)] font-bold tracking-[0.2em] uppercase text-[var(--ink)] mb-2">
        Sign-in failed
      </h1>
      <p className="text-[12px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] mb-6">
        The GitHub OAuth callback didn&apos;t complete. This sometimes happens if
        the session expired mid-flow.
      </p>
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
