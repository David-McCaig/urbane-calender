const MECHANIC_COLORS = [
  { background: "#92d7d9", foreground: "#1b214f" },
  { background: "#d8c8f2", foreground: "#1b214f" },
  { background: "#f8ddca", foreground: "#1b214f" },
  { background: "#efd9e7", foreground: "#1b214f" },
] as const;

export function getMechanicColor(mechanicId: string) {
  const hash = [...mechanicId].reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) >>> 0,
    0,
  );

  return MECHANIC_COLORS[hash % MECHANIC_COLORS.length];
}
