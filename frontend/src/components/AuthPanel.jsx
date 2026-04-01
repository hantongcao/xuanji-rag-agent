import { useState } from 'react';
import { FiUser, FiLock, FiShield, FiLogIn, FiUserPlus, FiCpu } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

const AuthPanel = () => {
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    username: '',
    password: '',
    role: 'user',
    adminCode: ''
  });

  const { login, register } = useAuth();

  const handleSubmit = async () => {
    if (!form.username.trim() || !form.password.trim()) {
      alert('用户名和密码不能为空');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.username.trim(), form.password.trim());
      } else {
        await register(
          form.username.trim(),
          form.password.trim(),
          form.role,
          form.adminCode
        );
      }
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  return (
    <div className="auth-panel">
      <div className="auth-header">
        <div className="auth-icon">
          <FiCpu />
        </div>
        <h2>{mode === 'login' ? '登录' : '注册'} AI 助手</h2>
        <p>登录后即可使用智能聊天、历史记录；管理员可管理文档知识库。</p>
      </div>

      <div className="auth-form">
        <div className="input-group">
          <FiUser className="input-icon" />
          <input
            type="text"
            placeholder="用户名"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            onKeyDown={handleKeyDown}
          />
        </div>

        <div className="input-group">
          <FiLock className="input-icon" />
          <input
            type="password"
            placeholder="密码"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            onKeyDown={handleKeyDown}
          />
        </div>

        {mode === 'register' && (
          <>
            <div className="input-group">
              <FiShield className="input-icon" />
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="user">普通用户</option>
                <option value="admin">管理员</option>
              </select>
            </div>

            {form.role === 'admin' && (
              <div className="input-group">
                <FiShield className="input-icon" />
                <input
                  type="password"
                  placeholder="管理员邀请码"
                  value={form.adminCode}
                  onChange={(e) => setForm({ ...form, adminCode: e.target.value })}
                  onKeyDown={handleKeyDown}
                />
              </div>
            )}
          </>
        )}

        <button
          className="auth-submit-btn"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? '提交中...' : (mode === 'login' ? '登录' : '注册')}
        </button>

        <button
          className="auth-switch-btn"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? '没有账号？去注册' : '已有账号？去登录'}
        </button>
      </div>
    </div>
  );
};

export default AuthPanel;
