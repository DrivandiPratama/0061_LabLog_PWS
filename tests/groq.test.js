const test = require('node:test');
const assert = require('node:assert/strict');
const { askGroq, createLimiter } = require('../services/groq');

test('Groq hanya menerima instruksi dan satu pesan, tanpa identitas pengguna', async () => {
  process.env.GROQ_API_KEY = 'kunci-simulasi';
  const result = await askGroq('Apa itu hipotesis?', 789321, async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer kunci-simulasi');
    const body = JSON.parse(options.body);
    assert.equal(body.messages.length, 2);
    assert.equal(body.messages[0].role, 'system');
    assert.deepEqual(body.messages[1], { role: 'user', content: 'Apa itu hipotesis?' });
    assert.doesNotMatch(options.body, /789321|kunci-simulasi/);
    return Response.json({ choices: [{ message: { content: ' Jawaban. ', reasoning: 'privat' } }] });
  });
  assert.deepEqual(result, { reply: 'Jawaban.', intent: 'groq' });
});

test('Kesalahan penyedia tidak membocorkan kunci atau isi respons', async () => {
  process.env.GROQ_API_KEY = 'kunci-simulasi';
  await assert.rejects(askGroq('Uji', 2, async () => { throw Error('kunci-simulasi'); }),
    err => err.status === 503 && !err.message.includes('kunci-simulasi'));
  await assert.rejects(askGroq('Uji', 2, async () => Response.json({}, { status: 429 })), { status: 429 });
  await assert.rejects(askGroq('Uji', 2, async () => Response.json({ choices: [] })), { status: 503 });
  delete process.env.GROQ_API_KEY;
  await assert.rejects(askGroq('Uji', 2), { status: 503 });
});

test('Pembatasan Groq per pengguna dan proses berakhir sesudah satu menit', () => {
  const allow = createLimiter();
  for (let i = 0; i < 5; i++) assert.ok(allow(1, 0));
  assert.equal(allow(1, 59999), false);
  for (let i = 2; i < 27; i++) assert.ok(allow(i, 1000));
  assert.equal(allow(27, 59999), false);
  assert.ok(allow(1, 60000));
});
