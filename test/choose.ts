import { act, fireEvent, screen } from "@testing-library/react";

/** Opens a drop-down (`Select`) and picks the option with this name. */
export async function choose(select: HTMLElement, option: string) {
  await act(async () => select.focus());
  fireEvent.keyDown(select, { key: "ArrowDown" });
  const item = await screen.findByRole("option", { name: option });
  fireEvent.pointerMove(item);
  fireEvent.pointerDown(item);
  fireEvent.click(item);
}
