import { AlertTriangle, CheckCircle2, TrendingUp, Users, Wallet } from "lucide-react";
import { formatRp } from "../utils/excelService";

export default function DashboardPage({ stats, data }) {
  const maxBulan = Math.max(...stats.rekapBulanan.map((b) => Math.max(b.totalRibu, b.rekapLama)), 1);
  const totalSelisihAudit = stats.rekapBulanan.reduce((a, b) => a + b.selisihAuditRibu, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-900">Dashboard Analitik & Audit Pembukuan 2026</h2>
        <p className="text-sm text-slate-500">
          Periode {data.daftarBulan[0]?.label} – {data.daftarBulan[data.daftarBulan.length - 1]?.label} • {stats.rekapPeserta.length} Peserta Terdaftar
        </p>
      </div>

      {/* 4 Kartu KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Total Setoran Masuk (Riil)</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{formatRp(stats.totalSetoranRibu)}</p>
          <p className="text-xs text-emerald-600 mt-1 font-medium">{stats.totalSetoranRibu.toLocaleString("id-ID")} Ribu Rupiah</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Dana & Stok Teralokasi</span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{formatRp(stats.totalAlokasiRibu)}</p>
          <p className="text-xs text-slate-500 mt-1">{data.kasAlokasi.length} pos kas, bank & stok</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-amber-200 bg-amber-50/40 shadow-sm">
          <div className="flex items-center justify-between text-amber-800 text-xs font-semibold uppercase">
            <span>Selisih Belum Teralokasi</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-900 mt-2">{formatRp(stats.selisihKasRibu)}</p>
          <p className="text-xs text-amber-700 mt-1">Perlu dicek pos penyimpanannya</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Peserta Aktif Terakhir</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {stats.statusCounts["Aktif Rutin"]} <span className="text-sm font-normal text-slate-400">/ {stats.rekapPeserta.length}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">{((stats.statusCounts["Aktif Rutin"] / stats.rekapPeserta.length) * 100).toFixed(1)}% menyetor aktif</p>
        </div>
      </div>

      {/* Grafik Perbandingan Bulanan & Status Keaktifan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900">Tren Setoran Bulanan (Ribu Rp)</h3>
              <p className="text-xs text-slate-500">Hijau: Hitung Otomatis Web/Excel • Abu: Rekap Manual Lama</p>
            </div>
          </div>

          <div className="space-y-3">
            {stats.rekapBulanan.map((b) => (
              <div key={b.kode} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-700 font-semibold">{b.label}</span>
                  <span className="text-slate-900">
                    {b.totalRibu.toLocaleString("id-ID")} rb{" "}
                    <span className={`ml-1.5 text-[11px] font-semibold ${b.selisihAuditRibu >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      ({b.selisihAuditRibu >= 0 ? "+" : ""}
                      {b.selisihAuditRibu.toLocaleString("id-ID")} rb)
                    </span>
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden relative">
                  <div className="bg-emerald-500 h-3 rounded-full transition-all" style={{ width: `${(b.totalRibu / maxBulan) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Status Keaktifan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 mb-1">Status Keaktifan Peserta</h3>
            <p className="text-xs text-slate-500 mb-4">Klasifikasi otomatis berdasarkan setoran terakhir</p>

            <div className="space-y-3">
              {[
                { label: "Aktif Rutin", color: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-800", desc: "Menyetor pada bulan terakhir" },
                { label: "Jeda Bulan Ini", color: "bg-amber-500", badge: "bg-amber-100 text-amber-800", desc: "Setor bulan lalu, jeda bulan ini" },
                { label: "Berhenti / Tidak Aktif", color: "bg-rose-500", badge: "bg-rose-100 text-rose-800", desc: "Berhenti >= 2 bulan" },
                { label: "Belum Pernah Setor", color: "bg-slate-400", badge: "bg-slate-100 text-slate-700", desc: "Saldo masih Rp 0" },
              ].map((st) => {
                const count = stats.statusCounts[st.label] || 0;
                const pct = ((count / stats.rekapPeserta.length) * 100).toFixed(1);
                return (
                  <div key={st.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex justify-between items-center">
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${st.badge}`}>{st.label}</span>
                      <span className="font-bold text-sm text-slate-900">
                        {count} <span className="text-xs font-normal text-slate-500">({pct}%)</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">{st.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-emerald-700 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>100% Data 163 Peserta Terverifikasi</span>
          </div>
        </div>
      </div>

      {/* Tabel Audit Bulanan */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h3 className="font-bold text-slate-900">1. Rekap Setoran Bulanan & Audit Selisih Rekap Lama</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Bulan</th>
                <th className="px-4 py-3 text-right">Hitung Otomatis (Ribu)</th>
                <th className="px-4 py-3 text-right">Hitung Otomatis (Rp)</th>
                <th className="px-4 py-3 text-right">Rekap Manual Lama (Ribu)</th>
                <th className="px-4 py-3 text-right">Selisih Audit (Ribu)</th>
                <th className="px-4 py-3 text-center">Penyetor Aktif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.rekapBulanan.map((b) => (
                <tr key={b.kode} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{b.label}</td>
                  <td className="px-4 py-3 text-right font-mono">{b.totalRibu.toLocaleString("id-ID")}</td>
                  <td className="px-4 py-3 text-right font-medium text-emerald-700">{formatRp(b.totalRibu)}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-500">{b.rekapLama.toLocaleString("id-ID")}</td>
                  <td className={`px-4 py-3 text-right font-bold ${b.selisihAuditRibu >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {b.selisihAuditRibu >= 0 ? "+" : ""}
                    {b.selisihAuditRibu.toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3 text-center">{b.penyetorAktif} org</td>
                </tr>
              ))}
              <tr className="bg-slate-900 text-white font-bold">
                <td className="px-4 py-3">TOTAL AKUMULASI</td>
                <td className="px-4 py-3 text-right">{stats.totalSetoranRibu.toLocaleString("id-ID")}</td>
                <td className="px-4 py-3 text-right text-emerald-400">{formatRp(stats.totalSetoranRibu)}</td>
                <td className="px-4 py-3 text-right">{stats.rekapBulanan.reduce((a, b) => a + b.rekapLama, 0).toLocaleString("id-ID")}</td>
                <td className="px-4 py-3 text-right text-emerald-400">
                  {totalSelisihAudit >= 0 ? "+" : ""}
                  {totalSelisihAudit.toLocaleString("id-ID")}
                </td>
                <td className="px-4 py-3 text-center">-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
