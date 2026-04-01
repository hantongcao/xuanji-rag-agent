import { 
  FiPlus, 
  FiClock, 
  FiSettings, 
  FiTrash2,
  FiMessageSquare,
  FiCpu
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = ({ 
  activeNav, 
  onNewChat, 
  onHistory, 
  onSettings, 
  onClearChat 
}) => {
  const { isAdmin, isAuthenticated } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="logo-icon">
          <FiCpu />
        </div>
        <h2>AI 智能助手</h2>
      </div>

      <nav className="sidebar-nav">
        {isAuthenticated ? (
          <>
            <button 
              onClick={onNewChat}
              className={`nav-btn ${activeNav === 'newChat' ? 'active' : ''}`}
            >
              <FiPlus className="nav-icon" />
              <span>新建会话</span>
            </button>
            <button 
              onClick={onHistory}
              className={`nav-btn ${activeNav === 'history' ? 'active' : ''}`}
            >
              <FiClock className="nav-icon" />
              <span>历史记录</span>
            </button>
            {isAdmin && (
              <button 
                onClick={onSettings}
                className={`nav-btn ${activeNav === 'settings' ? 'active' : ''}`}
              >
                <FiSettings className="nav-icon" />
                <span>文档管理</span>
              </button>
            )}
          </>
        ) : (
          <div className="sidebar-guest">
            <FiMessageSquare className="guest-icon" />
            <p>登录后即可开始聊天</p>
          </div>
        )}
      </nav>

      <div className="sidebar-footer">
        {isAuthenticated && (
          <button onClick={onClearChat} className="danger-btn">
            <FiTrash2 />
            <span>清空当前对话</span>
          </button>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
