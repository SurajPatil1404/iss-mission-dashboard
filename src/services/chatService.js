import axios from 'axios';
import { API, CHATBOT } from '../constants';

// ─── Build Mistral prompt ─────────────────────────────────────────────────────
function buildPrompt(history, userMessage, context) {
  const systemBlock = `<s>[INST] ${CHATBOT.SYSTEM_PROMPT}

Current Dashboard Context:
${context}
[/INST]</s>`;

  const historyStr = history
    .slice(-6) // only last 6 messages for token budget
    .map(m => m.role === 'user'
      ? `[INST] ${m.content} [/INST]`
      : m.content)
    .join('\n');

  return `${systemBlock}\n${historyStr}\n[INST] ${userMessage} [/INST]`;
}

// ─── Call HuggingFace Inference (OpenAI-compatible chat/completions) ─────────
export async function askChatbot(history, userMessage, dashboardContext) {
  const token = import.meta.env.VITE_AI_TOKEN;

  if (!token) {
    return offlineChatbot(userMessage, dashboardContext);
  }

  // Build messages array in OpenAI format
  const messages = [
    {
      role: 'system',
      content: `${CHATBOT.SYSTEM_PROMPT}\n\nCurrent Dashboard Context:\n${dashboardContext}`,
    },
    // Last 6 conversation turns for context window budget
    ...history.slice(-6).map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  try {
    const { data } = await axios.post(
      API.HF_INFERENCE,
      {
        model: 'mistralai/Mistral-7B-Instruct-v0.2',
        messages,
        max_tokens: 256,
        temperature: 0.4,
        top_p: 0.9,
        stream: false,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 25000,
      }
    );

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error('Empty response from model');
    return reply;
  } catch (err) {
    if (err.response?.status === 503 || err.response?.status === 504) {
      return '⏳ The AI model is warming up (cold start). Please try again in 20–30 seconds.';
    }
    if (err.response?.status === 401 || err.response?.status === 403) {
      return '🔑 HuggingFace token is invalid or expired. Please check your VITE_AI_TOKEN.';
    }
    if (err.response?.status === 429) {
      return '⚠️ AI rate limit reached. Please wait a moment and try again.';
    }
    console.warn('[ChatService] HF inference failed, using offline fallback:', err.message);
    return offlineChatbot(userMessage, dashboardContext);
  }
}

// ─── Rule-based offline fallback ─────────────────────────────────────────────
function offlineChatbot(userMessage, context) {
  const q = userMessage.toLowerCase();

  // Guard – off-topic
  const issKeywords = ['iss', 'station', 'space', 'orbit', 'astronaut', 'crew',
    'satellite', 'altitude', 'speed', 'velocity', 'latitude', 'longitude',
    'position', 'trajectory', 'news', 'nasa', 'cosmonaut', 'earth', 'solar'];
  const isRelevant = issKeywords.some(k => q.includes(k));
  if (!isRelevant) return 'I only know dashboard data.';

  // Extract context data for answers
  const lines = context.split('\n');
  const get = (key) => {
    const l = lines.find(x => x.toLowerCase().includes(key.toLowerCase()));
    return l ? l.split(':').slice(1).join(':').trim() : null;
  };

  if (q.includes('altitude')) {
    const v = get('altitude');
    return v ? `The ISS is currently at an altitude of ${v}.` : 'Altitude data is loading...';
  }
  if (q.includes('speed') || q.includes('velocity') || q.includes('fast')) {
    const v = get('speed') || get('velocity');
    return v ? `The ISS is traveling at approximately ${v}.` : 'Speed data is loading...';
  }
  if (q.includes('latitude') || q.includes('lat')) {
    const v = get('latitude');
    return v ? `Current latitude: ${v}` : 'Position data is loading...';
  }
  if (q.includes('longitude') || q.includes('lon')) {
    const v = get('longitude');
    return v ? `Current longitude: ${v}` : 'Position data is loading...';
  }
  if (q.includes('crew') || q.includes('astronaut') || q.includes('people')) {
    const v = get('crew count') || get('crew');
    return v ? `There are ${v} on the ISS right now.` : 'Crew data is loading...';
  }
  if (q.includes('location') || q.includes('over') || q.includes('where')) {
    const v = get('nearest place') || get('nearest');
    return v ? `The ISS is currently flying over: ${v}` : 'Location data is loading...';
  }
  if (q.includes('orbit') || q.includes('period')) {
    return 'The ISS orbits Earth roughly every 92 minutes at ~28,000 km/h, completing ~16 orbits per day.';
  }
  if (q.includes('visibility') || q.includes('daylight') || q.includes('eclipse')) {
    const v = get('visibility');
    return v ? `The ISS is currently in ${v} mode.` : 'Visibility data is loading...';
  }
  if (q.includes('news') || q.includes('latest')) {
    return 'Check the News Intelligence panel for the latest space news. Use the search and filter buttons to find specific topics.';
  }
  if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
    return 'Hello! I\'m your ISS Intelligence Assistant. Ask me about the ISS position, speed, altitude, crew, or space news!';
  }

  return `I only know dashboard data. Try asking about ISS altitude, speed, crew count, current location, or visibility.`;
}
