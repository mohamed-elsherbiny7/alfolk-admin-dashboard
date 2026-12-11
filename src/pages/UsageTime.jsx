import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { getToken, authFetch } from "../utils/auth";
import { prepareArabic, exportToPdf } from "../utils/pdfFontLoader";
import { FileSpreadsheet, FileText, Clock, ChevronLeft } from "lucide-react";

const UsageTime = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = React.useState(1);
  const palette = ["#8B572A", "#D4A373", "#BC6C25", "#7C3AED", "#0EA5E9"];
  const [data, setData] = React.useState([]);

  React.useEffect(() => {
    const fetchUsage = async () => {
      try {
        const res = await authFetch(
          "https://admindash.runasp.net/api/Analytics/usage-time?page=1&pageSize=50&sortBy=usageHours&sortDir=desc",
        );
        if (res.ok) {
          const result = await res.json();
          const items = Array.isArray(result)
            ? result
            : result.data || result.items || [];
          const formatted = items.map((child, index) => ({
            id: child.id,
            name: child.name,
            parent: child.parentName || "غير محدد",
            usageHours: child.usageHours || 0,
            totalScore: child.totalScore || 0,
            minutes: Math.round((child.usageHours || 0) * 60),
            color: palette[index % palette.length],
            originalChild: child,
          }));
          setData(formatted.sort((a, b) => b.usageHours - a.usageHours));
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchUsage();
  }, []);

  const topFiveData = useMemo(() => data.slice(0, 5), [data]);
  const remainingData = useMemo(() => data, [data]);

  const listPageSize = 8;
  const paginatedListData = useMemo(() => {
    const startIndex = (currentPage - 1) * listPageSize;
    return remainingData.slice(startIndex, startIndex + listPageSize);
  }, [remainingData, currentPage]);

  const totalPages = Math.ceil(remainingData.length / listPageSize);

  const handleExportExcel = () => {
    const exportData = data.map((kid, index) => ({
      الترتيب: index + 1,
      "اسم الطفل": kid.name,
      "ولي الأمر": kid.parent,
      "ساعات الاستخدام": kid.usageHours,
      "إجمالي النقاط": kid.totalScore,
    }));
    const sheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Usage Time");
    XLSX.writeFile(workbook, "usage-time.xlsx");
  };

  const handleExportPdf = () => {
    const tableBody = [
      [
        { text: prepareArabic("إجمالي النقاط"), style: "tableHeader" },
        { text: prepareArabic("ساعات الاستخدام"), style: "tableHeader" },
        { text: prepareArabic("ولي الأمر"), style: "tableHeader" },
        { text: prepareArabic("اسم الطفل"), style: "tableHeader" },
        { text: prepareArabic("م"), style: "tableHeader" },
      ],
      ...data.map((kid, index) => [
        { text: (kid.totalScore || 0).toString(), alignment: "center" },
        { text: (kid.usageHours || 0).toString(), alignment: "center" },
        { text: prepareArabic(kid.parent || ""), alignment: "right" },
        { text: prepareArabic(kid.name || ""), alignment: "right" },
        { text: (index + 1).toString(), alignment: "center" },
      ]),
    ];

    const docDefinition = {
      content: [
        { text: prepareArabic("تقرير تحليل وقت الاستخدام"), style: "header" },
        {
          text: `${prepareArabic("تاريخ التقرير:")} ${new Date().toLocaleDateString("ar-EG")}`,
          style: "subheader",
        },
        {
          table: {
            headerRows: 1,
            widths: [80, 80, "*", "*", 30],
            body: tableBody,
          },
          layout: {
            fillColor: (rowIndex) => (rowIndex === 0 ? "#4F46E5" : null),
            hLineColor: () => "#EEEEEE",
            vLineColor: () => "#EEEEEE",
            paddingTop: () => 8,
            paddingBottom: () => 8,
          },
        },
      ],
      styles: {
        header: {
          fontSize: 22,
          bold: true,
          margin: [0, 0, 0, 10],
          alignment: "center",
          font: "Cairo",
        },
        subheader: {
          fontSize: 12,
          margin: [0, 0, 0, 20],
          alignment: "right",
          font: "Cairo",
        },
        tableHeader: {
          bold: true,
          fontSize: 12,
          color: "white",
          alignment: "center",
          font: "Cairo",
        },
      },
      defaultStyle: { font: "Cairo" },
    };

    exportToPdf(docDefinition, "usage-time-report.pdf");
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" },
    },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="p-4 md:p-8 bg-custom-gradient min-h-screen text-right font-sans"
      dir="rtl"
    >
      <motion.header
        variants={itemVariants}
        className="mb-8 border-b border-white/20 pb-6 flex flex-col md:flex-row justify-between items-end gap-6"
      >
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-indigo-950 flex items-center gap-3">
            <Clock size={32} className="text-indigo-600" />
            تحليل وقت الاستخدام
          </h2>
          <p className="text-indigo-100 text-sm mt-1 font-bold">
            متابعة دقيقة لنشاط الأطفال وتحليل زمن التعلم
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black text-sm shadow-[0_4px_15px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.4)] transition-all"
          >
            <FileSpreadsheet size={16} />
            Export Excel
          </button>
          <button
            onClick={handleExportPdf}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border border-rose-200 bg-white/80 backdrop-blur-md text-rose-600 font-black text-sm hover:bg-rose-50 hover:border-rose-300 transition-all shadow-sm"
          >
            <FileText size={16} />
            Export PDF
          </button>
        </div>
      </motion.header>

      <div className="max-w-5xl mx-auto space-y-6">
        <motion.div
          variants={itemVariants}
          className="bg-white/70 backdrop-blur-xl p-4 md:p-8 rounded-[35px] shadow-[0_10px_30px_rgba(0,0,0,0.03)] border border-white overflow-hidden"
        >
          <div className="flex items-center gap-3 mb-10">
            <div className="w-1.5 h-6 bg-indigo-600 rounded-full"></div>
            <h3 className="text-lg font-bold text-gray-700">
              الأكثر نشاطاً (أفضل 5)
            </h3>
          </div>

          <div className="h-87.5 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topFiveData}
                layout="vertical"
                margin={{ left: 30, right: 30, top: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#F3F4F6"
                />
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  axisLine={false}
                  tickLine={false}
                  width={150} // زيادة العرض لضمان استيعاب الاسم بالكامل
                  orientation="right" // جعل الأسماء في جهة اليمين لتناسب العربي
                  tick={{
                    fill: "#4B5563",
                    fontWeight: "600",
                    fontSize: 13,
                    dx: -10, // تحريك بسيط لضبط المسافة بين الاسم والبار
                  }}
                />
                <Tooltip
                  cursor={{ fill: "#F9FAFB" }}
                  contentStyle={{
                    borderRadius: "15px",
                    border: "none",
                    boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
                    textAlign: "right",
                  }}
                />
                <Bar dataKey="minutes" radius={[8, 0, 0, 8]} barSize={24}>
                  {topFiveData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-1.5 h-6 bg-slate-300 rounded-full"></div>
          <h3 className="text-lg font-bold text-slate-600">القائمة الكاملة</h3>
        </div>

        {/* قائمة الأطفال بالأسفل */}
        <motion.div
          variants={containerVariants}
          className="grid grid-cols-1 gap-3"
        >
          {paginatedListData.map((kid, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              whileHover={{
                x: -10,
                backgroundColor: "rgba(255, 255, 255, 0.9)",
              }}
              onClick={() =>
                navigate(`/child-profile/${kid.id}`, {
                  state: kid.originalChild,
                })
              }
              className="bg-white/60 backdrop-blur-lg p-4 rounded-2xl flex items-center border border-white hover:border-indigo-200 transition-all shadow-[0_4px_15px_rgba(0,0,0,0.02)] group cursor-pointer"
            >
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 shrink-0 flex items-center justify-center text-indigo-600 text-sm font-black">
                  {(currentPage - 1) * listPageSize + index + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-bold text-gray-700 text-sm truncate">
                    {kid.name}
                  </h4>
                  <p className="text-[11px] text-gray-600 truncate">
                    نشاط تعليمي مخصص
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 md:gap-6 shrink-0 mr-4">
                <div className="text-left">
                  <span className="text-base md:text-lg font-black text-gray-800 whitespace-nowrap">
                    {Math.floor(kid.minutes / 60)}
                    <span className="text-[10px] font-normal text-gray-400 mr-0.5">
                      س
                    </span>
                    {kid.minutes % 60}
                    <span className="text-[10px] font-normal text-gray-400 mr-0.5">
                      د
                    </span>
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <motion.div
            variants={itemVariants}
            className="flex justify-center items-center gap-3 mt-8 pb-12"
          >
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-6 py-2 rounded-xl bg-white/80 backdrop-blur-md border border-slate-200 text-slate-600 font-black text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-indigo-50 hover:text-indigo-600 transition-all shadow-sm"
            >
              السابق
            </button>
            <div className="flex gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-10 h-10 rounded-xl font-black text-sm transition-all shadow-sm ${
                      currentPage === page
                        ? "bg-indigo-600 text-white"
                        : "bg-white/80 backdrop-blur-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {page}
                  </button>
                ),
              )}
            </div>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-6 py-2 rounded-xl bg-white/80 backdrop-blur-md border border-slate-200 text-slate-600 font-black text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-indigo-50 hover:text-indigo-600 transition-all shadow-sm"
            >
              التالي
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default UsageTime;
