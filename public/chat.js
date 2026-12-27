'use strict';

const $ = selector => document.querySelector(selector);
const dialog = $('dialog');
const credentials = $('#credentials');
const question = $('#question');
const messages = $('#messages');
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const thread = $('#thread');
const drafts = { lablog: '', groq: '' };
const prompts = {
  lablog: [
    ['calendar', 'Jadwal terdekat', 'Jadwal berikutnya'],
    ['journal', 'Log terbaru', 'Log terbaru'],
    ['stats', 'Ringkasan praktikum', 'Ringkas praktikum saya'],
    ['flask', 'Alat dan bahan', 'Alat dan bahan'],
  ],
  groq: [
    ['spark', 'Apa itu variabel bebas?', 'Apa bedanya variabel bebas dan variabel terikat?'],
    ['journal', 'Cara menulis laporan', 'Bagaimana struktur laporan praktikum yang baik?'],
    ['stats', 'Cara membuat hipotesis', 'Bagaimana cara menyusun hipotesis yang bisa diuji?'],
    ['flask', 'Apa itu titrasi?', 'Jelaskan pengertian titrasi secara sederhana.'],
  ],
};
let mode = 'lablog';
let session = null;
let pending = '';
let registering = false;

function icon(id) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', '#' + id);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

function setTime(time = document.createElement('time')) {
  const now = new Date();
  time.dateTime = now.toISOString();
  time.textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  return time;
}

function resizeInput() {
  question.style.height = 'auto';
  question.style.height = question.scrollHeight + 'px';
  $('#count').textContent = question.value.length + '/500';
  $('#count').hidden = question.value.length < 450;
}
question.oninput = resizeInput;

function showPrompts() {
  if (messages.childElementCount) return;
  $('#intro').textContent = mode === 'groq'
    ? 'Aku bisa bantu soal LabLog, materi praktikum, dan cara menulis laporan. Mau bahas apa?'
    : 'Aku bisa bantu cek jadwal dan jurnal praktikummu. Mau lihat yang mana?';
  $('#suggestions').replaceChildren(...prompts[mode].map(([id, label, message]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(icon(id), label);
    button.onclick = () => send(message, true);
    return button;
  }));
}

function selectMode(next) {
  if (next !== mode) {
    // Draf untuk data pribadi tetap di mode asalnya.
    drafts[mode] = question.value;
    mode = next;
    question.value = drafts[mode];
    resizeInput();
  }
  for (const button of modeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  $('#privacy').hidden = mode !== 'groq';
  question.placeholder = mode === 'groq' ? 'Tanya tentang praktikum atau LabLog…' : 'Ketik pesan';
  showPrompts();
}
for (const button of modeButtons) button.onclick = () => selectMode(button.dataset.mode);

const popups = [$('#more'), $('#smile')];
function setPopup(toggle, open) {
  toggle.setAttribute('aria-expanded', String(open));
  document.getElementById(toggle.getAttribute('aria-controls')).hidden = !open;
}
for (const toggle of popups) {
  toggle.onclick = () => setPopup(toggle, toggle.getAttribute('aria-expanded') !== 'true');
}
document.addEventListener('click', event => {
  for (const toggle of popups) {
    if (!toggle.contains(event.target)) setPopup(toggle, false);
  }
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  for (const toggle of popups) {
    if (toggle.getAttribute('aria-expanded') === 'true') {
      setPopup(toggle, false);
      toggle.focus();
    }
  }
});
for (const symbol of ['👋', '😊', '😄', '🤔', '👍', '🙏', '✅', '💡', '🧪', '🔬', '📚', '📅', '📝', '🎓', '✨']) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = symbol;
  button.onclick = () => {
    const remaining = question.maxLength - question.value.length + question.selectionEnd - question.selectionStart;
    if (symbol.length <= remaining) question.setRangeText(symbol, question.selectionStart, question.selectionEnd, 'end');
    resizeInput();
    question.focus();
  };
  $('#emoji').append(button);
}

async function post(path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch('/api/' + path, {
    method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok) {
    throw Object.assign(new Error(result.message || 'Permintaan gagal.'), { status: response.status });
  }
  return result.data;
}

function errorText(error) {
  return error.status ? error.message : 'Tidak dapat terhubung ke server. Coba lagi sebentar.';
}

function renderSession(user) {
  // Token hanya hidup di memori tab ini.
  session = user;
  $('#auth span').textContent = user ? 'Keluar' : 'Masuk';
  $('#account').hidden = !user;
  $('#account').textContent = user?.nama || '';
  $('#hello').textContent = user ? 'Hai, ' + user.nama.split(/\s+/)[0] + '! 👋' : 'Hai, aku LabLog! 👋';
}

function clearChat() {
  messages.replaceChildren();
  drafts.groq = drafts.lablog = question.value = '';
  $('#suggestions').hidden = false;
  showPrompts();
  setTime($('#start'));
  resizeInput();
  thread.scrollTop = 0;
}

function authMode(create) {
  registering = create;
  for (const name of ['nama', 'confirmPassword']) {
    const field = credentials.elements[name];
    field.disabled = !create;
    field.parentElement.hidden = !create;
  }
  credentials.elements.password.autocomplete = create ? 'new-password' : 'current-password';
  credentials.elements.password.placeholder = create ? 'Minimal 8 karakter' : '';
  $('#subheading').textContent = create ? 'Daftar untuk mengobrol dengan LabLog.'
    : pending ? 'Masuk untuk mengirim pesanmu.' : 'Masuk untuk mulai mengobrol.';
  $('#title').textContent = create ? 'Buat akun LabLog' : 'Masuk ke LabLog';
  $('#credentials [type=submit]').textContent = create ? 'Daftar dan masuk' : 'Masuk';
  $('#switch').textContent = create ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar';
  $('#notice').textContent = '';
  credentials.querySelector('input:enabled').focus();
}

function login(message = '') {
  pending = message;
  dialog.showModal();
  authMode(false);
}

function lockAuth(busy) {
  for (const button of dialog.querySelectorAll('button')) button.disabled = busy;
  for (const input of dialog.querySelectorAll('input')) input.readOnly = busy;
}

$('#close').onclick = () => dialog.close();
dialog.oncancel = event => { if ($('#close').disabled) event.preventDefault(); };
dialog.onclose = () => { credentials.reset(); pending = ''; };
$('#switch').onclick = () => authMode(!registering);
$('#auth').onclick = async () => {
  if (!session) return login();
  const { refreshToken } = session;
  renderSession(null);
  clearChat();
  selectMode('lablog');
  try {
    await post('auth/logout', { refreshToken });
  } catch (error) {
    if (![401, 404].includes(error.status)) {
      window.alert('Kamu sudah keluar dari tab ini. Server belum mengonfirmasi pencabutan sesi.');
    }
  }
};

credentials.onsubmit = async event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(credentials));
  $('#notice').textContent = '';
  lockAuth(true);
  try {
    if (registering) {
      await post('auth/register', fields);
      authMode(false);
    }
    const user = await post('auth/login', { email: fields.email, password: fields.password });
    renderSession(user);
    const message = pending;
    dialog.close();
    if (message) send(message, true);
    else question.focus();
  } catch (error) {
    $('#notice').textContent = errorText(error);
  } finally {
    lockAuth(false);
  }
};

async function ask(message) {
  const body = { message, mode };
  const request = () => post('chatbot', body, session.accessToken);
  try {
    return await request();
  } catch (error) {
    if (error.status !== 401) throw error;
    const tokens = await post('auth/refresh', { refreshToken: session.refreshToken });
    Object.assign(session, tokens);
    return request();
  }
}

function appendMessage(message) {
  const sent = document.createElement('div');
  sent.className = 'outgoing';
  const time = setTime();
  sent.append(message, time);
  const reply = document.createElement('div');
  reply.className = 'incoming typing';
  reply.setAttribute('aria-label', 'LabLog sedang mengetik');
  for (let i = 0; i < 3; i++) reply.append(document.createElement('i'));
  messages.append(sent, reply);
  thread.scrollTop = thread.scrollHeight;
  return { time, reply };
}

function showAnswer(reply, text, ai = false) {
  reply.replaceChildren();
  reply.classList.remove('typing');
  reply.removeAttribute('aria-label');
  if (ai) {
    const origin = document.createElement('span');
    origin.className = 'origin';
    origin.textContent = 'Groq AI';
    reply.append(origin);
  }
  reply.append(text, setTime());
  reply.scrollIntoView({ block: reply.clientHeight > thread.clientHeight ? 'start' : 'nearest' });
}

async function send(message, shortcut = false) {
  if (!message || question.readOnly) return;
  if (!session) return login(message);
  $('#suggestions').hidden = true;
  if (!shortcut || question.value.trim() === message) question.value = '';
  resizeInput();
  question.readOnly = true;
  const controls = [$('#send'), $('#reset'), $('#auth'), $('#smile'), ...modeButtons];
  controls.forEach(button => { button.disabled = true; });
  $('#status').textContent = 'Sedang mengetik…';
  const { time, reply } = appendMessage(message);
  try {
    const data = await ask(message);
    time.append(icon('checks'));
    time.title = 'Terkirim';
    showAnswer(reply, data.reply, data.intent === 'groq');
  } catch (error) {
    if (error.status === 401) {
      renderSession(null);
      clearChat();
      login(message);
      $('#notice').textContent = 'Sesi berakhir. Masuk lagi untuk melanjutkan.';
    } else {
      reply.classList.add('failure');
      showAnswer(reply, errorText(error));
      if (!question.value) question.value = message;
      resizeInput();
    }
  } finally {
    controls.forEach(button => { button.disabled = false; });
    question.readOnly = false;
    $('#status').textContent = 'Asisten praktikum';
    if (!dialog.open && matchMedia('(pointer: fine)').matches) question.focus({ preventScroll: true });
  }
}

$('#reset').onclick = clearChat;
selectMode('lablog');
setTime($('#start'));
$('#composer').onsubmit = event => {
  event.preventDefault();
  send(question.value.trim());
};
question.onkeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    $('#composer').requestSubmit();
  }
};
