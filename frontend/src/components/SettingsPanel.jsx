import { useState, useRef, useEffect } from 'react';
import { 
  FiUpload, 
  FiFile, 
  FiFileText, 
  FiFilePlus, 
  FiRefreshCw, 
  FiTrash2,
  FiSettings,
  FiInbox,
  FiShield
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

// 检查用户权限的提示组件
const AdminRequired = () => (
  <div className="settings-panel">
    <div className="settings-header">
      <h2><FiSettings /> 文档管理</h2>
      <p>此功能仅对管理员开放</p>
    </div>
    <div className="empty-documents" style={{ marginTop: '40px' }}>
      <FiShield style={{ width: 64, height: 64, opacity: 0.3 }} />
      <p>您没有权限访问此功能</p>
      <p style={{ fontSize: '0.85rem', marginTop: 8 }}>请联系管理员获取访问权限</p>
    </div>
  </div>
);

const SettingsPanel = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const fileInputRef = useRef(null);

  const { authFetch, isAdmin } = useAuth();
  
  // 如果不是管理员，显示权限提示
  if (!isAdmin) {
    return <AdminRequired />;
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      console.log('Loading documents, token:', localStorage.getItem('accessToken'));
      const response = await authFetch('/documents');
      console.log('Response status:', response.status);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || '加载失败');
      }
      const data = await response.json();
      setDocuments(data.documents);
    } catch (error) {
      console.error('Load documents error:', error);
      alert('加载文档列表失败：' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setSelectedFile(files[0]);
      setUploadProgress('');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('请先选择文件');
      return;
    }

    setIsUploading(true);
    setUploadProgress('正在上传...');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await authFetch('/documents/upload', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || '上传失败');
      }

      const data = await response.json();
      setUploadProgress(data.message);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await loadDocuments();

      setTimeout(() => setUploadProgress(''), 3000);
    } catch (error) {
      setUploadProgress('上传失败：' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (filename) => {
    if (!confirm(`确定要删除文档 "${filename}" 吗？这将同时删除 Milvus 中的所有相关向量。`)) {
      return;
    }

    try {
      const response = await authFetch(`/documents/${encodeURIComponent(filename)}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || '删除失败');
      }

      const data = await response.json();
      alert(data.message);
      await loadDocuments();
    } catch (error) {
      alert('删除文档失败：' + error.message);
    }
  };

  const getFileIcon = (fileType) => {
    if (fileType === 'PDF') return <FiFileText className="icon-pdf" />;
    if (fileType === 'Word') return <FiFile className="icon-word" />;
    if (fileType === 'Excel') return <FiFilePlus className="icon-excel" />;
    return <FiFile />;
  };

  return (
    <div className="settings-panel">
      <div className="settings-header">
        <h2><FiSettings /> 文档管理</h2>
        <p>上传文档进行向量化处理，支持 PDF 和 Word、Excel 格式</p>
      </div>

      <div className="upload-section">
        <h3><FiUpload /> 上传文档</h3>
        <div className="upload-area">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept=".pdf,.doc,.docx,.xls,.xlsx"
            style={{ display: 'none' }}
          />
          <button onClick={() => fileInputRef.current?.click()} className="upload-btn">
            <FiUpload /> 选择文件
          </button>
          
          {selectedFile && (
            <div className="selected-file">
              <FiFile className="file-icon" />
              <span className="file-name">{selectedFile.name}</span>
              <button
                onClick={handleUpload}
                className="btn-primary"
                disabled={isUploading}
              >
                <FiUpload /> {isUploading ? '上传中...' : '开始上传'}
              </button>
            </div>
          )}
          
          {uploadProgress && (
            <div className="upload-progress">{uploadProgress}</div>
          )}
        </div>
      </div>

      <div className="documents-section">
        <div className="section-header">
          <h3><FiFileText /> 已上传文档</h3>
          <button onClick={loadDocuments} className="btn-secondary" disabled={loading}>
            <FiRefreshCw className={loading ? 'spin' : ''} /> 刷新列表
          </button>
        </div>

        {loading ? (
          <div className="loading-indicator">加载中...</div>
        ) : documents.length === 0 ? (
          <div className="empty-documents">
            <FiInbox className="empty-icon" />
            <p>暂无文档</p>
          </div>
        ) : (
          <div className="documents-list">
            {documents.map((doc) => (
              <div key={doc.filename} className="document-item">
                <div className="document-info">
                  <div className="document-icon">
                    {getFileIcon(doc.file_type)}
                  </div>
                  <div className="document-details">
                    <div className="document-name">{doc.filename}</div>
                    <div className="document-meta">
                      <span>{doc.file_type}</span>
                      <span>{doc.chunk_count} 个文本片段</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(doc.filename)}
                  className="btn-danger"
                  title="删除文档"
                >
                  <FiTrash2 />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPanel;
