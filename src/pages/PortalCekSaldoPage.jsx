import { Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { formatRp } from "../utils/excelService";

export default function PortalCekSaldoPage({ stats, data }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("P-002"); // default contoh MB YANI

  const matches = query.trim() ? stats.rekapPeserta.filter((p) => p.nama.toLowerCase().includes(query.toLowerCase()) || p.id.toLowerCase().includes(query.toLowerCase())) : [];

  const peserta = stats.rekapPeserta.find((p) => p.id === selectedId) || stats.rekapPeserta[0];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" />
          Portal Cek Saldo Tabungan Sembako 2026
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Cek Riwayat & Total Tabungan Anda</h2>
        <p className="text-xs text-slate-500">
          Ketik nama Anda atau nomor ID peserta (contoh: <b>MB YANI</b> atau <b>P-005</b>)
        </p>
      </div>

      {/* Kotak Pencarian Peserta */}
      <div className="relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ketik nama peserta di sini..."
          className="w-full pl-12 pr-4 py-3 rounded-2xl border border-slate-300 bg-white shadow-sm text-sm font-medium focus:outline-emerald-600"
        />

        {matches.length > 0 && (
          <div className="mt-1 bg-white border border-slate-200 rounded-2xl shadow-lg max-h-56 overflow-y-auto divide-y">
            {matches.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setSelectedId(m.id);
                  setQuery("");
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-emerald-50 flex justify-between items-center text-sm"
              >
                <span>
                  <b className="font-mono text-emerald-700 mr-2">{m.id}</b>
                  {m.nama} <span className="text-xs text-slate-400">({m.kelompok})</span>
                </span>
                <span className="font-bold text-slate-900">{formatRp(m.totalRibu)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Kartu Hasil Saldo */}
      {peserta && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-slate-900 text-white p-6">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-mono bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full">
                  ID: {peserta.id} • Kelompok {peserta.kelompok}
                </span>
                <h3 className="text-2xl font-bold mt-2">{peserta.nama}</h3>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-white/10 font-semibold">{peserta.status}</span>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-800 flex justify-between items-end">
              <div>
                <p className="text-xs text-slate-400">Total Akumulasi Tabungan</p>
                <p className="text-3xl font-extrabold text-emerald-400 mt-0.5">{formatRp(peserta.totalRibu)}</p>
              </div>
              <div className="text-right text-xs text-slate-300">
                <p>
                  Total Setor: <b>{peserta.totalHariSetor} hari</b>
                </p>
                <p>
                  Libur / Absen (x): <b>{peserta.totalAbsen}x</b>
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-3">
            <h4 className="text-xs font-bold uppercase text-slate-500">Rincian Setoran Bulanan (2026)</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {data.daftarBulan.map((b) => (
                <div key={b.kode} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-500">{b.label}</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{formatRp(peserta.perBulan[b.kode] || 0)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
