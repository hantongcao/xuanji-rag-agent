import { useState, useRef, useEffect } from 'react';
import { FiUser, FiLogOut, FiMoon, FiSun, FiChevronDown } from 'react-icons/fi';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';

const UserMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const { theme, toggleTheme } = useTheme();
  const { currentUser, logout } = useAuth();

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setIsOpen(false);
    logout();
  };

  const handleToggleTheme = () => {
    toggleTheme();
    // Keep menu open after toggle
  };

  if (!currentUser) return null;

  return (
    <div ref={menuRef} style={{ position: 'relative' }}>
      <button 
        className="user-menu-trigger" 
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="user-avatar">
          {currentUser.username.charAt(0).toUpperCase()}
        </div>
        <span className="user-name">{currentUser.username}</span>
        <FiChevronDown 
          size={16} 
          style={{ 
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
            color: 'var(--text-tertiary)'
          }} 
        />
      </button>

      {isOpen && (
        <div className="user-dropdown">
          <div className="user-dropdown-item" style={{ cursor: 'default' }}>
            <FiUser size={16} />
            <span>角色: {currentUser.role === 'admin' ? '管理员' : '用户'}</span>
          </div>
          
          <div className="user-dropdown-divider" />
          
          <button className="user-dropdown-item" onClick={handleToggleTheme}>
            {theme === 'light' ? <FiMoon size={16} /> : <FiSun size={16} />}
            <span>{theme === 'light' ? '切换暗黑模式' : '切换亮色模式'}</span>
          </button>
          
          <div className="user-dropdown-divider" />
          
          <button className="user-dropdown-item danger" onClick={handleLogout}>
            <FiLogOut size={16} />
            <span>退出登录</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
