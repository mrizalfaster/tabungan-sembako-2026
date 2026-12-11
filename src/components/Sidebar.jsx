import { Download, FileSpreadsheet, LayoutDashboard, PenSquare, RotateCcw, SearchCheck, Sparkles, Upload, Users, Wallet, X } from "lucide-react";
import { useState } from "react";

const MENU = [
  { id: "dashboard", label: "Dashboard & Audit", shortLabel: "Dashboard", icon: LayoutDashboard },
  { id: "input", label: "Input Setoran Harian", shortLabel: "Input", icon: PenSquare },
  { id: "peserta", label: "Master 163 Peserta", shortLabel: "Peserta", icon: Users },
  { id: "kas", label: "Kas, Bank & Stok", shortLabel: "Kas", icon: Wallet },
  { id: "portal", label: "Portal Cek Saldo", shortLabel: "Portal", icon: SearchCheck },
];

export default function Sidebar({ activeTab, setActiveTab, onExport, onImport, onReset, onOpenChangelog }) {
  const [excelMenuOpen, setExcelMenuOpen] = useState(false);

  return (
    <>
      {/* Top Bar Mobile (Muncul hanya di HP) */}
      <header className="md:hidden sticky top-0 inset-x-0 bg-slate-900 text-white border-b border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2 z-40 shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-slate-950 text-sm shrink-0">TS</div>
          <div className="min-w-0">
            <h1 className="font-bold text-xs tracking-wide leading-tight truncate">TABUNGAN SEMBAKO</h1>
            <p className="text-[10px] text-slate-400 truncate">Pembukuan 2026 • 163 Peserta</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenChangelog && (
            <button
              type="button"
              onClick={onOpenChangelog}
              title="Catatan Update"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 border border-slate-700 text-xs font-semibold text-emerald-300 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Update</span>
            </button>
          )}

          <button type="button" onClick={() => setExcelMenuOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-xs font-bold text-white transition">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>
        </div>
      </header>

      {/* Bottom Sheet Menu Excel untuk Mobile */}
      {excelMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex items-end bg-slate-950/60 backdrop-blur-xs" onClick={() => setExcelMenuOpen(false)}>
          <div className="w-full bg-slate-900 text-white rounded-t-3xl border-t border-slate-700 p-5 pb-8 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-sm">Kelola File Excel (.xlsx)</h3>
                <p className="text-[11px] text-slate-400">Simpan cadangan atau muat ulang data pembukuan</p>
              </div>
              <button type="button" onClick={() => setExcelMenuOpen(false)} className="p-1.5 rounded-full bg-slate-800 text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onExport();
                setExcelMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold transition"
            >
              <Download className="w-4 h-4" />
              Export Excel (.xlsx)
            </button>

            <label className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold cursor-pointer transition">
              <Upload className="w-4 h-4" />
              Import Excel Baru
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => {
                  onImport(e);
                  setExcelMenuOpen(false);
                }}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setExcelMenuOpen(false);
                onReset();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium text-amber-300 hover:bg-slate-800 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset ke Data Excel Awal
            </button>
          </div>
        </div>
      )}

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
          {onOpenChangelog && (
            <button
              type="button"
              onClick={onOpenChangelog}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-emerald-300 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Catatan Update
            </button>
          )}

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
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-slate-900 text-white border-t border-slate-800 flex justify-around py-1.5 z-40">
        {MENU.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] transition ${active ? "text-emerald-400 font-bold" : "text-slate-400"}`}>
              <Icon className="w-4 h-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
