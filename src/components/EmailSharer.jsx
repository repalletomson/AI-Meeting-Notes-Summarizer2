import React, { useState } from 'react';
import { sendEmail, testEmailConfiguration, isValidEmail, formatRecipients } from '../services/emailService';

const EmailSharer = ({ summaryData, disabled = false }) => {
  const [recipients, setRecipients] = useState('');
  const [subject, setSubject] = useState('Meeting Summary');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [emailValidation, setEmailValidation] = useState([]);

  const validateRecipientsInput = (input) => {
    if (!input || input.trim() === '') {
      setEmailValidation([]);
      return;
    }

    const emailList = input
      .split(/[,;\n]/)
      .map(email => email.trim())
      .filter(email => email.length > 0);

    const validation = emailList.map(email => ({
      email,
      isValid: isValidEmail(email)
    }));

    setEmailValidation(validation);
  };

  const handleRecipientsChange = (e) => {
    const value = e.target.value;
    setRecipients(value);
    setError('');
    setSuccess(null);
    validateRecipientsInput(value);
  };

  const handleSubjectChange = (e) => {
    setSubject(e.target.value);
    setError('');
    setSuccess(null);
  };

  const handleSendEmail = async () => {
    // Validate inputs
    if (!summaryData || !summaryData.editedSummary && !summaryData.generatedSummary) {
      setError('No summary available to send. Please generate a summary first.');
      return;
    }

    if (!recipients || recipients.trim() === '') {
      setError('Please enter at least one recipient email address.');
      return;
    }

    // Check for invalid emails
    const invalidEmails = emailValidation.filter(item => !item.isValid);
    if (invalidEmails.length > 0) {
      setError(`Please fix invalid email addresses: ${invalidEmails.map(item => item.email).join(', ')}`);
      return;
    }

    setIsSending(true);
    setError('');
    setSuccess(null);

    try {
      // Use edited summary if available, otherwise use generated summary
      const summaryToSend = summaryData.editedSummary || summaryData.generatedSummary;
      
      const result = await sendEmail(summaryToSend, recipients, subject);
      
      if (result.success) {
        setSuccess({
          message: result.message,
          recipients: result.recipients,
          timestamp: result.timestamp
        });
        
        // Clear form after successful send
        setRecipients('');
        setSubject('Meeting Summary');
        setEmailValidation([]);
      } else {
        setError(result.error || 'Failed to send email');
      }
    } catch (err) {
      console.error('Email sending error:', err);
      setError('An unexpected error occurred while sending email. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleTestConfiguration = async () => {
    setIsSending(true);
    setError('');
    setSuccess(null);
    
    try {
      const result = await testEmailConfiguration();
      if (result.success) {
        setSuccess({
          message: result.message,
          recipients: ['Configuration Test'],
          timestamp: new Date().toISOString()
        });
      } else {
        const errorMsg = result.error || 'Configuration test failed';
        const detailsMsg = result.details ? `\n\n${result.details}` : '';
        setError(`${errorMsg}${detailsMsg}`);
      }
    } catch (err) {
      console.error('Configuration test error:', err);
      setError('Configuration test failed. Please check your EmailJS settings in the .env file.');
    } finally {
      setIsSending(false);
    }
  };

  const canSend = summaryData && 
                 (summaryData.editedSummary || summaryData.generatedSummary) && 
                 recipients.trim() !== '' && 
                 emailValidation.length > 0 && 
                 emailValidation.every(item => item.isValid) &&
                 !isSending && 
                 !disabled;

  const getSummaryPreview = () => {
    if (!summaryData) return 'No summary available';
    const summary = summaryData.editedSummary || summaryData.generatedSummary || '';
    return summary.length > 200 ? summary.substring(0, 200) + '...' : summary;
  };

  return (
    <div>
      <h2>Share via Email</h2>
      
      {!summaryData || (!summaryData.editedSummary && !summaryData.generatedSummary) ? (
        <div style={{ 
          backgroundColor: 'var(--color-bg-secondary)', 
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--spacing-2xl)',
          textAlign: 'center'
        }}>
          <p style={{ margin: 0, fontSize: '1.125rem' }} className="text-secondary">
            No summary available for sharing yet.
          </p>
          <p style={{ margin: 'var(--spacing-sm) 0 0 0' }} className="text-sm text-muted">
            Generate and edit a summary first to enable email sharing.
          </p>
        </div>
      ) : (
        <>
          <div style={{ marginBottom: '1rem' }}>
            <p className="text-secondary" style={{ marginBottom: 'var(--spacing-lg)' }}>
              Share your meeting summary with team members and stakeholders via email.
            </p>
          </div>

          {/* Email recipients input */}
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="recipients" className="font-medium" style={{ 
              display: 'block', 
              marginBottom: 'var(--spacing-sm)'
            }}>
              Recipients:
            </label>
            <textarea
              id="recipients"
              value={recipients}
              onChange={handleRecipientsChange}
              disabled={disabled || isSending}
              placeholder="Enter email addresses separated by commas, semicolons, or new lines&#10;example@company.com, another@company.com"
              style={{
                height: '80px',
                resize: 'vertical'
              }}
            />
            
            {/* Email validation feedback */}
            {emailValidation.length > 0 && (
              <div style={{ marginTop: 'var(--spacing-sm)' }} className="text-sm">
                {emailValidation.map((item, index) => (
                  <div key={index} style={{ 
                    color: item.isValid ? 'var(--color-success)' : 'var(--color-error)',
                    marginBottom: 'var(--spacing-xs)'
                  }}>
                    {item.isValid ? '✓' : '✗'} {item.email}
                  </div>
                ))}
                <div className="text-muted" style={{ marginTop: 'var(--spacing-sm)' }}>
                  {emailValidation.filter(item => item.isValid).length} valid email(s)
                </div>
              </div>
            )}
          </div>

          {/* Subject input */}
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="subject" className="font-medium" style={{ 
              display: 'block', 
              marginBottom: 'var(--spacing-sm)'
            }}>
              Subject:
            </label>
            <input
              id="subject"
              type="text"
              value={subject}
              onChange={handleSubjectChange}
              disabled={disabled || isSending}
              placeholder="Email subject line"
            />
          </div>

          {/* Summary preview */}
          <div style={{ marginBottom: 'var(--spacing-lg)' }}>
            <h4 className="font-medium" style={{ marginBottom: 'var(--spacing-sm)' }}>Summary Preview:</h4>
            <div style={{ 
              backgroundColor: 'var(--color-bg-secondary)', 
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--spacing-lg)',
              fontSize: '0.9rem',
              lineHeight: '1.6',
              maxHeight: '150px',
              overflowY: 'auto'
            }} className="text-secondary">
              {getSummaryPreview()}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ marginBottom: '1rem' }}>
            <button
              onClick={handleSendEmail}
              disabled={!canSend}
              className={canSend ? 'btn-success' : ''}
              style={{
                marginRight: 'var(--spacing-sm)',
                minWidth: '120px'
              }}
            >
              {isSending ? (
                <>
                  <span className="spinner"></span>
                  Sending...
                </>
              ) : (
                'Send Email'
              )}
            </button>

            <button
              onClick={handleTestConfiguration}
              disabled={isSending}
              className="btn-secondary text-sm"
            >
              Test Config
            </button>
          </div>

          {/* Loading indicator */}
          {isSending && (
            <div className="alert alert-info fade-in" style={{ textAlign: 'center' }}>
              <div style={{ marginBottom: 'var(--spacing-sm)' }}>
                <span className="spinner"></span>
              </div>
              <p style={{ margin: 0 }}>
                Sending email... Please wait.
              </p>
            </div>
          )}

          {/* Error display */}
          {error && (
            <div className="alert alert-error fade-in">
              <strong>Error:</strong> {error}
              
              {/* Show configuration help for common issues */}
              {(error.includes('template ID not found') || error.includes('service ID not found') || error.includes('Authentication failed')) && (
                <div style={{ marginTop: 'var(--spacing-md)', padding: 'var(--spacing-md)', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 'var(--radius-sm)' }}>
                  <h5 style={{ margin: '0 0 var(--spacing-sm) 0', color: 'inherit' }}>How to fix this:</h5>
                  <ol style={{ margin: 0, paddingLeft: 'var(--spacing-lg)' }} className="text-sm">
                    <li>Go to <a href="https://dashboard.emailjs.com" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>EmailJS Dashboard</a></li>
                    <li>Create or verify your email service (Gmail, Outlook, etc.)</li>
                    <li>Create a new email template with these variables:</li>
                    <ul style={{ margin: 'var(--spacing-xs) 0', paddingLeft: 'var(--spacing-lg)' }}>
                      <li><code>{'{{to_email}}'}</code> - Recipient emails</li>
                      <li><code>{'{{subject}}'}</code> - Email subject</li>
                      <li><code>{'{{summary_content}}'}</code> - Meeting summary</li>
                    </ul>
                    <li>Copy the Service ID and Template ID to your .env file</li>
                    <li>Test the configuration using the "Test Config" button</li>
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* Success display */}
          {success && (
            <div className="alert alert-success fade-in">
              <p style={{ margin: '0 0 var(--spacing-sm) 0' }}>
                <strong>✓ {success.message}</strong>
              </p>
              <div className="text-sm">
                <div>Recipients: {success.recipients.join(', ')}</div>
                <div>Sent at: {new Date(success.timestamp).toLocaleString()}</div>
              </div>
              
              {/* Email delivery troubleshooting */}
              <details style={{ marginTop: 'var(--spacing-md)' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: 'inherit' }}>
                  Not receiving emails? Click here for troubleshooting
                </summary>
                <div style={{ marginTop: 'var(--spacing-sm)', padding: 'var(--spacing-md)', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 'var(--radius-sm)' }}>
                  <h6 style={{ margin: '0 0 var(--spacing-sm) 0', color: 'inherit' }}>Common solutions:</h6>
                  <ul style={{ margin: 0, paddingLeft: 'var(--spacing-lg)' }} className="text-xs">
                    <li>Check your spam/junk folder</li>
                    <li>Verify your EmailJS template includes the <code>to_email</code> variable in the "To" field</li>
                    <li>Make sure your email service (Gmail, Outlook, etc.) is properly connected in EmailJS</li>
                    <li>Check if your email provider requires app-specific passwords</li>
                    <li>Test with a different email address to rule out recipient issues</li>
                    <li>Visit <a href="https://dashboard.emailjs.com/admin/logs" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>EmailJS Logs</a> to see delivery status</li>
                  </ul>
                </div>
              </details>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EmailSharer;