import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserCheck,
  Activity,
  Tv,
  Search,
  User,
  Sparkles,
} from "lucide-react";
import { matchesSearch } from "../utils/textSearch";
import { getToken, authFetch } from "../utils/auth";

// مكون الـ Tooltip المخصص لتلوين القيم عند الـ Hover
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 backdrop-blur-md p-4 border border-slate-200 rounded-2xl shadow-xl text-right">
        <p className="font-black text-slate-800 mb-2 border-b border-slate-100 pb-1">
          {label}
        </p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center justify-end gap-2 my-1">
            <span className="font-black" style={{ color: entry.color }}>
              {entry.value}
            </span>
            <span className="text-slate-500 text-xs font-bold">
              {entry.name}:
            </span>
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const activityData = [
  { name: "السبت", kids: 20, parents: 15 },
  { name: "الأحد", kids: 35, parents: 25 },
  { name: "الاثنين", kids: 45, parents: 30 },
  { name: "الثلاثاء", kids: 30, parents: 20 },
  { name: "الأربعاء", kids: 55, parents: 40 },
  { name: "الخميس", kids: 60, parents: 50 },
];

const Header = ({
  onProfileClick,
  adminData,
  searchTerm,
  onSearchChange,
  searchResults,
  onSelectResult,
}) => (
  // التعديل هنا: تم تغيير الـ z-index ليكون z-30 بدلاً من z-40 لضمان بقائه تحت السايد بار
  <header className="bg-white/80 backdrop-blur-2xl sticky top-0 z-30 px-6 py-4 border-b border-slate-200/60 flex justify-between items-center shadow-sm">
    <div className="flex items-center gap-6 flex-1">
      <div className="relative w-full max-w-md group">
        <Search
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
          size={18}
        />
        <input
          type="text"
          placeholder="ابحث عن طفل، ولي أمر، أو صفحة..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full bg-slate-50/50 border border-slate-200/60 focus:border-blue-400/50 focus:bg-white rounded-2xl py-3 pr-12 pl-4 text-sm font-bold text-slate-700 transition-all outline-none placeholder:text-slate-400/70 shadow-inner"
        />
        {searchTerm.trim() && (
          <div className="absolute top-[110%] right-0 left-0 bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-100 shadow-xl max-h-72 overflow-y-auto z-50">
            {searchResults.length ? (
              searchResults.map((result) => (
                <button
                  key={`${result.type}-${result.id}`}
                  onClick={() => onSelectResult(result)}
                  className="w-full text-right px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-b-0 group"
                >
                  <p className="text-sm font-black text-slate-800 group-hover:text-blue-600 transition-colors">
                    {result.label}
                  </p>
                  <p className="text-xs text-slate-500">{result.hint}</p>
                </button>
              ))
            ) : (
              <p className="px-4 py-4 text-sm text-slate-500 font-bold">
                لا يوجد نتائج مطابقة
              </p>
            )}
          </div>
        )}
      </div>
    </div>

    <div
      className="flex items-center gap-4 group cursor-pointer"
      onClick={onProfileClick}
    >
      <div className="hidden md:flex flex-col text-left ml-4 items-end transition-all duration-300">
        <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-1">
          <Sparkles size={10} /> الإدارة
        </span>
        <span className="text-sm font-black text-slate-800 group-hover:text-blue-600 transition-colors">
          أ/ {adminData.firstName} {adminData.lastName}
        </span>
      </div>
      <button
        className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-100 to-indigo-100 p-0.5 shadow-sm transition-all duration-300 hover:scale-105 hover:shadow-md"
        title="فتح حساب الأدمن"
      >
        <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center overflow-hidden transition-all duration-300 group-hover:bg-blue-50">
          <User size={24} className="text-blue-600" />
        </div>
      </button>
    </div>
  </header>
);

const Overview = ({ adminData }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const [apiChildren, setApiChildren] = useState([]);
  const [apiParents, setApiParents] = useState([]);

  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return [];

    const childMatches = apiChildren
      .filter((child) => {
        const name = child.name || child.Name || "";
        const parentName = child.parentName || child.ParentName || "";
        return (
          matchesSearch(name, searchTerm) ||
          matchesSearch(parentName, searchTerm)
        );
      })
      .map((child) => {
        const id = child.id || child.Id;
        const name = child.name || child.Name || "";
        const parentName = child.parentName || child.ParentName || "غير محدد";
        return {
          id,
          type: "child",
          label: name,
          hint: `ملف الطفل - ولي الأمر: ${parentName}`,
          path: `/child-profile/${id}`,
          state: child,
        };
      });

    const parentMatches = apiParents
      .filter((parent) => {
        const name = parent.name || parent.Name || "";
        const phone = parent.phone || parent.Phone || "";
        return (
          matchesSearch(name, searchTerm) || matchesSearch(phone, searchTerm)
        );
      })
      .map((parent) => {
        const id = parent.id || parent.Id;
        const name = parent.name || parent.Name || "";
        const phone = parent.phone || parent.Phone || "";
        const children = parent.children || parent.Children || [];
        return {
          id,
          type: "parent",
          label: name,
          hint: `ولي أمر - ${phone}`,
          path: `/parent-profile/${id}`,
          state: { parentName: name, parentPhone: phone, children },
        };
      });

    const pageMatches = [
      {
        id: "scores",
        label: "إدارة الأطفال",
        hint: "انتقال سريع إلى صفحة تحليل الأداء",
        path: "/scores",
      },
      {
        id: "parents",
        label: "إدارة أولياء الأمور",
        hint: "انتقال سريع إلى قاعدة بيانات أولياء الأمور",
        path: "/parents",
      },
      {
        id: "usage",
        label: "وقت الاستخدام",
        hint: "انتقال سريع إلى مخطط وقت الاستخدام",
        path: "/usage",
      },
      {
        id: "top-kids",
        label: "لوحة الشرف",
        hint: "انتقال سريع إلى ترتيب الأبطال",
        path: "/top-kids",
      },
      {
        id: "videos",
        label: "فيديوهات الشرح",
        hint: "انتقال سريع إلى مكتبة الفيديوهات",
        path: "/videos",
      },
    ]
      .filter((page) => matchesSearch(page.label, searchTerm))
      .map((page) => ({ ...page, type: "page" }));

    return [...childMatches, ...parentMatches, ...pageMatches].slice(0, 8);
  }, [searchTerm, apiChildren, apiParents]);

  const handleSelectResult = (result) => {
    navigate(result.path, result.state ? { state: result.state } : undefined);
    setSearchTerm("");
  };

  const [dashboardMetrics, setDashboardMetrics] = useState({
    totalKids: 0,
    totalParents: 0,
    totalUsageHours: 0,
    totalScore: 0,
  });

  const [weeklyActivity, setWeeklyActivity] = useState([
    { name: "السبت", kids: 20, parents: 15 },
    { name: "الأحد", kids: 35, parents: 25 },
    { name: "الاثنين", kids: 45, parents: 30 },
    { name: "الثلاثاء", kids: 30, parents: 20 },
    { name: "الأربعاء", kids: 55, parents: 40 },
    { name: "الخميس", kids: 60, parents: 50 },
  ]);

  useEffect(() => {
    const fetchDashboardAndSearchData = async () => {
      // Fetch Dashboard metrics
      try {
        const response = await authFetch(
          "https://admindash.runasp.net/api/Analytics/dashboard",
        );
        if (response.ok) {
          const result = await response.json();
          const metrics =
            result.metrics ||
            result.data?.metrics ||
            result.data ||
            result ||
            {};

          setDashboardMetrics({
            totalKids:
              metrics.totalChildren !== undefined
                ? metrics.totalChildren
                : metrics.TotalChildren !== undefined
                  ? metrics.TotalChildren
                  : 0,
            totalParents:
              metrics.totalParents !== undefined
                ? metrics.totalParents
                : metrics.TotalParents !== undefined
                  ? metrics.TotalParents
                  : 0,
            totalUsageHours:
              metrics.avgUsageHours !== undefined
                ? metrics.avgUsageHours
                : metrics.AvgUsageHours !== undefined
                  ? metrics.AvgUsageHours
                  : 0,
            totalScore:
              metrics.totalScore !== undefined
                ? metrics.totalScore
                : metrics.TotalScore !== undefined
                  ? metrics.TotalScore
                  : 0,
          });

          const activity = result.weeklyActivity || result.data?.weeklyActivity;
          if (activity && Array.isArray(activity)) {
            const formattedActivity = activity.map((item) => ({
              name: item.day || item.Day || "",
              kids:
                item.kids !== undefined
                  ? item.kids
                  : item.Kids !== undefined
                    ? item.Kids
                    : 0,
              parents:
                item.parents !== undefined
                  ? item.parents
                  : item.Parents !== undefined
                    ? item.Parents
                    : 0,
            }));
            setWeeklyActivity(formattedActivity);
          }
        }
      } catch (error) {
        console.error("Error fetching dashboard:", error);
      }

      // Fetch all children for searching
      try {
        const response = await authFetch(
          "https://admindash.runasp.net/api/Children?pageSize=1000",
        );
        if (response.ok) {
          const data = await response.json();
          setApiChildren(data.data || data || []);
        }
      } catch (error) {
        console.error("Error fetching children for search:", error);
      }

      // Fetch all parents for searching
      try {
        const response = await authFetch(
          "https://admindash.runasp.net/api/Parents?pageSize=1000",
        );
        if (response.ok) {
          const data = await response.json();
          setApiParents(data.data || data || []);
        }
      } catch (error) {
        console.error("Error fetching parents for search:", error);
      }
    };

    fetchDashboardAndSearchData();
  }, []);

  return (
    <div
      className="p-6 md:p-10 bg-custom-gradient min-h-screen font-sans text-right relative overflow-hidden"
      dir="rtl"
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap');`}</style>

      <Header
        onProfileClick={() => navigate("/profile")}
        adminData={adminData}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchResults={searchResults}
        onSelectResult={handleSelectResult}
      />

      <main className="p-6 md:p-10 space-y-10 text-right max-w-[1600px] mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="text-3xl md:text-4xl font-black text-slate-800 tracking-tight">
            لوحة تحكم{" "}
            <span className="text-[#91540a] drop-shadow-sm">الفلك</span>
          </h1>
          <p className="text-indigo-100 font-bold mt-2">
            أهلاً بك يا {adminData.firstName}، إليك ملخص النشاط اليومي
          </p>
        </motion.div>

        {/* المربعات الأربعة (Metrics) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              title: "إجمالي الأطفال",
              value: dashboardMetrics.totalKids,
              icon: Users,
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
            {
              title: "أولياء الأمور",
              value: dashboardMetrics.totalParents,
              icon: UserCheck,
              color: "text-purple-600",
              bg: "bg-purple-50",
            },
            {
              title: "ساعات الأطفال",
              value: `${dashboardMetrics.totalUsageHours} س`,
              icon: Activity,
              color: "text-emerald-600",
              bg: "bg-emerald-50",
            },
            {
              title: "إجمالي النقاط",
              value: dashboardMetrics.totalScore.toLocaleString(),
              icon: Tv,
              color: "text-amber-500",
              bg: "bg-amber-50",
            },
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className="bg-white/70 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white shadow-[0_10px_30px_rgba(0,0,0,0.03)] hover:shadow-[0_15_40px_rgba(79,70,229,0.08)] transition-all group"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-slate-400 mb-2">
                    {item.title}
                  </p>
                  <h3 className="text-3xl font-black text-slate-800">
                    {item.value}
                  </h3>
                </div>
                <div
                  className={`w-14 h-14 rounded-2xl ${item.bg} flex items-center justify-center ${item.color} group-hover:scale-110 transition-transform`}
                >
                  <item.icon size={26} strokeWidth={2.5} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* الرسم البياني (Chart) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-white/70 backdrop-blur-xl p-8 md:p-10 rounded-[3rem] border border-white shadow-[0_10px_30px_rgba(0,0,0,0.03)]"
        >
          <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-2">
            <Activity className="text-blue-500" /> تحليل نشاط المنصة
          </h3>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyActivity}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 13, fontWeight: "bold" }}
                  dy={10}
                />
                <YAxis hide />

                {/* Tooltip الملون */}
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "#f8fafc" }}
                />

                {/* مفتاح الألوان (Legend) */}
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{
                    paddingBottom: "20px",
                    fontWeight: "bold",
                    fontSize: "14px",
                  }}
                />

                <Bar
                  dataKey="kids"
                  name="الأطفال"
                  fill="#F7941E"
                  radius={[8, 8, 0, 0]}
                  barSize={28}
                />
                <Bar
                  dataKey="parents"
                  name="أولياء الأمور"
                  fill="#3b82f6"
                  radius={[8, 8, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default Overview;
