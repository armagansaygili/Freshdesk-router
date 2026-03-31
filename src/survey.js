const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const FILE = path.join(__dirname, '../data/surveys.json');

function read() {
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}

function write(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

function createSurvey({ ticketId, ticketSubject, agentId, agentName, customerEmail, customerName }) {
  const data = read();
  const token = crypto.randomBytes(16).toString('hex');
  data.surveys.push({
    token,
    ticketId,
    ticketSubject,
    agentId,
    agentName,
    customerEmail,
    customerName,
    score: null,
    comment: null,
    createdAt: new Date().toISOString(),
    answeredAt: null,
  });
  write(data);
  return token;
}

function answerSurvey(token, score, comment) {
  const data = read();
  const survey = data.surveys.find(s => s.token === token);
  if (!survey) return null;
  if (survey.answeredAt) return 'already_answered';
  survey.score = score;
  survey.comment = comment || null;
  survey.answeredAt = new Date().toISOString();
  write(data);
  return survey;
}

function getAll() {
  return read().surveys;
}

module.exports = { createSurvey, answerSurvey, getAll };