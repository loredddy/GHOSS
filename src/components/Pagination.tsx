"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  total: number;
  page: number;
  pageSize: number;
}

export default function Pagination({ total, page, pageSize }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const totalPages = Math.ceil(total / pageSize);

  if (totalPages <= 1) return null;

  function goTo(p: number) {
    const next = new URLSearchParams(params.toString());
    next.set("page", String(p));
    startTransition(() => router.push(`/?${next.toString()}`));
  }

  const rangeStart = (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between pt-4 border-t border-[var(--line)]">
      <span className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)]">
        {rangeStart}–{rangeEnd} of {total}
      </span>
      <div className="flex items-center gap-1">
        <NavButton
          onClick={() => goTo(page - 1)}
          disabled={page <= 1 || isPending}
          icon={<ChevronLeft size={12} />}
          label="Previous"
        />
        <span className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] px-2">
          {page} / {totalPages}
        </span>
        <NavButton
          onClick={() => goTo(page + 1)}
          disabled={page >= totalPages || isPending}
          icon={<ChevronRight size={12} />}
          label="Next"
        />
      </div>
    </div>
  );
}

function NavButton({
  onClick,
  disabled,
  icon,
  label,
}: {
  onClick: () => void;
  disabled: boolean;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`p-1.5 rounded border border-[var(--line)] font-[family-name:var(--font-mono-display)] text-[11px] transition-colors
        ${
          disabled
            ? "text-[var(--ink-soft)] opacity-40 cursor-not-allowed"
            : "text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--paper-raised)]"
        }
      `}
    >
      {icon}
    </button>
  );
}
