import React, { useState, useEffect } from 'react';

const SummaryEditor = ({ summaryData, onSummaryEdited, disabled = false }) => {
  const [editedSummary, setEditedSummary] = useState('');
  const [originalSummary, setOriginalSummary] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);

  // Update local state when new summary data is received
  useEffect(() => {
    if (summaryData && summaryData.generatedSummary) {
      setEditedSummary(summaryData.generatedSummary);
      setOriginalSummary(summaryData.generatedSummary);
      setHasChanges(false);
      setLastSaved(null);
    }
  }, [summaryData]);

  const handleSummaryChange = (e) => {
    const newValue = e.target.value;
    setEditedSummary(newValue);
    setHasChanges(newValue !== originalSummary);
    
    // Auto-save changes (debounced)
    if (onSummaryEdited) {
      clearTimeout(window.summaryEditTimeout);
      window.summaryEditTimeout = setTimeout(() => {
        onSummaryEdited({
          ...summaryData,
          editedSummary: newValue,
          hasChanges: newValue !== originalSummary,
          lastEdited: new Date()
        });
        setLastSaved(new Date());
      }, 1000); // Save after 1 second of no typing
    }
  };

  const handleRevertToOriginal = () => {
    if (window.confirm('Are you sure you want to revert all changes? This cannot be undone.')) {
      setEditedSummary(originalSummary);
      setHasChanges(false);
      setLastSaved(null);
      
      if (onSummaryEdited) {
        onSummaryEdited({
          ...summaryData,
          editedSummary: originalSummary,
          hasChanges: false,
          lastEdited: new Date()
        });
      }
    }
  };

  const handleManualSave = () => {
    if (onSummaryEdited) {
      onSummaryEdited({
        ...summaryData,
        editedSummary: editedSummary,
        hasChanges: hasChanges,
        lastEdited: new Date()
      });
      setLastSaved(new Date());
    }
  };

  const getCurrentSummary = () => {
    return editedSummary || '';
  };

  const getCharacterCount = () => {
    return getCurrentSummary().length;
  };

  const getWordCount = () => {
    const text = getCurrentSummary().trim();
    return text === '' ? 0 : text.split(/\s+/).length;
  };

  if (!summaryData || !summaryData.generatedSummary) {
    return (
      <div>
        <h2>Edit Summary</h2>
        <div style={{ 
          backgroundColor: 'var(--color-bg-secondary)', 
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--spacing-2xl)',
          textAlign: 'center'
        }}>
          <p style={{ margin: 0, fontSize: '1.125rem' }} className="text-secondary">
            No summary available for editing yet.
          </p>
          <p style={{ margin: 'var(--spacing-sm) 0 0 0' }} className="text-sm text-muted">
            Generate a summary first to enable editing.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2>Edit Summary</h2>
      
      <div style={{ marginBottom: '1rem' }}>
        <p className="text-secondary" style={{ marginBottom: 'var(--spacing-sm)' }}>
          Review and edit your AI-generated summary. Changes are automatically saved.
        </p>
        
        {/* Status indicators */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--spacing-sm)',
          marginBottom: 'var(--spacing-lg)'
        }} className="text-sm text-muted">
          <div style={{ display: 'flex', gap: 'var(--spacing-lg)', flexWrap: 'wrap' }}>
            <span>Words: {getWordCount()}</span>
            <span>Characters: {getCharacterCount()}</span>
            {hasChanges && (
              <span style={{ color: 'var(--color-warning)' }}>● Unsaved changes</span>
            )}
            {lastSaved && (
              <span style={{ color: 'var(--color-success)' }}>
                ✓ Saved at {lastSaved.toLocaleTimeString()}
              </span>
            )}
          </div>
          
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
            <button
              onClick={handleManualSave}
              disabled={!hasChanges || disabled}
              className={hasChanges ? 'btn-success text-xs' : 'text-xs'}
              style={{ padding: 'var(--spacing-xs) var(--spacing-sm)' }}
            >
              Save Now
            </button>
            
            <button
              onClick={handleRevertToOriginal}
              disabled={!hasChanges || disabled}
              className={hasChanges ? 'btn-error text-xs' : 'text-xs'}
              style={{ padding: 'var(--spacing-xs) var(--spacing-sm)' }}
            >
              Revert
            </button>
          </div>
        </div>
      </div>

      {/* Summary editor */}
      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="summary-editor" className="font-medium" style={{ 
          display: 'block', 
          marginBottom: 'var(--spacing-sm)'
        }}>
          Summary Content:
        </label>
        <textarea
          id="summary-editor"
          value={editedSummary}
          onChange={handleSummaryChange}
          disabled={disabled}
          placeholder="Your summary will appear here after generation..."
          style={{
            minHeight: '300px',
            lineHeight: '1.6',
            resize: 'vertical'
          }}
        />
      </div>

      {/* Original summary reference */}
      {hasChanges && (
        <div style={{ marginTop: 'var(--spacing-lg)' }}>
          <details style={{ 
            backgroundColor: 'var(--color-bg-secondary)', 
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--spacing-sm)'
          }}>
            <summary className="font-medium" style={{ 
              cursor: 'pointer',
              padding: 'var(--spacing-sm)'
            }}>
              View Original AI-Generated Summary
            </summary>
            <div style={{ 
              marginTop: 'var(--spacing-sm)',
              padding: 'var(--spacing-lg)',
              backgroundColor: 'var(--color-bg-primary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.95rem',
              lineHeight: '1.6',
              whiteSpace: 'pre-wrap'
            }} className="text-secondary">
              {originalSummary}
            </div>
          </details>
        </div>
      )}

      {/* Summary metadata */}
      {summaryData.createdAt && (
        <div style={{ 
          marginTop: 'var(--spacing-lg)',
          borderTop: '1px solid var(--color-border)',
          paddingTop: 'var(--spacing-sm)'
        }} className="text-xs text-muted">
          <div>Original summary generated: {summaryData.createdAt.toLocaleString()}</div>
          {summaryData.model && <div>Model used: {summaryData.model}</div>}
          {summaryData.usage && (
            <div>Tokens used: {summaryData.usage.total_tokens}</div>
          )}
        </div>
      )}
    </div>
  );
};

export default SummaryEditor;