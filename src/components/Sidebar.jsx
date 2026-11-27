import { Download, LayoutDashboard, PenSquare, RotateCcw, SearchCheck, Upload, Users, Wallet } from "lucide-react";

const MENU = [
  { id: "dashboard", label: "Dashboard & Audit", icon: LayoutDashboard },
  { id: "input", label: "Input Setoran Harian", icon: PenSquare },
  { id: "peserta", label: "Master 163 Peserta", icon: Users },
  { id: "kas", label: "Kas, Bank & Stok", icon: Wallet },
  { id: "portal", label: "Portal Cek Saldo", icon: SearchCheck },
];

export default function Sidebar({ activeTab, setActiveTab, onExport, onImport, onReset }) {
  return (
    <>
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-slate-900 text-white border-r border-slate-800 z-30">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center font-bold text-slate-950 text-lg">TS</div>
            <div>
              <h1 className="font-bold text-sm tracking-wide">TABUNGAN SEMBAKO</h1>
              <p className="text-xs text-slate-400">Pembukuan 2026 • 163 Peserta</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {MENU.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${active ? "bg-emerald-600 text-white shadow-sm" : "text-slate-300 hover:bg-slate-800 hover:text-white"}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <button onClick={onExport} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold transition">
            <Download className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>

          <label className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium cursor-pointer transition">
            <Upload className="w-4 h-4" />
            Import Excel Baru
            <input type="file" accept=".xlsx,.xls" onChange={onImport} className="hidden" />
          </label>

          <button onClick={onReset} className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] text-slate-400 hover:text-amber-300 transition">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset ke Data Excel Awal
          </button>
        </div>
      </aside>

      {/* Bottom Navigation Mobile */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-slate-900 text-white border-t border-slate-800 flex justify-around py-2 z-40">
        {MENU.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg text-[10px] ${active ? "text-emerald-400 font-semibold" : "text-slate-400"}`}>
              <Icon className="w-4 h-4" />
              <span>{item.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
