import { FiX, FiTrash2, FiMessageSquare } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

const HistorySidebar = ({ 
  show, 
  onClose, 
  sessions, 
  currentSessionId, 
  onLoadSession, 
  onRefresh 
}) => {
  const { authFetch } = useAuth();

  const handleDelete = async (sessionId, e) => {
    e.stopPropagation();
    if (!confirm(`确定要删除会话 "${sessionId}" 吗？`)) return;

    try {
      const response = await authFetch(`/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.detail || '删除失败');
      }

      onRefresh();
    } catch (error) {
      alert('删除会话失败：' + error.message);
    }
  };

  if (!show) return null;

  return (
    <div className="history-sidebar">
      <div className="history-header">
        <h3><FiMessageSquare /> 历史会话</h3>
        <button onClick={onClose} className="close-btn">
          <FiX />
        </button>
      </div>
      <div className="history-list">
        {sessions.length === 0 ? (
          <div className="empty-history">
            <p>暂无历史记录</p>
          </div>
        ) : (
          sessions.map((session) => (
            <div
              key={session.session_id}
              className={`history-item ${session.session_id === currentSessionId ? 'active' : ''}`}
              onClick={() => onLoadSession(session.session_id)}
            >
              <div className="session-body">
                <div className="session-info">
                  <div className="session-title">{session.session_id}</div>
                  <div className="session-meta">
                    <span>{session.message_count} 条消息</span>
                    <span>{new Date(session.updated_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <button
                className="history-delete-btn"
                title="删除会话"
                onClick={(e) => handleDelete(session.session_id, e)}
              >
                <FiTrash2 />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HistorySidebar;
