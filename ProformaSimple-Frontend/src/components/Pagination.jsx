import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const end = Math.min(totalItems, safePage * pageSize)

  if (totalItems === 0) return null

  const getPageNumbers = () => {
    const pages = []
    const maxButtons = 5
    let from = Math.max(1, safePage - 2)
    let to = Math.min(totalPages, from + maxButtons - 1)
    if (to - from + 1 < maxButtons) {
      from = Math.max(1, to - maxButtons + 1)
    }
    for (let p = from; p <= to; p++) pages.push(p)
    return pages
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-white border border-violet-200/80 text-xs text-slate-600">
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
        <span>
          Mostrando <strong className="text-slate-900">{start}–{end}</strong> de{' '}
          <strong className="text-slate-900">{totalItems}</strong>
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Por página:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="px-2 py-1 border border-violet-200 bg-white text-xs font-bold text-slate-800"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center justify-center sm:justify-end gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Página anterior"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-violet-200 bg-white text-violet-900 font-bold hover:bg-violet-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Anterior</span>
        </button>

        {getPageNumbers().map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === safePage ? 'page' : undefined}
            className={`min-w-[32px] px-2.5 py-1.5 border font-bold cursor-pointer transition ${
              p === safePage
                ? 'bg-violet-700 border-violet-700 text-white'
                : 'bg-white border-violet-200 text-slate-700 hover:bg-violet-50'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Página siguiente"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-violet-200 bg-white text-violet-900 font-bold hover:bg-violet-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
        >
          <span className="hidden sm:inline">Siguiente</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
