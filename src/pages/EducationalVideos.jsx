import { useState, useEffect, useCallback } from "react";
import { authFetch, getToken } from "../utils/auth.js";
import {
  Play,
  Folder,
  FolderPlus,
  Video,
  ExternalLink,
  ChevronLeft,
  X,
  Eye,
  Plus,
  Users,
  Baby,
  Trash2,
  Edit3,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ─── بيانات أولية ──────────────────────────────────────────────────────────────
const INITIAL_DATA = {
  kids: [],
  parents: [],
};

const API_BASE = "https://admindash.runasp.net/api";

const normalizeVideo = (video) => ({
  ...video,
  desc: video.desc ?? video.description ?? "",
  duration: video.duration ?? "0",
  sortOrder: video.sortOrder ?? 0,
});

const normalizePlaylist = (playlist) => ({
  ...playlist,
  description: playlist.description ?? "",
  videos: Array.isArray(playlist.videos)
    ? playlist.videos.map(normalizeVideo)
    : [],
});

// ─── مكوّن VideoCard ──────────────────────────────────────────────────────────
function VideoCard({ video, accent, onEdit, onDelete }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="group flex gap-4 p-4 rounded-2xl bg-white/60 border border-white
                 hover:bg-white hover:shadow-[0_10px_30px_rgba(79,70,229,0.08)] transition-all"
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 shadow-sm"
        style={{ background: accent + "18", color: accent }}
      >
        <Play size={16} fill="currentColor" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-black text-slate-800 mb-0.5 truncate group-hover:text-indigo-600 transition-colors">
          {video.title}
        </p>
        <p className="text-xs text-slate-500 mb-1 truncate font-bold">
          {video.desc}
        </p>
        <div className="flex items-center gap-3">
          <a
            href={video.link}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-[10px] font-black hover:underline"
            style={{ color: accent }}
          >
            <ExternalLink size={10} /> فتح الرابط
          </a>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit(video);
          }}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-blue-500 hover:bg-blue-50 transition-all"
          title="تعديل الفيديو"
        >
          <Edit3 size={14} />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(video.id);
          }}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all"
          title="حذف الفيديو"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </motion.div>
  );
}

// ─── مكوّن PlaylistRow ────────────────────────────────────────────────────────
function PlaylistRow({
  playlist,
  isActive,
  accent,
  onClick,
  onEdit,
  onDelete,
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={`p-5 rounded-3xl cursor-pointer transition-all border-2 group relative ${
        isActive
          ? "bg-white shadow-[0_10px_30px_rgba(79,70,229,0.1)]"
          : "bg-white/60 border-transparent hover:bg-white hover:border-white hover:shadow-[0_10px_30px_rgba(79,70,229,0.05)]"
      }`}
      style={isActive ? { borderColor: accent } : {}}
    >
      <div className="flex items-center gap-4">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 transition-all shadow-sm"
          style={{
            background: isActive ? accent : accent + "18",
            color: isActive ? "#fff" : accent,
          }}
        >
          <Folder size={24} fill={isActive ? "currentColor" : "none"} />
        </div>
        <div className="flex-1 min-w-0">
          <p
            className={`text-base font-black truncate transition-colors ${isActive ? "text-indigo-950" : "text-slate-800"}`}
          >
            {playlist.title}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 font-bold">
            {playlist.videos.length} فيديوهات
          </p>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(playlist);
            }}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-blue-500 hover:bg-blue-50 transition-all border border-transparent hover:border-blue-100"
            title="تعديل السلسلة"
          >
            <Edit3 size={16} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(playlist.id);
            }}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all border border-transparent hover:border-rose-100"
            title="حذف السلسلة"
          >
            <Trash2 size={16} />
          </button>
        </div>

        <ChevronLeft
          size={20}
          className="shrink-0 transition-colors"
          style={{ color: isActive ? accent : "#cbd5e1" }}
        />
      </div>
    </motion.div>
  );
}

// ─── Modal إضافة سلسلة / فيديو ───────────────────────────────────────────────
function AddModal({ open, onClose, onSave, tab, editData, mode }) {
  const accent = tab === "kids" ? "#10b981" : "#6366f1";

  const [step, setStep] = useState(mode === "video" ? "video" : "playlist"); // 'playlist' | 'video'
  const [playlist, setPlaylist] = useState({ title: "", description: "" });
  const [video, setVideo] = useState({
    title: "",
    link: "",
    desc: "",
    duration: "0",
    sortOrder: 0,
  });
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (editData) {
      if (mode === "playlist") {
        setPlaylist({
          title: editData.title,
          description: editData.description || "",
        });
      } else if (mode === "video") {
        setVideo({
          title: editData.title,
          link: editData.link,
          desc: editData.desc || "",
          duration: editData.duration ?? "0",
          sortOrder: editData.sortOrder ?? 0,
        });
      }
    } else {
      reset();
    }
  }, [editData, mode, open]);

  const reset = () => {
    setStep(mode === "video" ? "video" : "playlist");
    setPlaylist({ title: "", description: "" });
    setVideo({ title: "", link: "", desc: "" });
    setShowPreview(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSave = async () => {
    if (mode === "playlist") {
      if (!playlist.title.trim()) return;
      const result = {
        ...editData,
        id: editData?.id || Date.now(),
        title: playlist.title.trim(),
        description: playlist.description.trim(),
        videos:
          editData?.videos ||
          (video.title.trim()
            ? [
                {
                  id: Date.now() + 1,
                  title: video.title.trim(),
                  link: video.link.trim() || "#",
                  desc: video.desc.trim(),
                },
              ]
            : []),
      };
      await onSave(result);
    } else if (mode === "video") {
      if (!video.title.trim()) return;
      const result = {
        id: editData?.id || Date.now(),
        title: video.title.trim(),
        link: video.link.trim() || "#",
        desc: video.desc.trim(),
        duration: video.duration || "0",
        sortOrder: Number(video.sortOrder) || 0,
      };
      await onSave(result);
    }
    handleClose();
  };

  const previewReady =
    mode === "playlist" ? playlist.title.trim() : video.title.trim();

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{
          background: "rgba(15,23,42,0.4)",
          backdropFilter: "blur(8px)",
        }}
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white/90 backdrop-blur-xl rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.1)] border border-white w-full max-w-lg overflow-hidden"
          dir="rtl"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-8 pt-8 pb-5 border-b border-indigo-50/50">
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm"
                style={{ background: accent + "18", color: accent }}
              >
                {mode === "playlist" ? (
                  <FolderPlus size={24} />
                ) : (
                  <Video size={24} />
                )}
              </div>
              <div>
                <p className="text-base font-black text-slate-800">
                  {editData ? "تعديل " : "إضافة "}
                  {mode === "playlist" ? "سلسلة" : "فيديو"}
                </p>
                <p className="text-xs font-bold text-slate-400 mt-0.5">
                  {tab === "kids" ? "للأطفال" : "لأولياء الأمور"}
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="w-10 h-10 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center transition-colors border border-slate-100"
            >
              <X size={18} className="text-slate-500" />
            </button>
          </div>

          {/* Steps (Only for new playlists) */}
          {!editData && mode === "playlist" && (
            <div className="flex gap-0 border-b border-indigo-50/50 bg-slate-50/50">
              {["معلومات السلسلة", "إضافة فيديو أول"].map((label, i) => {
                const stepKey = i === 0 ? "playlist" : "video";
                const isActive = step === stepKey;
                return (
                  <button
                    key={i}
                    onClick={() => setStep(stepKey)}
                    className="flex-1 py-4 text-sm font-black transition-all border-b-2"
                    style={{
                      borderColor: isActive ? accent : "transparent",
                      color: isActive ? accent : "#94a3b8",
                      backgroundColor: isActive ? "white" : "transparent",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="p-8">
            {/* Step 1: Playlist info */}
            {step === "playlist" && (
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-black text-slate-500 block mb-2 tracking-wide">
                    عنوان السلسلة *
                  </label>
                  <input
                    className="w-full border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-800 outline-none transition-all focus:bg-white bg-slate-50"
                    onFocus={(e) => (e.target.style.borderColor = accent)}
                    onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
                    placeholder="مثال: سلسلة الحروف العربية"
                    value={playlist.title}
                    onChange={(e) =>
                      setPlaylist((p) => ({ ...p, title: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 block mb-2 tracking-wide">
                    وصف السلسلة
                  </label>
                  <textarea
                    rows={3}
                    className="w-full border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-800 outline-none resize-none transition-all focus:bg-white bg-slate-50"
                    onFocus={(e) => (e.target.style.borderColor = accent)}
                    onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
                    placeholder="وصف مختصر للسلسلة..."
                    value={playlist.description}
                    onChange={(e) =>
                      setPlaylist((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {/* Step 2: Video info */}
            {step === "video" && (
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-black text-slate-500 block mb-2 tracking-wide">
                    عنوان الفيديو *
                  </label>
                  <input
                    className="w-full border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-800 outline-none transition-all focus:bg-white bg-slate-50"
                    onFocus={(e) => (e.target.style.borderColor = accent)}
                    onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
                    placeholder="مثال: مقدمة عن الحروف"
                    value={video.title}
                    onChange={(e) =>
                      setVideo((v) => ({ ...v, title: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 block mb-2 tracking-wide">
                    رابط الفيديو
                  </label>
                  <input
                    className="w-full border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-800 outline-none transition-all focus:bg-white bg-slate-50"
                    onFocus={(e) => (e.target.style.borderColor = accent)}
                    onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
                    placeholder="https://youtube.com/watch?v=..."
                    value={video.link}
                    onChange={(e) =>
                      setVideo((v) => ({ ...v, link: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 block mb-2 tracking-wide">
                    وصف الفيديو
                  </label>
                  <input
                    className="w-full border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-800 outline-none transition-all focus:bg-white bg-slate-50"
                    onFocus={(e) => (e.target.style.borderColor = accent)}
                    onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
                    placeholder="وصف مختصر..."
                    value={video.desc}
                    onChange={(e) =>
                      setVideo((v) => ({ ...v, desc: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}

            {/* Preview (Only for playlist mode) */}
            {mode === "playlist" && (
              <AnimatePresence>
                {showPreview && previewReady && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: "auto", marginTop: 24 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    className="overflow-hidden"
                  >
                    <div
                      className="rounded-3xl p-5 border shadow-sm"
                      style={{
                        background: accent + "08",
                        borderColor: accent + "30",
                      }}
                    >
                      <p
                        className="text-[10px] font-black mb-4 uppercase tracking-widest"
                        style={{ color: accent }}
                      >
                        معاينة
                      </p>
                      <div className="flex items-start gap-4">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
                          style={{ background: accent + "20", color: accent }}
                        >
                          <Folder size={20} fill="currentColor" />
                        </div>
                        <div>
                          <p className="text-base font-black text-slate-800">
                            {playlist.title || "—"}
                          </p>
                          {playlist.description && (
                            <p className="text-xs font-bold text-slate-500 mt-1">
                              {playlist.description}
                            </p>
                          )}
                          {video.title && (
                            <div
                              className="mt-3 flex items-center gap-2 text-xs px-4 py-2 rounded-xl shadow-sm"
                              style={{
                                background: accent + "15",
                                color: accent,
                              }}
                            >
                              <Play size={14} fill="currentColor" />
                              <span className="font-black">{video.title}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>

          {/* Footer */}
          <div className="px-8 pb-8 flex items-center justify-between gap-4">
            {mode === "playlist" ? (
              <button
                onClick={() => setShowPreview((p) => !p)}
                disabled={!previewReady}
                className="flex items-center gap-2 text-xs font-black text-slate-400 hover:text-slate-600 disabled:opacity-30 transition-colors"
              >
                <Eye size={16} /> {showPreview ? "إخفاء المعاينة" : "معاينة"}
              </button>
            ) : (
              <div />
            )}

            <div className="flex gap-3">
              <button
                onClick={handleClose}
                className="px-6 py-3 rounded-2xl text-xs font-black text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleSave}
                disabled={!previewReady}
                className="px-6 py-3 rounded-2xl text-xs font-black text-white transition-all disabled:opacity-40 shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                style={{
                  background: accent,
                  boxShadow: `0 8px 20px ${accent}40`,
                }}
              >
                {editData
                  ? "حفظ التعديلات"
                  : mode === "playlist"
                    ? "حفظ السلسلة"
                    : "إضافة الفيديو"}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── الصفحة الرئيسية ──────────────────────────────────────────────────────────
const TABS = [
  { key: "kids", label: "للأطفال", Icon: Baby, accent: "#059669" },
  { key: "parents", label: "لأولياء الأمور", Icon: Users, accent: "#004E8F" },
];

export default function EducationalVideos() {
  const [data, setData] = useState(INITIAL_DATA);
  const [activeTab, setActiveTab] = useState("kids");
  const [selectedPlaylist, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("playlist"); // 'playlist' | 'video'
  const [editingItem, setEditingItem] = useState(null);

  const currentTab = TABS.find((t) => t.key === activeTab);
  const accent = currentTab.accent;
  const playlists = data[activeTab];
  const totalVideos = playlists.reduce((s, p) => s + p.videos.length, 0);

  const mapTabToAudience = (tab) => (tab === "parents" ? "parents" : "kids");
  const mapAudienceToTab = (audience) =>
    audience === "parents" ? "parents" : "kids";

  const fetchPlaylists = useCallback(async () => {
    setLoading(true);
    setError(null);

    // ensure we have an admin token before calling the API
    const token = getToken();
    if (!token) {
      setLoading(false);
      setError("غير مسجل - الرجاء تسجيل الدخول لإجراء الطلبات");
      return;
    }

    try {
      const response = await authFetch(`${API_BASE}/Playlists?audience=all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error("فشل تحميل السلاسل");
      }

      const result = await response.json();
      setData({
        kids: Array.isArray(result.kids)
          ? result.kids.map(normalizePlaylist)
          : [],
        parents: Array.isArray(result.parents)
          ? result.parents.map(normalizePlaylist)
          : [],
      });
    } catch (err) {
      setError(err.message || "حدث خطأ أثناء تحميل البيانات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlaylists();
  }, [fetchPlaylists]);

  const handleTabChange = (key) => {
    setActiveTab(key);
    setSelected(null);
  };

  // --- Playlist Actions ---
  const handleSavePlaylist = async (savedPl) => {
    const payload = {
      title: savedPl.title,
      description: savedPl.description,
      targetAudience: mapTabToAudience(activeTab),
    };

    // require token for write operations
    const token = getToken();
    if (!token) {
      window.alert("غير مسجل - الرجاء تسجيل الدخول لإجراء هذه العملية");
      return;
    }

    try {
      if (savedPl.id && typeof savedPl.id === "string") {
        const response = await authFetch(
          `${API_BASE}/Playlists/${savedPl.id}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        if (response.status === 401) {
          window.alert("غير مصرح - الرجاء تسجيل الدخول");
          return;
        }
        if (!response.ok) {
          throw new Error("فشل تحديث السلسلة");
        }

        setData((prev) => {
          const currentList = prev[activeTab];
          const updatedList = currentList.map((p) => {
            if (p.id !== savedPl.id) return p;
            return normalizePlaylist({
              ...p,
              ...payload,
              videos: savedPl.videos || p.videos || [],
            });
          });
          return { ...prev, [activeTab]: updatedList };
        });
        setSelected((prev) =>
          prev?.id === savedPl.id
            ? normalizePlaylist({
                ...prev,
                ...payload,
                videos: savedPl.videos || prev.videos || [],
              })
            : prev,
        );
      } else {
        const response = await authFetch(`${API_BASE}/Playlists`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (response.status === 401) {
          window.alert("غير مصرح - الرجاء تسجيل الدخول");
          return;
        }
        if (!response.ok) {
          throw new Error("فشل إنشاء السلسلة");
        }

        const created = await response.json();
        const newPlaylist = normalizePlaylist({
          ...created,
          videos: savedPl.videos || created.videos || [],
        });

        setData((prev) => ({
          ...prev,
          [activeTab]: [...prev[activeTab], newPlaylist],
        }));
        setSelected(newPlaylist);
      }
    } catch (err) {
      window.alert(err.message || "حدث خطأ أثناء حفظ السلسلة");
    }
  };

  const handleDeletePlaylist = async (id) => {
    if (!window.confirm("هل أنت متأكد من حذف هذه السلسلة بالكامل؟")) return;
    const token = getToken();
    if (!token) {
      window.alert("غير مسجل - الرجاء تسجيل الدخول لإجراء هذه العملية");
      return;
    }

    try {
      const response = await authFetch(`${API_BASE}/Playlists/${id}`, {
        method: "DELETE",
      });
      if (response.status === 401) {
        window.alert("غير مصرح - الرجاء تسجيل الدخول");
        return;
      }
      if (!response.ok) {
        throw new Error("فشل حذف السلسلة");
      }

      setData((prev) => ({
        ...prev,
        [activeTab]: prev[activeTab].filter((p) => p.id !== id),
      }));
      if (selectedPlaylist?.id === id) setSelected(null);
    } catch (err) {
      window.alert(err.message || "حدث خطأ أثناء حذف السلسلة");
    }
  };

  const openEditPlaylist = (pl) => {
    setEditingItem(pl);
    setModalMode("playlist");
    setModalOpen(true);
  };

  // --- Video Actions ---
  const handleSaveVideo = async (savedVideo) => {
    if (!selectedPlaylist) return;

    // الـ API قد تتوقع desc أو description - جرّب الاثنين
    const payload = {
      title: savedVideo.title,
      link: savedVideo.link,
      desc: savedVideo.desc,
      description: savedVideo.desc,
      duration: savedVideo.duration ?? "0",
      sortOrder: Number(savedVideo.sortOrder) || 0,
    };

    const token = getToken();
    if (!token) {
      window.alert("غير مسجل - الرجاء تسجيل الدخول لإجراء هذه العملية");
      return;
    }

    try {
      if (savedVideo.id && typeof savedVideo.id === "string") {
        // Edit existing video
        const response = await authFetch(
          `${API_BASE}/Playlists/${selectedPlaylist.id}/videos/${savedVideo.id}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        if (!response.ok) {
          throw new Error("فشل تحديث الفيديو");
        }

        const updatedData = { ...data };
        const currentList = updatedData[activeTab];
        const updatedList = currentList.map((pl) => {
          if (pl.id !== selectedPlaylist.id) return pl;
          const updatedVideos = pl.videos.map((v) =>
            v.id === savedVideo.id
              ? normalizeVideo({ ...v, ...payload, id: savedVideo.id })
              : v,
          );
          return { ...pl, videos: updatedVideos };
        });
        updatedData[activeTab] = updatedList;
        setData(updatedData);

        // Update selectedPlaylist separately
        const updatedPlaylist = updatedList.find(
          (pl) => pl.id === selectedPlaylist.id,
        );
        if (updatedPlaylist) {
          setSelected(updatedPlaylist);
        }
      } else {
        // Add new video
        const response = await authFetch(
          `${API_BASE}/Playlists/${selectedPlaylist.id}/videos`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        if (response.status === 401) {
          window.alert("غير مصرح - الرجاء تسجيل الدخول");
          return;
        }
        if (!response.ok) {
          const errorText = await response.text();
          console.error("API Error:", response.status, errorText);
          throw new Error(`فشل إضافة الفيديو: ${response.status}`);
        }

        const created = await response.json();
        console.log("API Response:", created);

        // تأكد من أن الـ ID من الـ API أو استخدم ID مؤقت
        const newVideo = normalizeVideo({
          ...created,
          id: created.id || savedVideo.id,
          ...payload,
        });

        const updatedData = { ...data };
        const currentList = updatedData[activeTab];
        const updatedList = currentList.map((pl) => {
          if (pl.id !== selectedPlaylist.id) return pl;
          return { ...pl, videos: [...pl.videos, newVideo] };
        });
        updatedData[activeTab] = updatedList;
        setData(updatedData);

        // Update selectedPlaylist separately
        const updatedPlaylist = updatedList.find(
          (pl) => pl.id === selectedPlaylist.id,
        );
        if (updatedPlaylist) {
          setSelected(updatedPlaylist);
        }

        // أعد تحميل البيانات من الـ API للتأكد من الحفظ
        setTimeout(() => {
          fetchPlaylists();
        }, 500);
      }
    } catch (err) {
      console.error("Video save error:", err);
      window.alert(err.message || "حدث خطأ أثناء حفظ الفيديو");
    }
  };

  const handleDeleteVideo = async (videoId) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الفيديو؟")) return;
    if (!selectedPlaylist) return;
    const token = getToken();
    if (!token) {
      window.alert("غير مسجل - الرجاء تسجيل الدخول لإجراء هذه العملية");
      return;
    }

    try {
      const response = await authFetch(
        `${API_BASE}/Playlists/${selectedPlaylist.id}/videos/${videoId}`,
        { method: "DELETE" },
      );
      if (response.status === 401) {
        window.alert("غير مصرح - الرجاء تسجيل الدخول");
        return;
      }
      if (!response.ok) {
        throw new Error("فشل حذف الفيديو");
      }

      setData((prev) => {
        const currentList = prev[activeTab];
        const newList = currentList.map((pl) => {
          if (pl.id !== selectedPlaylist.id) return pl;
          const updatedPl = {
            ...pl,
            videos: pl.videos.filter((v) => v.id !== videoId),
          };
          setSelected(updatedPl);
          return updatedPl;
        });
        return { ...prev, [activeTab]: newList };
      });
    } catch (err) {
      window.alert(err.message || "حدث خطأ أثناء حذف الفيديو");
    }
  };

  const openAddVideo = () => {
    setEditingItem(null);
    setModalMode("video");
    setModalOpen(true);
  };

  const openEditVideo = (video) => {
    setEditingItem(video);
    setModalMode("video");
    setModalOpen(true);
  };

  return (
    <div
      className="min-h-screen bg-custom-gradient font-sans relative overflow-hidden"
      dir="rtl"
    >
      {/* Decorative Background Elements */}
      {/* Decorative Background Elements - Optimized */}
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-blue-400/5 rounded-full blur-[80px] pointer-events-none transform-gpu"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-purple-400/5 rounded-full blur-[80px] pointer-events-none transform-gpu"></div>
      <div className="absolute top-[40%] left-[20%] w-[300px] h-[300px] bg-indigo-300/5 rounded-full blur-[60px] pointer-events-none transform-gpu"></div>

      {/* ── Header ── */}
      <div className="bg-white/70 backdrop-blur-xl border-b border-white px-8 py-8 shadow-[0_4px_30px_rgba(0,0,0,0.02)] relative z-10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-right">
            <h1 className="text-3xl font-black text-indigo-950">
              مكتبة الفيديوهات التعليمية
            </h1>
            <p className="text-sm font-bold text-indigo-900/60 mt-1.5">
              تنظيم المحتوى في سلاسل وفصول لسهولة الوصول
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center px-6 py-3 bg-white rounded-2xl shadow-sm border border-slate-50">
              <p className="text-2xl font-black text-indigo-600">
                {playlists.length}
              </p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                سلسلة
              </p>
            </div>
            <div className="text-center px-6 py-3 bg-white rounded-2xl shadow-sm border border-slate-50">
              <p className="text-2xl font-black text-purple-600">
                {totalVideos}
              </p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                فيديو
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="bg-white/40 backdrop-blur-md border-b border-white relative z-10">
        <div className="max-w-6xl mx-auto px-8 flex gap-2 pt-2">
          {TABS.map(({ key, label, Icon, accent: a }) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                onClick={() => handleTabChange(key)}
                className={`flex items-center gap-2 px-8 py-5 text-sm font-black transition-all border-b-4 rounded-t-2xl ${
                  isActive
                    ? "bg-white shadow-[0_-4px_10px_rgba(0,0,0,0.02)]"
                    : "hover:bg-white/60"
                }`}
                style={{
                  borderColor: isActive ? a : "transparent",
                  color: isActive ? a : "#334155",
                }}
              >
                <Icon size={18} />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="max-w-6xl mx-auto px-8 py-6 text-sm font-black text-slate-500">
          جارٍ تحميل السلاسل...
        </div>
      )}

      {error && (
        <div className="max-w-6xl mx-auto px-8 py-6 text-sm font-black text-rose-600">
          {error}
        </div>
      )}

      {/* ── Body ── */}
      <div className="max-w-6xl mx-auto px-8 py-10 relative z-10">
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
          {/* Playlists column */}
          <div className="xl:col-span-2 space-y-4">
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm font-black text-indigo-950 flex items-center gap-2">
                <Folder size={18} className="text-indigo-400" /> السلاسل المتاحة
              </p>
            </div>
            <AnimatePresence mode="popLayout">
              {playlists.map((pl) => (
                <motion.div
                  key={pl.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                >
                  <PlaylistRow
                    playlist={pl}
                    isActive={selectedPlaylist?.id === pl.id}
                    accent={accent}
                    onClick={() =>
                      setSelected(selectedPlaylist?.id === pl.id ? null : pl)
                    }
                    onEdit={openEditPlaylist}
                    onDelete={handleDeletePlaylist}
                  />
                </motion.div>
              ))}
            </AnimatePresence>

            {playlists.length === 0 && (
              <div className="text-center py-16 bg-white/40 rounded-[3rem] border border-white border-dashed">
                <Folder size={48} className="mx-auto mb-4 text-slate-300" />
                <p className="text-sm font-black text-slate-400">
                  لا توجد سلاسل بعد
                </p>
              </div>
            )}
          </div>

          {/* Videos column */}
          <div className="xl:col-span-3">
            <AnimatePresence mode="wait">
              {selectedPlaylist ? (
                <motion.div
                  key={selectedPlaylist.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className="bg-white/80 backdrop-blur-xl rounded-[3rem] border border-white shadow-[0_20px_50px_rgba(0,0,0,0.05)] overflow-hidden"
                >
                  {/* Playlist header */}
                  <div className="p-8 border-b border-slate-100 bg-white/50">
                    <div className="flex items-center gap-4 mb-2">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm"
                        style={{ background: accent + "18", color: accent }}
                      >
                        <Folder size={24} fill="currentColor" />
                      </div>
                      <h2 className="text-2xl font-black text-slate-800">
                        {selectedPlaylist.title}
                      </h2>
                    </div>
                    {selectedPlaylist.description && (
                      <p className="text-sm font-bold text-slate-500 mt-2 mr-16 leading-relaxed">
                        {selectedPlaylist.description}
                      </p>
                    )}
                  </div>

                  {/* Videos list */}
                  <div className="p-6 bg-slate-50/30">
                    <div className="flex items-center justify-between mb-4 px-2">
                      <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                        قائمة الفيديوهات
                      </h3>
                      <button
                        onClick={openAddVideo}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[11px] font-black text-white shadow-md hover:shadow-lg transition-all"
                        style={{ background: accent }}
                      >
                        <Plus size={14} />
                        إضافة فيديو للسلسلة
                      </button>
                    </div>
                    <div className="space-y-4">
                      {selectedPlaylist.videos.length > 0 ? (
                        selectedPlaylist.videos.map((v) => (
                          <VideoCard
                            key={v.id}
                            video={v}
                            accent={accent}
                            onEdit={openEditVideo}
                            onDelete={handleDeleteVideo}
                          />
                        ))
                      ) : (
                        <div className="text-center py-16 bg-white/50 rounded-3xl border border-dashed border-slate-200">
                          <Video
                            size={48}
                            className="mx-auto mb-4 text-slate-300"
                          />
                          <p className="text-sm font-black text-slate-400">
                            لا توجد فيديوهات في هذه السلسلة
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center text-center
                             border-2 border-dashed border-white bg-white/40 rounded-[3rem]"
                >
                  <div
                    className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6 shadow-inner"
                    style={{ background: accent + "12", color: accent + "aa" }}
                  >
                    <Video size={40} />
                  </div>
                  <p className="text-lg font-black text-slate-400">
                    اختر سلسلة لعرض فيديوهاتها
                  </p>
                  <p className="text-sm font-bold text-slate-400/60 mt-2">
                    أو قم بإضافة سلسلة جديدة من الزر بالأسفل
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── FAB ── */}
      <motion.button
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          setEditingItem(null);
          setModalMode("playlist");
          setModalOpen(true);
        }}
        className="fixed bottom-10 left-10 flex items-center gap-3 px-8 py-5 rounded-3xl
                   text-white text-base font-black shadow-2xl transition-all z-40 border border-white/20"
        style={{
          background: accent,
          boxShadow: `0 15px 40px ${accent}50`,
        }}
      >
        <Plus size={22} />
        إضافة سلسلة جديدة
      </motion.button>

      {/* ── Modal ── */}
      <AddModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={modalMode === "playlist" ? handleSavePlaylist : handleSaveVideo}
        tab={activeTab}
        editData={editingItem}
        mode={modalMode}
      />
    </div>
  );
}
