import { createClient } from "@supabase/supabase-js";
import { BULAN_DEFAULT } from "./excelService";

const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || "").trim();
const SUPABASE_ANON_KEY = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY || "").trim();

export const supabase = SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export function isSheetsConfigured() {
  return Boolean(supabase);
}

export async function fetchDataSembako() {
  if (!supabase) {
    throw new Error("VITE_SUPABASE_URL atau VITE_SUPABASE_PUBLISHABLE_KEY belum diatur");
  }

  // Ambil 4 tabel secara paralel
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
          kode: String(b.kode || "").trim(),
          label: String(b.label || b.kode || "").trim(),
          short: String(b.short || String(b.kode || "").slice(0, 3)).trim(),
          hari: Number(b.hari) || 31,
          rekapLama: Number(b.rekap_lama) || 0,
        }))
      : BULAN_DEFAULT;

  const pesertaList = resPeserta.data.map((p, idx) => ({
    id: String(p.id || `P-${String(idx + 1).padStart(3, "0")}`).trim(),
    noLama: Number(p.no_lama) || idx + 1,
    nama: String(p.nama || "").trim(),
    kelompok: String(p.kelompok || "UMUM").trim(),
    catatanAudit: String(p.catatan_audit || "-").trim(),
  }));

  const transaksi = {};
  daftarBulan.forEach((b) => {
    if (b.kode) transaksi[b.kode] = {};
  });

  resSetoran.data.forEach((row) => {
    const bulanKode = String(row.bulan_kode || "").trim();
    const pesertaId = String(row.peserta_id || "").trim();
    const tanggal = Number(row.tanggal);
    if (!bulanKode || !pesertaId || !tanggal) return;

    if (!transaksi[bulanKode]) transaksi[bulanKode] = {};
    if (!transaksi[bulanKode][pesertaId]) {
      transaksi[bulanKode][pesertaId] = {};
    }

    const rawNilai = String(row.nilai ?? "").trim();
    transaksi[bulanKode][pesertaId][tanggal] = rawNilai.toLowerCase() === "x" ? "x" : Number(rawNilai) || 0;
  });

  const kasAlokasi = resKas.data.map((k, idx) => ({
    kode: String(k.kode || `POS-${String(idx + 1).padStart(2, "0")}`).trim(),
    kategori: String(k.kategori || "").trim(),
    keterangan: String(k.keterangan || "").trim(),
    nominalRibu: Number(k.nominal_ribu) || 0,
    status: String(k.status || "Terkonfirmasi").trim(),
    catatan: String(k.catatan || "").trim(),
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
          bulan_kode: String(payload.bulanKode),
          peserta_id: String(payload.pesertaId),
          tanggal: Number(payload.tanggal),
        });
      if (error) throw error;
    } else {
      const { error } = await supabase.from("setoran_harian").upsert({
        bulan_kode: String(payload.bulanKode),
        peserta_id: String(payload.pesertaId),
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
      kode: String(payload.kode),
      label: String(payload.label),
      short: String(payload.short),
      hari: Number(payload.hari) || 31,
      rekap_lama: Number(payload.rekapLama) || 0,
    });
    if (error) throw error;
    return { status: "ok" };
  }

  // 3. Tambah Peserta Baru
  if (payload.action === "TAMBAH_PESERTA") {
    const { error } = await supabase.from("master_peserta").upsert({
      id: String(payload.id),
      no_lama: Number(payload.noLama) || 0,
      nama: String(payload.nama),
      kelompok: String(payload.kelompok || "UMUM"),
      catatan_audit: String(payload.catatanAudit || "-"),
    });
    if (error) throw error;
    return { status: "ok" };
  }

  // 4. Tambah Pos Kas
  if (payload.action === "TAMBAH_KAS") {
    const { error } = await supabase.from("kas_dan_alokasi").upsert({
      kode: String(payload.kode),
      kategori: String(payload.kategori),
      keterangan: String(payload.keterangan),
      nominal_ribu: Number(payload.nominalRibu) || 0,
      status: String(payload.status || "Terkonfirmasi"),
      catatan: String(payload.catatan || ""),
    });
    if (error) throw error;
    return { status: "ok" };
  }

  // 5. Toggle Status Verifikasi Kas
  if (payload.action === "TOGGLE_KAS") {
    const { error } = await supabase
      .from("kas_dan_alokasi")
      .update({ status: String(payload.status) })
      .eq("kode", String(payload.kode));
    if (error) throw error;
    return { status: "ok" };
  }

  // 6. Migrasi Massal dari File Excel ke Supabase
  if (payload.action === "MIGRASI_EXCEL") {
    if (payload.daftarBulan?.length) {
      const { error } = await supabase.from("config_bulan").upsert(
        payload.daftarBulan.map((b) => ({
          kode: String(b.kode),
          label: String(b.label),
          short: String(b.short),
          hari: Number(b.hari) || 31,
          rekap_lama: Number(b.rekapLama) || 0,
        })),
      );
      if (error) throw error;
    }

    if (payload.pesertaList?.length) {
      const { error } = await supabase.from("master_peserta").upsert(
        payload.pesertaList.map((p) => ({
          id: String(p.id),
          no_lama: Number(p.noLama) || 0,
          nama: String(p.nama),
          kelompok: String(p.kelompok || "UMUM"),
          catatan_audit: String(p.catatanAudit || "-"),
        })),
      );
      if (error) throw error;
    }

    if (payload.kasAlokasi?.length) {
      const { error } = await supabase.from("kas_dan_alokasi").upsert(
        payload.kasAlokasi.map((k) => ({
          kode: String(k.kode),
          kategori: String(k.kategori),
          keterangan: String(k.keterangan),
          nominal_ribu: Number(k.nominalRibu) || 0,
          status: String(k.status || "Terkonfirmasi"),
          catatan: String(k.catatan || ""),
        })),
      );
      if (error) throw error;
    }

    if (payload.logs?.length) {
      const rows = payload.logs.map((l) => ({
        bulan_kode: String(l.bulanKode),
        peserta_id: String(l.pesertaId),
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
