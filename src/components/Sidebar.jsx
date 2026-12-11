import React, { useState } from "react";
import {
  LayoutDashboard,
  Gamepad2,
  Clock,
  Trophy,
  Users,
  Video,
  LogOut,
  Menu,
  X,
  User,
  Bell,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import logo from "../assets/مؤسسة الفلك.png";
import { deleteToken, deleteAdminSession } from "../utils/auth";

const Sidebar = ({ setAuth }) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const menuItems = [
    {
      name: "نظرة عامة",
      icon: <LayoutDashboard size={20} />,
      path: "/dashboard",
    },
    { name: "ادارة الاطفال", icon: <Gamepad2 size={20} />, path: "/scores" },
    { name: "وقت الاستخدام", icon: <Clock size={20} />, path: "/usage" },
    { name: "أعلى الأطفال", icon: <Trophy size={20} />, path: "/top-kids" },
    { name: "أولياء الأمور", icon: <Users size={20} />, path: "/parents" },
    { name: "فيديوهات الشرح", icon: <Video size={20} />, path: "/videos" },
    { name: "الملف الشخصي", icon: <User size={20} />, path: "/profile" },
    {
      name: "ارسال التنبيهات",
      icon: <Bell size={20} />,
      path: "/notifications",
    },
  ];

  const handleLogout = () => {
    deleteToken();
    deleteAdminSession();
    toast.success("تم تسجيل الخروج بنجاح");
    setAuth(false);
    navigate("/");
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <div className="md:hidden fixed top-4 right-4 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-3 bg-white/80 backdrop-blur-md shadow-lg rounded-xl text-slate-800 hover:scale-105 transition-all"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`
        fixed md:relative z-40
        w-64 min-h-screen bg-white/40 backdrop-blur-3xl border-l border-white/60 p-6 
        flex flex-col justify-between items-end transition-transform duration-300 shadow-[20px_0_40px_rgba(0,0,0,0.03)]
        ${isOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"} 
      `}
        dir="rtl"
      >
        <div className="w-full">
          {/* Logo & Brand */}
          <div className="flex items-center mb-12 gap-3 justify-start px-2">
            <div className=" flex items-center justify-center   ">
              <img src={logo} alt="logo" className="w-15 h-15 " />
            </div>
            <div className="text-right">
              <h1 className="font-black text-xl text-indigo-950">
                مؤسسة الفلك
              </h1>
              <p className="text-[15px]  text-[#91540a] font-black uppercase tracking-wider">
                لوحة الإدارة
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="w-full space-y-2">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-start gap-4 w-full p-4 rounded-[1.25rem] transition-all duration-300 ${
                    isActive
                      ? "bg-[#004E8F] text-white font-black shadow-[0_10px_20px_rgba(0,78,143,0.3)] scale-[1.02] border border-[#004E8F]"
                      : "text-slate-800 hover:bg-white/80 hover:text-[#004E8F] font-bold hover:translate-x-1 border border-transparent"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`${isActive ? "text-white" : "text-slate-700 group-hover:text-[#004E8F]"}`}
                    >
                      {item.icon}
                    </span>
                    <span className="text-sm">{item.name}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Logout Button */}
        <div className="w-full pt-6">
          <motion.button
            whileHover={{ scale: 1.02, x: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleLogout}
            className="flex items-center justify-start gap-3 w-full p-4 rounded-[1.25rem] text-rose-600 font-black transition-all group bg-white/40 hover:bg-rose-50 border border-transparent hover:border-rose-100"
          >
            <LogOut
              size={20}
              className="text-rose-500 group-hover:text-rose-600"
            />
            <span className="text-sm">تسجيل الخروج</span>
          </motion.button>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
