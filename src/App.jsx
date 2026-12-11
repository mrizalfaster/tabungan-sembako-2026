import { Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "./components/Sidebar";
import SyncBadge from "./components/SyncBadge";
import DashboardPage from "./pages/DashboardPage";
import InputSetoranPage from "./pages/InputSetoranPage";
import KasAlokasiPage from "./pages/KasAlokasiPage";
import MasterPesertaPage from "./pages/MasterPesertaPage";
import PortalCekSaldoPage from "./pages/PortalCekSaldoPage";
import { exportToExcel, hitungStatistik, parseWorkbook } from "./utils/excelService";
import { fetchDataSembako, isSheetsConfigured, postKeSheets } from "./utils/sheetsService";

const STORAGE_KEY = "tabungan_sembako_2026_v1";
const CHANGELOG_VERSION = "2026-12-11-r3";
const CHANGELOG_SEEN_KEY = "tabungan_sembako_seen_changelog_v1";

// Ubah ke `false` di VS Code jika sudah tidak ingin pop-up muncul terus saat web dibuka
const ALWAYS_SHOW_CHANGELOG = true;

const UPDATE_NOTES = {
  versi: CHANGELOG_VERSION,
  tanggal: "11 Desember 2026",
  judul: "Pembaruan Jam Input, Warna & Scroll Master Peserta, Sinkronisasi Kas & Sidebar",
  items: [
    {
      bagian: "Input Setoran Harian",
      poin: "Mencatat jam input otomatis saat nominal setoran diisi, menampilkannya di sebelah kanan area nama peserta, serta menyimpannya ke state dan penyimpanan lokal.",
    },
    {
      bagian: "Master Peserta",
      poin: "Menambahkan warna pada ID peserta, kelompok, setor, absen, dan status, mengunci scroll latar belakang saat modal rincian terbuka, serta memperhalus scrolling kalender tanggal di HP.",
    },
    {
      bagian: "Kas, Bank & Stok + Sinkronisasi",
      poin: "Menambahkan aksi EDIT_KAS dan HAPUS_KAS ke Supabase agar pos kas yang dihapus atau diubah tidak kembali lagi saat sinkronisasi, serta mencegah bentrok kode POS baru.",
    },
    {
      bagian: "Sidebar & Catatan Update",
      poin: "Menambahkan tombol akses cepat Catatan Update di header mobile (di sebelah kiri tombol Excel) dan di sidebar desktop.",
    },
  ],
};

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  // State indikator sinkronisasi Supabase
  const [syncStatus, setSyncStatus] = useState("syncing"); // 'syncing' | 'synced' | 'error' | 'offline'
  const [lastSynced, setLastSynced] = useState(null);
  const [syncError, setSyncError] = useState("");
  const [importProgress, setImportProgress] = useState("");

  // Kunci agar auto-sync (window focus) tidak berjalan saat import/kirim data berlangsung
  const isBusyRef = useRef(false);

  const saveLocal = (newData) => {
    const updated = {
      ...newData,
      waktuSetoran: newData.waktuSetoran || {},
      lastUpdated: new Date().toISOString(),
    };
    setData(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  };

  const loadDefaultExcel = async () => {
    const res = await fetch("/Tabungan_Sembako_2026_Sistem_Baru.xlsx");
    if (!res.ok) throw new Error("File Tabungan_Sembako_2026_Sistem_Baru.xlsx tidak ditemukan di folder public/");
    const buf = await res.arrayBuffer();
    const parsed = parseWorkbook(buf);
    return saveLocal(parsed);
  };

  const syncFromSheets = async (paksa = false) => {
    if (isBusyRef.current && !paksa) return;

    if (!navigator.onLine) {
      setSyncStatus("offline");
      return;
    }
    if (!isSheetsConfigured()) {
      setSyncStatus("error");
      setSyncError("URL/API Key Supabase belum diatur di .env / Vercel");
      return;
    }

    setSyncStatus("syncing");
    try {
      const remoteData = await fetchDataSembako();

      setData((prev) => {
        if (!prev) {
          if (remoteData.pesertaList.length === 0) return prev;
          const initialWithTime = {
            ...remoteData,
            waktuSetoran: remoteData.waktuSetoran || {},
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initialWithTime));
          return initialWithTime;
        }

        const merged = {
          ...prev,
          pesertaList: remoteData.pesertaList.length > 0 ? remoteData.pesertaList : prev.pesertaList,
          daftarBulan: remoteData.daftarBulan.length > 0 ? remoteData.daftarBulan : prev.daftarBulan,
          kasAlokasi: remoteData.kasAlokasi.length > 0 ? remoteData.kasAlokasi : prev.kasAlokasi,
          transaksi: remoteData.hasLogs ? remoteData.transaksi : prev.transaksi,
          waktuSetoran: remoteData.waktuSetoran || prev.waktuSetoran || {},
          lastUpdated: new Date().toISOString(),
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      });

      setSyncStatus("synced");
      setLastSynced(new Date());
      setSyncError("");
    } catch (err) {
      setSyncStatus("error");
      setSyncError(err.message);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsedSaved = JSON.parse(saved);
          setData({
            ...parsedSaved,
            waktuSetoran: parsedSaved.waktuSetoran || {},
          });
          setLoading(false);
        } else {
          await loadDefaultExcel();
          setLoading(false);
        }

        const seenVersion = localStorage.getItem(CHANGELOG_SEEN_KEY);
        if (ALWAYS_SHOW_CHANGELOG || seenVersion !== CHANGELOG_VERSION) {
          setShowUpdateModal(true);
        }

        await syncFromSheets();
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    init();

    const onFocus = () => {
      if (!isBusyRef.current) syncFromSheets();
    };
    const onOffline = () => setSyncStatus("offline");
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const tutupUpdateModal = () => {
    localStorage.setItem(CHANGELOG_SEEN_KEY, CHANGELOG_VERSION);
    setShowUpdateModal(false);
  };

  const stats = useMemo(() => (data ? hitungStatistik(data) : null), [data]);

  const kirimDenganStatus = async (payload) => {
    if (!navigator.onLine) {
      setSyncStatus("offline");
      return;
    }
    isBusyRef.current = true;
    setSyncStatus("syncing");
    try {
      await postKeSheets(payload);
      setSyncStatus("synced");
      setLastSynced(new Date());
      setSyncError("");
    } catch (err) {
      setSyncStatus("error");
      setSyncError(err.message);
    } finally {
      isBusyRef.current = false;
    }
  };

  const handleUpdateSetoran = async (kodeBulan, idPeserta, tgl, nilai, metaWaktu = null) => {
    const isNominal = typeof nilai === "number" && !Number.isNaN(nilai) && nilai > 0;

    const waktuMapBulan = {
      ...(data.waktuSetoran?.[kodeBulan] || {}),
      [idPeserta]: {
        ...(data.waktuSetoran?.[kodeBulan]?.[idPeserta] || {}),
      },
    };

    if (isNominal && metaWaktu) {
      waktuMapBulan[idPeserta][tgl] = metaWaktu;
    } else {
      delete waktuMapBulan[idPeserta][tgl];
    }

    const next = {
      ...data,
      transaksi: {
        ...data.transaksi,
        [kodeBulan]: {
          ...(data.transaksi[kodeBulan] || {}),
          [idPeserta]: {
            ...(data.transaksi[kodeBulan]?.[idPeserta] || {}),
          },
        },
      },
      waktuSetoran: {
        ...(data.waktuSetoran || {}),
        [kodeBulan]: waktuMapBulan,
      },
    };

    if (nilai === null || nilai === "") {
      delete next.transaksi[kodeBulan][idPeserta][tgl];
    } else {
      next.transaksi[kodeBulan][idPeserta][tgl] = nilai;
    }

    saveLocal(next);

    await kirimDenganStatus({
      action: "INPUT_SETORAN",
      bulanKode: kodeBulan,
      pesertaId: idPeserta,
      tanggal: tgl,
      nilai: nilai ?? "",
      jamInput: isNominal ? metaWaktu?.jamMenit || "" : "",
      waktuInput: isNominal ? metaWaktu?.updatedAt || new Date().toISOString() : "",
    });
  };

  const handleTambahBulan = async (kodeBaru) => {
    if (data.daftarBulan.some((b) => b.kode === kodeBaru)) {
      alert("Bulan tersebut sudah ada!");
      return;
    }
    const bulanObj = {
      kode: kodeBaru,
      label: kodeBaru.replace("_", " "),
      short: kodeBaru.slice(0, 3),
      hari: 31,
      rekapLama: 0,
    };
    const next = {
      ...data,
      daftarBulan: [...data.daftarBulan, bulanObj],
      transaksi: { ...data.transaksi, [kodeBaru]: {} },
    };
    saveLocal(next);
    await kirimDenganStatus({ action: "TAMBAH_BULAN", ...bulanObj });
  };

  const handleTambahPeserta = async (nama, kelompok) => {
    const nextNum = data.pesertaList.length + 1;
    const newId = `P-${String(nextNum).padStart(3, "0")}`;
    const pesertaBaru = {
      id: newId,
      noLama: nextNum,
      nama,
      kelompok,
      catatanAudit: "Peserta baru via web",
    };
    const next = {
      ...data,
      pesertaList: [...data.pesertaList, pesertaBaru],
    };
    saveLocal(next);
    await kirimDenganStatus({ action: "TAMBAH_PESERTA", ...pesertaBaru });
  };

  const handleTambahKas = async (posBaru) => {
    const maxNum = (data.kasAlokasi || []).reduce((max, item) => {
      const match = String(item.kode || "").match(/(\d+)$/);
      const num = match ? Number(match[1]) : 0;
      return num > max ? num : max;
    }, 0);
    const newKode = `POS-${String(maxNum + 1).padStart(2, "0")}`;
    const kasObj = { kode: newKode, ...posBaru };
    const next = {
      ...data,
      kasAlokasi: [...(data.kasAlokasi || []), kasObj],
    };
    saveLocal(next);
    await kirimDenganStatus({ action: "TAMBAH_KAS", ...kasObj });
  };

  const handleEditKas = async (kode, updatedFields) => {
    let posTerupdate = null;
    const next = {
      ...data,
      kasAlokasi: data.kasAlokasi.map((item) => {
        if (item.kode !== kode) return item;
        posTerupdate = { ...item, ...updatedFields };
        return posTerupdate;
      }),
    };
    saveLocal(next);

    if (posTerupdate) {
      await kirimDenganStatus({ action: "EDIT_KAS", ...posTerupdate });
    }
  };

  const handleHapusKas = async (kode) => {
    const next = {
      ...data,
      kasAlokasi: data.kasAlokasi.filter((item) => item.kode !== kode),
    };
    saveLocal(next);
    await kirimDenganStatus({ action: "HAPUS_KAS", kode });
  };

  const handleToggleStatusKas = async (kode) => {
    let statusBaru = "Terkonfirmasi";
    const next = {
      ...data,
      kasAlokasi: data.kasAlokasi.map((k) => {
        if (k.kode !== kode) return k;
        statusBaru = k.status === "Terkonfirmasi" ? "Perlu Bukti/Kwitansi" : "Terkonfirmasi";
        return { ...k, status: statusBaru };
      }),
    };
    saveLocal(next);
    await kirimDenganStatus({ action: "TOGGLE_KAS", kode, status: statusBaru });
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    isBusyRef.current = true;
    setSyncStatus("syncing");
    setImportProgress("Membaca file Excel...");

    try {
      const buf = await file.arrayBuffer();
      const parsed = parseWorkbook(buf);
      saveLocal({
        ...parsed,
        waktuSetoran: data?.waktuSetoran || {},
      });

      const logs = [];
      Object.entries(parsed.transaksi || {}).forEach(([bulanKode, pesertaMap]) => {
        Object.entries(pesertaMap || {}).forEach(([pesertaId, tglMap]) => {
          Object.entries(tglMap || {}).forEach(([tanggal, nilai]) => {
            if (nilai !== "" && nilai !== null && nilai !== undefined) {
              logs.push({ bulanKode, pesertaId, tanggal: Number(tanggal), nilai });
            }
          });
        });
      });

      const hasil = await postKeSheets(
        {
          action: "MIGRASI_EXCEL",
          daftarBulan: parsed.daftarBulan,
          pesertaList: parsed.pesertaList,
          kasAlokasi: parsed.kasAlokasi,
          logs,
        },
        (pesan) => setImportProgress(pesan),
      );

      setImportProgress("Memverifikasi sinkronisasi akhir...");
      await syncFromSheets(true);

      setSyncStatus("synced");
      setLastSynced(new Date());
      setSyncError("");
      alert(`IMPORT SELESAI 100%!\n` + `• Peserta: ${parsed.pesertaList.length}\n` + `• Transaksi dari Excel: ${hasil.totalTerkirim}\n` + `• Total tersimpan di Supabase: ${hasil.totalDiDatabase}`);
    } catch (err) {
      setSyncStatus("error");
      setSyncError(err.message);
      alert(`GAGAL IMPORT: ${err.message}\nKlik Import Excel lagi untuk melanjutkan sisa batch.`);
    } finally {
      isBusyRef.current = false;
      setImportProgress("");
      e.target.value = "";
    }
  };

  const handleReset = () => {
    if (confirm("Reset cache lokal dan muat ulang dari Supabase / Excel awal?")) {
      localStorage.removeItem(STORAGE_KEY);
      window.location.reload();
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-600 font-semibold">Memuat 166 data peserta & pembukuan...</div>;
  }

  if (error || !data || !stats) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="text-rose-600 font-bold">{error}</p>
        <p className="text-xs text-slate-500">
          Pastikan file <b>Tabungan_Sembako_2026_Sistem_Baru.xlsx</b> ada di folder <b>public/</b> atau Supabase sudah terkonfigurasi.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pb-8">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onExport={() => exportToExcel(data, stats)} onImport={handleImport} onReset={handleReset} onOpenChangelog={() => setShowUpdateModal(true)} />

      <main className="md:pl-64">
        <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-4">
          <SyncBadge status={syncStatus} lastSynced={lastSynced} errorMsg={importProgress || syncError} onRefresh={() => syncFromSheets()} />

          {importProgress && <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 rounded-xl text-sm font-medium animate-pulse">⏳ {importProgress} — Jangan tutup halaman ini sampai muncul notifikasi selesai.</div>}

          {activeTab === "dashboard" && <DashboardPage stats={stats} data={data} />}
          {activeTab === "input" && <InputSetoranPage data={data} onUpdateSetoran={handleUpdateSetoran} onTambahBulan={handleTambahBulan} />}
          {activeTab === "peserta" && <MasterPesertaPage stats={stats} data={data} onTambahPeserta={handleTambahPeserta} onUpdateSetoran={handleUpdateSetoran} />}
          {activeTab === "kas" && <KasAlokasiPage data={data} stats={stats} onTambahKas={handleTambahKas} onToggleStatusKas={handleToggleStatusKas} onEditKas={handleEditKas} onHapusKas={handleHapusKas} />}
          {activeTab === "portal" && <PortalCekSaldoPage stats={stats} data={data} />}
        </div>
      </main>

      {/* Pop-up Pembaruan Aplikasi */}
      {showUpdateModal && (
        <div onClick={tutupUpdateModal} className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-emerald-600 text-white flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-white/15 px-2.5 py-0.5 rounded-full">
                  <Sparkles className="w-3 h-3" />
                  <span>Update {UPDATE_NOTES.tanggal}</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold mt-1.5">{UPDATE_NOTES.judul}</h3>
              </div>
              <button type="button" onClick={tutupUpdateModal} className="p-1.5 rounded-xl text-emerald-100 hover:text-white hover:bg-white/15 transition shrink-0" aria-label="Tutup pop-up pembaruan">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              {UPDATE_NOTES.items.map((item) => (
                <div key={item.bagian} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <p className="text-xs font-bold text-emerald-800">{item.bagian}</p>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.poin}</p>
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-slate-400">v.{UPDATE_NOTES.versi}</span>
              <button type="button" onClick={tutupUpdateModal} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-xs transition">
                Mengerti, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
