import { Calendar, ChevronDown, ChevronUp, Search, UserPlus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatRp } from "../utils/excelService";

const MODAL_HISTORY_KEY = "__tabunganSembakoModalPeserta";

const KELOMPOK_COLOR_MAP = {
  UMUM: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80",
  MA: "bg-purple-50 text-purple-700 ring-1 ring-purple-200/80",
  BERAN: "bg-cyan-50 text-cyan-800 ring-1 ring-cyan-200/80",
  G: "bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200/80",
  CP: "bg-violet-50 text-violet-700 ring-1 ring-violet-200/80",
  SP: "bg-teal-50 text-teal-700 ring-1 ring-teal-200/80",
};

const EXTRA_KELOMPOK_STYLES = [
  "bg-blue-50 text-blue-700 ring-1 ring-blue-200/80",
  "bg-pink-50 text-pink-700 ring-1 ring-pink-200/80",
  "bg-lime-50 text-lime-800 ring-1 ring-lime-200/80",
  "bg-orange-50 text-orange-700 ring-1 ring-orange-200/80",
];

function kelompokBadgeStyle(kelompok = "") {
  const key = String(kelompok || "UMUM")
    .trim()
    .toUpperCase();
  if (KELOMPOK_COLOR_MAP[key]) return KELOMPOK_COLOR_MAP[key];

  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return EXTRA_KELOMPOK_STYLES[hash % EXTRA_KELOMPOK_STYLES.length];
}

function evaluasiBulan(hariSetor, absenX) {
  if (hariSetor === 0 && absenX === 0) {
    return {
      label: "Kosong",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200/80",
      ringkasan: "Belum tercatat setoran maupun absen pada bulan ini.",
    };
  }
  if (hariSetor === 0 && absenX > 0) {
    return {
      label: "Libur",
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200/80",
      ringkasan: `Tidak ada setoran sama sekali (${absenX}x tercatat absen).`,
    };
  }
  if (hariSetor >= 12) {
    return {
      label: "Sangat Rajin",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      ringkasan: `Sangat disiplin, menyetor ${hariSetor} kali sepanjang bulan ini.`,
    };
  }
  if (hariSetor >= 6) {
    return {
      label: "Rutin",
      badgeClass: "bg-teal-50 text-teal-700 border-teal-200/80",
      ringkasan: `Rutin menyetor sebanyak ${hariSetor} kali pada bulan ini.`,
    };
  }
  if (hariSetor >= 3) {
    return {
      label: "Cukup Aktif",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
      ringkasan: `Setoran tergolong sedang (${hariSetor} kali setor, ${absenX}x absen).`,
    };
  }
  return {
    label: "Jarang",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200/80",
    ringkasan: `Perlu perhatian, baru menyetor ${hariSetor} kali (${absenX}x absen).`,
  };
}

function normalisasiInputSetoran(raw) {
  const clean = String(raw ?? "").trim();
  if (clean === "") return null;
  if (clean.toLowerCase() === "x") return "x";
  const angka = Number(clean.replace(",", "."));
  if (!Number.isNaN(angka) && angka >= 0) return angka;
  return undefined;
}

function statusBadgeStyle(status = "") {
  if (status === "Aktif Rutin" || status === "Aktif") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80";
  }
  if (status === "Jeda Bulan Ini" || status === "Jeda") {
    return "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80";
  }
  if (status === "Berhenti / Tidak Aktif" || status === "Nonaktif") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80";
  }
  return "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80";
}

function statusSingkat(status = "") {
  if (status === "Aktif Rutin") return "Aktif";
  if (status === "Jeda Bulan Ini") return "Jeda";
  if (status === "Berhenti / Tidak Aktif") return "Nonaktif";
  return status || "-";
}

export default function MasterPesertaPage({ stats, data, onTambahPeserta, onUpdateSetoran }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [kelompokFilter, setKelompokFilter] = useState("SEMUA");
  const [sortBy, setSortBy] = useState("id");
  const [selectedPesertaId, setSelectedPesertaId] = useState(null);
  const [expandedBulan, setExpandedBulan] = useState(null);
  const [editingCell, setEditingCell] = useState(null); // { bulanKode, tanggal, draft }

  const pushedHistoryRef = useRef(false);
  const closingViaBackRef = useRef(false);

  const rekapList = stats?.rekapPeserta || [];
  const selectedPeserta = selectedPesertaId ? rekapList.find((p) => p.id === selectedPesertaId) || null : null;

  const tutupModalPeserta = useCallback(() => {
    setSelectedPesertaId(null);
    setExpandedBulan(null);
    setEditingCell(null);
  }, []);

  const handleTutupDariTombol = useCallback(() => {
    const shouldPopHistory = pushedHistoryRef.current && !closingViaBackRef.current;
    pushedHistoryRef.current = false;
    tutupModalPeserta();

    if (shouldPopHistory && typeof window !== "undefined") {
      window.history.back();
    }
  }, [tutupModalPeserta]);

  // Kunci scroll halaman di belakang modal agar tidak ikut terscroll
  useEffect(() => {
    if (!selectedPesertaId || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedPesertaId]);

  // Sinkronisasi tombol Back HP dengan modal peserta
  useEffect(() => {
    if (!selectedPesertaId || typeof window === "undefined") return;

    if (!pushedHistoryRef.current) {
      window.history.pushState({ ...(window.history.state || {}), [MODAL_HISTORY_KEY]: selectedPesertaId }, "", window.location.href);
      pushedHistoryRef.current = true;
    }

    const handlePopState = () => {
      if (!pushedHistoryRef.current) return;
      closingViaBackRef.current = true;
      pushedHistoryRef.current = false;
      tutupModalPeserta();
      setTimeout(() => {
        closingViaBackRef.current = false;
      }, 0);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [selectedPesertaId, tutupModalPeserta]);

  const kelompokList = ["SEMUA", ...Array.from(new Set(rekapList.map((p) => p.kelompok).filter(Boolean)))];

  const list = rekapList
    .filter((p) => {
      const q = search.trim().toLowerCase();
      const mSearch =
        !q ||
        String(p.nama || "")
          .toLowerCase()
          .includes(q) ||
        String(p.id || "")
          .toLowerCase()
          .includes(q);
      const mStatus = statusFilter === "SEMUA" || p.status === statusFilter;
      const mKel = kelompokFilter === "SEMUA" || p.kelompok === kelompokFilter;
      return mSearch && mStatus && mKel;
    })
    .sort((a, b) => {
      if (sortBy === "saldo_desc") return (b.totalRibu || 0) - (a.totalRibu || 0);
      if (sortBy === "hari_desc") return (b.totalHariSetor || 0) - (a.totalHariSetor || 0);
      return (a.noLama || 0) - (b.noLama || 0);
    });

  const handleTambah = () => {
    const nama = prompt("Nama Peserta Baru (jika nama kembar, beri tanda [#2], dst):");
    if (!nama) return;
    const kelompok = prompt("Kelompok (contoh: UMUM, MA, BERAN, G, CP, SP):", "UMUM") || "UMUM";
    onTambahPeserta?.(nama.trim().toUpperCase(), kelompok.trim().toUpperCase());
  };

  const bukaModalPeserta = (peserta) => {
    setExpandedBulan(null);
    setEditingCell(null);
    setSelectedPesertaId(peserta.id);
  };

  const toggleBulan = (kodeBulan) => {
    setEditingCell(null);
    setExpandedBulan((prev) => (prev === kodeBulan ? null : kodeBulan));
  };

  const mulaiEditTanggal = (bulanKode, tanggal, currentVal) => {
    if (!onUpdateSetoran) return;
    setEditingCell({
      bulanKode,
      tanggal,
      draft: currentVal === undefined || currentVal === null ? "" : String(currentVal),
    });
  };

  const simpanEditTanggal = async (bulanKode, tanggal, draftVal) => {
    setEditingCell(null);
    if (!onUpdateSetoran || !selectedPeserta) return;

    const parsedVal = normalisasiInputSetoran(draftVal);
    if (parsedVal === undefined) {
      alert("Masukkan angka nominal (dalam ribu, misal: 5 atau 10), huruf 'x' untuk absen, atau kosongkan untuk hapus.");
      return;
    }

    const prevVal = data?.transaksi?.[bulanKode]?.[selectedPeserta.id]?.[tanggal];
    const normalizedPrev = prevVal === undefined ? null : prevVal;
    if (parsedVal === normalizedPrev) return;

    await onUpdateSetoran(bulanKode, selectedPeserta.id, tanggal, parsedVal);
  };

  return (
    <div className="space-y-3.5 pb-20 sm:pb-6">
      {/* Header Minimalis */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 truncate">Master Peserta ({rekapList.length})</h2>
          <p className="text-[11px] sm:text-xs text-slate-500 truncate">Tap peserta untuk rincian bulanan & edit kalender setoran</p>
        </div>
        <button type="button" onClick={handleTambah} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-xs font-semibold shadow-xs shrink-0 transition">
          <UserPlus className="w-3.5 h-3.5" />
          <span>Tambah</span>
        </button>
      </div>

      {/* Filter & Sort Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama atau P-001..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50/80 border border-slate-200 focus:bg-white focus:border-emerald-500 focus:outline-none text-xs sm:text-sm text-slate-800"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="Aktif Rutin">Aktif Rutin</option>
            <option value="Jeda Bulan Ini">Jeda Bulan Ini</option>
            <option value="Berhenti / Tidak Aktif">Berhenti / Tidak Aktif</option>
            <option value="Belum Pernah Setor">Belum Pernah Setor</option>
          </select>

          {/* Segmented Sort */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
            <button type="button" onClick={() => setSortBy("id")} className={`py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition ${sortBy === "id" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"}`}>
              No. ID
            </button>
            <button type="button" onClick={() => setSortBy("saldo_desc")} className={`py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition ${sortBy === "saldo_desc" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"}`}>
              Saldo
            </button>
            <button type="button" onClick={() => setSortBy("hari_desc")} className={`py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition ${sortBy === "hari_desc" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"}`}>
              Rajin
            </button>
          </div>
        </div>

        {/* Horizontal Kelompok Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {kelompokList.map((k) => {
            const active = kelompokFilter === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setKelompokFilter(k)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition ${
                  active ? "bg-slate-900 text-white" : k === "SEMUA" ? "bg-slate-100 text-slate-600 hover:bg-slate-200/70" : `${kelompokBadgeStyle(k)} hover:opacity-90`
                }`}
              >
                {k === "SEMUA" ? "Semua Kelompok" : k}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Compact List (< md) */}
      <div className="md:hidden bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-2xs">
        {list.map((p) => {
          const hariSetor = p.totalHariSetor || 0;
          const totalAbsen = p.totalAbsen || 0;
          const kelLabel = p.kelompok || "UMUM";

          return (
            <button key={p.id} type="button" onClick={() => bukaModalPeserta(p)} className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left active:bg-emerald-50/60 transition">
              <div className="min-w-0 flex items-center gap-2.5">
                <span className="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 font-mono text-[11px] font-bold whitespace-nowrap shrink-0">{p.id}</span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{p.nama}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px]">
                    <span className={`px-1.5 py-0.5 rounded-md font-bold ${kelompokBadgeStyle(kelLabel)}`}>{kelLabel}</span>
                    <span className={`px-1.5 py-0.5 rounded-md font-semibold ${hariSetor > 0 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{hariSetor}x setor</span>
                    <span className={`px-1.5 py-0.5 rounded-md font-semibold ${totalAbsen > 0 ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-500"}`}>{totalAbsen}x absen</span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-xs font-bold text-emerald-700 whitespace-nowrap">{formatRp(p.totalRibu)}</p>
                <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${statusBadgeStyle(p.status)}`}>{statusSingkat(p.status)}</span>
              </div>
            </button>
          );
        })}

        {list.length === 0 && <div className="py-10 text-center text-xs text-slate-400">Tidak ada data peserta yang cocok.</div>}
      </div>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">ID Unik</th>
              <th className="px-4 py-3">Nama Peserta</th>
              <th className="px-4 py-3">Kelompok</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total Tabungan</th>
              <th className="px-4 py-3 text-center">Hari Setor</th>
              <th className="px-4 py-3 text-center">Absen (x)</th>
              <th className="px-4 py-3">Catatan Audit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((p) => {
              const hariSetor = p.totalHariSetor || 0;
              const totalAbsen = p.totalAbsen || 0;
              const kelLabel = p.kelompok || "UMUM";

              return (
                <tr key={p.id} onClick={() => bukaModalPeserta(p)} className="hover:bg-emerald-50/50 cursor-pointer transition">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 font-mono text-xs font-bold">{p.id}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.nama}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${kelompokBadgeStyle(kelLabel)}`}>{kelLabel}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${statusBadgeStyle(p.status)}`}>{p.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700 whitespace-nowrap">{formatRp(p.totalRibu)}</td>
                  <td className="px-4 py-3 text-center whitespace-nowrap">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${hariSetor > 0 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{hariSetor}x</span>
                  </td>
                  <td className="px-4 py-3 text-center whitespace-nowrap">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${totalAbsen > 0 ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-500"}`}>{totalAbsen}x</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{p.catatanAudit}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Detail Peserta & Matriks Setoran Bulanan */}
      {selectedPeserta && (
        <div onClick={handleTutupDariTombol} className="fixed inset-0 bg-black/50 overscroll-none flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-t-3xl sm:rounded-2xl max-w-2xl w-full p-4 sm:p-6 space-y-3.5 shadow-xl max-h-[88vh] flex flex-col overscroll-contain">
            <div className="flex justify-between items-start gap-2 shrink-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono font-bold text-sky-700 bg-sky-50 ring-1 ring-sky-200/80 px-2 py-0.5 rounded">{selectedPeserta.id}</span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${kelompokBadgeStyle(selectedPeserta.kelompok)}`}>{selectedPeserta.kelompok || "UMUM"}</span>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${statusBadgeStyle(selectedPeserta.status)}`}>{statusSingkat(selectedPeserta.status)}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-1 truncate">{selectedPeserta.nama}</h3>
              </div>
              <button type="button" onClick={handleTutupDariTombol} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-2.5 sm:p-3 rounded-xl shrink-0 border border-slate-200/70">
              <div>
                <p className="text-[10px] sm:text-[11px] text-slate-500">Total Saldo</p>
                <p className="font-bold text-emerald-700 text-xs sm:text-base">{formatRp(selectedPeserta.totalRibu)}</p>
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] text-slate-500">Hari Setor</p>
                <p className="font-bold text-emerald-700 text-xs sm:text-base">{selectedPeserta.totalHariSetor} Hari</p>
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] text-slate-500">Absen (x)</p>
                <p className={`font-bold text-xs sm:text-base ${(selectedPeserta.totalAbsen || 0) > 0 ? "text-rose-700" : "text-slate-600"}`}>{selectedPeserta.totalAbsen} Kali</p>
              </div>
            </div>

            <div className="space-y-2 overflow-y-auto overscroll-contain touch-pan-y pr-0.5 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-slate-700 uppercase">Rincian Per Bulan</p>
                <span className="text-[10px] sm:text-[11px] text-slate-400">Tap bulan lalu tap tanggal untuk edit</span>
              </div>

              {(data?.daftarBulan || []).map((b) => {
                const tglMap = data?.transaksi?.[b.kode]?.[selectedPeserta.id] || {};
                const jumlahHari = Number(b.hari) || 31;

                let hariSetorBulan = 0;
                let absenBulan = 0;
                let totalRibuBulan = 0;

                for (let t = 1; t <= jumlahHari; t++) {
                  const val = tglMap[t];
                  if (val === "x" || val === "X") {
                    absenBulan += 1;
                  } else if (typeof val === "number" && val > 0) {
                    hariSetorBulan += 1;
                    totalRibuBulan += val;
                  }
                }

                const nominalTampil = totalRibuBulan > 0 ? totalRibuBulan : selectedPeserta.perBulan?.[b.kode] || 0;
                const hasilEvaluasi = evaluasiBulan(hariSetorBulan, absenBulan);
                const isExpanded = expandedBulan === b.kode;

                return (
                  <div key={b.kode} className={`rounded-xl border ${isExpanded ? "border-emerald-300 bg-emerald-50/20" : "border-slate-200/80 bg-white"}`}>
                    <button type="button" onClick={() => toggleBulan(b.kode)} className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-slate-50/80 rounded-xl">
                      <div className="min-w-0 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold text-slate-800 text-xs sm:text-sm truncate">{b.label}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${hasilEvaluasi.badgeClass}`}>{hasilEvaluasi.label}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[11px] font-semibold hidden sm:inline ${hariSetorBulan > 0 ? "text-emerald-700" : "text-slate-400"}`}>{hariSetorBulan}x setor</span>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">{formatRp(nominalTampil)}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-3 pb-3 pt-1.5 border-t border-slate-200/80 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 bg-white p-2.5 rounded-xl border border-slate-200/80 text-[11px] sm:text-xs">
                          <div className="text-slate-600">
                            <span className="font-semibold text-slate-800">{b.label}: </span>
                            {hasilEvaluasi.ringkasan}
                          </div>
                          <div className="flex items-center gap-3 shrink-0 font-semibold">
                            <span className="text-emerald-700">Setor: {hariSetorBulan}x</span>
                            <span className={absenBulan > 0 ? "text-rose-700" : "text-slate-500"}>Absen: {absenBulan}x</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-7 gap-1">
                          {Array.from({ length: jumlahHari }, (_, idx) => idx + 1).map((tgl) => {
                            const val = tglMap[tgl];
                            const isSetor = typeof val === "number" && val > 0;
                            const isAbsen = val === "x" || val === "X";
                            const isEditing = editingCell?.bulanKode === b.kode && editingCell?.tanggal === tgl;

                            if (isEditing) {
                              return (
                                <div key={tgl} className="rounded-lg p-1 text-center border-2 border-emerald-500 bg-white flex flex-col justify-between min-h-[42px]">
                                  <span className="text-[9px] font-semibold text-emerald-700">{tgl}</span>
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editingCell.draft}
                                    placeholder="rb/x"
                                    onChange={(e) => setEditingCell((prev) => ({ ...prev, draft: e.target.value }))}
                                    onBlur={() => simpanEditTanggal(b.kode, tgl, editingCell.draft)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        simpanEditTanggal(b.kode, tgl, editingCell.draft);
                                      } else if (e.key === "Escape") {
                                        setEditingCell(null);
                                      }
                                    }}
                                    className="w-full text-center text-[11px] font-bold text-slate-900 bg-emerald-50 rounded px-0.5 py-0.5 focus:outline-none"
                                  />
                                </div>
                              );
                            }

                            return (
                              <button
                                key={tgl}
                                type="button"
                                onClick={() => mulaiEditTanggal(b.kode, tgl, val)}
                                className={`rounded-lg p-1 text-center border flex flex-col justify-between min-h-[42px] ${
                                  isSetor ? "bg-emerald-50 border-emerald-200 text-emerald-900" : isAbsen ? "bg-rose-50 border-rose-200 text-rose-700" : "bg-slate-50/70 border-slate-200/70 text-slate-400"
                                }`}
                              >
                                <span className="text-[9px] font-semibold opacity-75">{tgl}</span>
                                <span className="text-[11px] font-bold leading-tight">{isSetor ? `${val}rb` : isAbsen ? "x" : "-"}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-500">
                          <div className="flex items-center gap-2.5">
                            <span className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded bg-emerald-100 border border-emerald-300 inline-block" />
                              Setor
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded bg-rose-100 border border-rose-200 inline-block" />
                              Absen
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded bg-slate-100 border border-slate-200 inline-block" />
                              Kosong
                            </span>
                          </div>
                          <span>Angka (rb), `x`, atau kosongkan</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
