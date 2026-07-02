// Static example card shown in the hero to demo the product before
// the user has typed anything. Deliberately styled identically to
// the real IssueCard so the product explains itself.
import DifficultyBadge from "./DifficultyBadge";
import { ExternalLink, Clock, MessageCircle, ShieldCheck, Star } from "lucide-react";

export default function HeroIssue() {
  return (
    <div className="flex mt-6 mb-2 opacity-95">
      <div className="w-1 shrink-0 rounded-l bg-[var(--easy)]" />
      <div className="flex-1 bg-[var(--paper-raised)] border border-l-0 border-[var(--line)] rounded-r px-4 py-3 shadow-sm">
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <span className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] bg-[var(--paper)] border border-[var(--line)] rounded px-1.5 py-0.5">
            pallets/flask
          </span>
          <DifficultyBadge difficulty="easy" score={8} />
        </div>

        <h3 className="text-[15px] font-medium text-[var(--ink)] leading-snug mb-2">
          Fix typo in `url_for` docstring — "recieved" → "received"
        </h3>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] mb-2">
          <span className="inline-flex items-center gap-1"><Clock size={10} /> 3d old</span>
          <span className="inline-flex items-center gap-1"><MessageCircle size={10} /> 0 comments</span>
          <span className="inline-flex items-center gap-1"><Star size={10} /> 68k stars</span>
          <span className="inline-flex items-center gap-1 text-[var(--easy)]">
            <ShieldCheck size={10} /> maintainer scoped
          </span>
        </div>

        {/* Score breakdown — always open in the hero to show the product's value */}
        <div className="mt-3 pt-3 border-t border-[var(--line)]">
          <p className="text-[10px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] uppercase tracking-widest mb-2">
            Score breakdown
          </p>
          <div className="space-y-1.5">
            {[
              { pts: "baseline", signal: "baseline", reason: "Starting point (neutral)" },
              { pts: "-4", signal: "Age", reason: "Recently opened — likely still fresh and relevant", color: "text-[var(--easy)]" },
              { pts: "-3", signal: "Discussion", reason: "No discussion yet — likely simple enough to need none", color: "text-[var(--easy)]" },
              { pts: "-20", signal: "Maintainer scoped", reason: "A maintainer has already described the fix in the thread", color: "text-[var(--easy)]" },
              { pts: "+5", signal: "Repo size", reason: "Large, high-traffic repo — expect more context and review rigor", color: "text-[var(--hard)]" },
            ].map((row, i) => (
              <div key={i} className="flex items-start gap-2 text-[11px]">
                <span className={`w-14 shrink-0 text-right font-[family-name:var(--font-mono-display)] ${row.color ?? "text-[var(--ink-soft)]"}`}>
                  {row.pts}
                </span>
                <span className="font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] w-28 shrink-0">{row.signal}</span>
                <span className="text-[var(--ink-soft)] leading-tight">{row.reason}</span>
              </div>
            ))}
            <div className="flex justify-between items-center pt-1 border-t border-[var(--line)] mt-1">
              <span className="text-[10px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] uppercase tracking-widest">Final score</span>
              <span className="text-[11px] font-[family-name:var(--font-mono-display)] font-medium text-[var(--ink)]">8 / 100 → EASY</span>
            </div>
          </div>
        </div>

        <div className="mt-2 pt-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] opacity-60">
            <ExternalLink size={11} />
            View on GitHub
          </span>
        </div>
      </div>
    </div>
  );
}
