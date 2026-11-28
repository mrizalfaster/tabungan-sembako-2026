import { BULAN_DEFAULT } from "./excelService";

const API_URL = import.meta.env.VITE_SEMBAKO_API_URL;
const API_KEY = import.meta.env.VITE_SEMBAKO_API_KEY;

export function isSheetsConfigured() {
  return Boolean(API_URL && API_KEY);
}

async function parseJsonSafe(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Respons bukan JSON. Pastikan Deploy Apps Script diset 'Anyone' dan pakai URL /exec");
  }
}

export async function fetchDataSembako() {
  if (!isSheetsConfigured()) {
    throw new Error("VITE_SEMBAKO_API_URL atau VITE_SEMBAKO_API_KEY belum terbaca");
  }

  const res = await fetch(`${API_URL}?key=${encodeURIComponent(API_KEY)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} saat mengambil data Sheets`);

  const raw = await parseJsonSafe(res);
  if (raw.error) throw new Error(raw.error);

  const daftarBulan =
    raw.daftarBulan?.length > 0
      ? raw.daftarBulan.map((b) => ({
          kode: String(b.kode || "").trim(),
          label: String(b.label || b.kode || "").trim(),
          short: String(b.short || String(b.kode || "").slice(0, 3)).trim(),
          hari: Number(b.hari) || 31,
          rekapLama: Number(b.rekapLama) || 0,
        }))
      : BULAN_DEFAULT;

  // Normalisasi tipe data peserta agar tidak crash (.toLowerCase / .includes) saat diklik
  const pesertaList = (raw.pesertaList || []).map((p, idx) => ({
    id: String(p.id || `P-${String(idx + 1).padStart(3, "0")}`).trim(),
    noLama: Number(p.noLama) || idx + 1,
    nama: String(p.nama || "").trim(),
    kelompok: String(p.kelompok || "UMUM").trim(),
    catatanAudit: String(p.catatanAudit || "-").trim(),
  }));

  const transaksi = {};
  daftarBulan.forEach((b) => {
    if (b.kode) transaksi[b.kode] = {};
  });

  (raw.logs || []).forEach((log) => {
    const bulanKode = String(log.bulanKode || "").trim();
    const pesertaId = String(log.pesertaId || "").trim();
    const tanggal = Number(log.tanggal);
    const nilai = log.nilai;

    if (!bulanKode || !pesertaId || !tanggal) return;
    if (!transaksi[bulanKode]) transaksi[bulanKode] = {};
    if (!transaksi[bulanKode][pesertaId]) transaksi[bulanKode][pesertaId] = {};

    if (nilai === "" || nilai === null || nilai === undefined) {
      delete transaksi[bulanKode][pesertaId][tanggal];
    } else if (String(nilai).trim().toLowerCase() === "x") {
      transaksi[bulanKode][pesertaId][tanggal] = "x";
    } else {
      transaksi[bulanKode][pesertaId][tanggal] = Number(nilai) || 0;
    }
  });

  const kasAlokasi = (raw.kasAlokasi || []).map((k, idx) => ({
    kode: String(k.kode || `POS-${String(idx + 1).padStart(2, "0")}`).trim(),
    kategori: String(k.kategori || "").trim(),
    keterangan: String(k.keterangan || "").trim(),
    nominalRibu: Number(k.nominalRibu ?? k["Nominal (Ribu Rp)"]) || 0,
    status: String(k.status || "Terkonfirmasi").trim(),
    catatan: String(k.catatan || "").trim(),
  }));

  return {
    pesertaList,
    daftarBulan,
    transaksi,
    kasAlokasi,
    hasLogs: (raw.logs || []).length > 0,
    lastUpdated: raw.lastUpdated || new Date().toISOString(),
  };
}

export async function postKeSheets(payload) {
  if (!isSheetsConfigured()) throw new Error("Env Sheets belum diatur");

  const res = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify({
      key: API_KEY,
      ...payload,
    }),
  });
  const data = await parseJsonSafe(res);
  if (data.error) throw new Error(data.error);
  return data;
}
