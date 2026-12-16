import { renderClasicaCorporativa } from './templates/clasicaCorporativa.js'
import { renderModernaProfab } from './templates/modernaProfab.js'
import { renderProformaComercial } from './templates/proformaComercial.js'
import {
  buildSampleQuoteForPreview,
  COLOR_PRESETS,
  DEFAULT_TEMPLATE_ID,
  getSupportedFieldsForTemplate,
  isTemplateFieldEnabled,
  PDF_TEMPLATES as TEMPLATE_METAS,
  TEMPLATE_FIELD_DEFS,
} from './templateMeta.js'

const RENDERERS = {
  moderna_profab: renderModernaProfab,
  clasica_corporativa: renderClasicaCorporativa,
  proforma_comercial: renderProformaComercial,
}

export const PDF_TEMPLATES = TEMPLATE_METAS.map((meta) => ({
  ...meta,
  render: RENDERERS[meta.id] || renderModernaProfab,
}))

export function getTemplateById(id) {
  return PDF_TEMPLATES.find((t) => t.id === id) || PDF_TEMPLATES[0]
}

export {
  buildSampleQuoteForPreview,
  COLOR_PRESETS,
  DEFAULT_TEMPLATE_ID,
  getSupportedFieldsForTemplate,
  isTemplateFieldEnabled,
  TEMPLATE_FIELD_DEFS,
}
