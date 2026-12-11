export default function AppSplashScreen() {
  return (
    <div
      role="status"
      aria-label="Iniciando Salcot"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--salcot-canvas)] select-none"
    >
      <div className="flex flex-col items-center gap-4 animate-[salcotSplashIn_360ms_ease-out_both]">
        <img
          src="/salcot-logo.png"
          alt="Salcot"
          className="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-lg"
        />

        <span className="text-2xl font-extrabold tracking-tight text-[var(--salcot-text)]">
          Sal<span className="text-[var(--salcot-emerald)]">cot</span>
        </span>
      </div>

      {/* Barra de carga ultrafina discreta al pie */}
      <div className="fixed bottom-12 w-24 h-0.5 rounded-full bg-[var(--salcot-border)] overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-[var(--salcot-accent)] animate-[salcotSplashBar_1.1s_ease-in-out_infinite]" />
      </div>
    </div>
  )
}
