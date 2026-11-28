import { createClient } from "@supabase/supabase-js";
import { BULAN_DEFAULT } from "./excelService";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

export const supabase = SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export function isSheetsConfigured() {
  return Boolean(supabase);
}

export async function fetchDataSembako() {
  if (!supabase) {
    throw new Error("VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diatur");
  }

  // Ambil 4 tabel secara paralel (sangat cepat)
  const [resBulan, resPeserta, resKas, resSetoran] = await Promise.all([
    supabase.from("config_bulan").select("*"),
    supabase.from("master_peserta").select("*").order("no_lama", { ascending: true }),
    supabase.from("kas_dan_alokasi").select("*").order("kode", { ascending: true }),
    supabase.from("setoran_harian").select("*").limit(50000),
  ]);

  if (resBulan.error) throw resBulan.error;
  if (resPeserta.error) throw resPeserta.error;
  if (resKas.error) throw resKas.error;
  if (resSetoran.error) throw resSetoran.error;

  const daftarBulan =
    resBulan.data.length > 0
      ? resBulan.data.map((b) => ({
          kode: b.kode,
          label: b.label,
          short: b.short,
          hari: Number(b.hari) || 31,
          rekapLama: Number(b.rekap_lama) || 0,
        }))
      : BULAN_DEFAULT;

  const pesertaList = resPeserta.data.map((p) => ({
    id: p.id,
    noLama: Number(p.no_lama) || 0,
    nama: p.nama,
    kelompok: p.kelompok || "UMUM",
    catatanAudit: p.catatan_audit || "-",
  }));

  const transaksi = {};
  daftarBulan.forEach((b) => (transaksi[b.kode] = {}));

  resSetoran.data.forEach((row) => {
    if (!transaksi[row.bulan_kode]) transaksi[row.bulan_kode] = {};
    if (!transaksi[row.bulan_kode][row.peserta_id]) {
      transaksi[row.bulan_kode][row.peserta_id] = {};
    }
    transaksi[row.bulan_kode][row.peserta_id][row.tanggal] = row.nilai === "x" ? "x" : Number(row.nilai) || 0;
  });

  const kasAlokasi = resKas.data.map((k) => ({
    kode: k.kode,
    kategori: k.kategori,
    keterangan: k.keterangan,
    nominalRibu: Number(k.nominal_ribu) || 0,
    status: k.status || "Terkonfirmasi",
    catatan: k.catatan || "",
  }));

  return {
    pesertaList,
    daftarBulan,
    transaksi,
    kasAlokasi,
    hasLogs: resSetoran.data.length > 0,
    lastUpdated: new Date().toISOString(),
  };
}

export async function postKeSheets(payload) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi");

  // 1. Input / Edit / Hapus Setoran Harian
  if (payload.action === "INPUT_SETORAN") {
    if (payload.nilai === "" || payload.nilai === null || payload.nilai === undefined) {
      const { error } = await supabase
        .from("setoran_harian")
        .delete()
        .match({
          bulan_kode: payload.bulanKode,
          peserta_id: payload.pesertaId,
          tanggal: Number(payload.tanggal),
        });
      if (error) throw error;
    } else {
      const { error } = await supabase.from("setoran_harian").upsert({
        bulan_kode: payload.bulanKode,
        peserta_id: payload.pesertaId,
        tanggal: Number(payload.tanggal),
        nilai: String(payload.nilai),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    }
    return { status: "ok" };
  }

  // 2. Tambah Bulan Baru
  if (payload.action === "TAMBAH_BULAN") {
    const { error } = await supabase.from("config_bulan").upsert({
      kode: payload.kode,
      label: payload.label,
      short: payload.short,
      hari: Number(payload.hari) || 31,
      rekap_lama: Number(payload.rekapLama) || 0,
    });
    if (error) throw error;
    return { status: "ok" };
  }

  // 3. Tambah Peserta Baru
  if (payload.action === "TAMBAH_PESERTA") {
    const { error } = await supabase.from("master_peserta").upsert({
      id: payload.id,
      no_lama: Number(payload.noLama) || 0,
      nama: payload.nama,
      kelompok: payload.kelompok || "UMUM",
      catatan_audit: payload.catatanAudit || "-",
    });
    if (error) throw error;
    return { status: "ok" };
  }

  // 4. Tambah Pos Kas
  if (payload.action === "TAMBAH_KAS") {
    const { error } = await supabase.from("kas_dan_alokasi").upsert({
      kode: payload.kode,
      kategori: payload.kategori,
      keterangan: payload.keterangan,
      nominal_ribu: Number(payload.nominalRibu) || 0,
      status: payload.status || "Terkonfirmasi",
      catatan: payload.catatan || "",
    });
    if (error) throw error;
    return { status: "ok" };
  }

  // 5. Toggle Status Verifikasi Kas
  if (payload.action === "TOGGLE_KAS") {
    const { error } = await supabase.from("kas_dan_alokasi").update({ status: payload.status }).eq("kode", payload.kode);
    if (error) throw error;
    return { status: "ok" };
  }

  // 6. Migrasi Massal dari File Excel ke Supabase
  if (payload.action === "MIGRASI_EXCEL") {
    if (payload.daftarBulan?.length) {
      const { error } = await supabase.from("config_bulan").upsert(
        payload.daftarBulan.map((b) => ({
          kode: b.kode,
          label: b.label,
          short: b.short,
          hari: Number(b.hari) || 31,
          rekap_lama: Number(b.rekapLama) || 0,
        })),
      );
      if (error) throw error;
    }

    if (payload.pesertaList?.length) {
      const { error } = await supabase.from("master_peserta").upsert(
        payload.pesertaList.map((p) => ({
          id: p.id,
          no_lama: Number(p.noLama) || 0,
          nama: p.nama,
          kelompok: p.kelompok || "UMUM",
          catatan_audit: p.catatanAudit || "-",
        })),
      );
      if (error) throw error;
    }

    if (payload.kasAlokasi?.length) {
      const { error } = await supabase.from("kas_dan_alokasi").upsert(
        payload.kasAlokasi.map((k) => ({
          kode: k.kode,
          kategori: k.kategori,
          keterangan: k.keterangan,
          nominal_ribu: Number(k.nominalRibu) || 0,
          status: k.status || "Terkonfirmasi",
          catatan: k.catatan || "",
        })),
      );
      if (error) throw error;
    }

    if (payload.logs?.length) {
      // Kirim per batch 1000 baris agar ringan
      const rows = payload.logs.map((l) => ({
        bulan_kode: l.bulanKode,
        peserta_id: l.pesertaId,
        tanggal: Number(l.tanggal),
        nilai: String(l.nilai),
      }));
      for (let i = 0; i < rows.length; i += 1000) {
        const { error } = await supabase.from("setoran_harian").upsert(rows.slice(i, i + 1000));
        if (error) throw error;
      }
    }

    return { status: "ok" };
  }

  return { status: "ignored" };
}
