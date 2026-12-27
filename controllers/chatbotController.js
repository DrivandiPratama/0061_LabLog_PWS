const { Op } = require('sequelize');
const resources = require('../services/resources');
const { answer } = require('../services/chatbot');
const { askGroq } = require('../services/groq');

async function chat(req, res) {
  const { message, mode = 'lablog' } = req.body || {};
  if (typeof message !== 'string' || !['lablog', 'groq'].includes(mode) ||
      Object.keys(req.body).some(key => !['message', 'mode'].includes(key)) ||
      !message.trim() || message.trim().length > 500 || message.includes('\0')) {
    throw Object.assign(new Error('Kirim message 1–500 karakter. Mode opsional berupa lablog atau groq.'), { status: 400 });
  }
  const data = mode === 'groq'
    ? await askGroq(message.trim(), req.user.id_user)
    : await answer(message.trim(), req.user.id_user, resources, Op);
  res.json({ status: 'success', message: 'Pesan diproses', data });
}

module.exports = { chat };
