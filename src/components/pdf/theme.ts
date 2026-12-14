import { PdfTemplate } from "@/types/quiz";

export interface PdfTheme {
  /** Primary accent used for titles, section headers, question numbers. */
  accent: string;
  /** Soft tint of the accent, used for card backgrounds / badges. */
  accentSoft: string;
  ink: string;
  muted: string;
  line: string;
  /** Whether category/difficulty badges use color, or stay grayscale (print/exam-safe). */
  useColorBadges: boolean;
  /** Visual treatment for each question's container. */
  cardStyle: "boxed" | "flat" | "double-border";
  cornerRadius: number;
}

/**
 * Eight named templates, shared by both the PDF and Word exporters (this
 * file is imported directly from src/components/docx/ too — see that
 * module's notes on why theme definitions live in one place rather than
 * being duplicated per format):
 * - Minimal: black/white only, works perfectly on grayscale printers.
 * - Modern Academic: understated navy/indigo, the general-purpose default.
 * - Colorful Worksheet: playful multi-color badges, still legible.
 * - School Examination: stark black-on-white, boxed, exam-paper feel.
 * - Premium Workbook: richer accent + double-border cards for a polished, bound-workbook feel.
 * - Classic School: traditional deep-green/maroon academic look.
 * - Kids Theme: bright, playful, rounder cards for younger learners.
 * - STEM & Olympiad: sleek technical teal, built for competition-style worksheets.
 */
export const PDF_THEMES: Record<PdfTemplate, PdfTheme> = {
  Minimal: {
    accent: "#14141f",
    accentSoft: "#f2f2f5",
    ink: "#14141f",
    muted: "#6b6b7c",
    line: "#dcdce4",
    useColorBadges: false,
    cardStyle: "flat",
    cornerRadius: 0,
  },
  "Modern Academic": {
    accent: "#333f99",
    accentSoft: "#eceefc",
    ink: "#14141f",
    muted: "#5a5a6e",
    line: "#c9cce6",
    useColorBadges: false,
    cardStyle: "boxed",
    cornerRadius: 6,
  },
  "Colorful Worksheet": {
    accent: "#4c5fd5",
    accentSoft: "#eaecfb",
    ink: "#14141f",
    muted: "#5a5a6e",
    line: "#d8dcf5",
    useColorBadges: true,
    cardStyle: "boxed",
    cornerRadius: 10,
  },
  "School Examination": {
    accent: "#000000",
    accentSoft: "#f4f4f4",
    ink: "#000000",
    muted: "#333333",
    line: "#000000",
    useColorBadges: false,
    cardStyle: "flat",
    cornerRadius: 0,
  },
  "Premium Workbook": {
    accent: "#5b3a8e",
    accentSoft: "#f2ecfa",
    ink: "#1a142b",
    muted: "#5f5570",
    line: "#dccdf0",
    useColorBadges: true,
    cardStyle: "double-border",
    cornerRadius: 8,
  },
  "Classic School": {
    accent: "#2f5233",
    accentSoft: "#eaf1eb",
    ink: "#1c1c1c",
    muted: "#5c5c52",
    line: "#cdd8ce",
    useColorBadges: false,
    cardStyle: "boxed",
    cornerRadius: 2,
  },
  "Kids Theme": {
    accent: "#e8622c",
    accentSoft: "#fdece2",
    ink: "#2a2018",
    muted: "#8a7a6a",
    line: "#f5cdb3",
    useColorBadges: true,
    cardStyle: "boxed",
    cornerRadius: 16,
  },
  "STEM & Olympiad": {
    accent: "#0e7c86",
    accentSoft: "#e4f4f5",
    ink: "#0f1f21",
    muted: "#4a6367",
    line: "#bfe1e4",
    useColorBadges: true,
    cardStyle: "double-border",
    cornerRadius: 4,
  },
};

/** Grayscale-safe badge colors for categories, used only when the theme allows color. */
export const CATEGORY_BADGE_COLORS = ["#4c5fd5", "#c9861f", "#2f9e6e", "#b0505a", "#3a8ea6"];

export function categoryColor(tag: string, theme: PdfTheme): string {
  if (!theme.useColorBadges) return theme.muted;
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
  return CATEGORY_BADGE_COLORS[hash % CATEGORY_BADGE_COLORS.length];
}
