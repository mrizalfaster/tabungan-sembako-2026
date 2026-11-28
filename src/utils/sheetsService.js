import { createClient } from "@supabase/supabase-js";
import { BULAN_DEFAULT } from "./excelService";

const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || "").trim();
const SUPABASE_ANON_KEY = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY || "").trim();

export const supabase = SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export function isSheetsConfigured() {
  return Boolean(supabase);
}

// Ambil seluruh baris setoran melewati batas 1000 baris bawaan Supabase
async function fetchAllSetoran() {
  let allRows = [];
  let from = 0;
  const step = 1000;

  while (true) {
    const { data, error } = await supabase
      .from("setoran_harian")
      .select("*")
      .range(from, from + step - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;

    allRows = allRows.concat(data);
    if (data.length < step) break;
    from += step;
  }
  return allRows;
}

export async function fetchDataSembako() {
  if (!supabase) {
    throw new Error("VITE_SUPABASE_URL atau VITE_SUPABASE_PUBLISHABLE_KEY belum diatur");
  }

  const [resBulan, resPeserta, resKas, allSetoran] = await Promise.all([
    supabase.from("config_bulan").select("*"),
    supabase.from("master_peserta").select("*").order("no_lama", { ascending: true }),
    supabase.from("kas_dan_alokasi").select("*").order("kode", { ascending: true }),
    fetchAllSetoran(),
  ]);

  if (resBulan.error) throw resBulan.error;
  if (resPeserta.error) throw resPeserta.error;
  if (resKas.error) throw resKas.error;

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

  allSetoran.forEach((row) => {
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
    hasLogs: allSetoran.length > 0,
    lastUpdated: new Date().toISOString(),
  };
}

export async function postKeSheets(payload) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi");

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

  if (payload.action === "TOGGLE_KAS") {
    const { error } = await supabase
      .from("kas_dan_alokasi")
      .update({ status: String(payload.status) })
      .eq("kode", String(payload.kode));
    if (error) throw error;
    return { status: "ok" };
  }

  if (payload.action === "MIGRASI_EXCEL") {
    // Deduplikasi key sebelum upsert agar PostgreSQL tidak menolak batch
    if (payload.daftarBulan?.length) {
      const uniqueBulan = Array.from(
        new Map(
          payload.daftarBulan.map((b) => [
            String(b.kode).trim(),
            {
              kode: String(b.kode).trim(),
              label: String(b.label).trim(),
              short: String(b.short).trim(),
              hari: Number(b.hari) || 31,
              rekap_lama: Number(b.rekapLama) || 0,
            },
          ]),
        ).values(),
      );
      const { error } = await supabase.from("config_bulan").upsert(uniqueBulan);
      if (error) throw error;
    }

    if (payload.pesertaList?.length) {
      const uniquePeserta = Array.from(
        new Map(
          payload.pesertaList.map((p, idx) => [
            String(p.id || `P-${idx + 1}`).trim(),
            {
              id: String(p.id || `P-${idx + 1}`).trim(),
              no_lama: Number(p.noLama) || idx + 1,
              nama: String(p.nama).trim(),
              kelompok: String(p.kelompok || "UMUM").trim(),
              catatan_audit: String(p.catatanAudit || "-").trim(),
            },
          ]),
        ).values(),
      );
      const { error } = await supabase.from("master_peserta").upsert(uniquePeserta);
      if (error) throw error;
    }

    if (payload.kasAlokasi?.length) {
      const uniqueKas = Array.from(
        new Map(
          payload.kasAlokasi.map((k, idx) => {
            const kodeUnik = String(k.kode || `POS-${String(idx + 1).padStart(2, "0")}`).trim();
            return [
              kodeUnik,
              {
                kode: kodeUnik,
                kategori: String(k.kategori || "").trim(),
                keterangan: String(k.keterangan || "").trim(),
                nominal_ribu: Number(k.nominalRibu) || 0,
                status: String(k.status || "Terkonfirmasi").trim(),
                catatan: String(k.catatan || "").trim(),
              },
            ];
          }),
        ).values(),
      );
      const { error } = await supabase.from("kas_dan_alokasi").upsert(uniqueKas);
      if (error) throw error;
    }

    if (payload.logs?.length) {
      const uniqueLogs = Array.from(
        new Map(
          payload.logs.map((l) => [
            `${l.bulanKode}_${l.pesertaId}_${l.tanggal}`,
            {
              bulan_kode: String(l.bulanKode).trim(),
              peserta_id: String(l.pesertaId).trim(),
              tanggal: Number(l.tanggal),
              nilai: String(l.nilai).trim(),
            },
          ]),
        ).values(),
      );

      for (let i = 0; i < uniqueLogs.length; i += 1000) {
        const { error } = await supabase.from("setoran_harian").upsert(uniqueLogs.slice(i, i + 1000));
        if (error) throw error;
      }
    }

    return { status: "ok" };
  }

  return { status: "ignored" };
}
