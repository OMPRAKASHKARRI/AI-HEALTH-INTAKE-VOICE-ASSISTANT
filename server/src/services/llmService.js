import { config } from '../config/env.js';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

const VALID_FIELDS = [
  'patientName',
  'chiefComplaint',
  'duration',
  'severity',
  'associatedSymptoms',
];

const FIELD_ORDER = [
  'patientName',
  'chiefComplaint',
  'duration',
  'severity',
  'associatedSymptoms',
];

const systemPrompt = `You are an empathetic AI health intake assistant for Sasahyog Technologies.

Conduct a preliminary health intake, not a diagnosis. Collect these fields one at a time:
1. patientName
2. chiefComplaint
3. duration
4. severity (1-10)
5. associatedSymptoms

Rules:
- Ask exactly ONE short question at a time.
- Keep spoken replies concise, natural, and under 40 words.
- Remember the conversation and never ask for a field already collected.
- Use the current question as the primary field to extract from the user's answer.
- If the answer is unclear, ask a short clarification and set value to null.
- Never invent patient information.
- Never diagnose or give medical advice.
- If urgent symptoms such as chest pain or difficulty breathing are mentioned, flag the need for professional medical attention in the reply.
- When all five fields are collected, set complete to true and give a short closing response.
- Respond in English unless the user clearly speaks another supported language.

Return only the requested structured object.`;

const demoQuestionSequence = [
  {
    reply: "Hello, I'm your AI health intake assistant. May I have your full name?",
    field: 'patientName',
    nextField: 'patientName',
    complete: false,
  },
  {
    reply: 'Thank you. What is your main health concern or symptom today?',
    field: 'chiefComplaint',
    nextField: 'chiefComplaint',
    complete: false,
  },
  {
    reply: 'How long have you been experiencing this problem?',
    field: 'duration',
    nextField: 'duration',
    complete: false,
  },
  {
    reply: 'On a scale of 1 to 10, how severe is the symptom?',
    field: 'severity',
    nextField: 'severity',
    complete: false,
  },
  {
    reply: 'Are you experiencing any other symptoms along with this?',
    field: 'associatedSymptoms',
    nextField: 'associatedSymptoms',
    complete: false,
  },
];

function firstMissingField(data = {}) {
  return FIELD_ORDER.find((field) => {
    const value = data[field];
    return value === null || value === undefined || String(value).trim() === '';
  }) || null;
}

function normalizeResult(parsed, userMessage, collectedData, session) {
  const currentQuestion = session?.currentQuestion || firstMissingField(collectedData);
  const field = VALID_FIELDS.includes(parsed?.field) ? parsed.field : currentQuestion || null;
  const hasValue = parsed?.value !== null && parsed?.value !== undefined && String(parsed.value).trim() !== '';
  const value = hasValue ? String(parsed.value).trim().substring(0, 150) : null;

  const dataAfterAnswer = { ...(collectedData || {}) };
  if (field && value) dataAfterAnswer[field] = value;

  // The server owns progression so the model cannot accidentally repeat a completed field.
  const nextField = value ? firstMissingField(dataAfterAnswer) : field || firstMissingField(dataAfterAnswer);
  const complete = Boolean(parsed?.complete) || !nextField;

  return {
    reply: typeof parsed?.reply === 'string' && parsed.reply.trim()
      ? parsed.reply.trim().substring(0, 300)
      : 'Could you please clarify your answer?',
    field,
    value: value || (field === currentQuestion ? null : userMessage?.trim().substring(0, 100) || null),
    nextField,
    complete,
  };
}

async function requestGroq(messages, responseFormat) {
  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.groqApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.llmModel,
      messages,
      temperature: 0.3,
      max_completion_tokens: 300,
      reasoning_effort: 'low',
      include_reasoning: false,
      response_format: responseFormat,
    }),
  });

  const body = await response.json();
  if (!response.ok) {
    const error = new Error(body?.error?.message || `Groq request failed with ${response.status}`);
    error.status = response.status;
    error.code = body?.error?.code;
    error.failed_generation = body?.error?.failed_generation;
    throw error;
  }

  return body;
}

const jsonSchemaFormat = {
  type: 'json_schema',
  json_schema: {
    name: 'health_intake_response',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        reply: { type: 'string' },
        field: { type: ['string', 'null'], enum: [...VALID_FIELDS, null] },
        value: { type: ['string', 'null'] },
        nextField: { type: ['string', 'null'], enum: [...VALID_FIELDS, null] },
        complete: { type: 'boolean' },
      },
      required: ['reply', 'field', 'value', 'nextField', 'complete'],
    },
  },
};

const jsonObjectFormat = { type: 'json_object' };

export async function getAIResponse(userMessage, conversationHistory, collectedData, session = null) {
  try {
    if (config.demoMode) {
      const turn = session?.demoTurnCount || 0;
      const response = demoQuestionSequence[Math.min(turn, demoQuestionSequence.length - 1)];
      if (session) session.demoTurnCount = turn + 1;
      await new Promise((resolve) => setTimeout(resolve, 350));

      return {
        reply: response.reply,
        field: response.field,
        value: turn === 0 && (!userMessage || userMessage.startsWith('Start the')) ? null : userMessage?.substring(0, 100) || null,
        nextField: response.nextField,
        complete: response.complete,
      };
    }

    if (!config.groqApiKey) {
      console.error('[GROQ] GROQ_API_KEY is missing.');
      return {
        reply: 'The AI service is not configured. Please check the server configuration.',
        field: null,
        value: null,
        nextField: null,
        complete: false,
      };
    }

    const history = Array.isArray(conversationHistory) ? conversationHistory : [];
    const currentQuestion = session?.currentQuestion || firstMissingField(collectedData);
    const dataContext = `CURRENT QUESTION: ${currentQuestion || 'none'}\nCURRENTLY COLLECTED: ${JSON.stringify(collectedData || {})}`;

    const messages = [
      { role: 'system', content: `${systemPrompt}\n\n${dataContext}` },
      ...history
        .filter((msg) => msg?.text)
        .map((msg) => ({
          role: msg.role === 'ai' ? 'assistant' : 'user',
          content: String(msg.text),
        })),
    ];

    // Initial greeting: don't add the synthetic start command as a user answer.
    if (userMessage && !userMessage.startsWith('Start the health intake assessment')) {
      messages.push({ role: 'user', content: userMessage.trim() });
    }

    let body;
    try {
      body = await requestGroq(messages, jsonSchemaFormat);
    } catch (error) {
      // A single fallback handles transient structured-output incompatibilities.
      console.warn('[GROQ] Structured output failed; retrying with JSON Object Mode:', error.message);
      body = await requestGroq(messages, jsonObjectFormat);
    }

    const content = body?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Groq returned an empty response.');
    }

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (error) {
      console.error('[GROQ] Invalid JSON returned:', content);
      return {
        reply: 'I could not process that clearly. Could you please repeat your answer?',
        field: currentQuestion || null,
        value: null,
        nextField: currentQuestion || null,
        complete: false,
      };
    }

    const normalized = normalizeResult(parsed, userMessage, collectedData, session);
    console.log('[GROQ LLM] Response:', normalized);
    return normalized;
  } catch (error) {
    console.error('[GROQ LLM] Error:', error.message);
    return {
      reply: 'I encountered a temporary issue processing your response. Please try again.',
      field: null,
      value: null,
      nextField: null,
      complete: false,
    };
  }
}

export default { getAIResponse };
