require('dotenv').config();
const express = require('express');
const { verifySignature } = require('./hmac');
const { nextAgent, getAll: getAgents, addAgent, updateAgent, removeAgent } = require('./roundRobin');
const { assignTicket } = require('./freshdeskApi');
const { createSurvey, answerSurvey, getAll: getSurveys } = require('./survey');
const { sendSurveyMail } = require('./mailer');

const app = express();

app.use('/webhook', express.raw({ type: '*/*' }));
app.use('/webhook-closed', express.raw({ type: '*/*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Ticket atama webhook
app.post('/webhook', async (req, res) => {
  if (!verifySignature(req)) return res.status(401).json({ error: 'Yetkisiz istek' });
  const payload = JSON.parse(req.body.toString());
  const ticketId = payload.freshdesk_webhook?.ticket_id;
  if (!ticketId) return res.status(400).json({ error: 'ticket_id bulunamadı' });
  const agent = nextAgent();
  await assignTicket(ticketId, agent.id);
  console.log(`Ticket #${ticketId} → ${agent.name}`);
  res.json({ success: true, ticketId, assignedTo: agent.name });
});

// Ticket kapandığında anket gönder
app.post('/webhook-closed', async (req, res) => {
  if (!verifySignature(req)) return res.status(401).json({ error: 'Yetkisiz istek' });
  const payload = JSON.parse(req.body.toString());
  const w = payload.freshdesk_webhook;
  const ticketId      = w?.ticket_id;
  const ticketSubject = w?.ticket_subject;
  const agentId       = w?.agent_id;
  const agentName     = w?.agent_name;
  const customerEmail = w?.customer_email;
  const customerName  = w?.customer_name;
  if (!ticketId || !customerEmail) return res.status(400).json({ error: 'Eksik veri' });
  const token = createSurvey({ ticketId, ticketSubject, agentId, agentName, customerEmail, customerName });
  await sendSurveyMail({ to: customerEmail, ticketId, ticketSubject, agentName, customerName, token });
  console.log(`Anket gönderildi → ${customerEmail} (Ticket #${ticketId})`);
  res.json({ success: true });
});

// Emoji tıklandığında yorum sayfasına yönlendir
app.get('/survey', (req, res) => {
  const { token, score } = req.query;
  if (!token || !score) return res.redirect('/survey.html?error=1');
  res.redirect(`/survey.html?token=${token}&score=${score}`);
});

// Yorum ile birlikte kaydet
app.post('/survey', (req, res) => {
  const { token, score, comment } = req.body;
  const result = answerSurvey(token, score, comment);
  if (!result) return res.redirect('/survey.html?error=1');
  if (result === 'already_answered') return res.redirect('/survey.html?error=2');
  res.redirect('/survey.html?success=1');
});

// Temsilci yönetim API
app.get('/agents', (req, res) => res.json(getAgents()));
app.post('/agents', (req, res) => { addAgent(req.body); res.json({ success: true }); });
app.put('/agents/:id', (req, res) => { updateAgent(Number(req.params.id), req.body); res.json({ success: true }); });
app.delete('/agents/:id', (req, res) => { removeAgent(Number(req.params.id)); res.json({ success: true }); });

// Rapor API
app.get('/surveys-data', (req, res) => res.json(getSurveys()));
app.get('/report-data', (req, res) => {
  const surveys = getSurveys();
  const answered = surveys.filter(s => s.score);

  const scoreMap = { bad: 0, ok: 0, good: 0 };
  answered.forEach(s => scoreMap[s.score]++);

  const agentMap = {};
  answered.forEach(s => {
    if (!agentMap[s.agentName]) agentMap[s.agentName] = { bad: 0, ok: 0, good: 0, total: 0 };
    agentMap[s.agentName][s.score]++;
    agentMap[s.agentName].total++;
  });

  const trend = {};
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    trend[d.toISOString().split('T')[0]] = { bad: 0, ok: 0, good: 0 };
  }
  answered.forEach(s => {
    const day = s.answeredAt.split('T')[0];
    if (trend[day]) trend[day][s.score]++;
  });

  res.json({ total: surveys.length, answered: answered.length, scores: scoreMap, agents: agentMap, trend });
});

app.listen(process.env.PORT || 3000, () => console.log(`Çalışıyor: ${process.env.PORT || 3000}`));