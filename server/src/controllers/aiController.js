const callLLM = async (prompt) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;

  if (geminiKey) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );
    if (!response.ok) {
      throw new Error('Gemini API request failed');
    }
    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  }

  if (openAiKey) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300
      })
    });
    if (!response.ok) {
      throw new Error('OpenAI API request failed');
    }
    const data = await response.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  }

  return null;
};

export const generateDescription = async (req, res, next) => {
  try {
    const { title, context = '' } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required' });
    }

    if (!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
      return res.status(200).json({
        success: true,
        configured: false,
        suggestion: null,
        message: 'AI assistant not configured'
      });
    }

    const prompt = `Write a concise, actionable project task description (3-5 bullet points or 2 short sentences) for the task titled: "${title.trim()}". ${
      context ? `Additional context: ${context}` : ''
    }`;

    const suggestion = await callLLM(prompt);

    return res.status(200).json({
      success: true,
      configured: true,
      suggestion
    });
  } catch (error) {
    return res.status(200).json({
      success: true,
      configured: false,
      suggestion: null,
      message: 'AI assistant unavailable right now'
    });
  }
};

export const generateSubtasks = async (req, res, next) => {
  try {
    const { title, description = '' } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required' });
    }

    if (!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
      return res.status(200).json({
        success: true,
        configured: false,
        subtasks: [],
        message: 'AI assistant not configured'
      });
    }

    const prompt = `Break down the task "${title.trim()}" (${description}) into 4 short checklist items. Return only 4 lines, one item per line, without numbering or markdown bullets.`;
    const raw = await callLLM(prompt);
    const subtasks = raw
      ? raw
          .split('\n')
          .map((s) => s.replace(/^[-*\d.)\s]+/, '').trim())
          .filter(Boolean)
          .slice(0, 5)
      : [];

    return res.status(200).json({
      success: true,
      configured: true,
      subtasks
    });
  } catch (error) {
    return res.status(200).json({
      success: true,
      configured: false,
      subtasks: [],
      message: 'AI assistant unavailable right now'
    });
  }
};

export const summarizeDiscussion = async (req, res, next) => {
  try {
    const { comments = [] } = req.body;
    if (!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
      return res.status(200).json({
        success: true,
        configured: false,
        summary: null,
        message: 'AI assistant not configured'
      });
    }

    const text = comments.map((c) => `${c.author?.name || 'User'}: ${c.content}`).join('\n');
    const summary = await callLLM(`Summarize this task discussion in 2 concise sentences:\n${text}`);

    return res.status(200).json({
      success: true,
      configured: true,
      summary
    });
  } catch (error) {
    return res.status(200).json({
      success: true,
      configured: false,
      summary: null,
      message: 'AI assistant unavailable right now'
    });
  }
};
