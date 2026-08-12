export function isVisibleDropTarget(
  id: string | number,
  target:
    | { x: number; y: number }
    | Pick<DOMRect, "left" | "right" | "top" | "bottom">
    | null,
  grid: Pick<DOMRect, "left" | "right" | "top" | "bottom"> | undefined,
) {
  const isVisible =
    target &&
    grid &&
    ("right" in target
      ? target.left < grid.right &&
        target.right > grid.left &&
        target.top < grid.bottom &&
        target.bottom > grid.top
      : target.x >= grid.left &&
        target.x <= grid.right &&
        target.y >= grid.top &&
        target.y <= grid.bottom);

  return (
    !id.toString().startsWith("slot-") ||
    Boolean(isVisible)
  );
}
