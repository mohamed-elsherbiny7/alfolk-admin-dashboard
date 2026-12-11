import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  User,
  Lock,
  Settings,
  ArrowRight,
  Save,
  LogOut,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { authFetch } from "../utils/auth";

const AdminProfile = ({ adminData, setAdminData }) => {
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [tempData, setTempData] = useState({ ...adminData });

  useEffect(() => {
    setTempData({ ...adminData });
  }, [adminData]);

  const handleSave = async () => {
    try {
      const response = await authFetch(
        "https://admindash.runasp.net/api/admin/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstName: tempData.firstName,
            lastName: tempData.lastName,
            email: tempData.email,
            password: tempData.password || undefined,
            currentPassword: tempData.currentPassword || undefined,
          }),
        },
      );

      // Safely parse JSON body (some error responses may have empty body)
      let resJson = null;
      const text = await response.text();
      try {
        resJson = text ? JSON.parse(text) : null;
      } catch (e) {
        resJson = null;
      }

      if (!response.ok) {
        const msg =
          resJson?.message || `فشل تحديث البيانات (${response.status})`;
        throw new Error(msg);
      }

      if (resJson && resJson.success === false) {
        throw new Error(resJson.message || "فشل تحديث البيانات");
      }

      const newAdmin = resJson?.data || resJson?.admin || tempData;

      localStorage.setItem("admin_session", JSON.stringify(newAdmin));
      setAdminData(newAdmin); // تحديث الحالة في App.jsx لكي تسمع في كل الصفحات
      setIsEditing(false);
      toast.success("تم حفظ التعديلات بنجاح");
    } catch (error) {
      toast.error(error.message || "حدث خطأ أثناء حفظ التعديلات");
      console.error(error);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen bg-custom-gradient overflow-y-auto"
      dir="rtl"
    >
      {/* Decorative Elements */}
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-white/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-white/20 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="min-h-screen p-6 md:p-10 relative z-10 max-w-6xl mx-auto">
        {/* Header with Back Button */}
        <header className="flex flex-col sm:flex-row justify-between items-center mb-12 gap-6 bg-white/40 backdrop-blur-md p-6 rounded-3xl border border-white">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/80 rounded-2xl flex items-center justify-center shadow-sm border border-white">
              <User className="text-blue-500" size={32} />
            </div>
            <div>
              <p className="text-sm text-slate-600 font-black uppercase tracking-widest mb-1">
                لوحة الإدارة الشخصية
              </p>
              <h1 className="text-3xl font-black text-slate-800">
                أ/ {adminData.firstName} {adminData.lastName}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-3 px-8 py-4 bg-white/80 hover:bg-white backdrop-blur-md text-slate-600 hover:text-blue-600 rounded-2xl shadow-sm border border-white transition-all font-black text-base group"
            >
              {" "}
              رجوع
              <ArrowLeft
                size={22}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </div>
        </header>

        {/* Profile Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Sidebar Info */}
          <div className="md:col-span-1 space-y-6">
            <div className="bg-white/60 backdrop-blur-xl p-8 rounded-[3rem] shadow-[0_10px_30px_rgba(0,0,0,0.05)] border border-white flex flex-col items-center text-center">
              <div className="w-32 h-32 bg-gradient-to-tr from-blue-400 to-indigo-500 text-white rounded-full flex items-center justify-center shadow-lg border-4 border-white mb-6">
                <User size={60} strokeWidth={1.5} />
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-2">
                {adminData.firstName} {adminData.lastName}
              </h2>
              <span className="px-5 py-2 bg-emerald-100 text-emerald-700 rounded-full text-sm font-black border border-emerald-200">
                مدير كامل الصلاحيات
              </span>
            </div>
          </div>

          {/* Edit Form */}
          <div className="md:col-span-2">
            <div className="bg-white/60 backdrop-blur-xl p-8 md:p-12 rounded-[3rem] shadow-[0_10px_30px_rgba(0,0,0,0.05)] border border-white">
              <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3 border-b border-white pb-6">
                <Settings className="text-blue-500" size={26} /> تعديل بيانات
                الحساب
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 mr-2 uppercase tracking-widest">
                    الاسم الأول
                  </label>
                  <input
                    disabled={!isEditing}
                    value={tempData.firstName}
                    onChange={(e) =>
                      setTempData({ ...tempData, firstName: e.target.value })
                    }
                    className="w-full bg-white/80 border border-white focus:border-blue-400 focus:shadow-md rounded-2xl py-4 px-6 text-base font-bold text-slate-800 outline-none transition-all disabled:opacity-60"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 mr-2 uppercase tracking-widest">
                    الاسم الثاني
                  </label>
                  <input
                    disabled={!isEditing}
                    value={tempData.lastName}
                    onChange={(e) =>
                      setTempData({ ...tempData, lastName: e.target.value })
                    }
                    className="w-full bg-white/80 border border-white focus:border-blue-400 focus:shadow-md rounded-2xl py-4 px-6 text-base font-bold text-slate-800 outline-none transition-all disabled:opacity-60"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black text-slate-500 mr-2 uppercase tracking-widest">
                    البريد الإلكتروني
                  </label>
                  <input
                    disabled={!isEditing}
                    value={tempData.email}
                    onChange={(e) =>
                      setTempData({ ...tempData, email: e.target.value })
                    }
                    className="w-full bg-white/80 border border-white focus:border-blue-400 focus:shadow-md rounded-2xl py-4 px-6 text-base font-bold text-slate-800 outline-none transition-all disabled:opacity-60"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black text-slate-500 mr-2 uppercase tracking-widest flex items-center gap-2">
                    <Lock size={14} /> كلمة المرور الحالية
                  </label>
                  <input
                    type="password"
                    placeholder="أدخل كلمة المرور الحالية..."
                    disabled={!isEditing}
                    value={tempData.currentPassword || ""}
                    onChange={(e) =>
                      setTempData({
                        ...tempData,
                        currentPassword: e.target.value,
                      })
                    }
                    className="w-full bg-white/80 border border-white focus:border-blue-400 focus:shadow-md rounded-2xl py-4 px-6 text-base font-bold text-slate-800 outline-none transition-all disabled:opacity-60"
                  />

                  <label className="text-xs font-black text-slate-500 mr-2 uppercase tracking-widest flex items-center gap-2">
                    <Lock size={14} /> كلمة المرور الجديدة
                  </label>
                  <input
                    type="password"
                    placeholder="أدخل كلمة المرور الجديدة..."
                    disabled={!isEditing}
                    value={tempData.password || ""}
                    onChange={(e) =>
                      setTempData({ ...tempData, password: e.target.value })
                    }
                    className="w-full bg-white/80 border border-white focus:border-blue-400 focus:shadow-md rounded-2xl py-4 px-6 text-base font-bold text-slate-800 outline-none transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 border-t border-white pt-8">
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex-1 py-4 rounded-2xl font-black text-base bg-[#004E8F] text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
                  >
                    اجراء تعديلات{" "}
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setTempData({ ...adminData });
                      }}
                      className="flex-1 py-4 rounded-2xl font-black text-base bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors border border-slate-200"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={handleSave}
                      className="flex-[2] flex items-center justify-center gap-2 py-4 rounded-2xl font-black text-base bg-emerald-500 text-white shadow-lg shadow-emerald-200 hover:shadow-xl hover:-translate-y-0.5 transition-all"
                    >
                      <Save size={20} /> حفظ التعديلات
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default AdminProfile;
