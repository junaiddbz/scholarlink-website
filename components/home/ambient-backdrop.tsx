import type { ReactNode } from "react";

interface HomeAmbientShellProps {
  children: ReactNode;
}

/**
 * High-FPS living center-stage atmospheric canvas wrapping the post-Hero homepage sections.
 * - Uses pure multi-stop feathered radial gradients (zero heavy CSS filter:blur passes and
 *   zero per-frame JS scroll listeners) so the center backdrop breathes smoothly at 60–120 FPS.
 * - Light Mode: crisp airy daylight (#edf2f8) with soft centered ice-sapphire & whisper champagne.
 * - Dark Mode: warm obsidian (#0b0a08) with velvety, low-glare champagne-gold currents.
 */
export function HomeAmbientShell({ children }: HomeAmbientShellProps) {
  return (
    <div className="relative overflow-x-clip bg-[#edf2f8] dark:bg-[#0b0a08]">
      {/* Sticky full-viewport living center stage (pure compositor transform/opacity) */}
      <div
        aria-hidden="true"
        className="pointer-events-none sticky top-0 z-0 -mb-[100svh] h-[100svh] w-full overflow-hidden"
      >
        {/* Layer 1 — Central Velvety Living Core (Anchored Dead-Center) */}
        <div className="absolute left-1/2 top-1/2 h-[38rem] w-[54rem] -translate-x-1/2 -translate-y-1/2 sm:h-[48rem] sm:w-[76rem] lg:h-[58rem] lg:w-[96rem]">
          <div className="living-center-breathe h-full w-full rounded-full bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.11)_0%,rgba(147,197,253,0.06)_28%,rgba(191,219,254,0.025)_50%,transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,224,148,0.06)_0%,rgba(238,184,72,0.032)_28%,rgba(214,152,44,0.012)_52%,transparent_72%)]" />
        </div>

        {/* Layer 2 — Weaving Diagonal Silk Current (Cross-Flowing Across Center) */}
        <div className="absolute left-1/2 top-1/2 h-[28rem] w-[58rem] -translate-x-1/2 -translate-y-1/2 -rotate-6 sm:h-[36rem] sm:w-[86rem] lg:h-[42rem] lg:w-[108rem]">
          <div className="living-wave-a h-full w-full rounded-full bg-[radial-gradient(ellipse_at_center,rgba(234,170,0,0.075)_0%,rgba(56,189,248,0.045)_30%,rgba(99,102,241,0.02)_52%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(252,216,120,0.045)_0%,rgba(232,170,58,0.022)_32%,rgba(204,142,42,0.008)_54%,transparent_72%)]" />
        </div>
      </div>

      {/* Foreground Content Layer */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
