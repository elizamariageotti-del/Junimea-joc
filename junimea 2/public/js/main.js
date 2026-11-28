const socket = io();
const $ = (s) => document.querySelector(s);
const AV = ['#8b5a2b', '#6b8e4e', '#a33b2c', '#4a6a8a', '#c98a2b', '#7a4b7a', '#555555', '#d9c9a0'];

let mode = 'create';
let avatar = 0;
let myId = null;
let myIdentity = null;
let session = null;
try { session = JSON.parse(sessionStorage.getItem('junimea') || 'null'); } catch (e) { session = null; }

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text; // textContent: fără injecție HTML
  return n;
}
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
}

// Navigare
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.go === 'junimists') loadJunimists();
  show(b.dataset.go);
}));
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => openForm(b.dataset.mode)));

// Alegerea costumului
const avBox = $('#avatars');
AV.forEach((c, i) => {
  const d = el('div', 'av' + (i === 0 ? ' sel' : ''));
  d.style.background = c;
  d.addEventListener('click', () => {
    avatar = i;
    avBox.querySelectorAll('.av').forEach((x, j) => x.classList.toggle('sel', j === i));
  });
  avBox.appendChild(d);
});

function openForm(m) {
  mode = m;
  $('#formTitle').textContent = m === 'create' ? 'CREEAZĂ CAMERA' : 'INTRĂ ÎN CAMERĂ';
  $('#code').style.display = m === 'join' ? 'block' : 'none';
  $('#submit').textContent = m === 'create' ? 'CREEAZĂ' : 'INTRĂ';
  $('#err').textContent = '';
  show('form');
}

$('#submit').addEventListener('click', () => {
  const payload = { name: $('#name').value, avatar, code: $('#code').value };
  socket.emit(mode, payload, (r) => { if (!r.ok) $('#err').textContent = r.error; });
});

$('#startBtn').addEventListener('click', () => {
  socket.emit('start', null, (r) => { $('#startErr').textContent = r && r.error ? r.error : ''; });
});

// Reconectare automată după pierderea conexiunii sau refresh
socket.on('connect', () => {
  if (!session) return;
  socket.emit('resume', session, (r) => {
    if (!r.ok) { sessionStorage.removeItem('junimea'); session = null; myId = null; show('menu'); }
  });
});

socket.on('session', (s) => {
  myId = s.you;
  session = { code: s.code, token: s.token };
  sessionStorage.setItem('junimea', JSON.stringify(session));
});

socket.on('identity', (id) => { myIdentity = id; });

socket.on('state', (st) => {
  if (st.phase === 'lobby') return renderLobby(st);
  if (myIdentity) renderIdentity(myIdentity);
});

function renderLobby(st) {
  show('lobby');
  $('#roomCode').textContent = st.code;
  const online = st.players.filter((p) => p.connected).length;
  $('#count').textContent = `Jucători: ${st.players.length}/${st.max} (conectați: ${online})`;
  const ul = $('#players');
  ul.innerHTML = '';
  st.players.forEach((p) => {
    const li = el('li', p.connected ? '' : 'off');
    const sq = el('i');
    sq.style.background = AV[p.avatar] || AV[0];
    li.appendChild(sq);
    li.appendChild(el('span', '', (p.id === st.hostId ? '★ ' : '') + p.name));
    ul.appendChild(li);
  });
  const isHost = st.hostId === myId;
  $('#startBtn').style.display = isHost ? 'block' : 'none';
  $('#startBtn').disabled = online < st.min;
  $('#hostNote').textContent = isHost
    ? `Poți începe jocul de la ${st.min} jucători.`
    : 'Așteptăm ca gazda să înceapă jocul...';
}

function renderIdentity(id) {
  const card = $('#idCard');
  card.innerHTML = '';
  card.appendChild(el('h2', '', 'Identitatea ta este...'));
  card.appendChild(el('p', 'big', `Ești ${id.name}.`));
  if (id.role === 'junimist') {
    card.appendChild(el('p', '', 'Rol: JUNIMIST'));
    card.appendChild(el('p', '', `${id.born}–${id.died}`));
    card.appendChild(el('p', '', id.bio));
    card.appendChild(el('p', '', `Stil: ${id.style}`));
    if (id.works.length) card.appendChild(el('p', '', `Opere: ${id.works.join(', ')}`));
  } else {
    card.appendChild(el('p', '', 'Rol: CETĂȚEAN'));
    card.appendChild(el('p', '', `Ocupație: ${id.occupation}`));
    card.appendChild(el('p', '', `Statut: ${id.status}`));
    card.appendChild(el('p', '', `Educație: ${id.education}`));
  }
  card.appendChild(el('p', '', 'Nu-ți arăta ecranul nimănui. Rundele urmează în etapa următoare.'));
  show('identity');
}

let jLoaded = false;
function loadJunimists() {
  if (jLoaded) return;
  fetch('/api/junimists').then((r) => r.json()).then((list) => {
    const box = $('#jList');
    list.forEach((p) => {
      const c = el('div', 'card');
      c.appendChild(el('h3', '', `${p.name} (${p.born}–${p.died})`));
      c.appendChild(el('p', '', p.bio));
      c.appendChild(el('p', '', `Stil: ${p.style}`));
      c.appendChild(el('p', '', `Convorbiri Literare: ${p.convorbiri}`));
      if (p.works.length) c.appendChild(el('p', '', `Opere: ${p.works.join(', ')}`));
      box.appendChild(c);
    });
    jLoaded = true;
  });
}

openForm('create');
show('menu');
