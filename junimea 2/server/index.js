const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');
const JUNIMISTS = require('./data/junimists');
const CITIZENS = require('./data/citizens');

const MAX_PLAYERS = 25;
const MIN_PLAYERS = parseInt(process.env.MIN_PLAYERS || '24', 10);
const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/api/junimists', (req, res) => res.json(JUNIMISTS)); // date publice

const rooms = new Map();
const rnd = (n) => crypto.randomInt(n);
const pick = (a) => a[rnd(a.length)];
function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = rnd(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
function newCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c;
  do { c = Array.from({ length: 4 }, () => L[rnd(L.length)]).join(''); } while (rooms.has(c));
  return c;
}
const cleanName = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 16);

// Starea publică: NU conține roluri sau identități.
function publicState(room) {
  return {
    code: room.code, phase: room.phase, hostId: room.hostId, min: MIN_PLAYERS, max: MAX_PLAYERS,
    players: [...room.players.values()].map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, connected: p.connected })),
  };
}
const broadcast = (room) => io.to(room.code).emit('state', publicState(room));

function addPlayer(room, name, avatar) {
  const p = {
    id: crypto.randomBytes(4).toString('hex'), token: crypto.randomBytes(16).toString('hex'),
    name, avatar: Math.max(0, Math.min(7, parseInt(avatar, 10) || 0)),
    connected: false, socketId: null, identity: null, timer: null,
  };
  room.players.set(p.id, p);
  return p;
}

function removePlayer(room, p) {
  room.players.delete(p.id);
  if (room.players.size === 0) { rooms.delete(room.code); return; }
  if (room.hostId === p.id) {
    const next = [...room.players.values()].find((x) => x.connected) || [...room.players.values()][0];
    room.hostId = next.id;
  }
  broadcast(room);
}

function assignRoles(room) {
  const players = shuffle([...room.players.values()]);
  const nJ = Math.min(8, Math.max(1, Math.floor(players.length / 3))); // 24-25 jucători => 8 junimiști
  const people = shuffle(JUNIMISTS).slice(0, nJ);
  const names = shuffle(CITIZENS.names);
  players.forEach((p, i) => {
    if (i < nJ) {
      p.identity = { role: 'junimist', ...people[i] };
    } else {
      const wealthy = rnd(2) === 1;
      const job = pick(wealthy ? CITIZENS.wealthy : CITIZENS.commons);
      p.identity = {
        role: 'citizen', name: names[i % names.length], occupation: job.occ,
        status: wealthy ? 'Populația înstărită' : 'Populația de rând',
        education: job.edu, educated: job.educated,
      };
    }
  });
}

io.on('connection', (socket) => {
  let ctx = null;

  function bind(room, player) {
    clearTimeout(player.timer);
    player.socketId = socket.id;
    player.connected = true;
    ctx = { room, player };
    socket.join(room.code);
    socket.emit('session', { code: room.code, token: player.token, you: player.id });
    if (player.identity) socket.emit('identity', player.identity); // doar către proprietar
    broadcast(room);
  }

  socket.on('create', (d, cb) => {
    const name = cleanName(d && d.name);
    if (!name) return cb({ ok: false, error: 'Introdu un nume.' });
    const room = { code: newCode(), phase: 'lobby', hostId: null, players: new Map() };
    rooms.set(room.code, room);
    const p = addPlayer(room, name, d.avatar);
    room.hostId = p.id;
    bind(room, p);
    cb({ ok: true });
  });

  socket.on('join', (d, cb) => {
    const name = cleanName(d && d.name);
    const room = rooms.get(String((d && d.code) || '').trim().toUpperCase());
    if (!name) return cb({ ok: false, error: 'Introdu un nume.' });
    if (!room) return cb({ ok: false, error: 'Cod inexistent.' });
    if (room.phase !== 'lobby') return cb({ ok: false, error: 'Jocul a început deja.' });
    if (room.players.size >= MAX_PLAYERS) return cb({ ok: false, error: 'Camera este plină (25/25).' });
    if ([...room.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase()))
      return cb({ ok: false, error: 'Numele este deja folosit.' });
    bind(room, addPlayer(room, name, d.avatar));
    cb({ ok: true });
  });

  socket.on('resume', (d, cb) => {
    const room = rooms.get(String((d && d.code) || ''));
    const p = room && [...room.players.values()].find((x) => x.token === (d && d.token));
    if (!p) return cb({ ok: false });
    bind(room, p);
    cb({ ok: true });
  });

  socket.on('start', (_, cb) => {
    cb = cb || (() => {});
    if (!ctx) return cb({ ok: false });
    const { room, player } = ctx;
    if (player.id !== room.hostId || room.phase !== 'lobby') return cb({ ok: false });
    const online = [...room.players.values()].filter((p) => p.connected).length;
    if (online < MIN_PLAYERS) return cb({ ok: false, error: `Sunt necesari minimum ${MIN_PLAYERS} jucători conectați.` });
    assignRoles(room);
    room.phase = 'identity';
    room.players.forEach((p) => { if (p.connected) io.to(p.socketId).emit('identity', p.identity); });
    broadcast(room);
    cb({ ok: true });
  });

  socket.on('disconnect', () => {
    if (!ctx) return;
    const { room, player } = ctx;
    if (player.socketId !== socket.id) return;
    player.connected = false;
    if (room.phase === 'lobby') player.timer = setTimeout(() => removePlayer(room, player), 30000);
    broadcast(room);
  });
});

server.listen(PORT, () => console.log(`JUNIMEA rulează pe http://localhost:${PORT} (minim ${MIN_PLAYERS} jucători)`));
