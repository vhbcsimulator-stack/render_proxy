const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json({ limit: '20mb' }));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-pro';
const APP_PROXY_SECRET = process.env.APP_PROXY_SECRET;

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/gemini', async (req, res) => {
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set' });
  }

  if (APP_PROXY_SECRET && req.get('x-app-secret') !== APP_PROXY_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { prompt, images, model } = req.body || {};
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'prompt is required' });
  }
  if (!Array.isArray(images) || images.length === 0) {
    return res.status(400).json({ error: 'images must be a non-empty array' });
  }

  const parts = [
    { text: prompt },
    ...images.map((data) => ({
      inlineData: {
        mimeType: 'image/jpeg',
        data,
      },
    })),
  ];

  const body = {
    contents: [
      {
        role: 'user',
        parts,
      },
    ],
    generationConfig: {
      temperature: 0.4,
      topK: 32,
      topP: 1,
      maxOutputTokens: 8192,
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
    ],
  };

  const modelName = typeof model === 'string' && model.trim() ? model.trim() : GEMINI_MODEL;
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent` +
    `?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error || data });
    }

    const partsOut = data?.candidates?.[0]?.content?.parts;
    const text =
      Array.isArray(partsOut) ? partsOut.map((part) => part.text).filter(Boolean).join('\n') : '';
    if (!text) {
      return res.status(502).json({ error: 'No text in Gemini response', raw: data });
    }

    return res.json({ text });
  } catch (error) {
    return res.status(502).json({ error: error?.message || 'Proxy request failed' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Gemini proxy listening on port ${port}`);
});
