import React, { useEffect, useState, useMemo } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ChevronLeft,
  Pill,
  LayoutDashboard,
  Target,
  Award,
  AlertCircle,
  Trophy,
  Clock,
  ShieldCheck,
  User,
  PlaySquare,
  Timer,
  Calendar,
  Mail,
  CreditCard,
  Lock,
  Eye,
  EyeOff,
  Venus,
  Mars,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { authFetch } from "../utils/auth.js";

const API_BASE = "https://admindash.runasp.net/api";

const ChildProfile = () => {
  const { id } = useParams();
  const childId = id;
  const navigate = useNavigate();
  const { state } = useLocation();

  const [childData, setChildData] = useState(() => state?.child || null);
  const [meds, setMeds] = useState(
    () =>
      state?.child?.medications?.filter((med) => med && med.name) ??
      state?.child?.meds?.filter((m) => m !== "" && m !== "لا يوجد") ??
      [],
  );
  const [loading, setLoading] = useState(!state?.child);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const fetchChild = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await authFetch(
          `${API_BASE}/Children/${encodeURIComponent(childId)}`,
          {
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.message || "فشل تحميل بيانات الطفل");
        }

        const data = await response.json();
        setChildData(data);
        setMeds(
          data?.medications?.filter((med) => med && med.name) ??
            data?.meds?.filter((m) => m !== "" && m !== "لا يوجد") ??
            [],
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "حدث خطأ أثناء تحميل بيانات الطفل");
        }
      } finally {
        setLoading(false);
      }
    };

    if (childId) {
      fetchChild();
    }

    return () => controller.abort();
  }, [childId]);

  const labelMap = {
    piano: "بيانو",
    بيانو: "بيانو",
    xylophone: "اكسليفون",
    اكسليفون: "اكسليفون",
    puzzle: "ركب الصور",
    "ركب الصور": "ركب الصور",
    memory: "الذاكره",
    الذاكره: "الذاكره",
    memoryMatching: "الذاكره",
    animalSounds: "اصوات الحيوانات",
    "اصوات حيوانات": "اصوات الحيوانات",
    ShapeAndShadow: "الشكل و ظله",
    "الشكل و ظله": "الشكل و ظله",
    shapes: "الشكل و ظله",
    scribble: "خربش الصور",
    "خربش الصور": "خربش الصور",
    animalColoring: "لون الصوره",
    "لون الصوره": "لون الصوره",
    drawAndColor: "ارسم ولون",
    "ارسم ولون": "ارسم ولون",
  };

  const colorMap = {
    بيانو: "from-blue-500 to-cyan-400",
    اكسليفون: "from-indigo-600 to-purple-500",
    "ركب الصور": "from-emerald-500 to-teal-400",
    الذاكره: "from-amber-500 to-orange-400",
    "اصوات الحيوانات": "from-rose-500 to-pink-400",
    "الشكل و ظله": "from-slate-500 to-slate-400",
    "خربش الصور": "from-teal-500 to-emerald-400",
    "ارسم ولون": "from-purple-500 to-violet-400",
    "لون الصوره": "from-pink-500 to-rose-400",
  };

  const skillsData = useMemo(() => {
    const skills = childData?.skills || {};
    const map = new Map();
    Object.keys(skills).forEach((key) => {
      const label = labelMap[key] || labelMap[key.toLowerCase()] || key;
      const pts = skills[key]?.pts ?? 0;
      if (!map.has(label))
        map.set(label, { label, totalPoints: 0, apiKeys: new Set() });
      const entry = map.get(label);
      entry.totalPoints += pts;
      entry.apiKeys.add(key);
    });

    const order = [
      "بيانو",
      "اكسليفون",
      "ركب الصور",
      "الذاكره",
      "اصوات الحيوانات",
      "الشكل و ظله",
      "خربش الصور",
      "ارسم ولون",
      "لون الصوره",
    ];

    const arr = [...map.values()].map((e) => ({
      label: e.label,
      totalPoints: e.totalPoints,
      color: colorMap[e.label] || "from-slate-500 to-slate-400",
    }));

    arr.sort((a, b) => {
      const ia = order.indexOf(a.label);
      const ib = order.indexOf(b.label);
      if (ia !== -1 || ib !== -1) {
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      }
      return b.totalPoints - a.totalPoints;
    });

    return arr;
  }, [childData?.skills]);

  const rank = childData?.rank ?? "??";

  if (loading)
    return (
      <div
        className="flex h-screen items-center justify-center bg-slate-50 font-sans"
        dir="rtl"
      >
        <div className="text-center p-10 bg-white rounded-3xl shadow-sm border border-slate-100">
          <p className="font-bold text-slate-500">جاري تحميل بيانات الطفل...</p>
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

  if (!childData)
    return (
      <div
        className="flex h-screen items-center justify-center bg-slate-50 font-sans"
        dir="rtl"
      >
        <div className="text-center p-10 bg-white rounded-3xl shadow-sm border border-slate-100">
          <AlertCircle size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="font-bold text-slate-400">
            بيانات الطفل غير متوفرة حالياً
          </p>
        </div>
      </div>
    );

  const parseSchedule = (scheduleJson) => {
    if (!scheduleJson) return [];
    if (Array.isArray(scheduleJson)) return scheduleJson;

    try {
      const parsed = JSON.parse(scheduleJson);
      return Array.isArray(parsed) ? parsed : [String(parsed)];
    } catch {
      return [String(scheduleJson)];
    }
  };

  const getSkillPoints = (keys) => {
    if (!childData?.skills) return 0;
    const key = keys.find(
      (skillKey) => childData.skills?.[skillKey] !== undefined,
    );
    return key ? (childData.skills[key]?.pts ?? 0) : 0;
  };

  const totalPoints =
    childData?.totalScore ??
    skillsData.reduce((sum, skill) => sum + skill.totalPoints, 0);
  const topSkill = [...skillsData].sort(
    (a, b) => b.totalPoints - a.totalPoints,
  )[0] || { label: "---", totalPoints: 0 };
  const genderRaw = String(childData.gender || "")
    .trim()
    .toLowerCase();
  const isFemale = /^(female|أنثى|انثى|f|girl|بنت)$/i.test(genderRaw);
  const isMale = /^(male|ذكر|m|boy|ولد)$/i.test(genderRaw);
  const genderLabel = isFemale
    ? "بنت"
    : isMale
      ? "ولد"
      : childData.gender
        ? String(childData.gender).trim()
        : "غير محدد";
  const nationalIdValue =
    childData.nationalId ||
    childData.nationalID ||
    childData.national_id ||
    childData.identityNumber ||
    "----------";

  return (
    <div
      className="p-4 md:p-6 lg:p-8 bg-custom-gradient min-h-screen font-sans text-right relative overflow-hidden"
      dir="rtl"
    >
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-purple-400/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-[40%] left-[20%] w-[300px] h-[300px] bg-indigo-300/10 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Header */}
      <div className="max-w-7xl mx-auto flex justify-between items-center mb-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center text-indigo-600">
            <LayoutDashboard size={20} />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-black text-slate-800 tracking-tight">
              ملف الطفل {childData.name}{" "}
            </h1>
            <p className="text-[10px] text-indigo-100 font-bold uppercase tracking-wider">
              تحليل الأداء الرقمي والمهاري
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-white text-slate-600 rounded-xl shadow-sm border border-slate-100 hover:bg-slate-50 transition-all font-bold text-xs flex items-center gap-1.5 group cursor-pointer"
        >
          رجوع للرئيسية{" "}
          <ChevronLeft
            size={14}
            className="transition-transform group-hover:-translate-x-1"
          />
        </button>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-12 gap-4 md:gap-6 relative z-10">
        {/* Left Column */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          {/* Profile Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white/70 backdrop-blur-xl p-5 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white text-center relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50/50 rounded-full -mr-12 -mt-12 blur-2xl"></div>
            <div className="relative w-20 h-20 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-full mx-auto flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-indigo-100 border-4 border-white">
              {childData.name.charAt(0)}
            </div>
            <h2 className="text-xl font-black text-slate-800 mt-4 tracking-tight">
              {childData.name}
            </h2>
            <div className="flex items-center justify-center gap-2 mt-2">
              <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-600 rounded-full text-[11px] font-black border border-indigo-100">
                العمر: {childData.age} سنوات
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border flex items-center gap-1 ${isFemale ? "bg-rose-50 text-rose-500 border-rose-100" : "bg-blue-50 text-blue-500 border-blue-100"}`}
              >
                {isFemale ? <Venus size={10} /> : <Mars size={10} />}
                {genderLabel}
              </span>
            </div>

            <div className="relative inline-flex items-center group mt-3">
              <div className="absolute -inset-px bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full blur-sm opacity-25 group-hover:opacity-50 transition duration-1000"></div>
              <div className="relative flex items-center gap-2 bg-white px-4 py-1.5 rounded-full border border-slate-100 shadow-sm">
                <div className="flex items-center justify-center w-6 h-6 bg-indigo-600 rounded-full text-white shadow-lg shadow-indigo-200">
                  <Trophy
                    size={11}
                    className="animate-bounce"
                    style={{ animationDuration: "3s" }}
                  />
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-[8px] text-slate-400 font-black uppercase tracking-tighter leading-none">
                    ترتيب الطفل
                  </span>
                  <span className="text-sm font-black text-slate-800 leading-none mt-0.5">
                    <span className="text-indigo-600 text-xs">#</span>
                    {rank}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-right border-t border-slate-50 pt-4">
              <div className="flex items-center gap-2.5 p-2 bg-slate-50/50 rounded-xl border border-slate-100">
                <div className="w-7 h-7 bg-white rounded-lg flex items-center justify-center text-rose-500 shadow-sm">
                  <CreditCard size={14} />
                </div>
                <div>
                  <p className="text-[8px] text-slate-400 font-black uppercase">
                    الرقم القومي
                  </p>
                  <p className="font-black text-slate-700 text-xs" dir="ltr">
                    {nationalIdValue}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Parent Button */}
          <button
            onClick={() => {
              navigate(`/parent-profile/${childData.parentId ?? ""}`, {
                state: {
                  parentName: childData.parentName,
                  parentPhone: childData.parentPhone,
                },
              });
            }}
            className="w-full p-2.5 bg-white/70 backdrop-blur-xl rounded-xl flex items-center justify-between hover:bg-white transition-colors border border-white shadow-[0_10px_30px_rgba(0,0,0,0.03)] group cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-all text-indigo-600">
                <User size={15} />
              </div>
              <div className="text-right">
                <p className="text-[9px] text-slate-400 font-bold mb-0.5">
                  ولي الأمر
                </p>
                <p className="text-xs font-black text-slate-700 group-hover:text-indigo-600 transition-colors">
                  {childData.parentName || childData.parent}
                </p>
              </div>
            </div>
            <ChevronLeft
              size={14}
              className="text-slate-300 group-hover:text-indigo-600"
            />
          </button>

          {/* Medications Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/70 backdrop-blur-xl p-5 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white flex flex-col min-h-[150px]"
          >
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-1.5 text-indigo-600">
                <Pill size={14} className="text-indigo-500" /> الجدول الدوائي
                اليومي
              </h3>
              <span className="text-[8px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-bold border border-indigo-100 flex items-center gap-1">
                <AlertCircle size={10} /> يحتاج إشراف
              </span>
            </div>

            <div className="space-y-2 mb-4 max-h-[160px] overflow-y-auto pr-1.5 custom-scrollbar">
              <AnimatePresence mode="popLayout">
                {meds.length > 0 ? (
                  meds.map((med, index) => {
                    const scheduleTimes = parseSchedule(
                      med.scheduleJson || med.schedule || [],
                    );
                    const displaySchedule =
                      scheduleTimes.length > 0
                        ? scheduleTimes.join(" ، ")
                        : "غير محدد";
                    return (
                      <motion.div
                        key={`${med.name}-${index}`}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="group p-2.5 bg-indigo-50/30 hover:bg-white hover:shadow-md hover:shadow-indigo-500/5 rounded-xl border border-indigo-100/50 transition-all"
                      >
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 bg-white rounded-md flex items-center justify-center text-indigo-500 shadow-sm">
                                <Clock size={12} />
                              </div>
                              <div>
                                <p className="text-xs font-black text-slate-700">
                                  {med.name}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {med.dosage || "جرعة غير محددة"}
                                </p>
                              </div>
                            </div>
                            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-50 text-[#8B572A] font-black border border-amber-100">
                              {med.frequency > 0
                                ? `${med.frequency} مرات`
                                : "يومي"}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 bg-white/80 rounded-xl p-2 border border-slate-100">
                            <p className="font-black text-slate-600 mb-0.5">
                              مواعيد التناول
                            </p>
                            <p>{displaySchedule}</p>
                          </div>
                          {med.notes ? (
                            <div className="text-[10px] text-slate-500 bg-slate-50 rounded-xl p-2 border border-slate-100">
                              <p className="font-black text-slate-600 mb-0.5">
                                ملاحظات
                              </p>
                              <p>{med.notes}</p>
                            </div>
                          ) : null}
                        </div>
                      </motion.div>
                    );
                  })
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 flex items-center gap-2"
                  >
                    <div className="w-6 h-6 bg-slate-100 rounded-md flex items-center justify-center text-slate-400">
                      <ShieldCheck size={12} />
                    </div>
                    <p className="text-xs font-bold text-slate-400 italic">
                      السجل الدوائي: خالي
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="mt-auto pt-3 border-t border-slate-50">
              <p className="text-[10px] font-bold text-slate-400">
                هذة البيانات للعرض فقط{" "}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right Column: Skills and Videos */}
        <div className="col-span-12 lg:col-span-8 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/70 backdrop-blur-xl p-5 md:p-6 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white"
          >
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                <Target size={20} />
              </div>
              <h3 className="text-lg font-black text-slate-800">
                مؤشرات التقدم والمهارة
              </h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white col-span-2">
                <p className="text-[10px] font-bold text-white/80 mb-0.5">
                  إجمالي النقاط المحققة
                </p>
                <p className="text-2xl font-black">{totalPoints} نقطة</p>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white">
                <p className="text-[10px] font-bold text-white/80 mb-0.5">
                  أفضل مهارة
                </p>
                <p className="text-xs font-black mb-0.5 truncate">{topSkill.label}</p>
                <p className="text-xl font-black">
                  {topSkill.totalPoints} نقطة
                </p>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white">
                <div className="flex justify-between items-start mb-0.5">
                  <p className="text-[10px] font-bold text-white/80">
                    ساعات الاستخدام
                  </p>
                  <Timer size={14} className="text-white/80" />
                </div>
                <p className="text-2xl font-black">
                  {childData.usageHours || 0}
                </p>
                <p className="text-[10px] font-bold text-white/80 mt-0.5">
                  ساعة تفاعل
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3 md:gap-4">
              {skillsData.map((skill, i) => (
                <div
                  key={i}
                  className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100/50 hover:bg-white hover:shadow-md transition-all group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-black text-slate-700 text-sm md:text-base truncate">
                      {skill.label}
                    </h4>
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-indigo-600 shadow-sm border border-slate-50 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                      <Target size={16} />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-indigo-700">
                      {skill.totalPoints}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      نقطة
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Child's Progress Summary or another section could go here if needed, 
              but for now we'll leave the skills section to take more focus. */}
        </div>
      </div>
    </div>
  );
};

export default ChildProfile;
