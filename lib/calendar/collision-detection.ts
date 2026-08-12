export function isVisibleDropTarget(
  id: string | number,
  pointer: { x: number; y: number } | null,
  grid: Pick<DOMRect, "left" | "right" | "top" | "bottom"> | undefined,
) {
  return (
    !id.toString().startsWith("slot-") ||
    Boolean(
      pointer &&
        grid &&
        pointer.x >= grid.left &&
        pointer.x <= grid.right &&
        pointer.y >= grid.top &&
        pointer.y <= grid.bottom,
    )
  );
}
