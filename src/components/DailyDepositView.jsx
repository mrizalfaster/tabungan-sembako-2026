import { CalendarDays, CheckCircle2, PlusCircle, Search, TrendingUp, UserCheck, UserMinus, UserX, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import CalendarPicker, { getTodayLocalISO } from "./CalendarPicker";

const formatRupiah = (angka) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);

const formatTanggalIndo = (isoStr) => {
  if (!isoStr) return "-";
  const [y, m, d] = isoStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// Mendapatkan rentang Senin - Minggu dari tanggal yang dipilih
function getWeekRangeISO(isoStr) {
  const [y, m, d] = isoStr.split("-").map(Number);
  const current = new Date(y, m - 1, d);
  const dayOfWeek = current.getDay(); // 0 = Minggu, 1 = Senin, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(current);
  monday.setDate(current.getDate() + diffToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const toISO = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;

  return { start: toISO(monday), end: toISO(sunday) };
}

export default function DailyDepositView({ pesertaList = [], transaksiList = [], onAddSetoran }) {
  const todayISO = getTodayLocalISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [selectedPesertaId, setSelectedPesertaId] = useState("");
  const [nominal, setNominal] = useState("10000");
  const [catatan, setCatatan] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'hadir' | 'absen' | 'tidak_ada'

  // Set tanggal yang memiliki transaksi untuk titik indikator di kalender
  const activeDatesSet = useMemo(() => {
    const set = new Set();
    transaksiList.forEach((t) => {
      if (t.tanggal && Number(t.nominal) > 0) set.add(t.tanggal);
    });
    return set;
  }, [transaksiList]);

  // Kalkulasi Terkumpul Hari Ini / Tanggal Dipilih, Minggu Ini, dan Bulan Ini
  const summary = useMemo(() => {
    const { start: weekStart, end: weekEnd } = getWeekRangeISO(selectedDate);
    const monthPrefix = selectedDate.slice(0, 7); // YYYY-MM

    let totalHariDipilih = 0;
    let countHariDipilih = 0;
    let totalMingguIni = 0;
    let totalBulanIni = 0;

    const penyetorTanggalIni = new Set();
    const penyetorPernahAda = new Set();

    transaksiList.forEach((t) => {
      const nom = Number(t.nominal) || 0;
      if (nom <= 0) return;

      const pid = String(t.pesertaId ?? t.nama ?? "");
      if (pid) penyetorPernahAda.add(pid);

      if (t.tanggal === selectedDate) {
        totalHariDipilih += nom;
        countHariDipilih += 1;
        if (pid) penyetorTanggalIni.add(pid);
      }
      if (t.tanggal >= weekStart && t.tanggal <= weekEnd) {
        totalMingguIni += nom;
      }
      if (t.tanggal && t.tanggal.startsWith(monthPrefix)) {
        totalBulanIni += nom;
      }
    });

    // Klasifikasi peserta: Hadir (sudah setor tgl ini), Tidak Ada (non-aktif / belum pernah setor), Absen (aktif tapi belum setor tgl ini)
    let hadirCount = 0;
    let absenCount = 0;
    let tidakAdaCount = 0;

    const pesertaDenganStatus = pesertaList.map((p, index) => {
      const pid = String(p.id ?? p.nama ?? index);
      const isNonAktif = p.status?.toLowerCase() === "nonaktif" || p.status?.toLowerCase() === "tidak ada" || p.aktif === false;

      const sudahSetorHariIni = penyetorTanggalIni.has(pid) || penyetorTanggalIni.has(p.nama);
      const pernahSetor = penyetorPernahAda.has(pid) || penyetorPernahAda.has(p.nama);

      let kategori = "absen";
      if (sudahSetorHariIni) {
        kategori = "hadir";
        hadirCount += 1;
      } else if (isNonAktif || (!pernahSetor && pesertaList.length > 0 && transaksiList.length > 0)) {
        kategori = "tidak_ada";
        tidakAdaCount += 1;
      } else {
        kategori = "absen";
        absenCount += 1;
      }

      // Hitung nominal setoran peserta pada tanggal terpilih
      const nominalHariIni = transaksiList.filter((t) => t.tanggal === selectedDate && (String(t.pesertaId) === pid || t.nama === p.nama)).reduce((acc, cur) => acc + (Number(cur.nominal) || 0), 0);

      return {
        ...p,
        _pid: pid,
        kategori,
        nominalHariIni,
      };
    });

    return {
      totalHariDipilih,
      countHariDipilih,
      totalMingguIni,
      totalBulanIni,
      hadirCount,
      absenCount,
      tidakAdaCount,
      pesertaDenganStatus,
    };
  }, [pesertaList, transaksiList, selectedDate]);

  const filteredPeserta = useMemo(() => {
    return summary.pesertaDenganStatus.filter((p) => {
      const matchSearch = !searchQuery || (p.nama || "").toLowerCase().includes(searchQuery.toLowerCase()) || String(p.no || p.id || "").includes(searchQuery);
      const matchFilter = statusFilter === "all" || p.kategori === statusFilter;
      return matchSearch && matchFilter;
    });
  }, [summary.pesertaDenganStatus, searchQuery, statusFilter]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nomVal = Number(nominal);
    if (!selectedPesertaId || nomVal <= 0) return;

    const targetPeserta = pesertaList.find((p, idx) => String(p.id ?? p.nama ?? idx) === String(selectedPesertaId));

    if (onAddSetoran) {
      onAddSetoran({
        tanggal: selectedDate,
        pesertaId: selectedPesertaId,
        nama: targetPeserta?.nama || selectedPesertaId,
        nominal: nomVal,
        catatan,
      });
    }
    setCatatan("");
  };

  const isTodaySelected = selectedDate === todayISO;

  return (
    <div className="space-y-5">
      {/* Banner Tanggal Aktif */}
      <div className="bg-gradient-to-r from-emerald-700 to-teal-700 text-white rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-medium mb-1.5">
            <CalendarDays className="w-3.5 h-3.5" />
            {isTodaySelected ? "Input Setoran Hari Ini" : "Input Setoran Tanggal Terpilih"}
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight">{formatTanggalIndo(selectedDate)}</h2>
        </div>
        <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/15">
          <p className="text-[11px] uppercase tracking-wider text-emerald-100">{isTodaySelected ? "Terkumpul Hari Ini" : "Terkumpul Tanggal Ini"}</p>
          <p className="text-xl sm:text-2xl font-extrabold text-amber-300">{formatRupiah(summary.totalHariDipilih)}</p>
        </div>
      </div>

      {/* 4 Kartu Metrik Ringkasan (2 kolom di HP, 4 kolom di Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">{isTodaySelected ? "Hari Ini" : "Tanggal Ini"}</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-base sm:text-lg font-bold text-slate-900 truncate">{formatRupiah(summary.totalHariDipilih)}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-0.5">{summary.countHariDipilih} transaksi masuk</p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Minggu Ini</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-base sm:text-lg font-bold text-slate-900 truncate">{formatRupiah(summary.totalMingguIni)}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Senin – Minggu berjalan</p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Bulan Ini</span>
            <CalendarDays className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-base sm:text-lg font-bold text-slate-900 truncate">{formatRupiah(summary.totalBulanIni)}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Akumulasi bulan aktif</p>
        </div>

        {/* Kartu Kehadiran: Sudah Setor vs Absen vs Tidak Ada */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block mb-1.5">Status Peserta</span>
          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <UserCheck className="w-3.5 h-3.5" /> Setor
              </span>
              <span className="font-bold text-slate-800">{summary.hadirCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                <UserX className="w-3.5 h-3.5" /> Absen
              </span>
              <span className="font-bold text-slate-800">{summary.absenCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-rose-600 font-medium">
                <UserMinus className="w-3.5 h-3.5" /> Tidak Ada
              </span>
              <span className="font-bold text-slate-800">{summary.tidakAdaCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Utama: Kiri (Kalender + Form Input), Kanan (Rekap Peserta & Tombol Setor Cepat) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Kolom Kiri (5 kolom di Desktop) */}
        <div className="lg:col-span-5 space-y-4">
          <CalendarPicker selectedDate={selectedDate} onChange={setSelectedDate} activeDatesSet={activeDatesSet} />

          {/* Form Input Setoran */}
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3.5">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-emerald-600" />
              Catat Setoran Baru
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Pilih Peserta ({pesertaList.length} terdaftar)</label>
              <select
                value={selectedPesertaId}
                onChange={(e) => setSelectedPesertaId(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value="">-- Ketuk untuk memilih nama peserta --</option>
                {summary.pesertaDenganStatus.map((p) => (
                  <option key={p._pid} value={p._pid}>
                    {p.no ? `${p.no}. ` : ""}
                    {p.nama} {p.kategori === "hadir" ? "✓ (Sudah)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nominal Setoran (Rp)</label>
              <input
                type="number"
                min="1000"
                step="500"
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              {/* Pilihan Nominal Cepat Ramah HP */}
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {[5000, 10000, 20000, 50000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNominal(String(preset))}
                    className={`py-1.5 rounded-lg text-xs font-semibold border transition ${Number(nominal) === preset ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`}
                  >
                    {preset / 1000}rb
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan (Opsional)</label>
              <input
                type="text"
                placeholder="Misal: Titip teman / Transfer BRI"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>

            <button type="submit" className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-sm shadow-sm transition">
              Simpan Setoran ({formatRupiah(nominal)})
            </button>
          </form>
        </div>

        {/* Kolom Kanan (7 kolom di Desktop): Daftar Status Peserta Tanggal Ini */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Daftar Kehadiran Setoran</h3>
              <p className="text-xs text-slate-500">
                Ketuk tombol <span className="font-semibold text-emerald-700">+ Setor</span> di samping nama untuk input cepat
              </p>
            </div>

            {/* Filter Pill */}
            <div className="flex flex-wrap gap-1">
              {[
                { id: "all", label: `Semua (${pesertaList.length})` },
                { id: "hadir", label: `Setor (${summary.hadirCount})` },
                { id: "absen", label: `Absen (${summary.absenCount})` },
                { id: "tidak_ada", label: `Tidak Ada (${summary.tidakAdaCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${statusFilter === tab.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Kolom Pencarian Peserta */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama atau nomor urut peserta..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* List Peserta Mobile-Friendly */}
          <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto pr-1">
            {filteredPeserta.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-8">Tidak ada peserta yang sesuai dengan filter.</p>
            ) : (
              filteredPeserta.map((p) => (
                <div key={p._pid} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {p.no ? `${p.no}. ` : ""}
                      {p.nama}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {p.kategori === "hadir" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          <CheckCircle2 className="w-3 h-3" /> {formatRupiah(p.nominalHariIni)}
                        </span>
                      )}
                      {p.kategori === "absen" && <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">Absen hari ini</span>}
                      {p.kategori === "tidak_ada" && <span className="text-[11px] font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md">Tidak ada / Non-aktif</span>}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPesertaId(p._pid);
                      if (onAddSetoran && Number(nominal) > 0) {
                        onAddSetoran({
                          tanggal: selectedDate,
                          pesertaId: p._pid,
                          nama: p.nama,
                          nominal: Number(nominal),
                          catatan: "",
                        });
                      }
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white active:scale-95 transition"
                  >
                    + Setor
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
