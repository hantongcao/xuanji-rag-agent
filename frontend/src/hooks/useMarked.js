import { useCallback, useEffect } from 'react';
import { marked } from 'marked';
import hljs from 'highlight.js';

export const useMarked = () => {
  useEffect(() => {
    marked.setOptions({
      highlight: function(code, lang) {
        const language = hljs.getLanguage(lang) ? lang : 'plaintext';
        return hljs.highlight(code, { language }).value;
      },
      langPrefix: 'hljs language-',
      breaks: true,
      gfm: true
    });
  }, []);

  const parseMarkdown = useCallback((text) => {
    return marked.parse(text);
  }, []);

  const escapeHtml = useCallback((text) => {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }, []);

  return { parseMarkdown, escapeHtml };
};
