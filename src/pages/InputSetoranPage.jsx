import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, Grid, Maximize2, Minimize2, Search, Smartphone, TrendingUp, UserCheck, UserMinus, UserX, Wallet, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import CalendarPicker, { getFirstWeekdayOffset } from "../components/CalendarPicker";
import { formatRp } from "../utils/excelService";

const NAMA_BULAN_INDO = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
const PRESET_NOMINAL = [2, 4, 5, 10];

function formatJamMenit(dateObj = new Date()) {
  const hh = String(dateObj.getHours()).padStart(2, "0");
  const mm = String(dateObj.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function formatJamDetik(dateObj = new Date()) {
  const hh = String(dateObj.getHours()).padStart(2, "0");
  const mm = String(dateObj.getMinutes()).padStart(2, "0");
  const ss = String(dateObj.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function detectTodayInData(daftarBulan = []) {
  const now = new Date();
  const todayDate = now.getDate();
  const monthName = NAMA_BULAN_INDO[now.getMonth()];
  const yearStr = String(now.getFullYear());

  const matched =
    daftarBulan.find((b) => {
      const text = `${b.label} ${b.kode}`.toLowerCase();
      return text.includes(monthName) && text.includes(yearStr);
    }) ||
    daftarBulan.find((b) => `${b.label} ${b.kode}`.toLowerCase().includes(monthName)) ||
    daftarBulan[daftarBulan.length - 1];

  const maxDay = matched?.hari || 31;
  return {
    kodeBulan: matched?.kode || "NOVEMBER_2026",
    tgl: Math.min(todayDate, maxDay),
  };
}

function parseMatrixInput(raw) {
  const clean = String(raw ?? "").trim();
  if (clean === "") return null;
  if (clean.toLowerCase() === "x") return "x";
  const num = Number(clean.replace(",", "."));
  if (!Number.isNaN(num) && num >= 0) return num;
  return undefined;
}

export default function InputSetoranPage({ data, onUpdateSetoran, onTambahBulan }) {
  const todayInfo = useMemo(() => detectTodayInData(data.daftarBulan), [data.daftarBulan]);

  const [selectedBulan, setSelectedBulan] = useState(todayInfo.kodeBulan);
  const [selectedTgl, setSelectedTgl] = useState(todayInfo.tgl);
  const [search, setSearch] = useState("");
  const [filterKelompok, setFilterKelompok] = useState("SEMUA");
  const [filterStatus, setFilterStatus] = useState("SEMUA");
  const [viewMode, setViewMode] = useState("cepat");
  const [customVal, setCustomVal] = useState({});
  const [localJamMap, setLocalJamMap] = useState({});
  const [showMobileCalendar, setShowMobileCalendar] = useState(false);
  const [showMonthSheet, setShowMonthSheet] = useState(false);
  const [isFullscreenMatrix, setIsFullscreenMatrix] = useState(false);
  const [matrixDrafts, setMatrixDrafts] = useState({});

  const kelompokList = ["SEMUA", ...Array.from(new Set(data.pesertaList.map((p) => p.kelompok)))];
  const transaksiBulan = data.transaksi[selectedBulan] || {};
  const waktuBulan = data.waktuSetoran?.[selectedBulan] || {};
  const activeMonthObj = data.daftarBulan.find((b) => b.kode === selectedBulan) || data.daftarBulan[0];
  const jumlahHariBulan = activeMonthObj?.hari || 31;
  const firstDayOffset = useMemo(() => getFirstWeekdayOffset(activeMonthObj), [activeMonthObj]);

  const isTodaySelected = selectedBulan === todayInfo.kodeBulan && Number(selectedTgl) === Number(todayInfo.tgl);

  useEffect(() => {
    setMatrixDrafts({});
    setCustomVal({});
  }, [selectedBulan]);

  useEffect(() => {
    setCustomVal({});
  }, [selectedTgl]);

  useEffect(() => {
    if (viewMode !== "matriks" && isFullscreenMatrix) {
      setIsFullscreenMatrix(false);
    }
  }, [viewMode, isFullscreenMatrix]);

  const kirimSetoranDenganWaktu = (pesertaId, tgl, nilai) => {
    const now = new Date();
    const isNominal = typeof nilai === "number" && !Number.isNaN(nilai) && nilai > 0;
    const key = `${selectedBulan}_${pesertaId}_${tgl}`;

    const metaWaktu = isNominal
      ? {
          jamMenit: formatJamMenit(now),
          waktuLengkap: formatJamDetik(now),
          updatedAt: now.toISOString(),
        }
      : null;

    setLocalJamMap((prev) => {
      const next = { ...prev };
      if (isNominal && metaWaktu) {
        next[key] = metaWaktu;
      } else {
        delete next[key];
      }
      return next;
    });

    return onUpdateSetoran(selectedBulan, pesertaId, tgl, nilai, metaWaktu);
  };

  const rekapPerTanggal = useMemo(() => {
    const map = {};
    data.pesertaList.forEach((p) => {
      const harian = transaksiBulan[p.id] || {};
      Object.entries(harian).forEach(([tglStr, val]) => {
        if (typeof val === "number" && val > 0) {
          const t = Number(tglStr);
          map[t] = (map[t] || 0) + val;
        }
      });
    });
    return map;
  }, [data.pesertaList, transaksiBulan]);

  const ringkasan = useMemo(() => {
    const tglNum = Number(selectedTgl);
    const posisiHari = (firstDayOffset + (tglNum - 1)) % 7;
    const offsetKeSenin = posisiHari === 0 ? -6 : 1 - posisiHari;
    const startWeekDay = Math.max(1, tglNum + offsetKeSenin);
    const endWeekDay = Math.min(jumlahHariBulan, startWeekDay + 6);

    let totalHariIniRibu = 0;
    let totalMingguIniRibu = 0;
    let totalBulanIniRibu = 0;

    Object.entries(rekapPerTanggal).forEach(([tglStr, sumRibu]) => {
      const d = Number(tglStr);
      totalBulanIniRibu += sumRibu;
      if (d === tglNum) totalHariIniRibu += sumRibu;
      if (d >= startWeekDay && d <= endWeekDay) totalMingguIniRibu += sumRibu;
    });

    let countSetor = 0;
    let countAbsen = 0;
    let countTidakAda = 0;

    data.pesertaList.forEach((p) => {
      const val = transaksiBulan[p.id]?.[tglNum];
      if (typeof val === "number" && val > 0) {
        countSetor += 1;
      } else if (String(val || "").toLowerCase() === "x") {
        countAbsen += 1;
      } else {
        countTidakAda += 1;
      }
    });

    return {
      totalHariIniRibu,
      totalMingguIniRibu,
      totalBulanIniRibu,
      startWeekDay,
      endWeekDay,
      countSetor,
      countAbsen,
      countTidakAda,
    };
  }, [selectedTgl, firstDayOffset, jumlahHariBulan, rekapPerTanggal, data.pesertaList, transaksiBulan]);

  const filteredPeserta = useMemo(() => {
    const q = search.toLowerCase();
    return data.pesertaList.filter((p) => {
      const matchNama = p.nama.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      const matchKel = filterKelompok === "SEMUA" || p.kelompok === filterKelompok;

      const val = transaksiBulan[p.id]?.[selectedTgl];
      let statusItem = "TIDAK_ADA";
      if (typeof val === "number" && val > 0) statusItem = "SETOR";
      else if (String(val || "").toLowerCase() === "x") statusItem = "ABSEN";

      const matchStatus = filterStatus === "SEMUA" || statusItem === filterStatus;
      return matchNama && matchKel && matchStatus;
    });
  }, [data.pesertaList, search, filterKelompok, filterStatus, transaksiBulan, selectedTgl]);

  const clearCustomDraft = (pesertaId) => {
    setCustomVal((prev) => {
      if (!(pesertaId in prev)) return prev;
      const next = { ...prev };
      delete next[pesertaId];
      return next;
    });
  };

  const handleBuatBulanBaru = () => {
    const nama = prompt("Masukkan Kode Bulan Baru (contoh: DESEMBER_2026 atau JANUARI_2027):");
    if (!nama) return;
    const kodeBersih = nama.trim().toUpperCase().replace(/\s+/g, "_");
    onTambahBulan(kodeBersih);
    setSelectedBulan(kodeBersih);
    setSelectedTgl(1);
  };

  const commitMatrixCell = async (pesertaId, tgl, rawDraft, currentVal) => {
    const key = `${selectedBulan}_${pesertaId}_${tgl}`;
    setMatrixDrafts((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

    const parsed = parseMatrixInput(rawDraft);
    if (parsed === undefined) return;

    const prevNormalized = currentVal === undefined ? null : currentVal;
    if (parsed === prevNormalized) return;

    await kirimSetoranDenganWaktu(pesertaId, tgl, parsed);
  };

  const renderMatrixTable = (fullscreen = false) => (
    <div className={fullscreen ? "flex-1 min-h-0 overflow-auto touch-pan-x touch-pan-y bg-white" : "bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto touch-pan-x max-h-[68vh]"}>
      <table className="text-xs border-collapse w-full">
        <thead className="bg-slate-900 text-white sticky top-0 z-20">
          <tr>
            <th className="p-2 text-left sticky left-0 bg-slate-900 z-30 min-w-[62px] border-r border-slate-800">ID</th>
            <th className="p-2 text-left sticky left-[62px] bg-slate-900 z-30 min-w-[132px] sm:min-w-[155px] border-r border-slate-800">Nama</th>
            {Array.from({ length: jumlahHariBulan }, (_, i) => (
              <th key={i} className="p-1.5 text-center min-w-[38px] border-l border-slate-700/80">
                {i + 1}
              </th>
            ))}
            <th className="p-2 text-right bg-emerald-900 min-w-[72px] border-l border-emerald-800">Total (rb)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {filteredPeserta.map((p) => {
            const harian = transaksiBulan[p.id] || {};
            const harianWaktu = waktuBulan[p.id] || {};
            const tot = Object.values(harian).reduce((a, v) => (typeof v === "number" ? a + v : a), 0);
            return (
              <tr key={p.id} className="hover:bg-slate-50/80">
                <td className="p-2 font-mono font-bold sticky left-0 bg-white border-r z-10 text-slate-700">{p.id}</td>
                <td className="p-2 font-semibold sticky left-[62px] bg-white border-r z-10 text-slate-900 max-w-[132px] sm:max-w-[155px] truncate">{p.nama}</td>
                {Array.from({ length: jumlahHariBulan }, (_, i) => {
                  const tgl = i + 1;
                  const v = harian[tgl] ?? "";
                  const w = harianWaktu[tgl] || localJamMap[`${selectedBulan}_${p.id}_${tgl}`];
                  const draftKey = `${selectedBulan}_${p.id}_${tgl}`;
                  const displayVal = draftKey in matrixDrafts ? matrixDrafts[draftKey] : v;
                  const titleCell = typeof v === "number" && v > 0 ? `Tgl ${tgl}: ${v}rb${w?.waktuLengkap ? ` • Jam ${w.waktuLengkap}` : w?.jamMenit ? ` • Jam ${w.jamMenit}` : ""}` : `Tgl ${tgl}`;

                  return (
                    <td
                      key={tgl}
                      title={titleCell}
                      className={`p-0.5 text-center border-l ${v === "x" || String(displayVal).toLowerCase() === "x" ? "bg-amber-100/90 text-amber-800" : typeof v === "number" ? "bg-emerald-50/90 font-bold text-emerald-800" : ""}`}
                    >
                      <input
                        type="text"
                        inputMode="text"
                        value={displayVal}
                        onChange={(e) => {
                          const nextRaw = e.target.value;
                          setMatrixDrafts((prev) => ({ ...prev, [draftKey]: nextRaw }));
                        }}
                        onBlur={(e) => commitMatrixCell(p.id, tgl, e.target.value, v)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            e.currentTarget.blur();
                          } else if (e.key === "Escape") {
                            setMatrixDrafts((prev) => {
                              const next = { ...prev };
                              delete next[draftKey];
                              return next;
                            });
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-9 h-7 text-center text-xs bg-transparent focus:bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none rounded"
                      />
                    </td>
                  );
                })}
                <td className="p-2 text-right font-bold text-emerald-700 bg-emerald-50/50 border-l">{tot}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header Judul */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Buku Setoran Harian</h2>
          <p className="text-xs text-slate-500">
            Satuan Ribu Rupiah (isi <b>2</b> = Rp 2.000, klik <b>x</b> jika libur/absen)
          </p>
        </div>

        {/* Badge Tanggal + Navigasi Cepat Hari Sebelum/Sesudah */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            type="button"
            disabled={Number(selectedTgl) <= 1}
            onClick={() => setSelectedTgl((t) => Math.max(1, Number(t) - 1))}
            className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-50 active:scale-95 transition"
            title="Tanggal sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button type="button" onClick={() => setShowMobileCalendar((prev) => !prev)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm active:scale-95 transition">
            <CalendarDays className="w-3.5 h-3.5 text-amber-300" />
            <span>
              {isTodaySelected ? "Hari Ini • " : ""}Tgl {selectedTgl} {activeMonthObj?.label || selectedBulan}
            </span>
            <span className="lg:hidden ml-0.5">{showMobileCalendar ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}</span>
          </button>

          <button
            type="button"
            disabled={Number(selectedTgl) >= jumlahHariBulan}
            onClick={() => setSelectedTgl((t) => Math.min(jumlahHariBulan, Number(t) + 1))}
            className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-50 active:scale-95 transition"
            title="Tanggal berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Kartu Ringkasan (Lebih ringkas di HP) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-0.5 sm:mb-1">
            <span className="text-[11px] sm:text-xs font-semibold">{isTodaySelected ? "Terkumpul Hari Ini" : `Terkumpul Tgl ${selectedTgl}`}</span>
            <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-sm sm:text-lg font-extrabold text-emerald-700 truncate">{formatRp(ringkasan.totalHariIniRibu)}</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">{ringkasan.countSetor} peserta setor</p>
        </div>

        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-0.5 sm:mb-1">
            <span className="text-[11px] sm:text-xs font-semibold">Minggu Ini</span>
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 shrink-0" />
          </div>
          <p className="text-sm sm:text-lg font-extrabold text-slate-900 truncate">{formatRp(ringkasan.totalMingguIniRibu)}</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">
            Tgl {ringkasan.startWeekDay} – {ringkasan.endWeekDay}
          </p>
        </div>

        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-0.5 sm:mb-1">
            <span className="text-[11px] sm:text-xs font-semibold">Bulan Ini</span>
            <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
          </div>
          <p className="text-sm sm:text-lg font-extrabold text-slate-900 truncate">{formatRp(ringkasan.totalBulanIniRibu)}</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 truncate">{activeMonthObj?.label}</p>
        </div>

        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500 block mb-1">
            Rekap Tgl {selectedTgl} ({data.pesertaList.length})
          </span>
          <div className="space-y-0.5 text-[11px] sm:text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <UserCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Setor
              </span>
              <span className="font-extrabold text-slate-800">{ringkasan.countSetor}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                <UserX className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Absen (x)
              </span>
              <span className="font-extrabold text-slate-800">{ringkasan.countAbsen}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                <UserMinus className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Tidak Ada
              </span>
              <span className="font-extrabold text-slate-800">{ringkasan.countTidakAda}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Switcher + Tombol Toggle Kalender di Mobile / Fullscreen Matriks */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          <button onClick={() => setViewMode("cepat")} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${viewMode === "cepat" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}>
            <Smartphone className="w-3.5 h-3.5" />
            Mode Input Harian
          </button>
          <button onClick={() => setViewMode("matriks")} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${viewMode === "matriks" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}>
            <Grid className="w-3.5 h-3.5" />
            Matriks 31 Hari
          </button>
        </div>

        {viewMode === "cepat" && (
          <button
            type="button"
            onClick={() => setShowMobileCalendar((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-xs active:scale-95 transition"
          >
            <CalendarDays className="w-3.5 h-3.5 text-emerald-600" />
            <span>{showMobileCalendar ? "Tutup Kalender" : "Pilih Tanggal"}</span>
          </button>
        )}

        {viewMode === "matriks" && (
          <button type="button" onClick={() => setIsFullscreenMatrix(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xs active:scale-95 transition">
            <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Fullscreen</span>
          </button>
        )}
      </div>

      {/* MODE 1: INPUT CEPAT HARIAN + KALENDER PICKER */}
      {viewMode === "cepat" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
          {/* Kiri: Kalender Kotak (Selalu tampil di Desktop, bisa buka/tutup di HP) */}
          <div className={`${showMobileCalendar ? "block" : "hidden"} lg:block lg:col-span-5`}>
            <CalendarPicker
              daftarBulan={data.daftarBulan}
              selectedBulan={selectedBulan}
              onChangeBulan={(kode) => {
                setSelectedBulan(kode);
                setShowMonthSheet(false);
              }}
              onOpenMonthPicker={() => setShowMonthSheet(true)}
              selectedTgl={selectedTgl}
              onSelectTgl={(tgl) => {
                setSelectedTgl(tgl);
                setShowMobileCalendar(false);
              }}
              todayInfo={todayInfo}
              rekapPerTanggal={rekapPerTanggal}
              onTambahBulanPrompt={handleBuatBulanBaru}
            />
          </div>

          {/* Kanan: Filter + Daftar Peserta */}
          <div className="lg:col-span-7 space-y-3">
            {/* Kotak Filter & Pencarian */}
            <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
              {/* Filter Status (1 baris scroll horizontal di HP) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {[
                  { id: "SEMUA", label: `Semua (${data.pesertaList.length})` },
                  { id: "SETOR", label: `Setor (${ringkasan.countSetor})` },
                  { id: "ABSEN", label: `Absen x (${ringkasan.countAbsen})` },
                  { id: "TIDAK_ADA", label: `Tidak Ada (${ringkasan.countTidakAda})` },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setFilterStatus(st.id)}
                    className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${filterStatus === st.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Pencarian & Filter Kelompok */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Cari nama peserta atau ID (misal: MB YANI, P-005)..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <select value={filterKelompok} onChange={(e) => setFilterKelompok(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-emerald-500 focus:outline-none">
                  {kelompokList.map((k) => (
                    <option key={k} value={k}>
                      Kelompok: {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Daftar Kartu Peserta */}
            <div className="space-y-2.5">
              {filteredPeserta.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">Tidak ada peserta yang sesuai dengan filter pencarian.</div>
              ) : (
                filteredPeserta.map((p) => {
                  const harian = transaksiBulan[p.id] || {};
                  const nilaiHariIni = harian[selectedTgl] ?? "";
                  const waktuHariIni = waktuBulan[p.id]?.[selectedTgl] || localJamMap[`${selectedBulan}_${p.id}_${selectedTgl}`];
                  const totalBulanPeserta = Object.values(harian).reduce((a, v) => (typeof v === "number" ? a + v : a), 0);

                  const rawCustom = customVal[p.id];
                  const effectiveNum = rawCustom !== undefined ? (rawCustom === "" ? null : Number(rawCustom)) : typeof nilaiHariIni === "number" ? nilaiHariIni : null;
                  const isCustomActive = typeof effectiveNum === "number" && !Number.isNaN(effectiveNum) && effectiveNum > 0 && !PRESET_NOMINAL.includes(effectiveNum);
                  const isNominalHariIni = typeof nilaiHariIni === "number" && nilaiHariIni > 0;
                  const jamLabel = isNominalHariIni ? waktuHariIni?.jamMenit || waktuHariIni?.waktuLengkap || "" : "";

                  return (
                    <div key={p.id} className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-center justify-between gap-2 flex-1 min-w-0">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{p.id}</span>
                            <span className="font-bold text-slate-900 text-sm">{p.nama}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">{p.kelompok}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Total {selectedBulan}: <span className="font-semibold text-emerald-700">{formatRp(totalBulanPeserta)}</span>
                          </p>
                        </div>

                        {jamLabel && (
                          <span
                            title={waktuHariIni?.waktuLengkap ? `Dicatat jam ${waktuHariIni.waktuLengkap}` : `Dicatat jam ${jamLabel}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-[11px] font-bold shrink-0"
                          >
                            <Clock className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>{jamLabel}</span>
                          </span>
                        )}
                      </div>

                      {/* Tombol Nominal Cepat (Ramah jempol di HP) */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        {PRESET_NOMINAL.map((nom) => (
                          <button
                            key={nom}
                            onClick={() => {
                              clearCustomDraft(p.id);
                              kirimSetoranDenganWaktu(p.id, selectedTgl, nom);
                            }}
                            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold border transition active:scale-95 ${
                              nilaiHariIni === nom ? "bg-emerald-600 text-white border-emerald-600 shadow-xs" : "bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200"
                            }`}
                          >
                            +{nom}rb
                          </button>
                        ))}

                        <button
                          onClick={() => {
                            clearCustomDraft(p.id);
                            kirimSetoranDenganWaktu(p.id, selectedTgl, "x");
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition active:scale-95 ${
                            nilaiHariIni === "x" ? "bg-amber-500 text-white border-amber-500 shadow-xs" : "bg-slate-50 hover:bg-amber-50 text-amber-700 border-slate-200"
                          }`}
                        >
                          x
                        </button>

                        {/* Input Custom */}
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="Lain..."
                          value={rawCustom ?? (typeof nilaiHariIni === "number" ? nilaiHariIni : "")}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCustomVal((prev) => ({ ...prev, [p.id]: val }));
                            kirimSetoranDenganWaktu(p.id, selectedTgl, val === "" ? null : Number(val));
                          }}
                          onBlur={() => clearCustomDraft(p.id)}
                          className={`w-16 px-2 py-1.5 rounded-xl border text-xs text-center font-bold transition focus:outline-none ${
                            isCustomActive ? "bg-emerald-600 text-white border-emerald-600 shadow-xs placeholder:text-emerald-100 focus:ring-2 focus:ring-emerald-300" : "bg-white text-slate-800 border-slate-300 focus:border-emerald-500"
                          }`}
                        />

                        {nilaiHariIni !== "" && (
                          <button
                            onClick={() => {
                              clearCustomDraft(p.id);
                              kirimSetoranDenganWaktu(p.id, selectedTgl, null);
                            }}
                            className="text-xs font-semibold text-rose-600 hover:underline px-1.5 py-1"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: MATRIKS 31 HARI (SEPERTI BUKU KAS EXCEL) */}
      {viewMode === "matriks" && !isFullscreenMatrix && renderMatrixTable(false)}

      {/* MODE FULLSCREEN MATRIKS 31 HARI (RINGAN & NYAMAN DI HP) */}
      {viewMode === "matriks" && isFullscreenMatrix && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-900 text-white shrink-0">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">Matriks Fullscreen • {filteredPeserta.length} Peserta</p>
              <button type="button" onClick={() => setShowMonthSheet(true)} className="text-sm font-bold text-white inline-flex items-center gap-1 truncate">
                <span>{activeMonthObj?.label || selectedBulan}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                type="text"
                placeholder="Cari..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-28 sm:w-44 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
              />
              <button type="button" onClick={() => setIsFullscreenMatrix(false)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0">
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

          {renderMatrixTable(true)}

          <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between shrink-0">
            <span>Isi angka (rb), `x`, atau kosongkan lalu tekan Enter / pindah sel</span>
            <button type="button" onClick={() => setIsFullscreenMatrix(false)} className="font-semibold text-slate-700 inline-flex items-center gap-1">
              <X className="w-3.5 h-3.5" /> Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modern Month Picker Sheet */}
      {showMonthSheet && (
        <div onClick={() => setShowMonthSheet(false)} className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200/80 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Pilih Periode</p>
                <h3 className="text-sm font-bold text-slate-900">Bulan Buku Setoran</h3>
              </div>
              <button type="button" onClick={() => setShowMonthSheet(false)} className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100">
                Tutup
              </button>
            </div>

            <div className="p-2 max-h-[60vh] overflow-y-auto divide-y divide-slate-100">
              {(data?.daftarBulan || []).map((b) => {
                const aktif = b.kode === selectedBulan;
                return (
                  <button
                    key={b.kode}
                    type="button"
                    onClick={() => {
                      setSelectedBulan(b.kode);
                      setShowMonthSheet(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left rounded-xl my-0.5 transition ${aktif ? "bg-emerald-50 text-emerald-800 font-bold" : "text-slate-700 hover:bg-slate-50 font-medium"}`}
                  >
                    <span className="text-sm">{b.label}</span>
                    <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${aktif ? "border-emerald-600 bg-emerald-600" : "border-slate-300"}`}>
                      {aktif && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
