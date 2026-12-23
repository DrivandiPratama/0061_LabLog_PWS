'use strict';

const $ = selector => document.querySelector(selector);
const dialog = $('dialog');
const credentials = $('#credentials');
const question = $('#question');
const messages = $('#messages');
let session = null;
let pending = '';
let registering = false;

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
  $('#auth').textContent = user ? 'Keluar' : 'Masuk';
  $('#account').hidden = !user;
  $('#account').textContent = user?.nama || '';
  $('#hint').hidden = Boolean(user);
  $('#guide').hidden = !user;
}

function clearChat() {
  messages.replaceChildren();
  $('#chat').hidden = true;
  $('#welcome').hidden = false;
  question.value = '';
  question.focus();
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
$('#join').onclick = () => login();
$('#auth').onclick = async () => {
  if (!session) return login();
  const { refreshToken } = session;
  renderSession(null);
  clearChat();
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
    if (message) send(message);
    else question.focus();
  } catch (error) {
    $('#notice').textContent = errorText(error);
  } finally {
    lockAuth(false);
  }
};

async function ask(message) {
  const request = () => post('chatbot', { message }, session.accessToken);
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
  const sent = document.createElement('p');
  sent.className = 'question';
  sent.textContent = message;
  const reply = document.createElement('div');
  reply.className = 'reply';
  const text = document.createElement('p');
  text.textContent = 'Sebentar, ya…';
  reply.append($('.logo').cloneNode(true), text);
  messages.append(sent, reply);
  messages.scrollTop = messages.scrollHeight;
  return text;
}

async function send(message) {
  if (!message || question.readOnly) return;
  if (!session) return login(message);
  $('#welcome').hidden = true;
  $('#chat').hidden = false;
  question.value = '';
  question.readOnly = true;
  const controls = [$('#composer button'), $('#reset'), $('#auth'), $('#guide button')];
  controls.forEach(button => { button.disabled = true; });
  const reply = appendMessage(message);
  try {
    const data = await ask(message);
    reply.textContent = data.reply;
  } catch (error) {
    if (error.status === 401) {
      renderSession(null);
      clearChat();
      login(message);
      $('#notice').textContent = 'Sesi berakhir. Masuk lagi untuk melanjutkan.';
    } else {
      reply.textContent = errorText(error);
      question.value = message;
    }
  } finally {
    controls.forEach(button => { button.disabled = false; });
    question.readOnly = false;
    if (!dialog.open) {
      reply.scrollIntoView({ block: 'nearest' });
      question.focus();
    }
  }
}

$('#reset').onclick = clearChat;
for (const button of document.querySelectorAll('[data-question]')) {
  button.onclick = () => send(button.dataset.question);
}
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
