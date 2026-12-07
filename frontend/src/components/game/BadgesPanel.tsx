import { Award, Crown, Flame, Lock, Medal, Sparkles, Zap } from "lucide-react";
import { BADGES } from "../../game/badges";

interface BadgesPanelProps {
  unlockedBadgeIds: readonly string[];
}

function BadgeIcon({ icon, unlocked }: { icon: string; unlocked: boolean }) {
  const cls = `h-4 w-4 ${unlocked ? "text-[#d29922]" : "text-[#8b949e]"}`;
  switch (icon) {
    case "Sparkles":
      return <Sparkles className={cls} />;
    case "Award":
      return <Award className={cls} />;
    case "Medal":
      return <Medal className={cls} />;
    case "Crown":
      return <Crown className={cls} />;
    case "Flame":
      return <Flame className={cls} />;
    default:
      return <Zap className={cls} />;
  }
}

export function BadgesPanel({ unlockedBadgeIds }: BadgesPanelProps) {
  const unlockedSet = new Set(unlockedBadgeIds);

  return (
    <section
      aria-label="Achievement Badges"
      className="rounded-lg border border-[#30363d] bg-[#161b22] p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#f0f6fc]">Achievement Badges</h2>
        <span className="text-xs text-[#8b949e]">
          {unlockedBadgeIds.length} / {BADGES.length} unlocked
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {BADGES.map((badge) => {
          const unlocked = unlockedSet.has(badge.id);
          return (
            <div
              key={badge.id}
              className={`flex items-start gap-3 rounded-md border p-3 ${
                unlocked
                  ? "border-[#d29922]/50 bg-[#d29922]/10"
                  : "border-[#30363d] bg-[#0d1117] opacity-65"
              }`}
            >
              <div className="mt-0.5">
                {unlocked ? (
                  <BadgeIcon icon={badge.icon} unlocked />
                ) : (
                  <Lock className="h-4 w-4 text-[#8b949e]" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-[#f0f6fc]">{badge.name}</p>
                <p className="mt-0.5 text-[11px] text-[#8b949e]">{badge.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
