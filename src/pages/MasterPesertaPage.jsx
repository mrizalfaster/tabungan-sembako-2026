import { Calendar, ChevronDown, ChevronUp, Search, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { formatRp } from "../utils/excelService";

// Evaluasi status kedisiplinan/keaktifan peserta pada bulan tertentu
function evaluasiBulan(hariSetor, absenX) {
  if (hariSetor === 0 && absenX === 0) {
    return {
      label: "Tidak Ada Setoran",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
      ringkasan: "Belum tercatat setoran maupun absen pada bulan ini.",
    };
  }
  if (hariSetor === 0 && absenX > 0) {
    return {
      label: "Libur / Malas",
      badgeClass: "bg-rose-100 text-rose-700 border-rose-200",
      ringkasan: `Tidak ada setoran sama sekali (${absenX}x tercatat absen).`,
    };
  }
  if (hariSetor >= 12) {
    return {
      label: "Sangat Rajin",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
      ringkasan: `Sangat disiplin, menyetor ${hariSetor} kali sepanjang bulan ini.`,
    };
  }
  if (hariSetor >= 6) {
    return {
      label: "Rajin / Rutin",
      badgeClass: "bg-teal-100 text-teal-800 border-teal-200",
      ringkasan: `Rutin menyetor sebanyak ${hariSetor} kali pada bulan ini.`,
    };
  }
  if (hariSetor >= 3) {
    return {
      label: "Cukup Aktif",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
      ringkasan: `Setoran tergolong sedang (${hariSetor} kali setor, ${absenX}x absen).`,
    };
  }
  return {
    label: "Jarang / Malas",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
    ringkasan: `Perlu perhatian, baru menyetor ${hariSetor} kali (${absenX}x absen).`,
  };
}

export default function MasterPesertaPage({ stats, data, onTambahPeserta }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [kelompokFilter, setKelompokFilter] = useState("SEMUA");
  const [sortBy, setSortBy] = useState("id"); // 'id' | 'saldo_desc' | 'hari_desc'
  const [selectedPeserta, setSelectedPeserta] = useState(null);
  const [expandedBulan, setExpandedBulan] = useState(null);

  const kelompokList = ["SEMUA", ...Array.from(new Set(stats.rekapPeserta.map((p) => p.kelompok)))];

  const list = stats.rekapPeserta
    .filter((p) => {
      const mSearch = p.nama.toLowerCase().includes(search.toLowerCase()) || p.id.toLowerCase().includes(search.toLowerCase());
      const mStatus = statusFilter === "SEMUA" || p.status === statusFilter;
      const mKel = kelompokFilter === "SEMUA" || p.kelompok === kelompokFilter;
      return mSearch && mStatus && mKel;
    })
    .sort((a, b) => {
      if (sortBy === "saldo_desc") return b.totalRibu - a.totalRibu;
      if (sortBy === "hari_desc") return b.totalHariSetor - a.totalHariSetor;
      return a.noLama - b.noLama;
    });

  const handleTambah = () => {
    const nama = prompt("Nama Peserta Baru (jika nama kembar, beri tanda [#2], dst):");
    if (!nama) return;
    const kelompok = prompt("Kelompok (contoh: UMUM, MA, BERAN, G, CP, SP):", "UMUM") || "UMUM";
    onTambahPeserta(nama.trim().toUpperCase(), kelompok.trim().toUpperCase());
  };

  const bukaModalPeserta = (peserta) => {
    setSelectedPeserta(peserta);
    setExpandedBulan(null);
  };

  const toggleBulan = (kodeBulan) => {
    setExpandedBulan((prev) => (prev === kodeBulan ? null : kodeBulan));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">Master Data {stats.rekapPeserta.length} Peserta</h2>
          <p className="text-xs text-slate-500">Klik nama peserta untuk melihat rincian tabungan & kalender setoran per bulan</p>
        </div>
        <button onClick={handleTambah} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold self-start">
          <UserPlus className="w-4 h-4" />
          Tambah Peserta Baru
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input type="text" placeholder="Cari nama / ID..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
          <option value="SEMUA">Semua Status Keaktifan</option>
          <option value="Aktif Rutin">Aktif Rutin</option>
          <option value="Jeda Bulan Ini">Jeda Bulan Ini</option>
          <option value="Berhenti / Tidak Aktif">Berhenti / Tidak Aktif</option>
          <option value="Belum Pernah Setor">Belum Pernah Setor</option>
        </select>

        <select value={kelompokFilter} onChange={(e) => setKelompokFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
          {kelompokList.map((k) => (
            <option key={k} value={k}>
              Kelompok: {k}
            </option>
          ))}
        </select>

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
          <option value="id">Urut: Nomor ID (P-001)</option>
          <option value="saldo_desc">Urut: Saldo Terbesar</option>
          <option value="hari_desc">Urut: Paling Rajin Setor</option>
        </select>
      </div>

      {/* Tabel Master */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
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
            {list.map((p) => (
              <tr key={p.id} onClick={() => bukaModalPeserta(p)} className="hover:bg-emerald-50/50 cursor-pointer transition">
                <td className="px-4 py-3 font-mono font-bold text-slate-700">{p.id}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{p.nama}</td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 font-medium">{p.kelompok}</span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      p.status === "Aktif Rutin" ? "bg-emerald-100 text-emerald-800" : p.status === "Jeda Bulan Ini" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatRp(p.totalRibu)}</td>
                <td className="px-4 py-3 text-center">{p.totalHariSetor}x</td>
                <td className="px-4 py-3 text-center text-amber-700">{p.totalAbsen}x</td>
                <td className="px-4 py-3 text-xs text-slate-500">{p.catatanAudit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Detail Peserta & Matriks Setoran Bulanan */}
      {selectedPeserta && (
        <div onClick={() => setSelectedPeserta(null)} className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-xl max-h-[90vh] flex flex-col">
            {/* Header Modal */}
            <div className="flex justify-between items-start shrink-0">
              <div>
                <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {selectedPeserta.id} • Kelompok {selectedPeserta.kelompok}
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedPeserta.nama}</h3>
              </div>
              <button onClick={() => setSelectedPeserta(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Ringkasan Keseluruhan */}
            <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-3 rounded-xl shrink-0 border border-slate-100">
              <div>
                <p className="text-[11px] text-slate-500">Total Saldo</p>
                <p className="font-bold text-emerald-700 text-sm sm:text-base">{formatRp(selectedPeserta.totalRibu)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Hari Setor</p>
                <p className="font-bold text-slate-900 text-sm sm:text-base">{selectedPeserta.totalHariSetor} Hari</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Absen (x)</p>
                <p className="font-bold text-amber-700 text-sm sm:text-base">{selectedPeserta.totalAbsen} Kali</p>
              </div>
            </div>

            {/* Daftar Bulan (Accordion dengan Matriks Tanggalan) */}
            <div className="space-y-2 overflow-y-auto pr-1 flex-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700 uppercase">Rincian Akumulasi Per Bulan</p>
                <span className="text-[11px] text-slate-400">Klik bulan untuk buka tanggalan setor</span>
              </div>

              {data.daftarBulan.map((b) => {
                const tglMap = data.transaksi?.[b.kode]?.[selectedPeserta.id] || {};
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

                // Gunakan rekap_lama jika log harian belum ada namun rekap bulanan tercatat
                const nominalTampil = totalRibuBulan > 0 ? totalRibuBulan : selectedPeserta.perBulan?.[b.kode] || 0;
                const hasilEvaluasi = evaluasiBulan(hariSetorBulan, absenBulan);
                const isExpanded = expandedBulan === b.kode;

                return (
                  <div key={b.kode} className={`rounded-xl border transition ${isExpanded ? "border-emerald-300 bg-emerald-50/20" : "border-slate-200 bg-white"}`}>
                    {/* Baris Bulan (Klik untuk Expand/Collapse) */}
                    <button type="button" onClick={() => toggleBulan(b.kode)} className="w-full flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-slate-50/80 rounded-xl transition">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold text-slate-800 text-sm">{b.label}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${hasilEvaluasi.badgeClass}`}>{hasilEvaluasi.label}</span>
                      </div>

                      <div className="flex items-center gap-3 ml-auto">
                        <span className="text-xs text-slate-500 hidden sm:inline">{hariSetorBulan}x setor</span>
                        <span className="font-bold text-slate-900 text-sm">{formatRp(nominalTampil)}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </div>
                    </button>

                    {/* Detail Matriks Tanggalan Khusus Peserta Pada Bulan Ini */}
                    {isExpanded && (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-200/80 space-y-3">
                        {/* Kesimpulan & Statistik Bulan Ini */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="font-bold text-slate-700">Evaluasi Bulan {b.label}: </span>
                            <span className="text-slate-600">{hasilEvaluasi.ringkasan}</span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 font-semibold">
                            <span className="text-emerald-700">Setor: {hariSetorBulan}x</span>
                            <span className="text-amber-700">Absen: {absenBulan}x</span>
                          </div>
                        </div>

                        {/* Grid Matriks Tanggal 1 - 31 */}
                        <div className="grid grid-cols-7 gap-1.5">
                          {Array.from({ length: jumlahHari }, (_, idx) => idx + 1).map((tgl) => {
                            const val = tglMap[tgl];
                            const isSetor = typeof val === "number" && val > 0;
                            const isAbsen = val === "x" || val === "X";

                            return (
                              <div
                                key={tgl}
                                title={isSetor ? `Tgl ${tgl}: Setor ${val} rb (${formatRp(val)})` : isAbsen ? `Tgl ${tgl}: Absen / Libur (x)` : `Tgl ${tgl}: Tidak ada catatan`}
                                className={`rounded-lg p-1.5 text-center border flex flex-col justify-between min-h-[48px] ${
                                  isSetor ? "bg-emerald-50 border-emerald-300 text-emerald-900" : isAbsen ? "bg-rose-50 border-rose-200 text-rose-700" : "bg-slate-50/70 border-slate-200/70 text-slate-400"
                                }`}
                              >
                                <span className="text-[10px] font-semibold opacity-75">Tgl {tgl}</span>
                                <span className="text-xs font-bold leading-tight mt-0.5">{isSetor ? `${val}rb` : isAbsen ? "x" : "-"}</span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Legenda Warna Matriks */}
                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                          <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />
                            Setor (nominal dalam ribu)
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-rose-100 border border-rose-200 inline-block" />
                            Absen / Tidak Setor (`x`)
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" />
                            Kosong (`-`)
                          </span>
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
