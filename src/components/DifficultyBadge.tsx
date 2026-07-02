import type { Difficulty } from "@/types";

interface Props {
  difficulty: Difficulty;
  score?: number;
  size?: "sm" | "md";
}

const CONFIG = {
  easy: {
    label: "EASY",
    barColor: "bg-[var(--easy)]",
    textColor: "text-[var(--easy)]",
    bgColor: "bg-[var(--easy-soft)]",
  },
  medium: {
    label: "MEDIUM",
    barColor: "bg-[var(--medium)]",
    textColor: "text-[var(--medium)]",
    bgColor: "bg-[var(--medium-soft)]",
  },
  hard: {
    label: "HARD",
    barColor: "bg-[var(--hard)]",
    textColor: "text-[var(--hard)]",
    bgColor: "bg-[var(--hard-soft)]",
  },
};

export default function DifficultyBadge({ difficulty, score, size = "md" }: Props) {
  const c = CONFIG[difficulty];
  const isSmall = size === "sm";

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded
        font-[family-name:var(--font-mono-display)] font-medium tracking-wider
        ${c.bgColor} ${c.textColor}
        ${isSmall ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"}
      `}
    >
      <span
        className={`rounded-full ${c.barColor} ${isSmall ? "w-1.5 h-1.5" : "w-2 h-2"}`}
      />
      {c.label}
      {score !== undefined && !isSmall && (
        <span className="opacity-50 text-[10px]">{score}</span>
      )}
    </span>
  );
}
