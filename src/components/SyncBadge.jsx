export default function SyncBadge({ status, lastSynced, errorMsg, onRefresh }) {
  const jam = lastSynced
    ? lastSynced.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";

  const config = {
    syncing: {
      bg: "bg-amber-50 border-amber-200 text-amber-800",
      dot: "bg-amber-500 animate-ping",
      text: "Menyinkronkan ke Database mohon tunggu yaa...",
    },
    synced: {
      bg: "bg-emerald-50 border-emerald-200 text-emerald-800",
      dot: "bg-emerald-500",
      text: `Amann Sudah Tersinkron ke Database${jam ? ` • ${jam}` : ""}`,
    },
    offline: {
      bg: "bg-slate-100 border-slate-300 text-slate-700",
      dot: "bg-slate-500",
      text: "Offline (Tersimpan lokal di HP)",
    },
    error: {
      bg: "bg-rose-50 border-rose-200 text-rose-800",
      dot: "bg-rose-600",
      text: `Gagal Sync: ${errorMsg || "Cek koneksi"}`,
    },
  };

  const current = config[status] || config.syncing;

  return (
    <div className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium ${current.bg}`}>
      <div className="flex items-center gap-2 truncate">
        <span className={`w-2 h-2 rounded-full shrink-0 ${current.dot}`} />
        <span className="truncate">{current.text}</span>
      </div>
      <button type="button" onClick={onRefresh} disabled={status === "syncing"} className="shrink-0 px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white border border-current/20 font-semibold transition disabled:opacity-50">
        {status === "syncing" ? "Proses..." : "Refresh"}
      </button>
    </div>
  );
}
