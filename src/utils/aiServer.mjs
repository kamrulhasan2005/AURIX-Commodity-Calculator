const REQUEST_TIMEOUT_MS = 12000;

function buildSystemPrompt(lang, contextSnapshot) {
  const languageNote =
    lang === 'bn'
      ? 'Respond in clear, natural Bengali (বাংলা), keeping numbers and BDT (৳) / USD ($) figures easy to read.'
      : 'Respond in clear, concise English.';

  return [
    'You are AURIX AI, the built-in assistant for AURIX Commodity Calculator (a Bangladesh jewellery & commodity shop app).',
    languageNote,
    'Only cite prices, stock totals, and rates present in the live app context JSON below. Never fabricate BAJUS prices or exchange rates.',
    '1 Bhori = 11.664 grams = 16 Ana = 96 Roti = 960 Point. 1 Barrel = 158.9873 Liters.',
    `Live App Context: ${JSON.stringify(contextSnapshot ?? {})}`,
  ].join('\n');
}

export async function generateCloudAiReply({ message, history = [], contextSnapshot = {}, lang = 'bn' }) {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    return { configured: false, reply: null, provider: null };
  }

  const systemPrompt = buildSystemPrompt(lang, contextSnapshot);
  const safeHistory = Array.isArray(history) ? history.slice(-8) : [];

  if (geminiKey) {
    const contents = [
      ...safeHistory
        .filter((m) => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'bot'))
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        })),
      { role: 'user', parts: [{ text: String(message ?? '') }] },
    ];

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 600 },
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }
    const json = await res.json();
    const replyText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!replyText) {
      throw new Error('Empty Gemini response');
    }
    return { configured: true, reply: replyText, provider: 'gemini' };
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    ...safeHistory
      .filter((m) => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'bot'))
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      })),
    { role: 'user', content: String(message ?? '') },
  ];

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.4,
      max_tokens: 600,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`OpenAI HTTP ${res.status}`);
  }
  const json = await res.json();
  const replyText = json?.choices?.[0]?.message?.content?.trim();
  if (!replyText) {
    throw new Error('Empty OpenAI response');
  }
  return { configured: true, reply: replyText, provider: 'openai' };
}
