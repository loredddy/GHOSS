"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { GitBranch, LogOut } from "lucide-react";
import type { Profile } from "@/types";

interface Props {
  profile: Profile | null;
}

export default function AuthButton({ profile }: Props) {
  const supabase = createClient();
  const router = useRouter();

  async function handleLogin() {
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.refresh();
  }

  if (profile) {
    return (
      <div className="flex items-center gap-2">
        {profile.avatar_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.avatar_url}
            alt={profile.display_name ?? "avatar"}
            className="w-6 h-6 rounded-full border border-[var(--line)]"
          />
        )}
        <span className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] hidden sm:inline">
          {profile.github_username ?? profile.display_name}
        </span>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors px-2 py-1 rounded hover:bg-[var(--paper)]"
        >
          <LogOut size={11} />
          Sign out
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleLogin}
      className="inline-flex items-center gap-1.5 text-[11px] font-[family-name:var(--font-mono-display)] font-medium
        bg-[var(--ink)] text-[var(--paper)] px-3 py-1.5 rounded
        hover:opacity-90 transition-opacity"
    >
      <GitBranch size={12} />
      Sign in with GitHub
    </button>
  );
}
