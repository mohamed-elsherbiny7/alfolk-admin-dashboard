import React, { useState, useEffect, useCallback } from "react";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Send,
  Users,
  User,
  Search,
  CheckCircle2,
  Eye,
  EyeOff,
  X,
  Clock,
  Check,
  Type,
  AlignLeft,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { authFetch, getAuthHeaders, getToken } from "../utils/auth";

const API_BASE = "https://admindash.runasp.net/api";

const formatDate = (value) => {
  try {
    const date = new Date(value);
    return date.toLocaleString("ar-EG", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return value;
  }
};

const normalizeHistoryItem = (item) => ({
  id: item.id,
  title: item.title,
  msg: item.message,
  recipientType: item.recipientType,
  targetParentName: item.targetParentName,
  date: formatDate(item.sentAt),
  readCount: item.readCount ?? 0,
  totalRecipients: item.totalRecipients ?? 0,
  readPercentage: item.readPercentage ?? 0,
  status:
    item.recipientType === "all"
      ? item.readCount >= item.totalRecipients
        ? "read"
        : item.readCount > 0
          ? "delivered"
          : "sent"
      : item.readCount > 0
        ? "read"
        : "delivered",
});

const SendNotifications = () => {
  const [recipientType, setRecipientType] = useState("all"); // 'all' or 'specific'
  const [selectedParentId, setSelectedParentId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [selectedMsgDetails, setSelectedMsgDetails] = useState(null);

  const [apiParents, setApiParents] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [loadingParents, setLoadingParents] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  const parents = apiParents;

  const fetchParents = useCallback(async () => {
    setLoadingParents(true);
    setFetchError(null);

    const token = getToken();
    if (!token) {
      setLoadingParents(false);
      setFetchError("يرجى تسجيل الدخول لتحميل قائمة أولياء الأمور");
      return;
    }

    try {
      const params = new URLSearchParams({
        page: "1",
        pageSize: "100",
        sortBy: "CreatedAt",
        sortDir: "desc",
      });
      const response = await authFetch(
        `${API_BASE}/Parents?${params.toString()}`,
        {
          headers: {
            ...getAuthHeaders(),
          },
        },
      );

      if (!response.ok) {
        throw new Error("فشل تحميل قائمة أولياء الأمور");
      }

      const result = await response.json();
      setApiParents(result.data || []);
    } catch (err) {
      setFetchError(err.message || "حدث خطأ أثناء تحميل أولياء الأمور");
      console.error("fetchParents error:", err);
    } finally {
      setLoadingParents(false);
    }
  }, []);

  const fetchNotificationsHistory = useCallback(async () => {
    setLoadingHistory(true);
    setFetchError(null);

    const token = getToken();
    if (!token) {
      setLoadingHistory(false);
      setFetchError("يرجى تسجيل الدخول لتحميل سجل التنبيهات");
      return;
    }

    try {
      const params = new URLSearchParams({
        page: "1",
        pageSize: "1000",
      });
      const response = await authFetch(
        `${API_BASE}/Notifications/history?${params.toString()}`,
        {
          headers: {
            ...getAuthHeaders(),
          },
        },
      );

      if (!response.ok) {
        throw new Error("فشل تحميل سجل التنبيهات");
      }

      const result = await response.json();
      const items = Array.isArray(result.data?.items) ? result.data.items : [];
      setHistoryItems(items.map(normalizeHistoryItem));
    } catch (err) {
      setFetchError(err.message || "حدث خطأ أثناء تحميل سجل التنبيهات");
      console.error("fetchNotificationsHistory error:", err);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchParents();
    fetchNotificationsHistory();
  }, [fetchParents, fetchNotificationsHistory]);

  const filteredParents = parents.filter(
    (parent) =>
      parent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      parent.phone.includes(searchTerm),
  );

  const handleSend = async () => {
    if (!title.trim()) {
      toast.error("يرجى كتابة عنوان التنبيه");
      return;
    }
    if (!message.trim()) {
      toast.error("يرجى كتابة نص التنبيه");
      return;
    }

    if (recipientType === "specific" && !selectedParentId) {
      toast.error("يرجى اختيار ولي أمر");
      return;
    }

    setIsSending(true);

    try {
      const requestPayload = {
        Title: title.trim(),
        Message: message.trim(),
        RecipientType: recipientType,
        TargetParentId: recipientType === "specific" ? selectedParentId : null,
      };

      const response = await authFetch(`${API_BASE}/Notifications/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || "فشل إرسال التنبيه");
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error("فشل إرسال التنبيه");
      }

      toast.success("تم إرسال التنبيه بنجاح");
      setTitle("");
      setMessage("");
      if (recipientType === "specific") {
        setSelectedParentId("");
        setSearchTerm("");
      }
      await fetchNotificationsHistory();
    } catch (err) {
      toast.error(err.message || "حدث خطأ أثناء إرسال التنبيه");
      console.error("handleSend error:", err);
    } finally {
      setIsSending(false);
    }
  };

  const getReadCount = (msg) => {
    if (msg.recipientType !== "all") return null;
    return `${msg.readCount || 0}/${msg.totalRecipients || parents.length}`;
  };

  const handleDeleteHistoryItem = async (id) => {
    const token = getToken();
    if (!token) {
      toast.error("يرجى تسجيل الدخول لحذف الرسالة");
      return;
    }

    try {
      const response = await authFetch(`${API_BASE}/Notifications/${id}`, {
        method: "DELETE",
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || "فشل حذف الرسالة");
      }

      setHistoryItems((prev) => prev.filter((item) => item.id !== id));
      if (selectedMsgDetails?.id === id) {
        setSelectedMsgDetails(null);
      }
      toast.success("تم حذف الرسالة بنجاح");
    } catch (err) {
      toast.error(err.message || "حدث خطأ أثناء حذف الرسالة");
      console.error("handleDeleteHistoryItem error:", err);
    }
  };

  return (
    <div
      className="p-8 md:p-12 text-right bg-custom-gradient min-h-screen font-sans relative overflow-hidden"
      dir="rtl"
    >
      {/* Decorative Background */}
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-indigo-400/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-purple-400/5 rounded-full blur-[120px] pointer-events-none"></div>

      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10 relative z-10 flex flex-col md:flex-row justify-between items-center gap-6"
      >
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-200">
            <Bell size={28} />
          </div>
          <div>
            <h2 className="text-4xl font-black text-indigo-950 tracking-tight">
              مركز التنبيهات
            </h2>
            <p className="text-indigo-200 text-sm mt-1 font-bold">
              إرسال ومتابعة الإشعارات المرسلة لأولياء الأمور
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-sm transition-all duration-300 ${
              showHistory
                ? "bg-indigo-600 text-white shadow-xl shadow-indigo-200"
                : "bg-white border border-indigo-100 text-indigo-600 hover:bg-indigo-50 shadow-sm"
            }`}
          >
            {showHistory ? <EyeOff size={18} /> : <Eye size={18} />}
            <span>{showHistory ? "إخفاء السجل" : "عرض السجل"}</span>
          </button>
        </div>
      </motion.header>

      {fetchError && (
        <div className="mb-6 rounded-3xl border border-rose-100 bg-rose-50 p-4 text-right text-rose-700 font-bold">
          {fetchError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 relative z-10">
        {/* Form Section */}
        <motion.div
          layout
          className={`${showHistory ? "xl:col-span-7" : "xl:col-span-12 max-w-4xl mx-auto w-full"} space-y-6 transition-all duration-500`}
        >
          <div className="bg-white/70 backdrop-blur-xl rounded-[40px] p-8 md:p-10 shadow-sm border border-white">
            <div className="space-y-8">
              {/* Recipient Selection */}
              <div>
                <label className="block text-lg font-black text-indigo-950 mb-6">
                  إلى من تريد الإرسال؟
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setRecipientType("all")}
                    className={`flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all duration-300 ${
                      recipientType === "all"
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-200"
                        : "bg-white/50 border-white hover:border-indigo-200 text-indigo-900"
                    }`}
                  >
                    <Users size={20} />
                    <span className="font-black">كل أولياء الأمور</span>
                  </button>

                  <button
                    onClick={() => setRecipientType("specific")}
                    className={`flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all duration-300 ${
                      recipientType === "specific"
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-200"
                        : "bg-white/50 border-white hover:border-indigo-200 text-indigo-900"
                    }`}
                  >
                    <User size={20} />
                    <span className="font-black">ولي أمر معين</span>
                  </button>
                </div>
              </div>

              {/* Specific Parent Search */}
              <AnimatePresence>
                {recipientType === "specific" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <div className="relative">
                      <Search
                        size={18}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-indigo-400"
                      />
                      <input
                        type="text"
                        placeholder="ابحث بالاسم أو الهاتف..."
                        className="w-full pr-12 pl-4 py-3 bg-white/50 border-2 border-white rounded-xl focus:border-indigo-400 outline-none font-bold shadow-sm transition-all text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>

                    <div className="max-h-48 overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                      {loadingParents ? (
                        <div className="text-center text-slate-500 font-bold py-6">
                          جارٍ تحميل أولياء الأمور...
                        </div>
                      ) : filteredParents.length > 0 ? (
                        filteredParents.map((parent) => (
                          <button
                            key={parent.id}
                            onClick={() => setSelectedParentId(parent.id)}
                            className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all ${
                              selectedParentId === parent.id
                                ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                                : "bg-white/40 border-transparent hover:bg-white/60 text-slate-700"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center font-black text-xs text-indigo-600">
                                {parent.name[0]}
                              </div>
                              <span className="font-black text-xs">
                                {parent.name}
                              </span>
                            </div>
                            {selectedParentId === parent.id && (
                              <CheckCircle2
                                size={16}
                                className="text-indigo-600"
                              />
                            )}
                          </button>
                        ))
                      ) : (
                        <div className="text-center text-slate-500 font-bold py-6">
                          لا يوجد أولياء أمور مطابقة للبحث.
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Title Input */}
              <div className="relative group">
                <label className="block text-lg font-black text-indigo-950 mb-4 flex items-center gap-2">
                  <Type size={18} className="text-indigo-500" />
                  عنوان التنبيه
                </label>
                <input
                  type="text"
                  placeholder="مثال: تحديث هام، مسابقة جديدة..."
                  className="w-full px-6 py-4 bg-white/50 border-2 border-white rounded-2xl focus:border-indigo-400 outline-none font-bold shadow-sm transition-all"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Message Input */}
              <div>
                <label className="block text-lg font-black text-indigo-950 mb-4 flex items-center gap-2">
                  <AlignLeft size={18} className="text-indigo-500" />
                  محتوى التنبيه
                </label>
                <textarea
                  placeholder="اكتب ما تريد إرساله بالتفصيل هنا..."
                  rows="5"
                  className="w-full p-6 bg-white/50 border-2 border-white rounded-[30px] focus:border-indigo-400 outline-none font-bold shadow-sm transition-all resize-none"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                ></textarea>
              </div>

              {/* Action Button */}
              <button
                onClick={handleSend}
                disabled={isSending}
                className={`w-full py-4 rounded-2xl font-black text-lg shadow-xl flex items-center justify-center gap-3 transition-all ${
                  isSending
                    ? "bg-indigo-400 cursor-not-allowed text-white/80"
                    : "bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 shadow-indigo-200"
                }`}
              >
                {isSending ? (
                  <>
                    <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>جاري الإرسال...</span>
                  </>
                ) : (
                  <>
                    <Send size={20} />
                    <span>إرسال التنبيه الآن</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>

        {/* History Section */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, x: -50, width: 0 }}
              animate={{ opacity: 1, x: 0, width: "auto" }}
              exit={{ opacity: 0, x: -50, width: 0 }}
              className="xl:col-span-5"
            >
              <div className="bg-white/70 backdrop-blur-xl rounded-[40px] p-8 shadow-sm border border-white flex flex-col h-full sticky top-8 max-h-[85vh]">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black text-indigo-950">
                    سجل الرسائل
                  </h3>
                  <button
                    onClick={() => setShowHistory(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <EyeOff size={20} />
                  </button>
                </div>

                <div className="space-y-4 overflow-y-auto pr-2 flex-1 custom-scrollbar">
                  {loadingHistory ? (
                    <div className="text-center text-slate-500 font-bold">
                      جارٍ تحميل السجل...
                    </div>
                  ) : historyItems.length > 0 ? (
                    historyItems.map((msg, index) => {
                      const recipientName =
                        msg.recipientType === "all"
                          ? "الكل"
                          : msg.targetParentName || "ولي أمر";
                      return (
                        <motion.div
                          key={`${msg.id}-${index}`}
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          onClick={() => setSelectedMsgDetails(msg)}
                          className="p-5 rounded-3xl bg-white border border-indigo-50 hover:border-indigo-200 transition-all shadow-sm cursor-pointer"
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center ${recipientName === "الكل" ? "bg-purple-100 text-purple-600" : "bg-blue-100 text-blue-600"}`}
                              >
                                {recipientName === "الكل" ? (
                                  <Users size={16} />
                                ) : (
                                  <User size={16} />
                                )}
                              </div>
                              <div>
                                <p className="text-xs font-black text-slate-900">
                                  {recipientName}
                                </p>
                                <p className="text-[10px] text-slate-400 font-bold">
                                  {msg.date}
                                </p>
                              </div>
                            </div>

                            <div
                              className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-[9px] font-black ${msg.status === "read" ? "bg-emerald-50 text-emerald-600" : msg.status === "delivered" ? "bg-blue-50 text-blue-600" : "bg-amber-50 text-amber-600"}`}
                            >
                              {recipientName === "الكل" ? (
                                <span className="flex items-center gap-1">
                                  <Check size={10} />
                                  {getReadCount(msg)}
                                </span>
                              ) : (
                                <>
                                  <div
                                    className={`w-1.5 h-1.5 rounded-full ${msg.status === "read" ? "bg-emerald-500" : "bg-blue-500"}`}
                                  />
                                  {msg.status === "read"
                                    ? "تمت القراءة"
                                    : "تم الاستلام"}
                                </>
                              )}
                            </div>
                          </div>
                          <h4 className="text-sm font-black text-indigo-900 mb-1">
                            {msg.title}
                          </h4>
                          <p className="text-xs text-slate-500 font-bold leading-relaxed line-clamp-1 mb-4">
                            {msg.msg}
                          </p>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                handleDeleteHistoryItem(msg.id);
                              }}
                              className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 px-4 py-2 text-rose-600 font-black text-xs transition hover:bg-rose-100"
                            >
                              <Trash2 size={14} />
                              حذف
                            </button>
                          </div>
                        </motion.div>
                      );
                    })
                  ) : (
                    <div className="text-center text-slate-500 font-bold">
                      لا توجد رسائل في السجل حتى الآن.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Details Modal */}
      <AnimatePresence>
        {selectedMsgDetails && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[40px] p-8 w-full max-w-2xl shadow-2xl relative overflow-hidden"
            >
              <button
                onClick={() => setSelectedMsgDetails(null)}
                className="absolute top-6 left-6 text-slate-400 hover:text-slate-600"
              >
                <X size={24} />
              </button>

              <div className="flex items-center gap-4 mb-8">
                <div
                  className={`p-4 rounded-2xl ${selectedMsgDetails.recipientType === "all" ? "bg-purple-100 text-purple-600" : "bg-blue-100 text-blue-600"}`}
                >
                  {selectedMsgDetails.recipientType === "all" ? (
                    <Users size={32} />
                  ) : (
                    <User size={32} />
                  )}
                </div>
                <div>
                  <h3 className="text-2xl font-black text-indigo-950">
                    {selectedMsgDetails.recipientType === "all"
                      ? "تفاصيل التنبيه الجماعي"
                      : `تنبيه إلى: ${selectedMsgDetails.targetParentName || "ولي أمر"}`}
                  </h3>
                  <p className="text-slate-400 text-sm font-bold">
                    تاريخ الإرسال: {selectedMsgDetails.date}
                  </p>
                </div>
              </div>

              <div className="space-y-6 mb-8">
                <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100">
                  <h4 className="text-xs font-black text-indigo-400 uppercase tracking-wider mb-2">
                    عنوان التنبيه
                  </h4>
                  <p className="text-indigo-900 font-black text-lg">
                    {selectedMsgDetails.title}
                  </p>
                </div>
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
                    محتوى التنبيه
                  </h4>
                  <p className="text-slate-800 font-bold leading-relaxed">
                    {selectedMsgDetails.msg}
                  </p>
                </div>
              </div>

              {selectedMsgDetails.recipientType === "all" && (
                <>
                  <div className="grid grid-cols-2 gap-6 mb-8">
                    <div className="p-6 bg-emerald-50 rounded-3xl border border-emerald-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-emerald-600 font-black text-sm">
                          شاهدوا الرسالة
                        </span>
                        <CheckCircle2 size={20} className="text-emerald-500" />
                      </div>
                      <span className="text-3xl font-black text-emerald-700">
                        {selectedMsgDetails.readCount || 0}
                      </span>
                    </div>
                    <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-slate-500 font-black text-sm">
                          لم يشاهدوا بعد
                        </span>
                        <Clock size={20} className="text-slate-400" />
                      </div>
                      <span className="text-3xl font-black text-slate-700">
                        {(selectedMsgDetails.totalRecipients ||
                          parents.length) - (selectedMsgDetails.readCount || 0)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-black text-indigo-950 flex items-center gap-2">
                      <Users size={18} />
                      <span>ملخص حالة القراءة</span>
                    </h4>
                    <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                      <p className="text-slate-500 text-sm font-bold">
                        لا تتوفر تفاصيل القراءة لكل ولي أمر في السجل الحالي.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SendNotifications;
