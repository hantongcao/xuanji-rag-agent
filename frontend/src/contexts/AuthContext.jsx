import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('accessToken') || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Define logout first since it's used by other functions
  const logout = useCallback(() => {
    setToken('');
    setCurrentUser(null);
    localStorage.removeItem('accessToken');
  }, []);

  const authHeaders = useCallback((extra = {}) => {
    const headers = { ...extra };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }, [token]);

  const authFetch = useCallback(async (url, options = {}) => {
    const opts = { ...options };
    opts.headers = authHeaders(opts.headers || {});
    console.log('authFetch:', url, 'headers:', opts.headers);
    const response = await fetch(url, opts);
    console.log('authFetch response:', url, 'status:', response.status);
    if (response.status === 401) {
      logout();
      throw new Error('登录已过期，请重新登录');
    }
    return response;
  }, [authHeaders, logout]);

  const fetchMe = useCallback(async () => {
    try {
      const response = await authFetch('/auth/me');
      if (response.ok) {
        const user = await response.json();
        setCurrentUser(user);
      } else {
        throw new Error('认证失败');
      }
    } catch (error) {
      logout();
      throw error;
    }
  }, [authFetch, logout]);

  const login = useCallback(async (username, password) => {
    const response = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.detail || '登录失败');
    }

    setToken(data.access_token);
    setCurrentUser({ username: data.username, role: data.role });
    localStorage.setItem('accessToken', data.access_token);
    return data;
  }, []);

  const register = useCallback(async (username, password, role, adminCode) => {
    const payload = { username, password, role };
    if (role === 'admin' && adminCode) {
      payload.admin_code = adminCode;
    }

    const response = await fetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.detail || '注册失败');
    }

    setToken(data.access_token);
    setCurrentUser({ username: data.username, role: data.role });
    localStorage.setItem('accessToken', data.access_token);
    return data;
  }, []);

  // Initialize auth state
  useEffect(() => {
    let mounted = true;
    
    const initAuth = async () => {
      if (token) {
        try {
          const response = await authFetch('/auth/me');
          if (response.ok) {
            const user = await response.json();
            if (mounted) setCurrentUser(user);
          } else {
            throw new Error('认证失败');
          }
        } catch (error) {
          // Only clear auth if still mounted
          if (mounted) {
            setToken('');
            setCurrentUser(null);
            localStorage.removeItem('accessToken');
          }
        }
      }
      if (mounted) setLoading(false);
    };

    initAuth();
    
    return () => { mounted = false; };
  }, [token, authFetch]);

  const isAuthenticated = !!token && !!currentUser;
  const isAdmin = currentUser?.role === 'admin';

  const value = {
    token,
    currentUser,
    isAuthenticated,
    isAdmin,
    loading,
    login,
    register,
    logout,
    authFetch,
    authHeaders
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
