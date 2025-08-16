import React, { useState, useEffect } from 'react';
import './App.css';
import FileUpload from './components/FileUpload';
import PromptInput from './components/PromptInput';
import SummaryGenerator from './components/SummaryGenerator';
import SummaryEditor from './components/SummaryEditor';
import EmailSharer from './components/EmailSharer';
import ErrorBoundary from './components/ErrorBoundary';
import { validateEnvironmentConfig, logError } from './utils/errorHandling';

function App() {
  const [uploadedFile, setUploadedFile] = useState(null);
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [summaryData, setSummaryData] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [configErrors, setConfigErrors] = useState([]);
  const [configWarnings, setConfigWarnings] = useState([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    try {
      const { errors, warnings } = validateEnvironmentConfig();
      setConfigErrors(errors);
      setConfigWarnings(warnings);
      
      if (errors.length > 0) {
        logError(new Error('Config errors'), 'App init');
      }
    } catch (error) {
      logError(error, 'Config validation');
      setConfigErrors(['Config validation failed']);
    }
  }, []);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const steps = [
    { id: 1, name: 'Upload', description: 'Upload transcript file' },
    { id: 2, name: 'Prompt', description: 'Customize AI prompt' },
    { id: 3, name: 'Generate', description: 'Generate summary' },
    { id: 4, name: 'Edit', description: 'Edit summary' },
    { id: 5, name: 'Share', description: 'Share via email' }
  ];

  function handleFileUpload(fileData) {
    setUploadedFile(fileData);
    setCurrentStep(2);
    setSummaryData(null);
  }

  function handlePromptChange(prompt) {
    setCurrentPrompt(prompt);
  }

  function handleSummaryGenerated(summary) {
    setSummaryData(summary);
    setCurrentStep(4);
  }

  function handleSummaryEdited(editedSummary) {
    setSummaryData(editedSummary);
    if (editedSummary.editedSummary || editedSummary.generatedSummary) {
      setCurrentStep(5);
    }
  }

  function getStepStatus(stepId) {
    if (stepId < currentStep) return 'completed';
    if (stepId === currentStep) return 'current';
    return 'pending';
  }

  function canProceedToStep(stepId) {
    switch (stepId) {
      case 1: return true;
      case 2: return uploadedFile !== null;
      case 3: return uploadedFile !== null && currentPrompt !== '';
      case 4: return summaryData !== null;
      case 5: return summaryData !== null && (summaryData.editedSummary || summaryData.generatedSummary);
      default: return false;
    }
  }

  return (
    <ErrorBoundary>
      <div className="App">
        <header className="App-header">
          <h1>AI Meeting Notes Summarizer</h1>
          <p>Upload, summarize, and share your meeting transcripts</p>
          
          {/* Network status indicator */}
          {!isOnline && (
            <div className="alert alert-warning fade-in">
              ⚠️ You are currently offline. Some features may not work properly.
            </div>
          )}
        </header>

        {configErrors.length > 0 && (
          <div className="alert alert-error fade-in">
            <h3 style={{ marginTop: 0, color: 'inherit' }}>⚠️ Setup Issues</h3>
            <p>These need to be fixed:</p>
            <ul style={{ marginBottom: 0 }}>
              {configErrors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
            <p style={{ marginTop: 1, marginBottom: 0 }} className="text-sm">
              Check your .env file and make sure API keys are set.
            </p>
          </div>
        )}

        {configWarnings.length > 0 && (
          <div className="alert alert-warning fade-in">
            <h4 style={{ marginTop: 0, color: 'inherit' }}>⚠️ Warnings</h4>
            <ul style={{ marginBottom: 0 }}>
              {configWarnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

      <div className="progress-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--spacing-sm)' }}>
          {steps.map((step, index) => (
            <div key={step.id} className="progress-step">
              <div className={`progress-step-indicator ${getStepStatus(step.id)}`}>
                {getStepStatus(step.id) === 'completed' ? '✓' : step.id}
              </div>
              <div className="progress-step-content">
                <div className={`progress-step-name ${getStepStatus(step.id) === 'current' ? 'current' : ''}`}>
                  {step.name}
                </div>
                <div className="progress-step-description">
                  {step.description}
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className={`progress-connector ${getStepStatus(step.id + 1) !== 'pending' ? 'completed' : 'pending'}`}></div>
              )}
            </div>
          ))}
        </div>
      </div>
      
      <main className="App-main">
        <div className={`step-container ${getStepStatus(1) === 'current' ? 'current-step' : ''}`}>
          <FileUpload onFileUpload={handleFileUpload} />
        </div>

        <div className={`step-container ${getStepStatus(2) === 'current' ? 'current-step' : ''}`}>
          <PromptInput 
            onPromptChange={handlePromptChange}
            disabled={!canProceedToStep(2)}
          />
        </div>

        <div className={`step-container ${getStepStatus(3) === 'current' ? 'current-step' : ''}`}>
          <SummaryGenerator 
            transcript={uploadedFile?.content}
            prompt={currentPrompt}
            onSummaryGenerated={handleSummaryGenerated}
            disabled={!canProceedToStep(3)}
          />
        </div>

        <div className={`step-container ${getStepStatus(4) === 'current' ? 'current-step' : ''}`}>
          <SummaryEditor 
            summaryData={summaryData}
            onSummaryEdited={handleSummaryEdited}
            disabled={!canProceedToStep(4)}
          />
        </div>

        <div className={`step-container ${getStepStatus(5) === 'current' ? 'current-step' : ''}`}>
          <EmailSharer 
            summaryData={summaryData}
            disabled={!canProceedToStep(5)}
          />
        </div>
      </main>


      </div>
    </ErrorBoundary>
  );
}

export default App;
