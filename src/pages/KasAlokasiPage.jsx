import { AlertCircle, Check, CheckCircle, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { formatRp } from "../utils/excelService";

const KATEGORI_LIST = ["Rekening Bank", "Simpanan Luar / Piutang", "Kas Tunai", "Stok Barang Sembako", "Pengeluaran / Pinjaman"];

const STATUS_LIST = ["Terkonfirmasi", "Perlu Bukti/Kwitansi"];

export default function KasAlokasiPage({ data, stats, onTambahKas, onToggleStatusKas, onEditKas, onHapusKas }) {
  const [kategori, setKategori] = useState("Rekening Bank");
  const [keterangan, setKeterangan] = useState("");
  const [nominalRibu, setNominalRibu] = useState("");
  const [status, setStatus] = useState("Terkonfirmasi");
  const [catatan, setCatatan] = useState("");

  const [editingKode, setEditingKode] = useState(null);
  const [editForm, setEditForm] = useState({
    kategori: "Rekening Bank",
    keterangan: "",
    nominalRibu: "",
    status: "Terkonfirmasi",
    catatan: "",
  });

  const kasList = data?.kasAlokasi || [];

  const handleSubmit = (e) => {
    e.preventDefault();
    const numNominal = Number(nominalRibu);
    if (!keterangan.trim() || Number.isNaN(numNominal) || numNominal <= 0) return;

    onTambahKas?.({
      kategori,
      keterangan: keterangan.trim(),
      nominalRibu: numNominal,
      status,
      catatan: catatan.trim() || "-",
    });

    setKeterangan("");
    setNominalRibu("");
    setCatatan("");
  };

  const mulaiEdit = (item) => {
    setEditingKode(item.kode);
    setEditForm({
      kategori: item.kategori || "Rekening Bank",
      keterangan: item.keterangan || "",
      nominalRibu: String(item.nominalRibu ?? ""),
      status: item.status || "Terkonfirmasi",
      catatan: item.catatan && item.catatan !== "-" ? item.catatan : "",
    });
  };

  const batalEdit = () => {
    setEditingKode(null);
  };

  const simpanEdit = async (kode) => {
    const numNominal = Number(editForm.nominalRibu);
    if (!editForm.keterangan.trim()) {
      alert("Keterangan pos tidak boleh kosong.");
      return;
    }
    if (Number.isNaN(numNominal) || numNominal < 0) {
      alert("Nominal (ribu Rp) harus berupa angka 0 atau lebih.");
      return;
    }

    const payload = {
      kategori: editForm.kategori,
      keterangan: editForm.keterangan.trim(),
      nominalRibu: numNominal,
      status: editForm.status,
      catatan: editForm.catatan.trim() || "-",
    };

    await onEditKas?.(kode, payload);
    setEditingKode(null);
  };

  const handleHapus = async (item) => {
    const yakin = confirm(`Hapus pos "${item.kode} - ${item.keterangan}" (${formatRp(item.nominalRibu)})?`);
    if (!yakin) return;
    if (editingKode === item.kode) {
      setEditingKode(null);
    }
    await onHapusKas?.(item.kode);
  };

  return (
    <div className="space-y-6 pb-16 sm:pb-4">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-900">Buku Besar Kas, Rekening Bank & Inventaris Sembako</h2>
        <p className="text-xs text-slate-500">Rekonsiliasi neraca kas teralokasi terhadap total setoran masuk peserta</p>
      </div>

      {/* Ringkasan Rekonsiliasi */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500 font-semibold">TOTAL SETORAN PESERTA</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{formatRp(stats?.totalSetoranRibu || 0)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500 font-semibold">TOTAL DANA & STOK TERALOKASI</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">{formatRp(stats?.totalAlokasiRibu || 0)}</p>
        </div>
        <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200">
          <p className="text-xs text-amber-800 font-semibold">SELISIH BELUM TERALOKASI</p>
          <p className="text-xl font-bold text-amber-900 mt-1">{formatRp(stats?.selisihKasRibu || 0)}</p>
        </div>
      </div>

      {/* Daftar Mobile (< md) */}
      <div className="md:hidden space-y-2.5">
        {kasList.map((item) => {
          const isEditing = editingKode === item.kode;
          return (
            <div key={item.kode} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
              {isEditing ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{item.kode}</span>
                    <span className="text-[11px] font-semibold text-slate-500">Mode Edit</span>
                  </div>

                  <select value={editForm.kategori} onChange={(e) => setEditForm((prev) => ({ ...prev, kategori: e.target.value }))} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs bg-white">
                    {KATEGORI_LIST.map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={editForm.keterangan}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, keterangan: e.target.value }))}
                    placeholder="Keterangan pos..."
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={editForm.nominalRibu}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, nominalRibu: e.target.value }))}
                      placeholder="Nominal (rb)"
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-bold"
                    />
                    <select value={editForm.status} onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value }))} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs bg-white">
                      {STATUS_LIST.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    value={editForm.catatan}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, catatan: e.target.value }))}
                    placeholder="Catatan sumber / kwitansi..."
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs"
                  />

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button type="button" onClick={batalEdit} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                      <X className="w-3.5 h-3.5" />
                      Batal
                    </button>
                    <button type="button" onClick={() => simpanEdit(item.kode)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                      <Check className="w-3.5 h-3.5" />
                      Simpan
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{item.kode}</span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">{item.kategori}</span>
                      </div>
                      <p className="font-bold text-slate-900 text-sm mt-1">{item.keterangan}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-emerald-700 text-sm">{formatRp(item.nominalRibu)}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{Number(item.nominalRibu || 0).toLocaleString("id-ID")} rb</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500">Catatan: {item.catatan || "-"}</p>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onToggleStatusKas?.(item.kode)}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full ${item.status === "Terkonfirmasi" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
                    >
                      {item.status === "Terkonfirmasi" ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                      {item.status}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => mulaiEdit(item)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <Pencil className="w-3.5 h-3.5 text-blue-600" />
                        Edit
                      </button>
                      <button type="button" onClick={() => handleHapus(item)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50">
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Tabel Desktop (>= md) */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Kategori Alokasi</th>
              <th className="px-4 py-3">Pos / Keterangan Dana</th>
              <th className="px-4 py-3 text-right">Nominal (Ribu)</th>
              <th className="px-4 py-3 text-right">Nominal (Rp)</th>
              <th className="px-4 py-3">Status Verifikasi</th>
              <th className="px-4 py-3">Catatan Sumber</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {kasList.map((item) => {
              const isEditing = editingKode === item.kode;
              return (
                <tr key={item.kode} className="hover:bg-slate-50 align-middle">
                  <td className="px-4 py-3 font-mono font-bold text-slate-700 whitespace-nowrap">{item.kode}</td>

                  {isEditing ? (
                    <>
                      <td className="px-4 py-2.5">
                        <select value={editForm.kategori} onChange={(e) => setEditForm((prev) => ({ ...prev, kategori: e.target.value }))} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white w-full min-w-[155px]">
                          {KATEGORI_LIST.map((kat) => (
                            <option key={kat} value={kat}>
                              {kat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="text"
                          value={editForm.keterangan}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, keterangan: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              simpanEdit(item.kode);
                            } else if (e.key === "Escape") {
                              batalEdit();
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold w-full min-w-[180px]"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          value={editForm.nominalRibu}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, nominalRibu: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              simpanEdit(item.kode);
                            } else if (e.key === "Escape") {
                              batalEdit();
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono text-right w-28"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-emerald-700 whitespace-nowrap">{formatRp(Number(editForm.nominalRibu) || 0)}</td>
                      <td className="px-4 py-2.5">
                        <select value={editForm.status} onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value }))} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                          {STATUS_LIST.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="text"
                          value={editForm.catatan}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, catatan: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              simpanEdit(item.kode);
                            } else if (e.key === "Escape") {
                              batalEdit();
                            }
                          }}
                          placeholder="Catatan..."
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs w-full min-w-[140px]"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => simpanEdit(item.kode)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                            <Check className="w-3.5 h-3.5" />
                            Simpan
                          </button>
                          <button type="button" onClick={batalEdit} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold">
                            <X className="w-3.5 h-3.5" />
                            Batal
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">{item.kategori}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{item.keterangan}</td>
                      <td className="px-4 py-3 text-right font-mono">{Number(item.nominalRibu || 0).toLocaleString("id-ID")}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700 whitespace-nowrap">{formatRp(item.nominalRibu)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleStatusKas?.(item.kode)}
                          title="Klik untuk ubah status verifikasi"
                          className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${item.status === "Terkonfirmasi" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
                        >
                          {item.status === "Terkonfirmasi" ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                          {item.status}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{item.catatan}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => mulaiEdit(item)}
                            title="Edit pos"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 hover:border-blue-200 text-slate-700 hover:text-blue-700 text-xs font-semibold transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleHapus(item)}
                            title="Hapus pos"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Form Tambah Pos Alokasi Baru */}
      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Tambah Pos Kas / Stok Barang / Pengeluaran Baru</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select value={kategori} onChange={(e) => setKategori(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            {KATEGORI_LIST.map((kat) => (
              <option key={kat} value={kat}>
                {kat}
              </option>
            ))}
          </select>

          <input type="text" placeholder="Keterangan (misal: Stok Minyak Goreng)" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" required />

          <input type="number" placeholder="Nominal (Ribu Rp, misal: 5000)" value={nominalRibu} onChange={(e) => setNominalRibu(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" required />

          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            {STATUS_LIST.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <button type="submit" className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">
            <Plus className="w-4 h-4" />
            Simpan Pos
          </button>
        </div>
        <input type="text" placeholder="Catatan sumber / kwitansi (opsional)..." value={catatan} onChange={(e) => setCatatan(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
      </form>
    </div>
  );
}
