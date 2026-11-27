import * as XLSX from "xlsx";

export const BULAN_DEFAULT = [
  { kode: "APR_2026", label: "April 2026", short: "Apr '26", hari: 30, rekapLama: 15551 },
  { kode: "MEI_2026", label: "Mei 2026", short: "Mei '26", hari: 31, rekapLama: 20790 },
  { kode: "JUNI_2026", label: "Juni 2026", short: "Jun '26", hari: 30, rekapLama: 18702 },
  { kode: "JULI_2026", label: "Juli 2026", short: "Jul '26", hari: 31, rekapLama: 17322 },
  { kode: "AGUSTUS_2026", label: "Agustus 2026", short: "Agu '26", hari: 31, rekapLama: 11707 },
  { kode: "SEPTEMBER_2026", label: "September 2026", short: "Sep '26", hari: 30, rekapLama: 11931 },
  { kode: "OKTOBER_2026", label: "Oktober 2026", short: "Okt '26", hari: 31, rekapLama: 11411 },
  { kode: "NOVEMBER_2026", label: "November 2026", short: "Nov '26", hari: 30, rekapLama: 8959 },
];

export function parseWorkbook(arrayBuffer) {
  const wb = XLSX.read(arrayBuffer, { type: "array" });

  // 1. Baca Rekap Manual Lama dari DASHBOARD_RINGKASAN
  const rekapLamaMap = {};
  if (wb.Sheets["DASHBOARD_RINGKASAN"]) {
    const dashRows = XLSX.utils.sheet_to_json(wb.Sheets["DASHBOARD_RINGKASAN"], { header: 1, defval: null });
    for (let r = 8; r <= 15; r++) {
      const row = dashRows[r];
      if (row && row[0]) {
        rekapLamaMap[String(row[0]).trim()] = Number(row[4]) || 0;
      }
    }
  }

  // 2. Baca MASTER_PESERTA (Baris index 3 = header, index 4..166 = 163 peserta)
  const masterRows = XLSX.utils.sheet_to_json(wb.Sheets["MASTER_PESERTA"], { header: 1, defval: null });
  const pesertaList = [];
  for (let r = 4; r < masterRows.length; r++) {
    const row = masterRows[r];
    if (row && row[0] && String(row[0]).startsWith("P-")) {
      pesertaList.push({
        id: String(row[0]).trim(),
        noLama: Number(row[1]) || r - 3,
        nama: String(row[2] || "").trim(),
        kelompok: String(row[3] || "UMUM").trim(),
        catatanAudit: String(row[17] || "-").trim(),
      });
    }
  }

  // 3. Baca Semua Tab Bulanan
  const daftarBulan = [];
  const transaksi = {}; // { 'APR_2026': { 'P-001': { 1: 2, 2: 'x', ... } } }

  wb.SheetNames.forEach((sheetName) => {
    if (sheetName.endsWith("_2026") || sheetName.endsWith("_2027")) {
      const metaDefault = BULAN_DEFAULT.find((b) => b.kode === sheetName);
      daftarBulan.push({
        kode: sheetName,
        label: metaDefault ? metaDefault.label : sheetName.replace("_", " "),
        short: metaDefault ? metaDefault.short : sheetName.slice(0, 3),
        hari: metaDefault ? metaDefault.hari : 31,
        rekapLama: rekapLamaMap[sheetName] ?? (metaDefault ? metaDefault.rekapLama : 0),
      });

      const sheetRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: null });
      transaksi[sheetName] = {};

      for (let r = 4; r < sheetRows.length; r++) {
        const row = sheetRows[r];
        if (row && row[0] && String(row[0]).startsWith("P-")) {
          const id = String(row[0]).trim();
          const harian = {};
          for (let tgl = 1; tgl <= 31; tgl++) {
            const val = row[3 + tgl]; // kolom index 4 = Tgl 1
            if (val !== null && val !== undefined && val !== "") {
              if (typeof val === "number") {
                harian[tgl] = val;
              } else if (String(val).trim().toLowerCase() === "x") {
                harian[tgl] = "x";
              } else if (!isNaN(Number(val))) {
                harian[tgl] = Number(val);
              }
            }
          }
          transaksi[sheetName][id] = harian;
        }
      }
    }
  });

  // 4. Baca KAS_DAN_ALOKASI
  const kasRows = XLSX.utils.sheet_to_json(wb.Sheets["KAS_DAN_ALOKASI"], { header: 1, defval: null });
  const kasAlokasi = [];
  for (let r = 4; r < kasRows.length; r++) {
    const row = kasRows[r];
    if (row && row[0] && String(row[0]).startsWith("POS-")) {
      kasAlokasi.push({
        kode: String(row[0]).trim(),
        kategori: String(row[1] || "").trim(),
        keterangan: String(row[2] || "").trim(),
        nominalRibu: Number(row[3]) || 0,
        status: String(row[5] || "Terkonfirmasi").trim(),
        catatan: String(row[6] || "").trim(),
      });
    }
  }

  return {
    pesertaList,
    daftarBulan,
    transaksi,
    kasAlokasi,
    lastUpdated: new Date().toISOString(),
  };
}

export function hitungStatistik(data) {
  const { pesertaList, daftarBulan, transaksi, kasAlokasi } = data;

  const bulanAktifTerakhir = daftarBulan[daftarBulan.length - 1]?.kode || "NOVEMBER_2026";
  const bulanSebelumnya = daftarBulan[daftarBulan.length - 2]?.kode || "OKTOBER_2026";

  // Hitung rekap per bulan
  const rekapBulanan = daftarBulan.map((b) => {
    let totalRibu = 0;
    let penyetorAktif = 0;
    const dataBulan = transaksi[b.kode] || {};

    pesertaList.forEach((p) => {
      const harian = dataBulan[p.id] || {};
      let sumPeserta = 0;
      Object.values(harian).forEach((v) => {
        if (typeof v === "number") sumPeserta += v;
      });
      if (sumPeserta > 0) {
        totalRibu += sumPeserta;
        penyetorAktif += 1;
      }
    });

    return {
      ...b,
      totalRibu,
      totalRp: totalRibu * 1000,
      selisihAuditRibu: totalRibu - (b.rekapLama || 0),
      penyetorAktif,
    };
  });

  // Hitung rekap per peserta
  const rekapPeserta = pesertaList.map((p) => {
    const perBulan = {};
    let totalRibu = 0;
    let totalHariSetor = 0;
    let totalAbsen = 0;

    daftarBulan.forEach((b) => {
      const harian = transaksi[b.kode]?.[p.id] || {};
      let sumBulan = 0;
      Object.values(harian).forEach((v) => {
        if (typeof v === "number" && v > 0) {
          sumBulan += v;
          totalHariSetor += 1;
        } else if (v === "x") {
          totalAbsen += 1;
        }
      });
      perBulan[b.kode] = sumBulan;
      totalRibu += sumBulan;
    });

    const setorBulanIni = perBulan[bulanAktifTerakhir] || 0;
    const setorBulanLalu = perBulan[bulanSebelumnya] || 0;

    let status = "Belum Pernah Setor";
    if (setorBulanIni > 0) {
      status = "Aktif Rutin";
    } else if (setorBulanLalu > 0) {
      status = "Jeda Bulan Ini";
    } else if (totalRibu > 0) {
      status = "Berhenti / Tidak Aktif";
    }

    return {
      ...p,
      perBulan,
      totalRibu,
      totalRp: totalRibu * 1000,
      totalHariSetor,
      totalAbsen,
      status,
    };
  });

  const totalSetoranRibu = rekapBulanan.reduce((acc, b) => acc + b.totalRibu, 0);
  const totalAlokasiRibu = kasAlokasi.reduce((acc, k) => acc + (Number(k.nominalRibu) || 0), 0);
  const selisihKasRibu = totalSetoranRibu - totalAlokasiRibu;

  const statusCounts = {
    "Aktif Rutin": rekapPeserta.filter((p) => p.status === "Aktif Rutin").length,
    "Jeda Bulan Ini": rekapPeserta.filter((p) => p.status === "Jeda Bulan Ini").length,
    "Berhenti / Tidak Aktif": rekapPeserta.filter((p) => p.status === "Berhenti / Tidak Aktif").length,
    "Belum Pernah Setor": rekapPeserta.filter((p) => p.status === "Belum Pernah Setor").length,
  };

  return {
    rekapBulanan,
    rekapPeserta,
    totalSetoranRibu,
    totalAlokasiRibu,
    selisihKasRibu,
    statusCounts,
    bulanAktifTerakhir,
  };
}

export function exportToExcel(data, stats) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: DASHBOARD_RINGKASAN
  const dashData = [
    ["DASHBOARD ANALITIK & PEMBUKUAN TABUNGAN SEMBAKO 2026"],
    [`Diekspor dari Web Sistem Pembukuan • ${stats.rekapPeserta.length} Peserta Terdaftar`],
    [],
    ["RINGKASAN UTAMA", "Nominal (Ribu Rp)", "Nominal (Rupiah)"],
    ["Total Setoran Masuk (Riil)", stats.totalSetoranRibu, stats.totalSetoranRibu * 1000],
    ["Total Dana & Stok Teralokasi", stats.totalAlokasiRibu, stats.totalAlokasiRibu * 1000],
    ["Selisih Kas Belum Teralokasi", stats.selisihKasRibu, stats.selisihKasRibu * 1000],
    [],
    ["Kode Tab", "Bulan", "Hitung Otomatis (Ribu)", "Hitung Otomatis (Rp)", "Rekap Manual Lama (Ribu)", "Selisih Audit (Ribu)", "Penyetor Aktif"],
    ...stats.rekapBulanan.map((b) => [b.kode, b.label, b.totalRibu, b.totalRp, b.rekapLama, b.selisihAuditRibu, b.penyetorAktif]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dashData), "DASHBOARD_RINGKASAN");

  // Sheet 2: MASTER_PESERTA
  const masterHeader = ["ID Unik", "No Lama", "Nama Peserta (Unik)", "Kelompok", "Status Keaktifan", ...data.daftarBulan.map((b) => b.short), "Total (Ribu Rp)", "Total Rupiah (Rp)", "Total Hari Setor", "Total Absen (x)", "Catatan Audit"];
  const masterBody = stats.rekapPeserta.map((p) => [p.id, p.noLama, p.nama, p.kelompok, p.status, ...data.daftarBulan.map((b) => p.perBulan[b.kode] || 0), p.totalRibu, p.totalRp, p.totalHariSetor, p.totalAbsen, p.catatanAudit]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["MASTER DATA PESERTA & REKAP AKUMULASI"], [], [], masterHeader, ...masterBody]), "MASTER_PESERTA");

  // Sheet 3: KAS_DAN_ALOKASI
  const kasHeader = ["Kode Pos", "Kategori Alokasi", "Pos / Keterangan Dana", "Nominal (Ribu Rp)", "Nominal (Rp Penuh)", "Status Verifikasi", "Catatan Sumber"];
  const kasBody = data.kasAlokasi.map((k) => [k.kode, k.kategori, k.keterangan, k.nominalRibu, k.nominalRibu * 1000, k.status, k.catatan]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["BUKU BESAR KAS, REKENING BANK & STOK SEMBAKO"], [], [], kasHeader, ...kasBody]), "KAS_DAN_ALOKASI");

  // Sheet Bulanan
  data.daftarBulan.forEach((b) => {
    const tglCols = Array.from({ length: 31 }, (_, i) => `Tgl ${i + 1}`);
    const header = ["ID Unik", "No", "Nama Peserta", "Kelompok", ...tglCols, "Total (Ribu)", "Hari Setor", "Absen (x)"];
    const rows = data.pesertaList.map((p) => {
      const harian = data.transaksi[b.kode]?.[p.id] || {};
      let tot = 0,
        hSetor = 0,
        absen = 0;
      const cells = Array.from({ length: 31 }, (_, i) => {
        const val = harian[i + 1] ?? "";
        if (typeof val === "number") {
          tot += val;
          hSetor++;
        } else if (val === "x") {
          absen++;
        }
        return val;
      });
      return [p.id, p.noLama, p.nama, p.kelompok, ...cells, tot, hSetor, absen];
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[`BUKU SETORAN HARIAN — ${b.label.toUpperCase()}`], [], [], header, ...rows]), b.kode);
  });

  XLSX.writeFile(wb, `Tabungan_Sembako_2026_Update_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export const formatRp = (ribu) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format((ribu || 0) * 1000);
