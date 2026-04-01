import { useState, useRef, useEffect, useCallback } from 'react';
import { FiPaperclip, FiSend, FiSquare, FiCpu } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';
import { useMarked } from '../hooks/useMarked';
import UserMenu from './UserMenu';

const ChatArea = ({ messages, setMessages, sessionId, isLoading, setIsLoading }) => {
  const [input, setInput] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const textareaRef = useRef(null);
  const chatContainerRef = useRef(null);
  const abortControllerRef = useRef(null);

  const { authFetch } = useAuth();
  const { parseMarkdown, escapeHtml } = useMarked();

  const scrollToBottom = useCallback(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isLoading || isComposing) return;

    setMessages(prev => [...prev, { text, isUser: true }]);
    setInput('');
    resetTextareaHeight();

    setIsLoading(true);
    const botMsg = { text: '', isUser: false, isThinking: true, ragTrace: null, ragSteps: [] };
    setMessages(prev => [...prev, botMsg]);
    const botMsgIndex = messages.length + 1;

    abortControllerRef.current = new AbortController();

    try {
      const response = await authFetch('/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, session_id: sessionId }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        let eventEndIndex;
        while ((eventEndIndex = buffer.indexOf('\n\n')) !== -1) {
          const eventStr = buffer.slice(0, eventEndIndex);
          buffer = buffer.slice(eventEndIndex + 2);

          if (eventStr.startsWith('data: ')) {
            const dataStr = eventStr.slice(6);
            if (dataStr === '[DONE]') continue;

            try {
              const data = JSON.parse(dataStr);
              setMessages(prev => {
                const newMessages = [...prev];
                const msg = newMessages[botMsgIndex];
                if (!msg) return prev;

                if (data.type === 'content') {
                  msg.isThinking = false;
                  msg.text += data.content;
                } else if (data.type === 'trace') {
                  msg.ragTrace = data.rag_trace;
                } else if (data.type === 'rag_step') {
                  if (!msg.ragSteps) msg.ragSteps = [];
                  msg.ragSteps.push(data.step);
                } else if (data.type === 'error') {
                  msg.isThinking = false;
                  msg.text += `\n[Error: ${data.content}]`;
                }
                return newMessages;
              });
            } catch (e) {
              console.warn('SSE parse error:', e);
            }
          }
        }
      }
    } catch (error) {
      setMessages(prev => {
        const newMessages = [...prev];
        const msg = newMessages[botMsgIndex];
        if (msg) {
          msg.isThinking = false;
          if (error.name === 'AbortError') {
            msg.text = msg.text ? msg.text + '\n\n_(回答已被终止)_' : '(已终止回答)';
          } else {
            msg.text = `喵呜... 出了点问题：${error.message}`;
          }
        }
        return newMessages;
      });
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const autoResize = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  };

  const resetTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  useEffect(() => {
    autoResize();
  }, [input]);

  return (
    <div className="chat-area">
      <header className="chat-header">
        <div className="header-info">
          <div className="status-dot"></div>
          <span>AI 助手在线中</span>
        </div>
        <div className="header-actions">
          <UserMenu />
        </div>
      </header>

      <div className="chat-container" ref={chatContainerRef}>
        {messages.length === 0 ? (
          <div className="welcome-screen">
            <div className="big-avatar">
              <FiCpu />
            </div>
            <h3>你好！我是 AI 助手</h3>
            <p>我可以帮你写代码、回答问题、分析文档，随时为你提供帮助。</p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              className={`message ${msg.isUser ? 'user-message' : 'bot-message'}`}
            >
              {!msg.isUser && msg.isThinking && !msg.text ? (
                <div className="message-content thinking-content">
                  <div className="thinking-header">
                    <div className="thinking-dots">
                      <span className="tdot"></span>
                      <span className="tdot"></span>
                      <span className="tdot"></span>
                    </div>
                    <span className="thinking-text">
                      {!msg.ragSteps || !msg.ragSteps.length
                        ? '正在思考中...'
                        : msg.ragSteps[msg.ragSteps.length - 1].label}
                    </span>
                  </div>
                  {msg.ragSteps && msg.ragSteps.length > 0 && (
                    <div className="thinking-trace-lines">
                      {msg.ragSteps.map((step, sIdx) => (
                        <div key={sIdx} className="thinking-trace-line">
                          <span className="thinking-trace-icon">{step.icon || '▶'}</span>
                          <span className="thinking-trace-label">{step.label}</span>
                          {step.detail && (
                            <span className="thinking-trace-detail">{step.detail}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="message-content"
                  dangerouslySetInnerHTML={{
                    __html: msg.isUser
                      ? escapeHtml(msg.text)
                      : parseMarkdown(msg.text)
                  }}
                />
              )}

              {!msg.isUser && msg.ragTrace && (
                <div className="message-meta">
                  <details className="reasoning-details">
                    <summary>检索过程</summary>
                    <div className="reasoning-content">
                      <RagTraceContent trace={msg.ragTrace} />
                    </div>
                  </details>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="input-area-wrapper">
        <div className="input-area">
          <button className="attach-btn">
            <FiPaperclip />
          </button>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={() => setIsComposing(false)}
            placeholder="和喵喵说点什么吧... (Shift+Enter 换行)"
            rows={1}
          />
          {isLoading ? (
            <button onClick={handleStop} className="send-btn stop-btn" title="终止回答">
              <FiSquare />
            </button>
          ) : (
            <button onClick={handleSend} className="send-btn" title="发送">
              <FiSend />
            </button>
          )}
        </div>
        <div className="footer-text">AI 生成的内容可能包含错误，请仔细甄别。</div>
      </div>
    </div>
  );
};

const RagTraceContent = ({ trace }) => {
  const renderChunks = (chunks, title) => {
    if (!chunks || !chunks.length) return null;
    return (
      <div className="sources">
        <div className="sources-title">{title}</div>
        <ul className="sources-list">
          {chunks.map((chunk, idx) => (
            <li key={idx} className="source-item">
              <div className="source-title-line">
                <span className="source-file">{chunk.filename}</span>
                {chunk.page_number && (
                  <span className="source-page">（第 {chunk.page_number} 页）</span>
                )}
              </div>
              <div className="source-meta-line">
                <span className="source-page">RRF名次：#{chunk.rrf_rank || idx + 1}</span>
                {chunk.rerank_score !== null && chunk.rerank_score !== undefined && (
                  <span className="source-page">
                    Rerank分数：{Number(chunk.rerank_score).toFixed(4)}
                  </span>
                )}
              </div>
              {chunk.text && <div className="source-excerpt">{chunk.text}</div>}
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <>
      {trace.tool_used !== undefined && (
        <div className="trace-line">工具：{trace.tool_used ? trace.tool_name : '未使用'}</div>
      )}
      {trace.retrieval_stage && (
        <div className="trace-line">检索阶段：{trace.retrieval_stage}</div>
      )}
      {trace.grade_score && (
        <div className="trace-line">相关性评分：{trace.grade_score}</div>
      )}
      {trace.grade_route && (
        <div className="trace-line">评分决策：{trace.grade_route}</div>
      )}
      {trace.rewrite_needed !== null && trace.rewrite_needed !== undefined && (
        <div className="trace-line">是否需要重写：{trace.rewrite_needed ? '是' : '否'}</div>
      )}
      {trace.rewrite_strategy && (
        <div className="trace-line">重写策略：{trace.rewrite_strategy}</div>
      )}
      {trace.rewrite_query && (
        <div className="trace-line">重写查询：{trace.rewrite_query}</div>
      )}
      {trace.retrieval_mode && (
        <div className="trace-line">检索模式：{trace.retrieval_mode}</div>
      )}
      {trace.candidate_k && (
        <div className="trace-line">候选召回数：{trace.candidate_k}</div>
      )}
      {trace.leaf_retrieve_level && (
        <div className="trace-line">叶子召回层级：L{trace.leaf_retrieve_level}</div>
      )}
      {trace.auto_merge_enabled !== null && trace.auto_merge_enabled !== undefined && (
        <div className="trace-line">
          Auto-merging启用：{trace.auto_merge_enabled ? '是' : '否'}
        </div>
      )}
      {trace.auto_merge_applied !== null && trace.auto_merge_applied !== undefined && (
        <div className="trace-line">
          Auto-merging应用：{trace.auto_merge_applied ? '是' : '否'}
        </div>
      )}
      {trace.auto_merge_threshold && (
        <div className="trace-line">合并阈值：{trace.auto_merge_threshold}</div>
      )}
      {trace.auto_merge_replaced_chunks && (
        <div className="trace-line">合并替换片段：{trace.auto_merge_replaced_chunks}</div>
      )}
      {trace.auto_merge_steps && (
        <div className="trace-line">合并轮次：{trace.auto_merge_steps}</div>
      )}
      {trace.rerank_enabled !== null && trace.rerank_enabled !== undefined && (
        <div className="trace-line">Rerank已配置：{trace.rerank_enabled ? '是' : '否'}</div>
      )}
      {trace.rerank_applied !== null && trace.rerank_applied !== undefined && (
        <div className="trace-line">Rerank已执行：{trace.rerank_applied ? '是' : '否'}</div>
      )}
      {trace.rerank_model && (
        <div className="trace-line">Rerank模型：{trace.rerank_model}</div>
      )}
      {trace.rerank_error && (
        <div className="trace-line">Rerank状态：{trace.rerank_error}</div>
      )}
      {trace.expansion_type && (
        <div className="trace-line">扩展策略：{trace.expansion_type}</div>
      )}
      {trace.step_back_question && (
        <div className="trace-line">退步问题：{trace.step_back_question}</div>
      )}
      {trace.expanded_query && (
        <div className="trace-line">扩展查询：{trace.expanded_query}</div>
      )}
      {trace.hypothetical_doc && (
        <div className="trace-line">HyDE 文档：{trace.hypothetical_doc}</div>
      )}
      {renderChunks(trace.initial_retrieved_chunks, '初次检索结果')}
      {renderChunks(trace.expanded_retrieved_chunks, '重写后检索结果')}
      {renderChunks(
        trace.retrieved_chunks && !trace.initial_retrieved_chunks && !trace.expanded_retrieved_chunks
          ? trace.retrieved_chunks
          : null,
        '向量检索结果'
      )}
    </>
  );
};

export default ChatArea;
