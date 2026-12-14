"use client";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DocumentFormattingOptions } from "@/lib/document-formatting";
import {
  PdfTemplate,
  PdfPageSize,
  PageOrientation,
  MarginPreset,
  QuestionNumberingStyle,
  McqMarkerStyle,
  AnswerKeyPlacement,
  PdfFontStyle,
  DocxFontFamily,
} from "@/types/quiz";

const TEMPLATES: PdfTemplate[] = [
  "Minimal",
  "Modern Academic",
  "Colorful Worksheet",
  "School Examination",
  "Premium Workbook",
  "Classic School",
  "Kids Theme",
  "STEM & Olympiad",
];
const PAGE_SIZES: PdfPageSize[] = ["A4", "Letter", "Legal"];
const ORIENTATIONS: PageOrientation[] = ["Portrait", "Landscape"];
const MARGIN_PRESETS: MarginPreset[] = ["Narrow", "Normal", "Wide", "Custom"];
const NUMBERING_STYLES: QuestionNumberingStyle[] = ["1.", "Q1", "Question 1", "①"];
const MARKER_STYLES: McqMarkerStyle[] = ["A)", "A.", "(A)", "□", "☐", "○", "●"];
const ANSWER_KEY_PLACEMENTS: AnswerKeyPlacement[] = ["End of Document", "Separate Page", "Hidden"];
const PDF_FONT_STYLES: PdfFontStyle[] = ["Sans-serif", "Serif", "Monospace"];
const DOCX_FONT_FAMILIES: DocxFontFamily[] = ["Calibri", "Aptos", "Times New Roman", "Cambria", "Arial", "Georgia"];

export function FormattingPanel({
  template,
  onTemplateChange,
  options,
  onChange,
}: {
  template: PdfTemplate;
  onTemplateChange: (t: PdfTemplate) => void;
  options: DocumentFormattingOptions;
  onChange: (patch: Partial<DocumentFormattingOptions>) => void;
}) {
  return (
    <Tabs defaultValue="theme" className="w-full">
      <TabsList className="flex-wrap">
        <TabsTrigger value="theme">Theme</TabsTrigger>
        <TabsTrigger value="layout">Page Layout</TabsTrigger>
        <TabsTrigger value="typography">Typography</TabsTrigger>
        <TabsTrigger value="questions">Question Style</TabsTrigger>
        <TabsTrigger value="student-info">Student Info</TabsTrigger>
        <TabsTrigger value="answers">Answer Key</TabsTrigger>
      </TabsList>

      <TabsContent value="theme" className="space-y-4">
        <div className="space-y-2">
          <Label>Template</Label>
          <Select value={template} onValueChange={(v) => onTemplateChange(v as PdfTemplate)}>
            <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TEMPLATES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-ink-faint">Controls colors, badge style, and card treatment for both PDF and Word exports.</p>
        </div>
      </TabsContent>

      <TabsContent value="layout" className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Page size</Label>
            <Select value={options.pageSize} onValueChange={(v) => onChange({ pageSize: v as PdfPageSize })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((p) => (
                  <SelectItem key={p} value={p}>{p === "A4" ? "A4" : `US ${p}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Orientation</Label>
            <Select value={options.orientation} onValueChange={(v) => onChange({ orientation: v as PageOrientation })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ORIENTATIONS.map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Margins</Label>
            <Select value={options.marginPreset} onValueChange={(v) => onChange({ marginPreset: v as MarginPreset })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {MARGIN_PRESETS.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {options.marginPreset === "Custom" && (
            <div className="space-y-2">
              <Label>Custom margin (pt)</Label>
              <Input
                type="number"
                min={10}
                max={120}
                value={options.customMarginPt ?? 42}
                onChange={(e) => onChange({ customMarginPt: Number(e.target.value) })}
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>Watermark text (optional)</Label>
          <Input
            placeholder="e.g. DRAFT"
            value={options.watermarkText ?? ""}
            onChange={(e) => onChange({ watermarkText: e.target.value })}
            className="max-w-xs"
          />
          <p className="text-xs text-ink-faint">
            Renders as rotated background text in the PDF, and as large faint header text in Word (Word has no simple diagonal-text rotation).
          </p>
        </div>
      </TabsContent>

      <TabsContent value="typography" className="space-y-5">
        <div className="space-y-2">
          <Label>PDF font style</Label>
          <Select value={options.pdfFontStyle} onValueChange={(v) => onChange({ pdfFontStyle: v as PdfFontStyle })}>
            <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PDF_FONT_STYLES.map((f) => (
                <SelectItem key={f} value={f}>{f}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-ink-faint">Limited to PDF's built-in fonts (no network font embedding) — closest style match offered.</p>
        </div>
        <div className="space-y-2">
          <Label>Word font family</Label>
          <Select value={options.docxFontFamily} onValueChange={(v) => onChange({ docxFontFamily: v as DocxFontFamily })}>
            <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {DOCX_FONT_FAMILIES.map((f) => (
                <SelectItem key={f} value={f}>{f}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-ink-faint">Word substitutes automatically if a font isn't installed on the reader's device — standard Word behavior.</p>
        </div>
      </TabsContent>

      <TabsContent value="questions" className="space-y-5">
        <div className="space-y-2">
          <Label>Question numbering style</Label>
          <Select
            value={options.questionNumberingStyle}
            onValueChange={(v) => onChange({ questionNumberingStyle: v as QuestionNumberingStyle })}
          >
            <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {NUMBERING_STYLES.map((n) => (
                <SelectItem key={n} value={n}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Multiple-choice marker style</Label>
          <Select value={options.mcqMarkerStyle} onValueChange={(v) => onChange({ mcqMarkerStyle: v as McqMarkerStyle })}>
            <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {MARKER_STYLES.map((m) => (
                <SelectItem key={m} value={m}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </TabsContent>

      <TabsContent value="student-info" className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
          Student name field <Switch checked={options.studentNameField} onCheckedChange={(v) => onChange({ studentNameField: v })} />
        </label>
        <label className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
          Class field <Switch checked={options.classField} onCheckedChange={(v) => onChange({ classField: v })} />
        </label>
        <label className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
          Roll number field <Switch checked={options.rollNumberField} onCheckedChange={(v) => onChange({ rollNumberField: v })} />
        </label>
        <label className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
          Teacher name field <Switch checked={options.teacherNameField} onCheckedChange={(v) => onChange({ teacherNameField: v })} />
        </label>
        <label className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
          School name field <Switch checked={options.schoolNameField} onCheckedChange={(v) => onChange({ schoolNameField: v })} />
        </label>
      </TabsContent>

      <TabsContent value="answers" className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
            Include answer key <Switch checked={options.includeAnswerKey} onCheckedChange={(v) => onChange({ includeAnswerKey: v })} />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
            Include solutions section <Switch checked={options.includeSolutions} onCheckedChange={(v) => onChange({ includeSolutions: v })} />
          </label>
        </div>
        <div className="space-y-2">
          <Label>Answer key placement</Label>
          <Select
            value={options.answerKeyPlacement}
            onValueChange={(v) => onChange({ answerKeyPlacement: v as AnswerKeyPlacement })}
          >
            <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ANSWER_KEY_PLACEMENTS.map((a) => (
                <SelectItem key={a} value={a}>{a}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-ink-faint">
            "Hidden" omits the answer key entirely, overriding the toggle above — handy for a student-facing copy.
          </p>
        </div>
      </TabsContent>
    </Tabs>
  );
}
