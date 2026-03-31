const axios = require('axios');

async function assignTicket(ticketId, agentId) {
  const auth = Buffer.from(`${process.env.FRESHDESK_API_KEY}:X`).toString('base64');
  await axios.put(
    `https://${process.env.FRESHDESK_DOMAIN}/api/v2/tickets/${ticketId}`,
    { responder_id: agentId },
    { headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' } }
  );
}

module.exports = { assignTicket };