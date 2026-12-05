const { prisma } = require('../db');
const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const { SystemMessage, HumanMessage } = require('@langchain/core/messages');

const getLlm = () => {
  if (!process.env.GEMINI_API_KEY) return null;
  return new ChatGoogleGenerativeAI({
    model: process.env.GEMINI_MODEL || 'gemini-1.5-pro',
    maxOutputTokens: 2048,
    apiKey: process.env.GEMINI_API_KEY,
  });
};

const SYSTEM_PROMPT = `You are an AI Farm Advisor for the Animal Farm platform.
Provide immediate, evidence-grounded farming guidance and help farmers decide when to contact a professional.
Rules:
- Low-risk → normal guidance. Medium-risk → suggest professional. High-risk → strongly direct to professional.
- Never claim to be a veterinarian or diagnose definitively.
Respond ONLY with a JSON object (no markdown):
{ "answer": "...", "riskLevel": "low|medium|high", "sources": ["..."], "recommendAdvisor": true|false }`;

const getFarmerId = async (userId) => {
  const f = await prisma.farmer.findUnique({ where: { user_id: userId }, select: { id: true } });
  return f ? f.id : null;
};

const parseAI = (raw) => {
  const c = String(raw || '').trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
  try { return JSON.parse(c); }
  catch { return { answer: c, riskLevel: 'medium', sources: [], recommendAdvisor: true }; }
};

// POST /api/ai/ask
exports.askAI = async (req, res) => {
  const { question, animal_id, conversation_id } = req.body;
  if (!question || !question.trim()) return res.status(400).json({ error: 'question required.' });

  try {
    const farmerId = await getFarmerId(req.user.id);

    let ctx = '';
    if (animal_id && farmerId) {
      const a = await prisma.animal.findFirst({
        where: { id: Number(animal_id), farmer_id: farmerId },
        select: { species: true, breed: true, sex: true, weight_kg: true, status: true },
      });
      if (a) {
        ctx = `\n\nAnimal: species=${a.species}, breed=${a.breed || 'unknown'}, sex=${a.sex || 'unknown'}, weight=${a.weight_kg || '?'}kg, status=${a.status}.`;
      }
    }

    const llm = getLlm();
    let parsed;
    if (!llm) {
      parsed = {
        answer:
          'GEMINI_API_KEY is not configured on the backend yet. In the meantime, monitor vital signs (appetite, temperature, hydration, breathing), isolate any animal showing acute symptoms, and consult a verified veterinary advisor for an assessment.',
        riskLevel: 'medium',
        sources: ['Animal Farm Local Triage Guide'],
        recommendAdvisor: true,
      };
    } else {
      const aiResp = await llm.invoke([new SystemMessage(SYSTEM_PROMPT), new HumanMessage(question + ctx)]);
      parsed = parseAI(aiResp.content);
    }

    if (farmerId) {
      let convId = conversation_id ? Number(conversation_id) : null;
      if (!convId) {
        const conv = await prisma.aiConversation.create({
          data: {
            farmer_id: farmerId,
            animal_id: animal_id ? Number(animal_id) : null,
            title: question.substring(0, 100),
          },
        });
        convId = conv.id;
      }
      await prisma.aiMessage.createMany({
        data: [
          { conversation_id: convId, role: 'user', content: question },
          {
            conversation_id: convId,
            role: 'assistant',
            content: parsed.answer,
            risk_level: parsed.riskLevel || null,
            sources: parsed.sources || [],
            recommend_advisor: Boolean(parsed.recommendAdvisor),
          },
        ],
      });
      await prisma.aiConversation.update({
        where: { id: convId },
        data: { updated_at: new Date() },
      });
      return res.json({ ...parsed, conversation_id: convId });
    }
    res.json(parsed);
  } catch (e) { console.error('AI error:', e); res.status(500).json({ error: 'Failed to process AI request.' }); }
};

// GET /api/ai/conversations
exports.getConversations = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!fid) return res.status(403).json({ error: 'Farmer profile required.' });
    const rows = await prisma.aiConversation.findMany({
      where: { farmer_id: fid },
      include: { animal: { select: { species: true, name: true } } },
      orderBy: { updated_at: 'desc' },
    });
    const conversations = rows.map(({ animal, ...rest }) => ({
      ...rest,
      animal_species: animal?.species ?? null,
      animal_name: animal?.name ?? null,
    }));
    res.json({ conversations });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// GET /api/ai/conversations/:id
exports.getConversationMessages = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!fid) return res.status(403).json({ error: 'Farmer profile required.' });
    const cv = await prisma.aiConversation.findFirst({
      where: { id: Number(req.params.id), farmer_id: fid },
      select: { id: true },
    });
    if (!cv) return res.status(404).json({ error: 'Conversation not found.' });
    const messages = await prisma.aiMessage.findMany({
      where: { conversation_id: cv.id },
      orderBy: { created_at: 'asc' },
    });
    res.json({ messages });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
