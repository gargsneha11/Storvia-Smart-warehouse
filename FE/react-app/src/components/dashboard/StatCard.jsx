/**
 * Dashboard KPI card with top amber accent stripe and tabular numeric formatting.
 */
export default function StatCard({ label, value, hint, icon }) {
  return (
    <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl px-5 py-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover hover:border-amber-200">
      <div className="absolute top-0 inset-x-0 h-[3px] bg-accent" />
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[11.5px] font-bold text-slate-400 uppercase tracking-wider">
          {label}
        </h3>
        {icon && <span className="text-base leading-none opacity-80">{icon}</span>}
      </div>
      <p className="mt-2.5 text-2xl sm:text-[28px] font-extrabold text-primary tracking-tight tabular-nums leading-none">
        {value}
      </p>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
