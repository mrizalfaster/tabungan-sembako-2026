import { CalendarCheck, FolderPlus } from "lucide-react";

const NAMA_BULAN_INDO = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const NAMA_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function getFirstWeekdayOffset(bulanObj) {
  if (!bulanObj?.label) return 0;
  const lower = bulanObj.label.toLowerCase();
  const monthIdx = NAMA_BULAN_INDO.findIndex((m) => lower.includes(m.toLowerCase()));
  const yearMatch = bulanObj.label.match(/20\d{2}/);
  const year = yearMatch ? Number(yearMatch[0]) : 2026;
  if (monthIdx === -1) return 0;
  return new Date(year, monthIdx, 1).getDay();
}

export default function CalendarPicker({ daftarBulan = [], selectedBulan, onChangeBulan, selectedTgl, onSelectTgl, todayInfo, rekapPerTanggal = {}, onTambahBulanPrompt }) {
  const activeMonthObj = daftarBulan.find((b) => b.kode === selectedBulan) || daftarBulan[0];
  const jumlahHari = activeMonthObj?.hari || 31;
  const firstDayOffset = getFirstWeekdayOffset(activeMonthObj);

  const cells = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let d = 1; d <= jumlahHari; d++) cells.push(d);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 sm:mb-3">
        <div className="flex items-center gap-1.5">
          <select
            value={selectedBulan}
            onMouseDown={(e) => {
              if (onOpenMonthPicker && window.innerWidth < 768) {
                e.preventDefault();
                onOpenMonthPicker();
              }
            }}
            onChange={(e) => onChangeBulan(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-emerald-500/70 bg-white text-sm font-bold text-slate-900 focus:outline-none"
          >
            {daftarBulan.map((b) => (
              <option key={b.kode} value={b.kode}>
                {b.label}
              </option>
            ))}
          </select>

          <button type="button" onClick={onTambahBulanPrompt} title="Buka sheet bulan baru" className="p-1.5 sm:p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition">
            <FolderPlus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onChangeBulan(todayInfo.kodeBulan);
            onSelectTgl(todayInfo.tgl);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition"
        >
          <CalendarCheck className="w-3.5 h-3.5" />
          Hari Ini
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {NAMA_HARI.map((hari, i) => (
          <div key={hari} className={`text-[10px] sm:text-[11px] font-bold py-0.5 sm:py-1 ${i === 0 ? "text-rose-500" : "text-slate-400"}`}>
            {hari}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((dayNum, idx) => {
          if (!dayNum) return <div key={`empty-${idx}`} className="aspect-square" />;

          const isSelected = Number(selectedTgl) === dayNum;
          const isTodayCell = selectedBulan === todayInfo.kodeBulan && Number(todayInfo.tgl) === dayNum;
          const hasMoney = (rekapPerTanggal[dayNum] || 0) > 0;

          return (
            <button
              key={dayNum}
              type="button"
              onClick={() => onSelectTgl(dayNum)}
              className={`relative aspect-square min-h-[34px] sm:min-h-[42px] rounded-xl flex flex-col items-center justify-center text-xs sm:text-sm font-bold transition-all active:scale-95 ${
                isSelected ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/25" : isTodayCell ? "bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/70" : "bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>{dayNum}</span>
              {hasMoney && <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${isSelected ? "bg-amber-300" : "bg-emerald-500"}`} />}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Ada setoran masuk
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded border border-emerald-500 bg-emerald-50" /> Hari ini
        </span>
      </div>
    </div>
  );
}
