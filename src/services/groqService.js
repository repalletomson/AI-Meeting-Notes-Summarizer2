import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true
});

const TIMEOUT = 30000;
const MAX_TRIES = 3;
const WAIT_TIME = 1000;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function checkApiKey() {
  const key = import.meta.env.VITE_GROQ_API_KEY;
  if (!key) throw new Error('Groq API key missing');
  return key;
}

export async function generateSummary(transcript, prompt) {
  try {
    if (!transcript?.trim()) throw new Error('Need transcript content');
    if (!prompt?.trim()) throw new Error('Need prompt');

    checkApiKey();

    const messages = [
      {
        role: 'system',
        content: 'You are a meeting summary assistant. Create clear, structured summaries based on user instructions.'
      },
      {
        role: 'user',
        content: `${prompt}\n\nTranscript:\n${transcript}`
      }
    ];

    let lastErr;
    for (let i = 1; i <= MAX_TRIES; i++) {
      try {
        const response = await Promise.race([
          groq.chat.completions.create({
            messages,
            model: 'llama3-8b-8192',
            temperature: 0.3,
            max_tokens: 2048,
            top_p: 1,
            stream: false
          }),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), TIMEOUT)
          )
        ]);

        if (!response?.choices?.length) {
          throw new Error('Bad response from API');
        }

        const summary = response.choices[0]?.message?.content;
        if (!summary?.trim()) {
          throw new Error('Empty summary returned');
        }

        return {
          success: true,
          summary: summary.trim(),
          model: response.model,
          usage: response.usage,
          timestamp: new Date().toISOString()
        };

      } catch (err) {
        lastErr = err;
        
        if (err.message.includes('API key') || 
            err.message.includes('auth') ||
            err.message.includes('Bad response')) {
          break;
        }
        
        if (i < MAX_TRIES) {
          await sleep(WAIT_TIME * Math.pow(2, i - 1));
        }
      }
    }

    throw lastErr;

  } catch (error) {
    return {
      success: false,
      error: error.message || 'Summary generation failed',
      timestamp: new Date().toISOString()
    };
  }
}

export async function testConnection() {
  try {
    checkApiKey();
    
    const response = await groq.chat.completions.create({
      messages: [{ role: 'user', content: 'Say "Connection works"' }],
      model: 'llama3-8b-8192',
      max_tokens: 10
    });

    return {
      success: true,
      message: 'Groq API working',
      response: response.choices[0]?.message?.content
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Connection failed'
    };
  }
}