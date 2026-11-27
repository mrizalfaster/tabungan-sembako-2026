import { useEffect, useMemo, useState } from "react";
import Sidebar from "./components/Sidebar";
import DashboardPage from "./pages/DashboardPage";
import InputSetoranPage from "./pages/InputSetoranPage";
import KasAlokasiPage from "./pages/KasAlokasiPage";
import MasterPesertaPage from "./pages/MasterPesertaPage";
import PortalCekSaldoPage from "./pages/PortalCekSaldoPage";
import { exportToExcel, hitungStatistik, parseWorkbook } from "./utils/excelService";

const STORAGE_KEY = "tabungan_sembako_2026_v1";

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");

  // Load otomatis dari localStorage atau file Excel bawaan di /public
  const loadDefaultExcel = async () => {
    try {
      setLoading(true);
      const res = await fetch("/Tabungan_Sembako_2026_Sistem_Baru.xlsx");
      if (!res.ok) throw new Error("File Tabungan_Sembako_2026_Sistem_Baru.xlsx tidak ditemukan di folder public/");
      const buf = await res.arrayBuffer();
      const parsed = parseWorkbook(buf);
      setData(parsed);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setData(JSON.parse(saved));
        setLoading(false);
        return;
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    loadDefaultExcel();
  }, []);

  const saveData = (newData) => {
    const updated = { ...newData, lastUpdated: new Date().toISOString() };
    setData(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const stats = useMemo(() => (data ? hitungStatistik(data) : null), [data]);

  // Handler update setoran harian
  const handleUpdateSetoran = (kodeBulan, idPeserta, tgl, nilai) => {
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
    };
    if (nilai === null || nilai === "") {
      delete next.transaksi[kodeBulan][idPeserta][tgl];
    } else {
      next.transaksi[kodeBulan][idPeserta][tgl] = nilai;
    }
    saveData(next);
  };

  // Handler buka sheet bulan baru
  const handleTambahBulan = (kodeBaru) => {
    if (data.daftarBulan.some((b) => b.kode === kodeBaru)) {
      alert("Bulan tersebut sudah ada!");
      return;
    }
    const next = {
      ...data,
      daftarBulan: [...data.daftarBulan, { kode: kodeBaru, label: kodeBaru.replace("_", " "), short: kodeBaru.slice(0, 3), hari: 31, rekapLama: 0 }],
      transaksi: {
        ...data.transaksi,
        [kodeBaru]: {},
      },
    };
    saveData(next);
  };

  // Handler tambah peserta baru
  const handleTambahPeserta = (nama, kelompok) => {
    const nextNum = data.pesertaList.length + 1;
    const newId = `P-${String(nextNum).padStart(3, "0")}`;
    const next = {
      ...data,
      pesertaList: [...data.pesertaList, { id: newId, noLama: nextNum, nama, kelompok, catatanAudit: "Peserta baru via web" }],
    };
    saveData(next);
  };

  // Handler tambah pos kas baru
  const handleTambahKas = (posBaru) => {
    const nextNum = data.kasAlokasi.length + 1;
    const newKode = `POS-${String(nextNum).padStart(2, "0")}`;
    const next = {
      ...data,
      kasAlokasi: [...data.kasAlokasi, { kode: newKode, ...posBaru }],
    };
    saveData(next);
  };

  // Handler toggle status verifikasi kas
  const handleToggleStatusKas = (kode) => {
    const next = {
      ...data,
      kasAlokasi: data.kasAlokasi.map((k) => (k.kode === kode ? { ...k, status: k.status === "Terkonfirmasi" ? "Perlu Bukti/Kwitansi" : "Terkonfirmasi" } : k)),
    };
    saveData(next);
  };

  // Handler import file Excel baru
  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const parsed = parseWorkbook(buf);
    saveData(parsed);
    alert(`Berhasil memuat ${parsed.pesertaList.length} peserta dari ${file.name}`);
  };

  // Handler reset ke Excel bawaan
  const handleReset = () => {
    if (confirm("Reset seluruh perubahan dan muat ulang data awal dari Tabungan_Sembako_2026_Sistem_Baru.xlsx?")) {
      localStorage.removeItem(STORAGE_KEY);
      loadDefaultExcel();
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-600 font-semibold">Memuat 163 data peserta & pembukuan dari Excel...</div>;
  }

  if (error || !data || !stats) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="text-rose-600 font-bold">{error}</p>
        <p className="text-xs text-slate-500">
          Pastikan file <b>Tabungan_Sembako_2026_Sistem_Baru.xlsx</b> sudah disalin ke dalam folder <b>public/</b>.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-8">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onExport={() => exportToExcel(data, stats)} onImport={handleImport} onReset={handleReset} />

      <main className="md:pl-64">
        <div className="max-w-7xl mx-auto p-4 md:p-8">
          {activeTab === "dashboard" && <DashboardPage stats={stats} data={data} />}
          {activeTab === "input" && <InputSetoranPage data={data} onUpdateSetoran={handleUpdateSetoran} onTambahBulan={handleTambahBulan} />}
          {activeTab === "peserta" && <MasterPesertaPage stats={stats} data={data} onTambahPeserta={handleTambahPeserta} />}
          {activeTab === "kas" && <KasAlokasiPage data={data} stats={stats} onTambahKas={handleTambahKas} onToggleStatusKas={handleToggleStatusKas} />}
          {activeTab === "portal" && <PortalCekSaldoPage stats={stats} data={data} />}
        </div>
      </main>
    </div>
  );
}
