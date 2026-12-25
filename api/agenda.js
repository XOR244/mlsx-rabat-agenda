// GET  /api/agenda  -> current agenda (from Upstash Redis if configured, else data/agenda.json)
// POST /api/agenda  -> save agenda (header x-admin-password must equal env ADMIN_PASSWORD)
const fs = require('fs');
const path = require('path');

const KEY = 'mlsx-rabat-agenda';
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

function fallback() {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'agenda.json'), 'utf8'));
}
async function kv(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('kv ' + r.status);
  return (await r.json()).result;
}
const T = /^([01]\d|2[0-3]):[0-5]\d$/;
function clean(d) {
  if (!d || !Array.isArray(d.sessions)) throw new Error('sessions manquantes');
  const s = (v, n) => String(v ?? '').slice(0, n);
  return {
    event: d.event && typeof d.event === 'object' ? {
      title: s(d.event.title, 120), question: s(d.event.question, 200), date: s(d.event.date, 10),
      venue: s(d.event.venue, 120), start: s(d.event.start, 5), end: s(d.event.end, 5)
    } : fallback().event,
    announcement: s(d.announcement, 280),
    parts: Array.isArray(d.parts) ? d.parts.slice(0, 6).map(p => ({ id: Number(p.id) || 1, title: s(p.title, 120) })) : fallback().parts,
    sessions: d.sessions.slice(0, 60).map((x, i) => {
      if (!T.test(x.start) || !T.test(x.end)) throw new Error(`heure invalide ligne ${i + 1}`);
      return { id: s(x.id || 's' + Date.now() + i, 40), part: Number(x.part) || 1, start: x.start, end: x.end,
        type: ['act', 'brk', 'off', 'spk'].includes(x.type) ? x.type : 'act',
        title: s(x.title, 160), desc: s(x.desc, 400), speaker: s(x.speaker, 30) };
    }),
    updatedAt: new Date().toISOString()
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  try {
    if (req.method === 'GET') {
      let data = null;
      if (URL_ && TOKEN) { const raw = await kv(['GET', KEY]); if (raw) data = JSON.parse(raw); }
      data = data || fallback();
      return res.status(200).json({ ...data, storage: URL_ && TOKEN ? 'live' : 'static' });
    }
    if (req.method === 'POST') {
      const pass = process.env.ADMIN_PASSWORD;
      if (!pass) return res.status(500).json({ error: 'ADMIN_PASSWORD non configuré sur Vercel.' });
      if (req.headers['x-admin-password'] !== pass) return res.status(401).json({ error: 'Mot de passe incorrect.' });
      if (!URL_ || !TOKEN) return res.status(501).json({ error: 'Stockage non configuré : ajoute Upstash Redis (Vercel > Storage) au projet.' });
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const data = clean(body);
      await kv(['SET', KEY, JSON.stringify(data)]);
      return res.status(200).json({ ok: true, updatedAt: data.updatedAt });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (e) {
    return res.status(400).json({ error: String(e.message || e) });
  }
};
