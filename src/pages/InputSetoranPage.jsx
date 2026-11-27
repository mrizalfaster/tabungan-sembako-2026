import { Calendar, Grid, PlusCircle, Search, Smartphone } from "lucide-react";
import { useState } from "react";
import { formatRp } from "../utils/excelService";

export default function InputSetoranPage({ data, onUpdateSetoran, onTambahBulan }) {
  const [selectedBulan, setSelectedBulan] = useState(data.daftarBulan[data.daftarBulan.length - 1]?.kode || "NOVEMBER_2026");
  const [selectedTgl, setSelectedTgl] = useState(1);
  const [search, setSearch] = useState("");
  const [filterKelompok, setFilterKelompok] = useState("SEMUA");
  const [viewMode, setViewMode] = useState("cepat"); // 'cepat' (HP/Harian) | 'matriks' (Tabel 31 hari)
  const [customVal, setCustomVal] = useState({});

  const kelompokList = ["SEMUA", ...Array.from(new Set(data.pesertaList.map((p) => p.kelompok)))];
  const transaksiBulan = data.transaksi[selectedBulan] || {};

  const filteredPeserta = data.pesertaList.filter((p) => {
    const matchNama = p.nama.toLowerCase().includes(search.toLowerCase()) || p.id.toLowerCase().includes(search.toLowerCase());
    const matchKel = filterKelompok === "SEMUA" || p.kelompok === filterKelompok;
    return matchNama && matchKel;
  });

  // Hitung total pada tanggal terpilih
  const totalHariIniRibu = data.pesertaList.reduce((acc, p) => {
    const v = transaksiBulan[p.id]?.[selectedTgl];
    return typeof v === "number" ? acc + v : acc;
  }, 0);

  const handleBuatBulanBaru = () => {
    const nama = prompt("Masukkan Kode Bulan Baru (contoh: DESEMBER_2026 atau JANUARI_2027):");
    if (!nama) return;
    const kodeBersih = nama.trim().toUpperCase().replace(/\s+/g, "_");
    onTambahBulan(kodeBersih);
    setSelectedBulan(kodeBersih);
  };

  return (
    <div className="space-y-5">
      {/* Header & Kontrol Bulan */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">Buku Setoran Harian</h2>
          <p className="text-xs text-slate-500">
            Satuan dalam Ribu Rupiah (isi <b>2</b> = Rp 2.000, klik <b>x</b> jika libur/absen)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={selectedBulan} onChange={(e) => setSelectedBulan(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800">
            {data.daftarBulan.map((b) => (
              <option key={b.kode} value={b.kode}>
                {b.label} ({b.kode})
              </option>
            ))}
          </select>

          <button onClick={handleBuatBulanBaru} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
            <PlusCircle className="w-4 h-4" />
            Buka Bulan Baru
          </button>
        </div>
      </div>

      {/* Mode Switcher + Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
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
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span className="text-xs font-semibold text-emerald-900">Tanggal:</span>
              <select value={selectedTgl} onChange={(e) => setSelectedTgl(Number(e.target.value))} className="bg-white border border-emerald-300 rounded-lg px-2 py-1 text-xs font-bold text-emerald-900">
                {Array.from({ length: 31 }, (_, i) => i + 1).map((t) => (
                  <option key={t} value={t}>
                    Tgl {t}
                  </option>
                ))}
              </select>
              <span className="text-xs font-bold text-emerald-800 ml-2">
                Total Tgl {selectedTgl}: {formatRp(totalHariIniRibu)}
              </span>
            </div>
          )}
        </div>

        {/* Pencarian & Filter Kelompok */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input type="text" placeholder="Cari nama peserta atau ID (misal: MB YANI, P-005)..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <select value={filterKelompok} onChange={(e) => setFilterKelompok(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            {kelompokList.map((k) => (
              <option key={k} value={k}>
                Kelompok: {k}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* MODE 1: INPUT CEPAT HARIAN (RAMAH HP) */}
      {viewMode === "cepat" && (
        <div className="space-y-2.5">
          {filteredPeserta.map((p) => {
            const harian = transaksiBulan[p.id] || {};
            const nilaiHariIni = harian[selectedTgl] ?? "";
            const totalBulanPeserta = Object.values(harian).reduce((a, v) => (typeof v === "number" ? a + v : a), 0);

            return (
              <div key={p.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">{p.id}</span>
                    <span className="font-bold text-slate-900 text-sm">{p.nama}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">{p.kelompok}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Total {selectedBulan}: <span className="font-semibold text-emerald-700">{formatRp(totalBulanPeserta)}</span>
                  </p>
                </div>

                {/* Tombol Nominal Cepat */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[2, 4, 5, 10].map((nom) => (
                    <button
                      key={nom}
                      onClick={() => onUpdateSetoran(selectedBulan, p.id, selectedTgl, nom)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${nilaiHariIni === nom ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200"}`}
                    >
                      +{nom}rb
                    </button>
                  ))}

                  <button
                    onClick={() => onUpdateSetoran(selectedBulan, p.id, selectedTgl, "x")}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${nilaiHariIni === "x" ? "bg-amber-500 text-white border-amber-500" : "bg-slate-50 hover:bg-amber-50 text-amber-700 border-slate-200"}`}
                  >
                    x
                  </button>

                  {/* Input Custom */}
                  <input
                    type="number"
                    placeholder="Lain..."
                    value={customVal[p.id] ?? (typeof nilaiHariIni === "number" ? nilaiHariIni : "")}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomVal((prev) => ({ ...prev, [p.id]: val }));
                      onUpdateSetoran(selectedBulan, p.id, selectedTgl, val === "" ? null : Number(val));
                    }}
                    className="w-16 px-2 py-1.5 rounded-xl border border-slate-300 text-xs text-center font-bold"
                  />

                  {nilaiHariIni !== "" && (
                    <button
                      onClick={() => {
                        setCustomVal((prev) => ({ ...prev, [p.id]: "" }));
                        onUpdateSetoran(selectedBulan, p.id, selectedTgl, null);
                      }}
                      className="text-[11px] text-rose-600 hover:underline px-1"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODE 2: MATRIKS 31 HARI (SEPERTI BUKU KAS EXCEL) */}
      {viewMode === "matriks" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="text-xs border-collapse w-full">
            <thead className="bg-slate-900 text-white sticky top-0">
              <tr>
                <th className="p-2 text-left sticky left-0 bg-slate-900 z-10 min-w-[65px]">ID</th>
                <th className="p-2 text-left sticky left-[65px] bg-slate-900 z-10 min-w-[150px]">Nama</th>
                {Array.from({ length: 31 }, (_, i) => (
                  <th key={i} className="p-1.5 text-center min-w-[36px] border-l border-slate-700">
                    {i + 1}
                  </th>
                ))}
                <th className="p-2 text-right bg-emerald-900 min-w-[75px]">Total (rb)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredPeserta.map((p) => {
                const harian = transaksiBulan[p.id] || {};
                const tot = Object.values(harian).reduce((a, v) => (typeof v === "number" ? a + v : a), 0);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-2 font-mono font-bold sticky left-0 bg-white border-r">{p.id}</td>
                    <td className="p-2 font-semibold sticky left-[65px] bg-white border-r truncate max-w-[150px]">{p.nama}</td>
                    {Array.from({ length: 31 }, (_, i) => {
                      const tgl = i + 1;
                      const v = harian[tgl] ?? "";
                      return (
                        <td key={tgl} className={`p-0.5 text-center border-l ${v === "x" ? "bg-amber-100 text-amber-800" : typeof v === "number" ? "bg-emerald-50 font-bold text-emerald-800" : ""}`}>
                          <input
                            type="text"
                            value={v}
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              if (raw === "") onUpdateSetoran(selectedBulan, p.id, tgl, null);
                              else if (raw.toLowerCase() === "x") onUpdateSetoran(selectedBulan, p.id, tgl, "x");
                              else if (!isNaN(Number(raw))) onUpdateSetoran(selectedBulan, p.id, tgl, Number(raw));
                            }}
                            className="w-8 text-center bg-transparent focus:bg-white focus:outline-emerald-500 py-1"
                          />
                        </td>
                      );
                    })}
                    <td className="p-2 text-right font-bold text-emerald-700 bg-emerald-50/50">{tot}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
