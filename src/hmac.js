function verifySignature(req) {
  const auth = req.headers['authorization'];
  if (!auth || !auth.startsWith('Basic ')) return false;
  const decoded = Buffer.from(auth.replace('Basic ', ''), 'base64').toString('utf8');
  const secret = decoded.split(':')[0];
  return secret === process.env.WEBHOOK_SECRET;
}

module.exports = { verifySignature };