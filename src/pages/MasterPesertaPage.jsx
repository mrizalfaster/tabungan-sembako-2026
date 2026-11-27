import { Search, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { formatRp } from "../utils/excelService";

export default function MasterPesertaPage({ stats, data, onTambahPeserta }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [kelompokFilter, setKelompokFilter] = useState("SEMUA");
  const [sortBy, setSortBy] = useState("id"); // 'id' | 'saldo_desc' | 'hari_desc'
  const [selectedPeserta, setSelectedPeserta] = useState(null);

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

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">Master Data 163 Peserta</h2>
          <p className="text-xs text-slate-500">Klik nama peserta untuk melihat rincian tabungan per bulan</p>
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
              <tr key={p.id} onClick={() => setSelectedPeserta(p)} className="hover:bg-emerald-50/50 cursor-pointer transition">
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

      {/* Modal Detail Peserta */}
      {selectedPeserta && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {selectedPeserta.id} • Kelompok {selectedPeserta.kelompok}
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedPeserta.nama}</h3>
              </div>
              <button onClick={() => setSelectedPeserta(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-3 rounded-xl">
              <div>
                <p className="text-[11px] text-slate-500">Total Saldo</p>
                <p className="font-bold text-emerald-700 text-sm">{formatRp(selectedPeserta.totalRibu)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Hari Setor</p>
                <p className="font-bold text-slate-900 text-sm">{selectedPeserta.totalHariSetor} Hari</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Absen (x)</p>
                <p className="font-bold text-amber-700 text-sm">{selectedPeserta.totalAbsen} Kali</p>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              <p className="text-xs font-bold text-slate-700 uppercase">Rincian Akumulasi Per Bulan</p>
              {data.daftarBulan.map((b) => (
                <div key={b.kode} className="flex justify-between items-center text-sm py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">{b.label}</span>
                  <span className="font-bold text-slate-900">{formatRp(selectedPeserta.perBulan[b.kode] || 0)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
