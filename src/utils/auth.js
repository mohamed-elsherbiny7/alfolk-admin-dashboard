import { useState, useEffect, useCallback } from "react";

export const TOKEN_KEY = "admin_token";
export const ADMIN_SESSION_KEY = "admin_session";
export const LOGIN_CREDENTIALS_KEY = "admin_credentials";
export const TOKEN_TIMESTAMP_KEY = "token_timestamp";

// دالة تشفير بسيطة للبيانات
const encodeData = (data) => {
  try {
    return btoa(JSON.stringify(data));
  } catch (e) {
    return null;
  }
};

// دالة فك تشفير
const decodeData = (encoded) => {
  try {
    return JSON.parse(atob(encoded));
  } catch (e) {
    return null;
  }
};

export const saveToken = (token) => {
  if (!token) return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(TOKEN_TIMESTAMP_KEY, Date.now().toString());
};

export const getToken = () => window.localStorage.getItem(TOKEN_KEY);

export const deleteToken = () => {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(TOKEN_TIMESTAMP_KEY);
};

export const updateToken = (token) => {
  if (token) {
    saveToken(token);
  } else {
    deleteToken();
  }
};

export const saveLoginCredentials = (email, password) => {
  if (!email || !password) return;
  const credentials = { email, password };
  const encoded = encodeData(credentials);
  if (encoded) {
    window.localStorage.setItem(LOGIN_CREDENTIALS_KEY, encoded);
  }
};

export const getLoginCredentials = () => {
  const encoded = window.localStorage.getItem(LOGIN_CREDENTIALS_KEY);
  if (encoded) {
    return decodeData(encoded);
  }
  return null;
};

export const deleteLoginCredentials = () =>
  window.localStorage.removeItem(LOGIN_CREDENTIALS_KEY);

export const saveAdminSession = (session) => {
  if (!session) return;
  window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
};

export const getAdminSession = () => {
  const session = window.localStorage.getItem(ADMIN_SESSION_KEY);
  return session ? JSON.parse(session) : null;
};

export const deleteAdminSession = () =>
  window.localStorage.removeItem(ADMIN_SESSION_KEY);

export const getAuthHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// دالة تجديد التوكن تلقائياً
export const refreshTokenAutomatically = async () => {
  const credentials = getLoginCredentials();
  if (!credentials || !credentials.email || !credentials.password) {
    console.log("No stored credentials found");
    return false;
  }

  try {
    console.log("🔄 Attempting automatic token refresh...");
    const response = await fetch(
      "https://admindash.runasp.net/api/Auth/login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password,
        }),
      },
    );

    if (!response.ok) {
      console.warn("Token refresh failed with status:", response.status);
      return false;
    }

    const result = await response.json();
    if (result && result.token) {
      saveToken(result.token);
      console.log("✅ Token refreshed successfully");
      return true;
    }
  } catch (error) {
    console.error("Token refresh error:", error);
  }

  return false;
};

export const authFetch = (input, init = {}) => {
  const baseHeaders =
    init.headers && typeof init.headers === "object" ? init.headers : {};
  const token = getToken();
  const headers = {
    ...baseHeaders,
    ...getAuthHeaders(),
  };

  try {
    const masked = token ? `${token.slice(0, 6)}...${token.slice(-4)}` : null;
    console.debug("authFetch ->", input, {
      hasToken: !!token,
      tokenSample: masked,
    });
  } catch (e) {
    /* ignore logging errors */
  }

  const performFetch = (retry = false) =>
    fetch(input, {
      ...init,
      headers,
      ...(retry ? { _retry: true } : {}),
    }).then(async (res) => {
      if (res.status !== 401 || init._retry) {
        return res;
      }

      try {
        const txt = await res.text();
        console.warn("authFetch 401 ->", input, {
          status: res.status,
          body: txt,
        });
      } catch (e) {
        console.warn("authFetch 401 ->", input, { status: res.status });
      }

      const refreshed = await refreshTokenAutomatically();
      if (refreshed) {
        return fetch(input, {
          ...init,
          headers: {
            ...baseHeaders,
            ...getAuthHeaders(),
          },
          _retry: true,
        });
      }

      deleteToken();
      deleteAdminSession();
      window.dispatchEvent(new Event("storage"));
      if (window.location.pathname !== "/") {
        window.location.href = "/";
      }
      return res;
    });

  return performFetch();
};

export const useAuth = () => {
  const [token, setTokenState] = useState(() => getToken());

  useEffect(() => {
    const handleStorage = () => setTokenState(getToken());
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // تجديد التوكن كل 23 ساعة
  useEffect(() => {
    const tokenRefreshInterval = setInterval(
      () => {
        const token = getToken();
        if (token) {
          refreshTokenAutomatically();
        }
      },
      23 * 60 * 60 * 1000,
    ); // 23 ساعة

    return () => clearInterval(tokenRefreshInterval);
  }, []);

  const login = useCallback((tokenValue) => {
    saveToken(tokenValue);
    setTokenState(tokenValue);
  }, []);

  const logout = useCallback(() => {
    deleteToken();
    deleteAdminSession();
    deleteLoginCredentials();
    setTokenState(null);
  }, []);

  return {
    token,
    isAuth: Boolean(token),
    login,
    logout,
    getAuthHeaders,
    getAdminSession,
    saveAdminSession,
    deleteAdminSession,
    saveLoginCredentials,
    getLoginCredentials,
  };
};
