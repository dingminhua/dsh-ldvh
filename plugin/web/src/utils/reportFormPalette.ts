export type ReportForm = 'research' | 'summary' | 'audit' | 'action' | 'reference';

type FormColorToken = 'emerald' | 'amber' | 'violet' | 'rose' | 'sky';

export interface FormPaletteEntry {
  text: string;
  bg: string;
  border: string;
  activeBg: string;
  activeBorder: string;
  activeText: string;
}

const BG_MIX = 0;
const BORDER_MIX = 22;
const ACTIVE_BG_MIX = 32;
const ACTIVE_BORDER_MIX = 100;

function paletteOf(token: FormColorToken, deepToken: string): FormPaletteEntry {
  const color = `var(--ldvh-pj-${token})`;
  const deep = `var(--ldvh-pj-${deepToken})`;
  return {
    text: 'rgb(var(--ldvh-text-secondary))',
    bg: `color-mix(in oklab, ${color} ${BG_MIX}%, transparent)`,
    border: `color-mix(in oklab, ${color} ${BORDER_MIX}%, transparent)`,
    activeBg: `color-mix(in oklab, ${color} ${ACTIVE_BG_MIX}%, transparent)`,
    activeBorder: `color-mix(in oklab, ${color} ${ACTIVE_BORDER_MIX}%, transparent)`,
    activeText: deep,
  };
}

export const FORM_PALETTE: Record<ReportForm, FormPaletteEntry> = {
  research: paletteOf('emerald', 'emerald-deep'),
  summary: paletteOf('amber', 'amber-deep'),
  audit: paletteOf('violet', 'violet-deep'),
  action: paletteOf('rose', 'rose-deep'),
  reference: paletteOf('sky', 'sky-deep'),
};

export const FORM_ORDER: ReportForm[] = ['research', 'summary', 'audit', 'action', 'reference'];
