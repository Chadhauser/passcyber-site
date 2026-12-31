// api/insight-enquiry.js: the enquiry forms on insightprofessionalpartners.com (home, /fractional-finance-director/, /health-check/).
// Moved here 31 Dec 2026 so that no public page writes to the Vigil database. It sits here only because this project's email
// settings already reach the right inbox. It stores nothing. It answers ok ONLY when the email was accepted; nothing personal is logged.
const ORIGINS = ['https://insightprofessionalpartners.com', 'https://www.insightprofessionalpartners.com'];
const RATE = new Map();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_IP = 6;

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim().slice(0, max);
const line = (v, max) => clean(v, max).replace(/\s+/g, ' ');
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;

export default async function handler(req, res) {
  const origin = req.headers.origin;
  res.setHeader('Access-Control-Allow-Origin', ORIGINS.includes(origin) ? origin : ORIGINS[0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const hits = (RATE.get(ip) || []).filter(t => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_IP) return res.status(429).json({ error: 'Too many enquiries' });
  hits.push(now);
  RATE.set(ip, hits);

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b !== 'object') return res.status(400).json({ error: 'Bad request' });
  if (line(b.company_website, 100)) return res.status(200).json({ ok: true });   // hidden field only bots fill in

  const health = b.form === 'health-check';
  const email = line(b.email, 254).toLowerCase(), name = line(b.name, 100), message = clean(b.message, 3000);
  if (!validEmail(email)) return res.status(400).json({ error: 'A valid email is needed' });
  if (!health && (!name || !message)) return res.status(400).json({ error: 'Name and message are needed' });
  const came = ['landing_page', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign'].filter(k => b[k]).map(k => `${k}: ${line(b[k], 300)}`);
  const titles = Array.isArray(b.finding_titles) ? b.finding_titles.slice(0, 30).map(t => '- ' + line(t, 160)) : [];
  const company = line(b.company || b.company_name, 120);
  const text = (health
    ? ['Someone ran the books health check and left their email.', '', `Email: ${email}`, `Company: ${company || 'not given'}`, `Industry: ${line(b.industry, 80) || 'not given'}`,
      `Score: ${line(b.score, 10)}, red ${line(b.red_count, 5)}, amber ${line(b.amber_count, 5)}`, ...titles]
    : [`${name}${company ? `, ${company}` : ''}`, `Email: ${email}`, `Phone: ${line(b.phone, 40) || 'not given'}`, `About: ${line(b.service_interest, 120) || 'not given'}`, '', message])
    .concat(['', `Page: ${line(b.page_path, 200) || 'not recorded'}`, ...came, `Sent: ${new Date().toISOString()}`, '', 'Reply to this email to reach them directly.']).join('\n');

  const { RESEND_API_KEY, NOTIFY_EMAIL, FROM_EMAIL } = process.env;
  let sent = false;
  if (RESEND_API_KEY && NOTIFY_EMAIL && FROM_EMAIL) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ from: FROM_EMAIL, to: NOTIFY_EMAIL, reply_to: email, subject: `Insight enquiry - ${health ? 'health check' : 'website'} - ${name || company || email}`, text })
      });
      sent = r.ok;
      if (!sent) console.error('Insight enquiry not sent: mail service answered', r.status);
    } catch (err) {
      console.error('Insight enquiry not sent:', err.name);
    }
  } else console.error('Insight enquiry not sent: mail settings missing');
  return sent ? res.status(200).json({ ok: true }) : res.status(502).json({ error: 'Could not send' });
}
