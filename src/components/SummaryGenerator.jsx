import React, { useState } from "react";
import { generateSummary, testConnection } from "../services/groqService";

const SummaryGenerator = ({
  transcript,
  prompt,
  onSummaryGenerated,
  disabled = false,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [lastGenerated, setLastGenerated] = useState(null);

  const handleGenerateSummary = async () => {
    // Validate inputs
    if (!transcript || transcript.trim() === "") {
      setError("Please upload a transcript first");
      return;
    }

    if (!prompt || prompt.trim() === "") {
      setError("Please provide a prompt for summarization");
      return;
    }

    setIsGenerating(true);
    setError("");

    try {
      const result = await generateSummary(transcript, prompt);

      if (result.success) {
        setLastGenerated({
          summary: result.summary,
          timestamp: result.timestamp,
          model: result.model,
          usage: result.usage,
        });

        // Pass the generated summary to parent component
        if (onSummaryGenerated) {
          onSummaryGenerated({
            originalTranscript: transcript,
            prompt: prompt,
            generatedSummary: result.summary,
            createdAt: new Date(result.timestamp),
            model: result.model,
            usage: result.usage,
          });
        }
      } else {
        setError(result.error || "Failed to generate summary");
      }
    } catch (err) {
      console.error("Summary generation error:", err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRetry = () => {
    setError("");
    handleGenerateSummary();
  };

  const handleTestConnection = async () => {
    setIsGenerating(true);
    setError("");

    try {
      const result = await testConnection();
      if (result.success) {
        alert("Connection successful! Groq API is working correctly.");
      } else {
        setError(`Connection test failed: ${result.error}`);
      }
    } catch (err) {
      setError("Connection test failed. Please check your API key.");
    } finally {
      setIsGenerating(false);
    }
  };

  const canGenerate = transcript && prompt && !isGenerating && !disabled;

  return (
    <div>
      <h2>Generate Summary</h2>

      <div style={{ marginBottom: "1rem" }}>
        <p
          className="text-secondary"
          style={{ marginBottom: "var(--spacing-lg)" }}
        >
          Ready to generate an AI summary of your meeting transcript using your
          custom prompt.
        </p>

        {/* Status indicators */}
        <div style={{ marginBottom: "var(--spacing-lg)" }}>
          <div
            style={{
              display: "flex",
              gap: "var(--spacing-lg)",
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                color: transcript
                  ? "var(--color-success)"
                  : "var(--color-text-muted)",
              }}
              className="text-sm font-medium"
            >
              ✓ Transcript: {transcript ? "Loaded" : "Not loaded"}
            </span>
            <span
              style={{
                color: prompt
                  ? "var(--color-success)"
                  : "var(--color-text-muted)",
              }}
              className="text-sm font-medium"
            >
              ✓ Prompt: {prompt ? "Ready" : "Not set"}
            </span>
          </div>
        </div>

        {/* Generate button */}
        <button
          onClick={handleGenerateSummary}
          disabled={!canGenerate}
          className={canGenerate ? "btn-primary" : ""}
          style={{
            marginRight: "var(--spacing-sm)",
            minWidth: "150px",
          }}
        >
          {isGenerating ? (
            <>
              <span className="spinner"></span>
              Generating...
            </>
          ) : (
            "Generate Summary"
          )}
        </button>

        {/* Test connection button */}
        <button
          onClick={handleTestConnection}
          disabled={isGenerating}
          className="btn-secondary text-sm"
        >
          Test API Connection
        </button>
      </div>

      {/* Loading indicator */}
      {isGenerating && (
        <div
          className="alert alert-info fade-in"
          style={{ textAlign: "center" }}
        >
          <div style={{ marginBottom: "var(--spacing-sm)" }}>
            <span className="spinner"></span>
          </div>
          <p style={{ margin: 0 }}>
            Generating summary... This may take up to 30 seconds.
          </p>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="alert alert-error fade-in">
          <strong>Error:</strong> {error}
          <div style={{ marginTop: "var(--spacing-sm)" }}>
            <button
              onClick={handleRetry}
              className="btn-error text-xs"
              style={{ padding: "var(--spacing-xs) var(--spacing-sm)" }}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Success indicator */}
      {lastGenerated && !error && (
        <div className="alert alert-success fade-in">
          <p style={{ margin: 0 }}>
            <strong>✓ Summary generated successfully!</strong>
          </p>
          <div className="text-xs" style={{ marginTop: "var(--spacing-sm)" }}>
            Generated at: {new Date(lastGenerated.timestamp).toLocaleString()}
            {lastGenerated.model && ` | Model: ${lastGenerated.model}`}
            {lastGenerated.usage &&
              ` | Tokens: ${lastGenerated.usage.total_tokens}`}
          </div>
        </div>
      )}
    </div>
  );
};

export default SummaryGenerator;
