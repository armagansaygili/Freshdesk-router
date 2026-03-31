const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '../data/agents.json');

function read() {
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}

function write(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

function nextAgent() {
  const data = read();
  const active = data.agents.filter(a => a.active);
  if (!active.length) throw new Error('Aktif temsilci yok');
  const agent = active[data.currentIndex % active.length];
  data.currentIndex = (data.currentIndex + 1) % active.length;
  write(data);
  return agent;
}

function getAll() { return read(); }
function addAgent(agent) {
  const data = read();
  data.agents.push(agent);
  write(data);
}
function updateAgent(id, updates) {
  const data = read();
  data.agents = data.agents.map(a => a.id === id ? { ...a, ...updates } : a);
  write(data);
}
function removeAgent(id) {
  const data = read();
  data.agents = data.agents.filter(a => a.id !== id);
  data.currentIndex = 0;
  write(data);
}

module.exports = { nextAgent, getAll, addAgent, updateAgent, removeAgent };