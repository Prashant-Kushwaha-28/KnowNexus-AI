export default function StatCard({ title, value, note, icon: Icon }) {
  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        {Icon && <Icon size={19} className="text-emerald-700" />}
      </div>
      <p className="mt-3 text-3xl font-semibold text-slate-900">{value ?? "—"}</p>
      {note && <p className="mt-2 text-xs text-slate-500">{note}</p>}
    </div>
  );
}
