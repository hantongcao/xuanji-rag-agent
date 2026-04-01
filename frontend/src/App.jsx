import { useState, useCallback } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import AuthPanel from './components/AuthPanel';
import ChatArea from './components/ChatArea';
import HistorySidebar from './components/HistorySidebar';
import SettingsPanel from './components/SettingsPanel';

const AppContent = () => {
  const [messages, setMessages] = useState([]);
  const [activeNav, setActiveNav] = useState('newChat');
  const [sessionId, setSessionId] = useState('session_' + Date.now());
  const [sessions, setSessions] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { isAuthenticated, authFetch } = useAuth();

  const handleNewChat = useCallback(() => {
    if (!isAuthenticated) return;
    setMessages([]);
    setSessionId('session_' + Date.now());
    setActiveNav('newChat');
    setShowHistory(false);
  }, [isAuthenticated]);

  const handleClearChat = useCallback(() => {
    if (confirm('确定要清空当前对话吗？喵？')) {
      setMessages([]);
    }
  }, []);

  const handleHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    setActiveNav('history');
    setShowHistory(true);
    try {
      const response = await authFetch('/sessions');
      if (!response.ok) throw new Error('加载失败');
      const data = await response.json();
      setSessions(data.sessions);
    } catch (error) {
      alert('加载历史记录失败：' + error.message);
    }
  }, [isAuthenticated, authFetch]);

  const handleLoadSession = useCallback(async (id) => {
    setSessionId(id);
    setShowHistory(false);
    setActiveNav('newChat');

    try {
      const response = await authFetch(`/sessions/${encodeURIComponent(id)}`);
      if (!response.ok) throw new Error('加载失败');
      const data = await response.json();
      setMessages(data.messages.map(msg => ({
        text: msg.content,
        isUser: msg.type === 'human',
        ragTrace: msg.rag_trace || null
      })));
    } catch (error) {
      alert('加载会话失败：' + error.message);
      setMessages([]);
    }
  }, [authFetch]);

  const handleSettings = useCallback(() => {
    setActiveNav('settings');
    setShowHistory(false);
  }, []);

  return (
    <div className="app-wrapper">
      <Sidebar
        activeNav={activeNav}
        onNewChat={handleNewChat}
        onHistory={handleHistory}
        onSettings={handleSettings}
        onClearChat={handleClearChat}
      />

      <main className="main-content">
        {!isAuthenticated ? (
          <AuthPanel />
        ) : activeNav === 'settings' ? (
          <SettingsPanel />
        ) : (
          <>
            <HistorySidebar
              show={showHistory}
              onClose={() => setShowHistory(false)}
              sessions={sessions}
              currentSessionId={sessionId}
              onLoadSession={handleLoadSession}
              onRefresh={handleHistory}
            />
            <ChatArea
              messages={messages}
              setMessages={setMessages}
              sessionId={sessionId}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
            />
          </>
        )}
      </main>
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
