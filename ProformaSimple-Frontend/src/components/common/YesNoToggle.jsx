export default function YesNoToggle({ value, onChange, ariaLabel }) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex border border-violet-300 bg-white shrink-0"
    >
      <button
        type="button"
        aria-pressed={!value}
        onClick={() => onChange(false)}
        className={`px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
          !value ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'
        }`}
      >
        No
      </button>
      <button
        type="button"
        aria-pressed={value}
        onClick={() => onChange(true)}
        className={`px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
          value ? 'bg-violet-700 text-white' : 'text-slate-600 hover:bg-violet-50'
        }`}
      >
        Sí
      </button>
    </div>
  )
}
