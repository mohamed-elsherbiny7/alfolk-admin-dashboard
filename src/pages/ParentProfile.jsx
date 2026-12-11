import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Phone,
  User,
  Baby,
  ArrowLeft,
  ChevronLeft,
  MessageCircle,
  Star,
  PlaySquare,
  Clock,
  Calendar,
  Edit,
  Trash2,
  X,
  AlertCircle,
  Mail,
  CreditCard,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { authFetch } from "../utils/auth.js";

const API_BASE = "https://admindash.runasp.net/api";

const ParentProfile = () => {
  const { id } = useParams();
  const parentId = id;
  const navigate = useNavigate();

  // تعديل الـ States لتبدأ بقيم فارغة ويتم الاعتماد على الـ API مباشرة لضمان اكتمال البيانات
  const [parent, setParent] = useState(null);
  const [localChildren, setLocalChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const fetchParent = async () => {
      setLoading(true);
      setError(null);

      try {
        // تحويل الـ id لحروف صغيرة لضمان مطابقتها مع قواعد بيانات الباك إند
        const cleanParentId = String(parentId).toLowerCase();

        const response = await authFetch(
          `${API_BASE}/Parents/${cleanParentId}`,
          {
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.message || "فشل تحميل بيانات ولي الأمر");
        }

        const data = await response.json();
        setParent(data);
        setLocalChildren(data.children || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "حدث خطأ أثناء تحميل البيانات");
        }
      } finally {
        setLoading(false);
      }
    };

    if (parentId) {
      fetchParent();
    }

    return () => controller.abort();
  }, [parentId]); // تعمل الـ useEffect فقط عند تغيير الـ parentId

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [currentChild, setCurrentChild] = useState({
    id: null,
    name: "",
    age: "",
    nationalId: "",
    gender: "male",
  });
  const [isSavingChild, setIsSavingChild] = useState(false);

  // شاشات التحميل والخطأ وعدم وجود البيانات
  if (loading)
    return (
      <div
        className="flex h-screen items-center justify-center bg-slate-50 font-sans"
        dir="rtl"
      >
        <div className="text-center p-10 bg-white rounded-3xl shadow-sm border border-slate-100">
          <p className="font-bold text-slate-500">جاري تحميل البيانات...</p>
        </div>
      </div>
    );

  if (error)
    return (
      <div
        className="flex h-screen items-center justify-center bg-slate-50 font-sans"
        dir="rtl"
      >
        <div className="text-center p-10 bg-white rounded-3xl shadow-sm border border-slate-100">
          <AlertCircle size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="font-bold text-slate-400">{error}</p>
        </div>
      </div>
    );

  if (!parent)
    return (
      <div
        className="flex h-screen items-center justify-center bg-slate-50 font-sans"
        dir="rtl"
      >
        <div className="text-center p-10 bg-white rounded-3xl shadow-sm border border-slate-100">
          <AlertCircle size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="font-bold text-slate-400">
            بيانات ولي الأمر غير متوفرة حالياً
          </p>
        </div>
      </div>
    );

  // استخراج المتغيرات بعد التأكد تماماً من أن الـ parent ليس null
  const parentName = parent?.name || "ولي الأمر";
  const parentPhone = parent?.phone || "";
  const loginCount = parent?.loginCount ?? 0;
  const parentWatchedVideos = parent?.watchedVideos ?? [];
  const totalVideosWatched = parentWatchedVideos.length;

  const whatsappPhone = parentPhone.replace(/\D/g, "");
  const whatsappLink = whatsappPhone ? `https://wa.me/2${whatsappPhone}` : null;

  const formatVideoDuration = (seconds) => {
    if (typeof seconds !== "number" || Number.isNaN(seconds)) return "0 ث";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0
      ? `${mins} د ${secs.toString().padStart(2, "0")} ث`
      : `${secs} ث`;
  };

  const formatWatchedAt = (isoString) => {
    if (!isoString) return "-";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleOpenModal = async (mode, child = null) => {
    setModalMode(mode);
    if (mode === "edit" && child) {
      try {
        // Fetch the complete child data including nationalId
        const response = await authFetch(`${API_BASE}/Children/${child.id}`);

        if (response.ok) {
          const fullChildData = await response.json();
          console.log("Full child data:", fullChildData);

          // Normalize gender to English format
          const normalizedGender =
            fullChildData.gender === "أنثى" || fullChildData.gender === "Female"
              ? "female"
              : "male";

          setCurrentChild({
            id: fullChildData.id,
            name: fullChildData.name || "",
            age: fullChildData.age ?? "",
            nationalId: fullChildData.nationalId || "",
            gender: normalizedGender,
            parentId: parentId,
            parent: parentName,
          });
        }
      } catch (err) {
        console.error("Error fetching child data:", err);
        // Fallback to provided child data if fetch fails
        const normalizedGender =
          child.gender === "أنثى" || child.gender === "female"
            ? "female"
            : "male";
        setCurrentChild({
          ...child,
          gender: normalizedGender,
          parentId,
          parent: parentName,
        });
      }
    } else {
      setCurrentChild({
        id: Date.now(),
        name: "",
        age: "",
        nationalId: "",
        gender: "male",
        parentId,
        parent: parentName,
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveChild = async () => {
    if (!currentChild.name || !currentChild.age) return;

    setIsSavingChild(true);
    try {
      const payload = {
        name: currentChild.name,
        age: Number(currentChild.age),
        gender: currentChild.gender === "male" ? "Male" : "Female",
        nationalId: currentChild.nationalId || undefined,
        parentId: parentId,
      };

      if (modalMode === "add") {
        const res = await authFetch(`${API_BASE}/Children`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          throw new Error(txt || "فشل إنشاء الابن");
        }

        const created = await res.json().catch(() => null);
        const toAdd = created || { ...payload, id: Date.now().toString() };
        setLocalChildren((prev) => [...prev, toAdd]);
      } else {
        const id = currentChild.id;
        const res = await authFetch(`${API_BASE}/Children/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          throw new Error(txt || "فشل تحديث بيانات الابن");
        }

        setLocalChildren((prev) =>
          prev.map((c) => (c.id === id ? { ...c, ...payload, id } : c)),
        );
      }

      setIsModalOpen(false);
    } catch (err) {
      console.error("handleSaveChild error:", err);
      alert(err.message || "حدث خطأ أثناء الحفظ");
    } finally {
      setIsSavingChild(false);
    }
  };

  const handleDeleteChild = async (childId, e) => {
    e.stopPropagation();
    if (!window.confirm("هل أنت متأكد من حذف هذا الطفل؟")) return;

    try {
      const res = await authFetch(`${API_BASE}/Children/${childId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(txt || "فشل حذف الابن");
      }

      setLocalChildren((prev) => prev.filter((c) => c.id !== childId));
    } catch (err) {
      console.error("handleDeleteChild error:", err);
      alert(err.message || "حدث خطأ أثناء الحذف");
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.4, ease: "easeOut" },
    },
  };

  return (
    <div
      className="p-6 md:p-10 bg-custom-gradient min-h-screen font-sans text-right relative overflow-hidden"
      dir="rtl"
    >
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-purple-400/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-[40%] left-[20%] w-[300px] h-[300px] bg-indigo-300/10 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-center mb-8 max-w-6xl mx-auto relative z-10"
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/90 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-lg border-2 border-indigo-100">
            <User className="text-indigo-600" size={32} />
          </div>
          <div>
            <p className="text-sm text-indigo-600 font-black uppercase tracking-widest bg-indigo-50 inline-block px-3 py-1 rounded-full mb-2">
              بيانات ولي الأمر
            </p>
            <h1 className="text-4xl font-black text-indigo-950 drop-shadow-sm">
              {parentName}
            </h1>
          </div>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2.5 px-6 py-3 bg-white/80 backdrop-blur-md text-slate-500 hover:text-indigo-600 rounded-2xl shadow-sm border border-white transition-all font-bold text-sm group"
        >
          العودة
          <ArrowLeft
            size={18}
            className="transition-transform group-hover:translate-x-1"
          />
        </button>
      </motion.header>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="max-w-6xl mx-auto space-y-6 relative z-10"
      >
        {/* Top Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Contact Info */}
          <motion.div
            variants={itemVariants}
            className="md:col-span-1 bg-white/70 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white space-y-6"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shadow-inner shrink-0">
                <Phone size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">
                  رقم التواصل
                </p>
                <p
                  className="font-black text-slate-800 text-base truncate"
                  dir="ltr"
                >
                  {parentPhone || "غير متوفر"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner shrink-0">
                <Mail size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">
                  البريد الإلكتروني
                </p>
                <p
                  className="font-black text-slate-800 text-base truncate"
                  dir="ltr"
                >
                  {parent?.email || "غير متوفر"}
                </p>
              </div>
            </div>

            <a
              href={whatsappLink ?? "#"}
              target="_blank"
              rel="noreferrer"
              className={`flex items-center justify-center gap-3 w-full py-3.5 rounded-2xl font-black text-xs transition-all ${
                whatsappLink
                  ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white border border-emerald-100 shadow-sm"
                  : "bg-slate-50 text-slate-400 border border-slate-100 cursor-not-allowed"
              }`}
            >
              <MessageCircle size={16} />
              واتساب
            </a>
          </motion.div>

          {/* Stats Group */}
          <motion.div
            variants={itemVariants}
            className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6"
          >
            {/* Identity */}
            <div className="bg-white/70 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shadow-inner shrink-0">
                  <CreditCard size={20} />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">
                    الرقم القومي
                  </p>
                  <p className="font-black text-slate-800 text-base" dir="ltr">
                    {parent?.nationalId || "----------"}
                  </p>
                </div>
              </div>
            </div>

            {/* Performance Stats */}
            <div className="grid grid-cols-1 gap-4">
              <div className="bg-white/70 backdrop-blur-xl p-6 rounded-[2rem] shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center shadow-inner">
                  <Star size={20} fill="currentColor" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                    النقاط
                  </p>
                  <p className="text-xl font-black text-indigo-950">
                    {loginCount}
                  </p>
                </div>
              </div>
              <div className="bg-white/70 backdrop-blur-xl p-6 rounded-[2rem] shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center shadow-inner">
                  <PlaySquare size={20} />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                    الفيديوهات
                  </p>
                  <p className="text-xl font-black text-indigo-950">
                    {totalVideosWatched}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Children Grid */}
        <motion.div
          variants={itemVariants}
          className="bg-white/70 backdrop-blur-xl p-8 md:p-10 rounded-[3rem] shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white mt-8"
        >
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/50">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                <Baby size={24} className="text-indigo-500" />
              </div>
              <h3 className="text-xl font-black text-slate-800">
                الأبناء التابعين
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleOpenModal("add")}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm transition-colors"
              >
                إضافة ابن
              </button>
              <span className="px-5 py-2 bg-indigo-50/50 rounded-2xl text-sm font-black text-indigo-600 border border-indigo-50">
                عدد الأبناء: {localChildren.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {localChildren.map((child) => (
              <motion.div
                key={child.id}
                variants={itemVariants}
                whileHover={{ y: -5 }}
                onClick={() =>
                  navigate(`/child-profile/${child.id}`, { state: child })
                }
                className="p-6 md:p-8 bg-white/60 backdrop-blur-md rounded-[2rem] border border-white cursor-pointer transition-all hover:bg-white hover:shadow-[0_20px_40px_rgba(79,70,229,0.08)] group relative"
              >
                <div className="absolute top-4 left-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenModal("edit", child);
                    }}
                    className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-500 hover:text-white transition-all"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    onClick={(e) => handleDeleteChild(child.id, e)}
                    className="p-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-500 hover:text-white transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex flex-col items-center text-center mb-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-600 rounded-full flex items-center justify-center font-black text-3xl group-hover:scale-105 transition-transform duration-300 shadow-sm border-4 border-white mb-4">
                    {child.name ? child.name.charAt(0) : "ﻭ"}
                  </div>
                  <h4 className="text-lg font-black text-slate-800 leading-tight group-hover:text-indigo-600 transition-colors">
                    {child.name}
                  </h4>
                  <p className="text-xs text-slate-500 font-bold mt-2 bg-slate-50 px-4 py-1.5 rounded-full border border-slate-100">
                    السن: {child.age} سنوات
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 text-indigo-500 font-black text-sm bg-indigo-50/50 py-3 rounded-2xl group-hover:bg-indigo-500 group-hover:text-white transition-all duration-300">
                  <span>فتح الملف</span>
                  <ChevronLeft
                    size={16}
                    className="transition-transform group-hover:-translate-x-1"
                  />
                </div>
              </motion.div>
            ))}
            {localChildren.length === 0 && (
              <div className="col-span-full py-10 text-center text-slate-400 font-bold">
                لا يوجد أبناء مسجلين لهذا الحساب.
              </div>
            )}
          </div>
        </motion.div>

        {/* Modal for Add/Edit Child */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-[30px] p-8 w-full max-w-md shadow-2xl relative"
              >
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="absolute top-6 left-6 text-slate-400 hover:text-slate-600"
                >
                  <X size={24} />
                </button>

                <h3
                  className="text-2xl font-black text-indigo-950 mb-6"
                  dir="rtl"
                >
                  {modalMode === "add"
                    ? "إضافة ابن جديد"
                    : "تعديل بيانات الابن"}
                </h3>

                <div className="space-y-4" dir="rtl">
                  <div>
                    <label className="block text-sm font-bold text-slate-600 mb-2 text-right">
                      اسم الطفل
                    </label>
                    <input
                      type="text"
                      value={currentChild.name}
                      onChange={(e) =>
                        setCurrentChild({
                          ...currentChild,
                          name: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none transition-all font-bold text-right"
                      placeholder="أدخل اسم الطفل..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-600 mb-2 text-right">
                        السن
                      </label>
                      <input
                        type="number"
                        value={currentChild.age}
                        onChange={(e) =>
                          setCurrentChild({
                            ...currentChild,
                            age: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none transition-all font-bold text-right"
                        placeholder="السن..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-600 mb-2 text-right">
                        النوع
                      </label>
                      <select
                        value={currentChild.gender}
                        onChange={(e) =>
                          setCurrentChild({
                            ...currentChild,
                            gender: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none transition-all font-bold text-right"
                      >
                        <option value="male">ولد</option>
                        <option value="female">بنت</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-600 mb-2 text-right">
                      الرقم القومي
                    </label>
                    <input
                      type="text"
                      value={currentChild.nationalId}
                      onChange={(e) =>
                        setCurrentChild({
                          ...currentChild,
                          nationalId: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none transition-all font-bold text-left"
                      placeholder="14 رقم"
                      dir="ltr"
                      maxLength={14}
                    />
                  </div>
                </div>

                <div className="mt-8 flex gap-3">
                  <button
                    onClick={handleSaveChild}
                    disabled={isSavingChild}
                    className={`flex-1 py-3 rounded-xl font-black transition-colors ${isSavingChild ? "bg-indigo-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 text-white"}`}
                  >
                    {isSavingChild ? "جاري الحفظ..." : "حفظ"}
                  </button>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-black transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Watched Videos Section - Parent's own videos */}
        <motion.div
          variants={itemVariants}
          className="bg-white/70 backdrop-blur-xl p-8 md:p-10 rounded-[3rem] shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white"
        >
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/50">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600">
                <PlaySquare size={24} />
              </div>
              <h3 className="text-xl font-black text-slate-800">
                فيديوهات أولياء الأمور التي شاهدها
              </h3>
            </div>
            <span className="px-5 py-2 bg-purple-50 rounded-2xl text-sm font-black text-purple-600 border border-purple-100">
              {totalVideosWatched} فيديو
            </span>
          </div>

          <div className="space-y-4">
            <AnimatePresence>
              {parentWatchedVideos.length > 0 ? (
                parentWatchedVideos.map((video, idx) => (
                  <motion.div
                    key={video.id || idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.06 }}
                    className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/30 transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 group-hover:text-purple-500 shadow-sm border border-slate-100">
                        <PlaySquare size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-700 group-hover:text-purple-700 transition-colors">
                          {video.title}
                        </h4>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                            <Clock size={12} />{" "}
                            {formatVideoDuration(video.durationWatchedSeconds)}
                          </span>
                          <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                            <Calendar size={12} />{" "}
                            {formatWatchedAt(video.watchedAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <PlaySquare
                    size={32}
                    className="mx-auto text-slate-300 mb-3"
                  />
                  <p className="text-sm font-bold text-slate-400">
                    لم يشاهد ولي الأمر أي فيديو بعد
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default ParentProfile;
