import { useEffect, useRef } from "react";

function isTextField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

// Space or Enter, the keys used to advance through the game.
export function isAdvanceKey(event: KeyboardEvent): boolean {
  return event.key === " " || event.key === "Enter";
}

// Listens for key presses anywhere on the page, except while typing in a text
// field (such as a wager box). Held-down keys only count once.
export function useKeyDown(handler: (event: KeyboardEvent) => void) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    function listener(event: KeyboardEvent) {
      if (event.repeat || isTextField(event.target)) return;
      handlerRef.current(event);
    }
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
}
