"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

import { leafShapes } from "./leaf-shapes";
import { leavesModes, type LeavesMode } from "./leaves-cookie";
import { setLeavesMode, useLeavesMode } from "./use-leaves-mode";

/** What the autumn leaves of the background do, each choice with a sample of the page it leaves. */
export function LeavesPicker({ legend }: { legend: string }) {
  const t = useTranslations("Leaves");
  const mode = useLeavesMode();
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid max-w-xl grid-cols-3 gap-3 sm:gap-4">
        {leavesModes.map((option) => (
          <label key={option} className="group/leaves flex cursor-pointer flex-col gap-1.5">
            <input
              type="radio"
              name={name}
              value={option}
              checked={mode === option}
              onChange={() => setLeavesMode(option)}
              className="sr-only"
            />
            <span className="overflow-hidden rounded-xl border border-input bg-card transition-[border-color,box-shadow] group-hover/leaves:border-primary/60 group-has-checked/leaves:border-primary group-has-checked/leaves:ring-1 group-has-checked/leaves:ring-primary group-has-focus-visible/leaves:ring-3 group-has-focus-visible/leaves:ring-ring/50">
              <LeavesSample mode={option} />
            </span>
            <span className="text-center text-sm text-muted-foreground transition-colors group-hover/leaves:text-foreground group-has-checked/leaves:font-medium group-has-checked/leaves:text-primary">
              {t(option)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Where each leaf hangs in the sample (120 by 80), its size over 32 and its turn. */
const sampleLeaves = [
  { shape: "maple", colour: "red", x: 30, y: 46, scale: 0.72, turn: -24 },
  { shape: "beech", colour: "moss", x: 56, y: 26, scale: 0.5, turn: 38 },
  { shape: "oak", colour: "ochre", x: 80, y: 54, scale: 0.66, turn: 18 },
  { shape: "maple", colour: "wine", x: 100, y: 28, scale: 0.46, turn: -40 },
] as const;

/** Falling, with the wind's trail over each leaf; still, without it; or only the gaps they leave. */
function LeavesSample({ mode }: { mode: LeavesMode }) {
  return (
    <span aria-hidden className="@container relative block">
      <svg viewBox="0 0 120 80" className="block w-full">
        {sampleLeaves.map(({ shape, x, y, scale, turn }, index) =>
          mode === "falling" ? (
            <path
              key={index}
              d={`M${x - 14} ${y - 26}q12 3 6 11t6 7`}
              fill="none"
              strokeWidth="1.2"
              strokeLinecap="round"
              className="stroke-muted-foreground/45"
            />
          ) : (
            mode === "hidden" && (
              <path
                key={index}
                d={leafShapes[shape]}
                transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale}) translate(-16 -16)`}
                fill="none"
                strokeWidth="1.2"
                strokeDasharray="3 2.5"
                vectorEffect="non-scaling-stroke"
                className="stroke-muted-foreground/50"
              />
            )
          ),
        )}
      </svg>
      {/* Out of the drawing, for the graphics card to move them (see `FallingLeaves`). */}
      {mode !== "hidden" &&
        sampleLeaves.map(({ shape, colour, x, y, scale, turn }, index) => (
          <span
            key={index}
            className={mode === "falling" ? "leaf-sample" : "absolute"}
            style={{
              left: `${((x - 16 * scale) / 120) * 100}%`,
              top: `${((y - 16 * scale) / 80) * 100}%`,
              width: `${((32 * scale) / 120) * 100}%`,
              animationDelay: `${index * -0.7}s`,
            }}
          >
            <svg viewBox="0 0 32 32" className="block w-full overflow-visible" style={{ rotate: `${turn}deg` }}>
              <path d={leafShapes[shape]} fill={`var(--leaf-${colour})`} />
            </svg>
          </span>
        ))}
    </span>
  );
}
