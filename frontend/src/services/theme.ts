export interface ThemeColors {
  primary: string;
  secondary: string;
  background: string;
  sidebar: string;
  accent: string;
  card: string;
  button: string;
  text: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  colors: ThemeColors;
}

export interface StoredTheme {
  presetId: string; // preset id or "custom"
  colors: ThemeColors;
}

const THEME_STORAGE_KEY = "zyrion_theme_v1";

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "royal-purple",
    name: "Royal Purple",
    description: "Signature obsidian & glowing violet studio palette",
    colors: {
      primary: "#A855F7",
      secondary: "#6366F1",
      background: "#08060D",
      sidebar: "#050408",
      accent: "#C084FC",
      card: "#15101C",
      button: "#A855F7",
      text: "#FFFFFF",
    },
  },
  {
    id: "cyber-cyan",
    name: "Cyber Cyan",
    description: "Electric aqua & deep oceanic slate",
    colors: {
      primary: "#06B6D4",
      secondary: "#3B82F6",
      background: "#040A10",
      sidebar: "#03070C",
      accent: "#67E8F9",
      card: "#0C1722",
      button: "#0891B2",
      text: "#F0FDFA",
    },
  },
  {
    id: "sunset-orange",
    name: "Sunset Orange",
    description: "Warm solar amber & twilight magenta",
    colors: {
      primary: "#F97316",
      secondary: "#EC4899",
      background: "#0F0706",
      sidebar: "#090403",
      accent: "#FDBA74",
      card: "#1C100D",
      button: "#EA580C",
      text: "#FFF7ED",
    },
  },
  {
    id: "emerald-green",
    name: "Emerald Green",
    description: "Luminous mint & deep forest carbon",
    colors: {
      primary: "#10B981",
      secondary: "#14B8A6",
      background: "#040D09",
      sidebar: "#020805",
      accent: "#6EE7B7",
      card: "#0B1A13",
      button: "#059669",
      text: "#ECFDF5",
    },
  },
  {
    id: "neon-pink",
    name: "Neon Pink",
    description: "Synthwave rose & ultraviolet noir",
    colors: {
      primary: "#EC4899",
      secondary: "#8B5CF6",
      background: "#0E050B",
      sidebar: "#080306",
      accent: "#F472B6",
      card: "#1B0D16",
      button: "#DB2777",
      text: "#FDF2F8",
    },
  },
  {
    id: "luxury-gold",
    name: "Luxury Gold",
    description: "Champagne amber & dark espresso",
    colors: {
      primary: "#F59E0B",
      secondary: "#D97706",
      background: "#0B0905",
      sidebar: "#060503",
      accent: "#FDE68A",
      card: "#17130B",
      button: "#D97706",
      text: "#FFFBEB",
    },
  },
];

export const DEFAULT_THEME: StoredTheme = {
  presetId: "royal-purple",
  colors: { ...THEME_PRESETS[0].colors },
};

function normalizeHex(hex: string): string {
  const cleaned = hex.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(cleaned)) {
    const [, r, g, b] = cleaned;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return "#A855F7";
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const norm = normalizeHex(hex);
  const intVal = parseInt(norm.slice(1), 16);
  return [(intVal >> 16) & 255, (intVal >> 8) & 255, intVal & 255];
}

function rgbTupleToString([r, g, b]: [number, number, number]): string {
  return `${Math.round(r)} ${Math.round(g)} ${Math.round(b)}`;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  weightB: number
): [number, number, number] {
  const wA = 1 - weightB;
  return [
    a[0] * wA + b[0] * weightB,
    a[1] * wA + b[1] * weightB,
    a[2] * wA + b[2] * weightB,
  ];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function applyThemeToDocument(theme: StoredTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const { colors } = theme;

  const bgRgb = hexToRgbTuple(colors.background);
  const sidebarRgb = hexToRgbTuple(colors.sidebar);
  const cardRgb = hexToRgbTuple(colors.card);
  const primaryRgb = hexToRgbTuple(colors.primary);
  const secondaryRgb = hexToRgbTuple(colors.secondary);
  const accentRgb = hexToRgbTuple(colors.accent);
  const buttonRgb = hexToRgbTuple(colors.button);
  const textRgb = hexToRgbTuple(colors.text);

  // Derived panel, border, muted text, and button text tokens for consistent contrast
  const panelRgb = mixRgb(bgRgb, cardRgb, 0.55);
  const isDarkBg = relativeLuminance(colors.background) < 0.35;
  const borderBase = mixRgb(cardRgb, primaryRgb, 0.2);
  const borderRgb = isDarkBg
    ? mixRgb(borderBase, [255, 255, 255], 0.1)
    : mixRgb(borderBase, [0, 0, 0], 0.14);
  const mutedRgb = mixRgb(textRgb, bgRgb, 0.36);

  // Choose dark or white button text for WCAG readability on solid/gradient buttons
  const btnMidLuminance =
    (relativeLuminance(colors.button) + relativeLuminance(colors.secondary)) / 2;
  const buttonTextRgb: [number, number, number] =
    btnMidLuminance > 0.42 ? [15, 23, 42] : [255, 255, 255];

  root.style.setProperty("--zyrion-bg", rgbTupleToString(bgRgb));
  root.style.setProperty("--zyrion-sidebar", rgbTupleToString(sidebarRgb));
  root.style.setProperty("--zyrion-panel", rgbTupleToString(panelRgb));
  root.style.setProperty("--zyrion-card", rgbTupleToString(cardRgb));
  root.style.setProperty("--zyrion-primary", rgbTupleToString(primaryRgb));
  root.style.setProperty("--zyrion-secondary", rgbTupleToString(secondaryRgb));
  root.style.setProperty("--zyrion-accent", rgbTupleToString(accentRgb));
  root.style.setProperty("--zyrion-button", rgbTupleToString(buttonRgb));
  root.style.setProperty("--zyrion-button-text", rgbTupleToString(buttonTextRgb));
  root.style.setProperty("--zyrion-text", rgbTupleToString(textRgb));
  root.style.setProperty("--zyrion-muted", rgbTupleToString(mutedRgb));
  root.style.setProperty("--zyrion-border", rgbTupleToString(borderRgb));
}

export function loadStoredTheme(): StoredTheme {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME;
    const parsed = JSON.parse(raw) as Partial<StoredTheme>;
    if (!parsed?.colors) return DEFAULT_THEME;
    return {
      presetId: parsed.presetId || "custom",
      colors: {
        ...DEFAULT_THEME.colors,
        ...parsed.colors,
      },
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveStoredTheme(theme: StoredTheme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
  } catch (err) {
    console.warn("Failed to save theme to LocalStorage:", err);
  }
}
