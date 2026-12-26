import { useId, type CSSProperties, type ReactNode } from "react";

import { candle, cat, forest, garden, moth, owl, rose } from "./binding/life";
import { city, door, lighthouse, pyramids, tower } from "./binding/places";
import { balloon, planet, road, ship, train, whale } from "./binding/voyages";

/** What a binding can be printed with. */
const scenes: ReactNode[] = [
  road, ship, forest, tower, moth, door, garden, candle, whale,
  balloon, train, planet, lighthouse, city, pyramids, owl, cat, rose,
];
export const sceneCount = scenes.length;

/** The picture on a binding, printed on its cloth in the inks its cover sets. */
export function BindingScene({ scene }: { scene: number }) {
  const foil = useId();
  return (
    <svg
      viewBox="0 0 200 300"
      style={{ "--foil": `url(#${foil})` } as CSSProperties}
      className="absolute inset-0 hidden size-full @[6rem]:block"
    >
      <defs>
        <linearGradient id={foil} gradientUnits="userSpaceOnUse" x1="20" y1="120" x2="180" y2="280">
          <stop offset="0" stopColor="var(--foil-light)" />
          <stop offset="0.4" stopColor="var(--foil-deep)" />
          <stop offset="0.6" stopColor="var(--foil-light)" />
          <stop offset="1" stopColor="var(--foil-deep)" />
        </linearGradient>
      </defs>
      {scenes[scene]}
    </svg>
  );
}
