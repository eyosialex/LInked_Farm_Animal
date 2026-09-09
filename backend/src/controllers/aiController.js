const db  = require('../db');
const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const { SystemMessage, HumanMessage } = require('@langchain/core/messages');

const llm = new ChatGoogleGenerativeAI({
  model: 'gemini-1.5-pro',
  maxOutputTokens: 2048,
  apiKey: process.env.GEMINI_API_KEY,
});

const SYSTEM_PROMPT = `You are an AI Farm Advisor for the Animal Farm platform.
Provide immediate, evidence-grounded farming guidance and help farmers decide when to contact a professional.
Rules:
- Low-risk → normal guidance. Medium-risk → suggest professional. High-risk → strongly direct to professional.
- Never claim to be a veterinarian or diagnose definitively.
Respond ONLY with a JSON object (no markdown):
{ "answer": "...", "riskLevel": "low|medium|high", "sources": ["..."], "recommendAdvisor": true|false }`;

const getFarmerId = async (userId) => {
  const r = await db.query('SELECT id FROM farmers WHERE user_id = ?', [userId]);
  return r.rows[0] ? r.rows[0].id : null;
};

const parseAI = (raw) => {
  let c = raw.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
  try { return JSON.parse(c); }
  catch { return { answer: c, riskLevel: 'medium', sources: [], recommendAdvisor: true }; }
};

// POST /api/ai/ask
exports.askAI = async (req, res) => {
  const { question, animal_id, conversation_id } = req.body;
  if (!question || !question.trim()) return res.status(400).json({ error: 'question required.' });

  try {
    const farmerId = await getFarmerId(req.user.id);

    // Animal context
    let ctx = '';
    if (animal_id && farmerId) {
      const ar = await db.query('SELECT species, breed, sex, weight_kg, status FROM animals WHERE id = ? AND farmer_id = ?', [animal_id, farmerId]);
      if (ar.rows[0]) {
        const a = ar.rows[0];
        ctx = `\n\nAnimal: species=${a.species}, breed=${a.breed||'unknown'}, sex=${a.sex||'unknown'}, weight=${a.weight_kg||'?'}kg, status=${a.status}.`;
      }
    }

    const aiResp = await llm.invoke([new SystemMessage(SYSTEM_PROMPT), new HumanMessage(question + ctx)]);
    const parsed = parseAI(aiResp.content);

    if (farmerId) {
      let convId = conversation_id;
      if (!convId) {
        const ci = await db.query('INSERT INTO ai_conversations (farmer_id, animal_id, title) VALUES (?,?,?)', [farmerId, animal_id||null, question.substring(0,100)]);
        convId = ci.insertId;
      }
      await db.query('INSERT INTO ai_messages (conversation_id, role, content) VALUES (?,?,?)',                                      [convId, 'user', question]);
      await db.query('INSERT INTO ai_messages (conversation_id, role, content, risk_level, sources, recommend_advisor) VALUES (?,?,?,?,?,?)', [convId, 'assistant', parsed.answer, parsed.riskLevel, JSON.stringify(parsed.sources||[]), parsed.recommendAdvisor ? 1 : 0]);
      await db.query('UPDATE ai_conversations SET updated_at = NOW() WHERE id = ?', [convId]);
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
    const r = await db.query('SELECT c.*, a.species AS animal_species, a.name AS animal_name FROM ai_conversations c LEFT JOIN animals a ON a.id = c.animal_id WHERE c.farmer_id = ? ORDER BY c.updated_at DESC', [fid]);
    res.json({ conversations: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// GET /api/ai/conversations/:id
exports.getConversationMessages = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!fid) return res.status(403).json({ error: 'Farmer profile required.' });
    const cv = await db.query('SELECT id FROM ai_conversations WHERE id = ? AND farmer_id = ?', [req.params.id, fid]);
    if (!cv.rows[0]) return res.status(404).json({ error: 'Conversation not found.' });
    const r = await db.query('SELECT * FROM ai_messages WHERE conversation_id = ? ORDER BY created_at ASC', [req.params.id]);
    res.json({ messages: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
