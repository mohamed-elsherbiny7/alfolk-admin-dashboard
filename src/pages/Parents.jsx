import React, { useState, useMemo, useEffect, useCallback } from "react";
import { authFetch, getAuthHeaders, getToken } from "../utils/auth.js";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { matchesSearch } from "../utils/textSearch";
import * as XLSX from "xlsx";
import { prepareArabic, exportToPdf } from "../utils/pdfFontLoader";
import {
  FileSpreadsheet,
  FileText,
  Search,
  Flame,
  MousePointerClick,
  Award,
  MessageCircle,
  Edit,
  Trash2,
  Plus,
  X,
} from "lucide-react";

const API_BASE = "https://admindash.runasp.net/api";

const Parents = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [apiParents, setApiParents] = useState([]);
  const [apiChildren, setApiChildren] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [currentParent, setCurrentParent] = useState({
    id: null,
    name: "",
    email: "",
    password: "",
    nationalId: "",
    phone: "",
    loginCount: 0,
    watchedVideos: [],
    children: [],
  });

  // Fetch parents from API
  const fetchParents = useCallback(async () => {
    setLoading(true);
    setError(null);

    const token = getToken();
    if (!token) {
      setError("غير مسجل - الرجاء تسجيل الدخول");
      setLoading(false);
      return;
    }

    try {
      const params = new URLSearchParams({
        page: currentPage,
        pageSize,
        sortBy: "CreatedAt",
        sortDir: "desc",
      });
      const response = await authFetch(
        `${API_BASE}/Parents?${params.toString()}`,
        {
          headers: getAuthHeaders(),
        },
      );

      if (!response.ok) {
        throw new Error("فشل تحميل البيانات");
      }

      const result = await response.json();
      setApiParents(result.data || []);
      setTotalItems(result.pagination?.total || 0);
      setTotalPages(result.pagination?.totalPages || 1);
    } catch (err) {
      setError(err.message || "حدث خطأ أثناء تحميل البيانات");
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize]);

  useEffect(() => {
    fetchParents();
  }, [fetchParents]);

  useEffect(() => {
    const fetchChildrenForMapping = async () => {
      try {
        const response = await authFetch(`${API_BASE}/Children?pageSize=1000`, {
          headers: getAuthHeaders(),
        });
        if (response.ok) {
          const data = await response.json();
          setApiChildren(data.data || data || []);
        }
      } catch (err) {
        console.error("Error fetching children for mapping:", err);
      }
    };
    fetchChildrenForMapping();
  }, []);

  const fetchAllParents = async () => {
    const token = getToken();
    if (!token) return [];

    try {
      const params = new URLSearchParams({
        page: 1,
        pageSize: Math.max(totalItems, 1000),
        sortBy: "CreatedAt",
        sortDir: "desc",
      });

      const response = await authFetch(
        `${API_BASE}/Parents?${params.toString()}`,
        {
          headers: getAuthHeaders(),
        },
      );

      if (!response.ok) return [];

      const result = await response.json().catch(() => null);
      return result?.data || [];
    } catch (err) {
      console.error("fetchAllParents error:", err);
      return [];
    }
  };

  const parseServerErrorMessage = async (response, defaultMsg) => {
    const text = await response.text().catch(() => "");
    if (!text) return defaultMsg;

    try {
      const json = JSON.parse(text);
      if (json?.message) return json.message;
    } catch (e) {
      // not JSON
    }

    if (/IX_Users_Phone|duplicate key row|unique index/i.test(text)) {
      return "هذا الرقم مستخدم بالفعل. الرجاء إدخال رقم هاتف آخر.";
    }

    return text || defaultMsg;
  };

  const handleOpenModal = (mode, parent = null) => {
    setModalMode(mode);
    if (mode === "edit" && parent) {
      setCurrentParent(parent);
    } else {
      setCurrentParent({
        id: null,
        name: "",
        email: "",
        password: "",
        nationalId: "",
        phone: "",
        loginCount: 0,
        watchedVideos: [],
        children: [],
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveParent = async () => {
    if (!currentParent.name || !currentParent.phone || !currentParent.email) {
      alert("الرجاء إدخال الاسم والإيميل ورقم الهاتف");
      return;
    }

    if (modalMode === "add" && !currentParent.password) {
      alert("الرجاء إدخال كلمة المرور لإنشاء ولي أمر جديد");
      return;
    }

    let parentsToCheck = apiParents;
    if (totalItems > apiParents.length) {
      parentsToCheck = await fetchAllParents();
    }

    const duplicatePhone = parentsToCheck.find(
      (parent) =>
        parent.phone === currentParent.phone &&
        (modalMode === "add" || parent.id !== currentParent.id),
    );

    if (duplicatePhone) {
      alert("هذا الرقم مستخدم بالفعل، الرجاء إدخال رقم هاتف آخر");
      return;
    }

    const token = getToken();
    if (!token) {
      alert("غير مسجل - الرجاء تسجيل الدخول");
      return;
    }

    if (modalMode === "add") {
      try {
        const response = await authFetch(`${API_BASE}/Parents`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            name: currentParent.name,
            email: currentParent.email,
            phone: currentParent.phone,
            nationalId: currentParent.nationalId || "",
            password: currentParent.password,
            children: [],
          }),
        });

        if (!response.ok) {
          const message = await parseServerErrorMessage(
            response,
            `فشل إضافة ولي الأمر (رمز الاستجابة: ${response.status})`,
          );
          throw new Error(message);
        }

        setIsModalOpen(false);
        fetchParents();
      } catch (err) {
        console.error("POST error:", err);
        alert(err.message || "حدث خطأ");
      }
    } else {
      try {
        const response = await authFetch(
          `${API_BASE}/Parents/${currentParent.id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              ...getAuthHeaders(),
            },
            body: JSON.stringify({
              name: currentParent.name,
              email: currentParent.email,
              phone: currentParent.phone,
              nationalId: currentParent.nationalId || "",
              children: (currentParent.children || []).map((child) =>
                typeof child === "string"
                  ? { name: child, age: 0 }
                  : {
                      id: child.id,
                      name: child.name,
                      age: child.age || 0,
                    },
              ),
            }),
          },
        );

        if (!response.ok) {
          const message = await parseServerErrorMessage(
            response,
            `فشل تحديث البيانات (رمز الاستجابة: ${response.status})`,
          );
          throw new Error(message);
        }

        setIsModalOpen(false);
        fetchParents();
      } catch (err) {
        console.error("PUT error:", err);
        alert(err.message || "حدث خطأ");
      }
    }
  };

  const handleDeleteParent = async (id, e) => {
    e.stopPropagation();
    if (window.confirm("هل أنت متأكد من حذف هذا الحساب؟")) {
      const token = getToken();
      if (!token) {
        alert("غير مسجل - الرجاء تسجيل الدخول");
        return;
      }

      try {
        const response = await authFetch(`${API_BASE}/Parents/${id}`, {
          method: "DELETE",
          headers: getAuthHeaders(),
        });

        if (!response.ok) {
          throw new Error("فشل حذف ولي الأمر");
        }

        fetchParents();
      } catch (err) {
        alert(err.message || "حدث خطأ");
      }
    }
  };

  // تجهيز البيانات - تنسيق وتوحيد أسماء الحقول
  const allParents = useMemo(() => {
    return apiParents.map((parent) => {
      // توحيد الحقول لتفادي مشاكل الحروف الكبيرة والصغيرة (Casing) من الـ API
      const nameVal = parent.name || parent.Name || "";
      const phoneVal = parent.phone || parent.Phone || "";
      const emailVal =
        parent.email ||
        parent.Email ||
        parent.EmailAddress ||
        parent.emailAddress ||
        "";
      const nationalIdVal =
        parent.nationalId ||
        parent.NationalId ||
        parent.nationalID ||
        parent.NationalID ||
        "";
      const loginCountVal =
        parent.loginCount !== undefined
          ? parent.loginCount
          : parent.LoginCount !== undefined
            ? parent.LoginCount
            : 0;

      const pId = parent.id || parent.Id;

      // البحث عن الأبناء المرتبطين بولي الأمر في قائمة الأبناء الكلية التي تم جلبها
      const childrenFromList = apiChildren.filter((c) => {
        const cParentId = c.parentId || c.ParentId;
        return (
          cParentId &&
          String(cParentId).toLowerCase() === String(pId).toLowerCase()
        );
      });

      // جلب الأبناء إذا كان هناك مصفوفة أبناء قادمة مباشرة من السيرفر لولي الأمر
      const directChildren = parent.children || parent.Children || [];

      // دمج مصفوفات الأطفال الفعليين مع إزالة أي تكرار بالاعتماد على معرف الطفل (id)
      const childrenMap = new Map();
      [...directChildren, ...childrenFromList].forEach((child) => {
        if (child && child.id) {
          childrenMap.set(child.id, child);
        }
      });
      const childrenList = Array.from(childrenMap.values());

      return {
        ...parent,
        id: pId,
        name: nameVal,
        phone: phoneVal,
        email: emailVal,
        nationalId: nationalIdVal,
        loginCount: loginCountVal,
        children: childrenList, // الاحتفاظ بمصفوفة الأبناء كـ Array لمنع أي كراش عند الحفظ والتعديل
        childrenCount: childrenList.length, // عدد الأطفال للتصدير والجدول
        childrenNames: childrenList
          .map((c) => c.name || c.Name || c)
          .join(" - "),
      };
    });
  }, [apiParents, apiChildren]);

  // تصفية البحث
  const filteredParents = useMemo(() => {
    return allParents.filter(
      (parent) =>
        matchesSearch(parent.name, searchTerm) ||
        matchesSearch(parent.phone, searchTerm),
    );
  }, [allParents, searchTerm]);

  const handleSearch = (val) => {
    setSearchTerm(val);
    // البحث في بيانات API يتطلب طلب جديد
    // هنا يمكن إضافة معامل search في API
  };

  // بيانات الترقيم (Pagination)
  const paginationData = useMemo(() => {
    const pageRows = filteredParents.slice(0, pageSize);
    return {
      totalItems,
      totalPages,
      currentPage,
      pageRows,
    };
  }, [filteredParents, totalItems, totalPages, currentPage, pageSize]);

  // تصدير Excel
  const handleExportExcel = () => {
    const exportData = filteredParents.map((parent, index) => {
      const emailVal =
        parent.email ||
        parent.Email ||
        parent.EmailAddress ||
        parent.emailAddress ||
        "";
      const nationalIdVal =
        parent.nationalId ||
        parent.NationalId ||
        parent.nationalID ||
        parent.NationalID ||
        "";
      const nameVal = parent.name || parent.Name || "";
      const phoneVal = parent.phone || parent.Phone || "";
      const loginCountVal =
        parent.loginCount !== undefined
          ? parent.loginCount
          : parent.LoginCount !== undefined
            ? parent.LoginCount
            : 0;

      return {
        الترتيب: index + 1,
        "اسم ولي الأمر": nameVal,
        الإيميل: emailVal,
        "الرقم القومي": nationalIdVal,
        "رقم الهاتف": phoneVal,
        "أسماء الأبناء": parent.childrenNames,
        "عدد الأطفال": parent.childrenCount,
        "عدد تسجيلات الدخول": loginCountVal,
      };
    });
    const sheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Parents");
    XLSX.writeFile(workbook, "parents_report.xlsx");
  };

  // تصدير PDF باستخدام pdfMake ومعالجة النصوص العربية
  const handleExportPdf = () => {
    // 1. تجهيب بيانات الجدول مع عكس النصوص العربية
    const tableBody = [
      [
        { text: prepareArabic("معدل التفاعل"), style: "tableHeader" },
        { text: prepareArabic("أفراد العائلة"), style: "tableHeader" },
        { text: prepareArabic("أسماء الأبناء"), style: "tableHeader" },
        { text: prepareArabic("البريد الإلكتروني"), style: "tableHeader" },
        { text: prepareArabic("الرقم القومي"), style: "tableHeader" },
        { text: prepareArabic("رقم الهاتف"), style: "tableHeader" },
        { text: prepareArabic("اسم ولي الأمر"), style: "tableHeader" },
        { text: prepareArabic("ترتيب"), style: "tableHeader" },
      ],
      ...filteredParents.map((parent, index) => {
        const emailVal =
          parent.email ||
          parent.Email ||
          parent.EmailAddress ||
          parent.emailAddress ||
          "غير متوفر";
        const nationalIdVal =
          parent.nationalId ||
          parent.NationalId ||
          parent.nationalID ||
          parent.NationalID ||
          "غير متوفر";
        const nameVal = parent.name || parent.Name || "";
        const phoneVal = parent.phone || parent.Phone || "";
        const loginCountVal =
          parent.loginCount !== undefined
            ? parent.loginCount
            : parent.LoginCount !== undefined
              ? parent.LoginCount
              : 0;

        return [
          { text: loginCountVal.toString(), alignment: "center" },
          {
            text: prepareArabic(`${parent.childrenCount} أطفال`),
            alignment: "center",
          },
          {
            text: prepareArabic(parent.childrenNames || "لا يوجد"),
            alignment: "right",
          },
          { text: emailVal, alignment: "center" },
          { text: nationalIdVal, alignment: "center" },
          { text: phoneVal, alignment: "center" },
          { text: prepareArabic(nameVal), alignment: "right" },
          { text: (index + 1).toString(), alignment: "center" },
        ];
      }),
    ];

    // 2. تعريف بنية المستند
    const docDefinition = {
      pageOrientation: "landscape",
      content: [
        {
          text: prepareArabic("تقرير قاعدة بيانات أولياء الأمور"),
          style: "header",
        },
        {
          text: `${prepareArabic("تاريخ التقرير:")} ${new Date().toLocaleDateString("ar-EG")}`,
          style: "subheader",
        },
        {
          table: {
            headerRows: 1,
            widths: [70, 70, 130, 140, 100, 95, "*", 30],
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
      defaultStyle: {
        font: "Cairo",
        alignment: "right",
      },
    };

    exportToPdf(docDefinition, "parents-database.pdf");
  };

  const topActiveParents = [...allParents]
    .sort((a, b) => b.loginCount - a.loginCount)
    .slice(0, 3);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  return (
    <div
      className="p-8 md:p-12 text-right bg-custom-gradient min-h-screen font-sans relative overflow-hidden"
      dir="rtl"
    >
      {/* Decorative Background */}
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-purple-400/10 rounded-full blur-[120px] pointer-events-none"></div>

      <motion.header
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="mb-10 relative z-10 flex flex-col md:flex-row justify-between items-end gap-6"
      >
        <div>
          <h2 className="text-4xl font-black text-indigo-950 tracking-tight">
            إدارة أولياء الأمور
          </h2>
          <p className="text-indigo-100 text-sm mt-2 font-bold">
            لوحة متابعة النشاط والتفاعل الرقمي
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleOpenModal("add")}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 text-white font-black text-sm shadow-lg hover:bg-indigo-700 transition-all"
          >
            <Plus size={16} />
            إضافة ولي أمر
          </button>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black text-sm shadow-lg hover:scale-105 transition-all"
          >
            <FileSpreadsheet size={16} />
            تصدير Excel
          </button>
          <button
            onClick={handleExportPdf}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border border-rose-200 bg-white/80 backdrop-blur-md text-rose-600 font-black text-sm hover:bg-rose-50 transition-all shadow-sm"
          >
            <FileText size={16} />
            تصدير PDF
          </button>
        </div>
      </motion.header>

      {/* الأعلى تفاعلاً */}
      <div className="mb-12 relative z-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-indigo-100 rounded-lg">
            <Award className="text-indigo-600" size={24} />
          </div>
          <h3 className="text-2xl font-black text-indigo-950">
            الأكثر تفاعلاً
          </h3>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {topActiveParents.map((parent, index) => (
            <motion.div
              key={parent.id}
              variants={itemVariants}
              whileHover={{ y: -5 }}
              onClick={() =>
                navigate(`/parent-profile/${parent.id}`, {
                  state: {
                    ...parent,
                    children: parent.children || [],
                  },
                })
              }
              className="relative group cursor-pointer"
            >
              <div className="absolute -top-8 -right-4 text-8xl font-black text-indigo-100/50 z-0 select-none">
                0{index + 1}
              </div>

              <div className="relative z-10 bg-white/70 backdrop-blur-xl p-7 rounded-[35px] shadow-sm border border-white group-hover:shadow-xl transition-all duration-300">
                <div className="flex items-start justify-between mb-6">
                  <div
                    className={`p-4 rounded-2xl ${index === 0 ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white" : "bg-indigo-100 text-indigo-500"}`}
                  >
                    <Flame size={28} fill={index === 0 ? "white" : "none"} />
                  </div>
                  <div className="text-left">
                    <span className="text-3xl font-black text-slate-800">
                      {parent.loginCount}
                    </span>
                    <p className="text-[10px] text-slate-400 uppercase font-black">
                      نشاط
                    </p>
                  </div>
                </div>
                <h4 className="font-black text-slate-800 text-xl mb-1 group-hover:text-indigo-600">
                  {parent.name}
                </h4>
                <p className="text-sm text-slate-400 mb-6 font-bold">
                  {parent.phone}
                </p>

                <div className="w-full bg-indigo-50 h-2 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${(parent.loginCount / (topActiveParents[0]?.loginCount || 1)) * 100}%`,
                    }}
                    className={`h-full ${index === 0 ? "bg-indigo-600" : "bg-indigo-400"}`}
                  ></motion.div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* الجدول الرئيسي */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/70 backdrop-blur-xl rounded-[45px] p-6 md:p-10 shadow-sm border border-white relative z-10"
      >
        <div className="flex flex-col lg:flex-row justify-between items-center gap-8 mb-12">
          <div className="flex items-center gap-4 text-indigo-950">
            <div className="bg-gradient-to-b from-indigo-500 to-purple-600 w-3 h-10 rounded-full"></div>
            <h3 className="text-2xl font-black">قاعدة بيانات أولياء الأمور</h3>
          </div>

          <div className="relative w-full lg:w-96 group">
            <div className="absolute right-5 top-1/2 -translate-y-1/2 text-indigo-400">
              <Search size={20} />
            </div>
            <input
              type="text"
              placeholder="ابحث عن اسم أو هاتف..."
              className="w-full pr-14 pl-6 py-4 bg-white/50 border-2 border-white rounded-[20px] focus:border-indigo-400 outline-none font-bold shadow-sm transition-all"
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-4">
            <thead>
              <tr className="text-indigo-900/60 text-xs font-black uppercase">
                <th className="pb-4 pr-8 text-right">المستخدم</th>
                <th className="pb-4 text-center">التواصل</th>
                <th className="pb-4 text-center">أفراد العائلة</th>
                <th className="pb-4 text-center">معدل التفاعل</th>
                <th className="pb-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode="popLayout">
                {paginationData.pageRows.map((parent) => (
                  <motion.tr
                    layout
                    key={parent.id}
                    onClick={() =>
                      navigate(`/parent-profile/${parent.id}`, {
                        state: {
                          ...parent,
                          children: parent.children || [],
                        },
                      })
                    }
                    className="group cursor-pointer"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <td className="p-6 bg-white/60 group-hover:bg-white rounded-r-[30px] border-y border-r border-indigo-50 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center font-black text-indigo-600">
                          {parent.name[0]}
                        </div>
                        <span className="font-black text-slate-800 text-lg group-hover:text-indigo-600">
                          {parent.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-6 bg-white/60 group-hover:bg-white border-y border-indigo-50 text-center">
                      <div className="text-sm font-bold text-slate-500">
                        {parent.phone}
                      </div>
                    </td>
                    <td className="p-6 bg-white/60 group-hover:bg-white border-y border-indigo-50 text-center">
                      <span className="inline-flex px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-black">
                        {parent.childrenCount} أطفال
                      </span>
                    </td>
                    <td className="p-6 bg-white/60 group-hover:bg-white border-y border-indigo-50 text-center transition-all">
                      <div className="flex items-center justify-center gap-3">
                        <span className="text-2xl font-black text-slate-800">
                          {parent.loginCount}
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-500 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                          <MousePointerClick size={16} />
                        </div>
                        <a
                          href={`https://wa.me/2${parent.phone}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-all"
                        >
                          <MessageCircle size={16} />
                        </a>
                      </div>
                    </td>
                    <td className="p-6 bg-white/60 group-hover:bg-white rounded-l-[30px] border-y border-l border-indigo-50 text-center transition-all">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenModal("edit", parent);
                          }}
                          className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-500 hover:text-white transition-all shadow-sm"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteParent(parent.id, e)}
                          className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>

        {/* الترقيم */}
        <div className="mt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm font-bold text-indigo-900/60">
            الإجمالي: {paginationData.totalItems}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={paginationData.currentPage === 1}
              className="px-4 py-2 rounded-xl bg-white border border-indigo-100 disabled:opacity-30 font-bold"
            >
              السابق
            </button>
            {Array.from(
              { length: paginationData.totalPages },
              (_, i) => i + 1,
            ).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-10 h-10 rounded-xl font-black ${paginationData.currentPage === page ? "bg-indigo-600 text-white" : "bg-white text-indigo-600"}`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() =>
                setCurrentPage((p) =>
                  Math.min(paginationData.totalPages, p + 1),
                )
              }
              disabled={
                paginationData.currentPage === paginationData.totalPages
              }
              className="px-4 py-2 rounded-xl bg-white border border-indigo-100 disabled:opacity-30 font-bold"
            >
              التالي
            </button>
          </div>
        </div>
      </motion.div>

      {/* Modal for Add/Edit */}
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

              <h3 className="text-2xl font-black text-indigo-950 mb-6">
                {modalMode === "add"
                  ? "إضافة ولي أمر جديد"
                  : "تعديل بيانات ولي الأمر"}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">
                    اسم ولي الأمر
                  </label>
                  <input
                    type="text"
                    value={currentParent.name}
                    onChange={(e) =>
                      setCurrentParent({
                        ...currentParent,
                        name: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none transition-all font-bold"
                    placeholder="أدخل الاسم..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    value={currentParent.email}
                    onChange={(e) =>
                      setCurrentParent({
                        ...currentParent,
                        email: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none transition-all font-bold text-left"
                    placeholder="example@mail.com"
                    dir="ltr"
                  />
                </div>
                <div
                  className={`grid gap-4 ${modalMode === "add" ? "grid-cols-2" : "grid-cols-1"}`}
                >
                  {modalMode === "add" && (
                    <div>
                      <label className="block text-sm font-bold text-slate-600 mb-2">
                        كلمة المرور
                      </label>
                      <input
                        type="password"
                        value={currentParent.password}
                        onChange={(e) =>
                          setCurrentParent({
                            ...currentParent,
                            password: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none transition-all font-bold text-left"
                        placeholder="••••••••"
                        dir="ltr"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-bold text-slate-600 mb-2">
                      رقم الهاتف
                    </label>
                    <input
                      type="text"
                      value={currentParent.phone}
                      onChange={(e) =>
                        setCurrentParent({
                          ...currentParent,
                          phone: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none transition-all font-bold text-left"
                      placeholder="01xxxxxxxxx"
                      dir="ltr"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">
                    الرقم القومي
                  </label>
                  <input
                    type="text"
                    value={currentParent.nationalId}
                    onChange={(e) =>
                      setCurrentParent({
                        ...currentParent,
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
                  onClick={handleSaveParent}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black transition-colors"
                >
                  حفظ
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
    </div>
  );
};

export default Parents;
