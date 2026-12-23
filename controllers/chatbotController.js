const { Op } = require('sequelize');
const resources = require('../services/resources');
const { answer } = require('../services/chatbot');

async function chat(req, res) {
  const message = req.body?.message;
  if (typeof message !== 'string' || Object.keys(req.body).length !== 1 ||
      !message.trim() || message.trim().length > 500 || message.includes('\0')) {
    throw Object.assign(new Error('Kirim hanya field message berupa teks 1–500 karakter.'), { status: 400 });
  }
  const data = await answer(message.trim(), req.user.id_user, resources, Op);
  res.json({ status: 'success', message: 'Pesan diproses', data });
}

module.exports = { chat };
