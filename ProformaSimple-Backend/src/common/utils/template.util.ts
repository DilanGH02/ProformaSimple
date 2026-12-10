export const ALLOWED_PDF_TEMPLATES = [
  'moderna_profab',
  'clasica_corporativa',
  'proforma_comercial',
] as const;

export type PdfTemplateId = (typeof ALLOWED_PDF_TEMPLATES)[number];

export const DEFAULT_PDF_TEMPLATE: PdfTemplateId = 'moderna_profab';

export function normalizePdfTemplate(value?: string | null): PdfTemplateId {
  if (
    value &&
    (ALLOWED_PDF_TEMPLATES as readonly string[]).includes(value.trim())
  ) {
    return value.trim() as PdfTemplateId;
  }
  return DEFAULT_PDF_TEMPLATE;
}

export function parseJsonRecord(
  raw?: string | Record<string, unknown> | null,
): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw;
  }
  if (typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

function cleanJsonValue(val: unknown): unknown {
  if (val === undefined || val === null) return undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed !== '' ? trimmed : undefined;
  }
  if (typeof val === 'boolean' || typeof val === 'number') {
    return val;
  }
  if (Array.isArray(val)) {
    const items = val
      .map((item) => cleanJsonValue(item))
      .filter((item) => item !== undefined);
    return items.length > 0 ? items : undefined;
  }
  if (typeof val === 'object') {
    const nested: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const cleanedVal = cleanJsonValue(v);
      if (cleanedVal !== undefined) nested[k] = cleanedVal;
    }
    return Object.keys(nested).length > 0 ? nested : undefined;
  }
  return undefined;
}

export function serializeJsonRecord(
  value?: Record<string, unknown> | null,
): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const cleaned = cleanJsonValue(value) as Record<string, unknown> | undefined;
  return cleaned && Object.keys(cleaned).length > 0
    ? JSON.stringify(cleaned)
    : null;
}
