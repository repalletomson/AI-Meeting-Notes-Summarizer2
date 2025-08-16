import React, { useState, useRef } from 'react';

const FileUpload = ({ onFileUpload }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [fileContent, setFileContent] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const maxFileSize = parseInt(import.meta.env.VITE_MAX_FILE_SIZE) || 10485760; // 10MB
  const allowedTypes = ['.txt', '.md'];

  const validateFile = (file) => {
    if (file.size > maxFileSize) {
      return `File size exceeds ${Math.round(maxFileSize / 1024 / 1024)}MB limit`;
    }

    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    if (!allowedTypes.includes(fileExtension)) {
      return `File type not supported. Please upload ${allowedTypes.join(', ')} files`;
    }

    return null;
  };

  const readFileContent = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = (e) => reject(e);
      reader.readAsText(file);
    });
  };

  const handleFile = async (file) => {
    setError('');
    
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      const content = await readFileContent(file);
      setUploadedFile(file);
      setFileContent(content);
      
      if (onFileUpload) {
        onFileUpload({
          filename: file.name,
          content: content,
          size: file.size,
          type: file.type
        });
      }
    } catch (err) {
      setError('Error reading file. Please try again.');
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>
      <h2>Upload Meeting Transcript</h2>
      
      <div
        className={`file-upload-area ${dragActive ? 'drag-active' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleButtonClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        
        <div>
          <div className="file-upload-icon">📄</div>
          <div className="file-upload-text">
            {dragActive ? 'Drop your file here' : 'Drag and drop your transcript file here'}
          </div>
          <div className="file-upload-subtext">
            or click to select a file
          </div>
          <div className="file-upload-formats">
            Supported formats: {allowedTypes.join(', ')} (max {Math.round(maxFileSize / 1024 / 1024)}MB)
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error fade-in">
          {error}
        </div>
      )}

      {uploadedFile && (
        <div className="file-preview fade-in">
          <div className="file-preview-header">
            <h3 style={{ margin: 0 }}>✅ File Uploaded Successfully</h3>
            <div className="text-sm text-muted">
              {Math.round(uploadedFile.size / 1024)} KB
            </div>
          </div>
          
          <div style={{ marginBottom: 'var(--spacing-md)' }}>
            <div className="font-medium" style={{ marginBottom: 'var(--spacing-xs)' }}>
              📄 {uploadedFile.name}
            </div>
          </div>
          
          <div>
            <h4 style={{ marginBottom: 'var(--spacing-sm)' }}>Content Preview:</h4>
            <div className="file-preview-content">
              {fileContent.substring(0, 500) + (fileContent.length > 500 ? '...' : '')}
            </div>
            {fileContent.length > 500 && (
              <div className="text-sm text-muted" style={{ marginTop: 'var(--spacing-sm)' }}>
                Showing first 500 characters of {fileContent.length} total
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;