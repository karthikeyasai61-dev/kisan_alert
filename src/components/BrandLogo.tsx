export function BrandLogo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden p-1 ${
          light ? 'bg-white/90' : 'bg-white border border-slate-200 shadow-xs'
        }`}
      >
        <img src="/logo.png" alt="Kisan Alert Logo" className="h-full w-full object-contain" />
      </div>
      <div className="flex flex-col leading-none">
        <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-[#1F2937]'}`}>
          Kisan Alert
        </span>
        <span className={`text-[11px] font-medium ${light ? 'text-emerald-100/80' : 'text-[#64748B]'}`}>
          AI Smart Farming
        </span>
      </div>
    </div>
  );
}
