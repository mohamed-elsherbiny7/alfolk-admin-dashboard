import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, UserCircle2, LockKeyhole } from "lucide-react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import logo from "../assets/مؤسسة الفلك.png";
import {
  saveToken,
  saveAdminSession,
  saveLoginCredentials,
} from "../utils/auth";

const Login = ({ setAuth, setAdminData }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        "https://admindash.runasp.net/api/Auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        },
      );

      if (!response.ok) {
        throw new Error("بيانات الدخول غير صحيحة");
      }

      const result = await response.json();
      if (!result || !result.token || !result.user) {
        throw new Error("استجابة غير صالحة من الخادم");
      }

      const adminSession = {
        id: result.user.id,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        email: result.user.email,
        phone: result.user.phone,
        role: result.user.role,
        avatarUrl: result.user.avatarUrl,
      };

      saveToken(result.token);
      saveAdminSession(adminSession);
      saveLoginCredentials(email, password);
      setAdminData(adminSession);

      toast.success("تم تسجيل الدخول بنجاح", {
        style: { background: "#fff", color: "#4F46E5", fontWeight: "bold" },
      });

      setTimeout(() => {
        setAuth(true);
        navigate("/dashboard");
      }, 1000);
    } catch (error) {
      toast.error("بيانات الدخول غير صحيحة أو خطأ في الاتصال", {
        style: { background: "#FEF2F2", color: "#EF4444", fontWeight: "bold" },
      });
      console.error("Login error:", error);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 bg-custom-gradient relative overflow-hidden"
      dir="rtl"
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');`}</style>

      {/* عناصر خلفية ديكورية */}
      <div className="absolute top-[-10%] right-[-5%] w-[400px] h-[400px] bg-blue-400/20 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] bg-purple-400/20 rounded-full blur-[100px] pointer-events-none"></div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 w-full max-w-[450px] p-8 mx-4 bg-white/70 backdrop-blur-2xl rounded-[3rem] shadow-[0_20px_60px_rgba(79,70,229,0.15)] border border-white"
      >
        <div className="flex justify-center mb-6 relative">
          <img
            src={logo}
            alt="Alfolk Logo"
            className="w-24 h-auto relative z-10 drop-shadow-md"
          />
        </div>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-indigo-800 mb-2">
            مؤسسة الفلك
          </h2>
          <p className="text-slate-500 text-sm font-medium">
            أهلاً بك في منصة الإدارة الذكية
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          {/* حقل البريد الإلكتروني */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-indigo-900/70 mr-1">
              البريد الإلكتروني
            </label>
            <div className="relative group">
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors">
                <UserCircle2 size={20} />
              </div>
              <input
                type="email"
                className="w-full py-4 pr-12 pl-4 border border-white/60 rounded-2xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 bg-white/50 text-slate-700 font-normal transition-all shadow-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="أدخل بريدك الإلكتروني"
                required
              />
            </div>
          </div>

          {/* حقل كلمة المرور */}
          <div className="space-y-2 relative">
            <label className="text-sm font-bold text-indigo-900/70 mr-1">
              كلمة المرور
            </label>
            <div className="relative group">
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors">
                <LockKeyhole size={20} />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                className="w-full py-4 pr-12 pl-12 border border-white/60 rounded-2xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 bg-white/50 text-slate-700 font-normal transition-all shadow-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg hover:shadow-indigo-200 transition-all mt-4"
          >
            تسجيل الدخول
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
};

export default Login;
