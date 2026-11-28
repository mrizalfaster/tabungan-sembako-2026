import { BULAN_DEFAULT } from "./excelService";

const API_URL = import.meta.env.VITE_SEMBAKO_API_URL;
const API_KEY = import.meta.env.VITE_SEMBAKO_API_KEY;

export function isSheetsConfigured() {
  return Boolean(API_URL && API_KEY);
}

export async function fetchDataSembako() {
  if (!isSheetsConfigured()) {
    throw new Error("VITE_SEMBAKO_API_URL atau VITE_SEMBAKO_API_KEY belum diisi di .env");
  }

  const res = await fetch(`${API_URL}?key=${encodeURIComponent(API_KEY)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} saat mengambil data Sheets`);

  const raw = await res.json();
  if (raw.error) throw new Error(raw.error);

  const daftarBulan = raw.daftarBulan?.length > 0 ? raw.daftarBulan : BULAN_DEFAULT;

  const transaksi = {};
  daftarBulan.forEach((b) => (transaksi[b.kode] = {}));

  (raw.logs || []).forEach((log) => {
    const { bulanKode, pesertaId, tanggal, nilai } = log;
    if (!transaksi[bulanKode]) transaksi[bulanKode] = {};
    if (!transaksi[bulanKode][pesertaId]) transaksi[bulanKode][pesertaId] = {};

    if (nilai === "" || nilai === null || nilai === undefined) {
      delete transaksi[bulanKode][pesertaId][tanggal];
    } else if (String(nilai).toLowerCase() === "x") {
      transaksi[bulanKode][pesertaId][tanggal] = "x";
    } else {
      transaksi[bulanKode][pesertaId][tanggal] = Number(nilai);
    }
  });

  return {
    pesertaList: raw.pesertaList || [],
    daftarBulan,
    transaksi,
    kasAlokasi: (raw.kasAlokasi || []).map((k) => ({
      ...k,
      nominalRibu: Number(k.nominalRibu) || 0,
    })),
    lastUpdated: raw.lastUpdated || new Date().toISOString(),
  };
}

export async function postKeSheets(payload) {
  if (!isSheetsConfigured()) return { status: "skipped" };

  const res = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify({
      key: API_KEY,
      ...payload,
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}
