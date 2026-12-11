import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// components & pages
import Sidebar from "./components/Sidebar";
import Login from "./pages/Login";
import Overview from "./pages/Overview";
import ChildrenScores from "./pages/ChildrenScores";
import Parents from "./pages/Parents";
import TopKids from "./pages/TopKids";
import Usage from "./pages/UsageTime";
import EducationalVideos from "./pages/EducationalVideos";
import ChildProfile from "./pages/ChildProfile";
import ParentProfile from "./pages/ParentProfile";
import AdminProfile from "./pages/AdminProfile";
import SendNotifications from "./pages/SendNotifications";

import { getToken, getAdminSession } from "./utils/auth";

function App() {
  const [isAuth, setIsAuth] = useState(() => Boolean(getToken()));

  // في App.jsx
  const [adminData, setAdminData] = useState(() => {
    const saved = getAdminSession();
    if (saved) {
      return saved; // إذا وجد بيانات مخزنة، استخدميها (الاسم الجديد)
    }
    return {
      // القيمة الافتراضية إذا لم يوجد شيء مخزن
      firstName: "حنين",
      lastName: "محمود",
      email: "admin@alfolk.org",
    };
  });

  // عند الرندر (تأكدي من تمرير الـ Props)

  return (
    <>
      {/* 🔥 أهم سطر: برا كل حاجة */}
      <Toaster position="top-center" />

      <BrowserRouter>
        <div className="min-h-screen bg-custom-gradient" dir="rtl">
          {isAuth ? (
            <div className="flex flex-row">
              {/* ✅ صح */}
              <Sidebar setAuth={setIsAuth} />

              <div className="flex-1 h-screen overflow-y-auto">
                <Routes>
                  <Route
                    path="/dashboard"
                    element={
                      <Overview
                        adminData={adminData}
                        setAdminData={setAdminData}
                      />
                    }
                  />
                  <Route path="/scores" element={<ChildrenScores />} />
                  <Route path="/parents" element={<Parents />} />
                  <Route path="/top-kids" element={<TopKids />} />
                  <Route path="/usage" element={<Usage />} />
                  <Route path="/videos" element={<EducationalVideos />} />
                  <Route path="/child-profile/:id" element={<ChildProfile />} />
                  <Route
                    path="/parent-profile/:id"
                    element={<ParentProfile />}
                  />
                  <Route
                    path="/profile"
                    element={
                      <AdminProfile
                        adminData={adminData}
                        setAdminData={setAdminData}
                      />
                    }
                  />
                  <Route
                    path="/notifications"
                    element={<SendNotifications />}
                  />

                  <Route path="/" element={<Navigate to="/dashboard" />} />
                  <Route path="*" element={<Navigate to="/dashboard" />} />
                </Routes>
              </div>
            </div>
          ) : (
            <Routes>
              <Route
                path="/"
                element={
                  <Login setAuth={setIsAuth} setAdminData={setAdminData} />
                }
              />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          )}
        </div>
      </BrowserRouter>
    </>
  );
}

export default App;
