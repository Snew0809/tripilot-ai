// /api/chat.js
// This runs on the SERVER (Vercel serverless function), never in the browser.
// It holds the real Google Gemini API key (from an environment variable) and
// forwards chat requests to Google's Gemini API on the visitor's behalf.
//
// The browser (index.html) only ever talks to "/api/chat" on your own domain —
// it never sees GEMINI_API_KEY. The frontend still sends the same
// { system, messages, max_tokens } shape it always has; this file translates
// that into Gemini's request format and translates Gemini's response back
// into the { content: [...], stop_reason } shape the frontend expects, so
// nothing else in index.html needs to change.

const MODEL = 'gemini-3.5-flash';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: "GEMINI_API_KEY is not set. Add it in your hosting provider's Environment Variables settings."
    });
    return;
  }

  try {
    const { system, messages, max_tokens } = req.body || {};

    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: 'messages array is required' });
      return;
    }

    // Anthropic-style {role:'user'|'assistant', content:'...'}
    // -> Gemini-style {role:'user'|'model', parts:[{text:'...'}]}
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

    const body = {
      contents,
      generationConfig: {
        maxOutputTokens: Math.min(Math.max(Number(max_tokens) || 1000, 1), 8192)
      }
    };
    if (system) {
      body.systemInstruction = { parts: [{ text: system }] };
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
    const geminiRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(body)
    });

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      res.status(geminiRes.status).json({
        error: data?.error?.message || 'Gemini API error',
        detail: data
      });
      return;
    }

    const candidate = data.candidates?.[0];
    const text = (candidate?.content?.parts || []).map((p) => p.text || '').join('');
    const finishReason = candidate?.finishReason;

    // Normalized response shape (kept identical to what the frontend already parses)
    res.status(200).json({
      content: [{ type: 'text', text }],
      stop_reason: finishReason === 'MAX_TOKENS' ? 'max_tokens' : 'stop'
    });
  } catch (err) {
    console.error('chat proxy error:', err);
    res.status(500).json({ error: 'Server error while contacting Gemini API' });
  }
}
