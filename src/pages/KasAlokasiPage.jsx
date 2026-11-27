import { AlertCircle, CheckCircle, Plus } from "lucide-react";
import { useState } from "react";
import { formatRp } from "../utils/excelService";

export default function KasAlokasiPage({ data, stats, onTambahKas, onToggleStatusKas }) {
  const [kategori, setKategori] = useState("Rekening Bank");
  const [keterangan, setKeterangan] = useState("");
  const [nominalRibu, setNominalRibu] = useState("");
  const [status, setStatus] = useState("Terkonfirmasi");
  const [catatan, setCatatan] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!keterangan || !nominalRibu) return;
    onTambahKas({
      kategori,
      keterangan: keterangan.trim(),
      nominalRibu: Number(nominalRibu),
      status,
      catatan: catatan.trim() || "-",
    });
    setKeterangan("");
    setNominalRibu("");
    setCatatan("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-900">Buku Besar Kas, Rekening Bank & Inventaris Sembako</h2>
        <p className="text-xs text-slate-500">Rekonsiliasi neraca kas teralokasi terhadap total setoran masuk peserta</p>
      </div>

      {/* Ringkasan Rekonsiliasi */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500 font-semibold">TOTAL SETORAN PESERTA</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{formatRp(stats.totalSetoranRibu)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500 font-semibold">TOTAL DANA & STOK TERALOKASI</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">{formatRp(stats.totalAlokasiRibu)}</p>
        </div>
        <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200">
          <p className="text-xs text-amber-800 font-semibold">SELISIH BELUM TERALOKASI</p>
          <p className="text-xl font-bold text-amber-900 mt-1">{formatRp(stats.selisihKasRibu)}</p>
        </div>
      </div>

      {/* Tabel 8+ Pos Alokasi */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Kategori Alokasi</th>
              <th className="px-4 py-3">Pos / Keterangan Dana</th>
              <th className="px-4 py-3 text-right">Nominal (Ribu)</th>
              <th className="px-4 py-3 text-right">Nominal (Rp)</th>
              <th className="px-4 py-3">Status Verifikasi</th>
              <th className="px-4 py-3">Catatan Sumber</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.kasAlokasi.map((item) => (
              <tr key={item.kode} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-bold text-slate-700">{item.kode}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{item.kategori}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{item.keterangan}</td>
                <td className="px-4 py-3 text-right font-mono">{item.nominalRibu.toLocaleString("id-ID")}</td>
                <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatRp(item.nominalRibu)}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => onToggleStatusKas(item.kode)}
                    title="Klik untuk ubah status verifikasi"
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${item.status === "Terkonfirmasi" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
                  >
                    {item.status === "Terkonfirmasi" ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                    {item.status}
                  </button>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{item.catatan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Form Tambah Pos Alokasi Baru */}
      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Tambah Pos Kas / Stok Barang / Pengeluaran Baru</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select value={kategori} onChange={(e) => setKategori(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option>Rekening Bank</option>
            <option>Simpanan Luar / Piutang</option>
            <option>Kas Tunai</option>
            <option>Stok Barang Sembako</option>
            <option>Pengeluaran / Pinjaman</option>
          </select>

          <input type="text" placeholder="Keterangan (misal: Stok Minyak Goreng)" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" required />

          <input type="number" placeholder="Nominal (Ribu Rp, misal: 5000)" value={nominalRibu} onChange={(e) => setNominalRibu(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" required />

          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option>Terkonfirmasi</option>
            <option>Perlu Bukti/Kwitansi</option>
          </select>

          <button type="submit" className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">
            <Plus className="w-4 h-4" />
            Simpan Pos
          </button>
        </div>
        <input type="text" placeholder="Catatan sumber / kwitansi (opsional)..." value={catatan} onChange={(e) => setCatatan(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
      </form>
    </div>
  );
}
