import React, { useState } from 'react';

const PromptInput = ({ onPromptChange, disabled = false }) => {
  const [customPrompt, setCustomPrompt] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [error, setError] = useState('');

  const maxCharacters = 500;
  
  const promptTemplates = [
    {
      id: 'default',
      name: 'Default Summary',
      prompt: 'Please provide a comprehensive summary of this meeting transcript, including key discussion points, decisions made, and action items.'
    },
    {
      id: 'executive',
      name: 'Executive Summary',
      prompt: 'Summarize this meeting transcript in bullet points for executives, focusing on key decisions, strategic implications, and high-level outcomes.'
    },
    {
      id: 'action-items',
      name: 'Action Items Focus',
      prompt: 'Highlight only the action items, tasks, and next steps from this meeting transcript. Include who is responsible for each item and any deadlines mentioned.'
    },
    {
      id: 'decisions',
      name: 'Decisions Made',
      prompt: 'Extract and summarize all decisions made during this meeting, including the context and reasoning behind each decision.'
    },
    {
      id: 'technical',
      name: 'Technical Discussion',
      prompt: 'Summarize the technical aspects discussed in this meeting, including any technical decisions, architecture discussions, and implementation details.'
    }
  ];

  const handleCustomPromptChange = (e) => {
    const value = e.target.value;
    setError('');
    
    if (value.length > maxCharacters) {
      setError(`Prompt exceeds ${maxCharacters} character limit`);
      return;
    }
    
    setCustomPrompt(value);
    setSelectedTemplate('');
    
    if (onPromptChange) {
      onPromptChange(value || getDefaultPrompt());
    }
  };

  const handleTemplateChange = (e) => {
    const templateId = e.target.value;
    setSelectedTemplate(templateId);
    setError('');
    
    if (templateId) {
      const template = promptTemplates.find(t => t.id === templateId);
      if (template) {
        setCustomPrompt(template.prompt);
        if (onPromptChange) {
          onPromptChange(template.prompt);
        }
      }
    } else {
      setCustomPrompt('');
      if (onPromptChange) {
        onPromptChange(getDefaultPrompt());
      }
    }
  };

  const getDefaultPrompt = () => {
    return promptTemplates.find(t => t.id === 'default')?.prompt || '';
  };

  const getCurrentPrompt = () => {
    return customPrompt || getDefaultPrompt();
  };

  return (
    <div>
      <h2>Customize AI Prompt</h2>
      
      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="template-select" className="font-medium" style={{ display: 'block', marginBottom: 'var(--spacing-sm)' }}>
          Choose a template (optional):
        </label>
        <select
          id="template-select"
          value={selectedTemplate}
          onChange={handleTemplateChange}
          disabled={disabled}
        >
          <option value="">Select a template or write custom prompt below</option>
          {promptTemplates.map(template => (
            <option key={template.id} value={template.id}>
              {template.name}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="custom-prompt" className="font-medium" style={{ display: 'block', marginBottom: 'var(--spacing-sm)' }}>
          Custom prompt:
        </label>
        <textarea
          id="custom-prompt"
          value={customPrompt}
          onChange={handleCustomPromptChange}
          disabled={disabled}
          placeholder="Enter your custom instructions for AI summarization, or select a template above..."
          style={{
            height: '120px',
            resize: 'vertical'
          }}
        />
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginTop: 'var(--spacing-sm)'
        }} className="text-sm text-secondary">
          <span>
            {customPrompt.length}/{maxCharacters} characters
          </span>
          {!customPrompt && (
            <span style={{ fontStyle: 'italic' }}>
              Default prompt will be used if empty
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-error fade-in">
          {error}
        </div>
      )}

      <div style={{ 
        backgroundColor: 'var(--color-bg-secondary)', 
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--spacing-lg)'
      }}>
        <h4 className="font-medium" style={{ margin: '0 0 var(--spacing-sm) 0' }}>Current prompt:</h4>
        <p style={{ 
          margin: 0, 
          fontStyle: 'italic',
          fontSize: '0.95rem',
          lineHeight: '1.4'
        }} className="text-secondary">
          "{getCurrentPrompt()}"
        </p>
      </div>
    </div>
  );
};

export default PromptInput;