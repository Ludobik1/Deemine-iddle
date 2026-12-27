/* ============ DEEPMINE IDLE — Game Logic ============ */
'use strict';

/* ---------- Number formatting ---------- */
const FORMATTER = (() => {
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  return (n) => {
    if (n < 1000) return n < 10 && n % 1 !== 0 ? n.toFixed(1) : Math.floor(n).toLocaleString('fr-FR');
    let tier = Math.floor(Math.log10(n) / 3);
    if (tier >= suffixes.length) return n.toExponential(2);
    const scaled = n / Math.pow(1000, tier);
    return scaled.toFixed(scaled < 10 ? 2 : scaled < 100 ? 1 : 0) + suffixes[tier];
  };
})();
const fmt = FORMATTER;

/* ---------- Game data ---------- */

const GENERATORS = [
  { id: 'bot',      icon: '🤖', name: 'Robot Mineur',      desc: 'Un mineur automatique fiable.',           baseCost: 15,     baseProd: 0.1,   unlockAt: 0 },
  { id: 'drill',    icon: '🔩', name: 'Foreuse Industrielle', desc: 'Forage lourd, résultats garantis.',   baseCost: 100,    baseProd: 1,     unlockAt: 50 },
  { id: 'excav',    icon: '🚜', name: 'Excavatrice',       desc: 'Déplace des tonnes de roche.',          baseCost: 1.1e3,  baseProd: 8,     unlockAt: 500 },
  { id: 'laser',    icon: '🔦', name: 'Mineur Laser',      desc: 'Précision chirurgicale.',               baseCost: 12e3,   baseProd: 47,    unlockAt: 5e3 },
  { id: 'quantum',  icon: '⚛', name: 'Foreuse Quantique', desc: 'Manipule la matière à l\'échelle atomique.', baseCost: 130e3, baseProd: 260, unlockAt: 50e3 },
  { id: 'singularity', icon: '🕳', name: 'Mineur Singularité', desc: 'Exploite la courbure de l\'espace.', baseCost: 1.4e6, baseProd: 1.4e3, unlockAt: 500e3 },
  { id: 'darkmatter', icon: '🌌', name: 'Foreuse Matière Noire', desc: 'Pompe la matière de l\'au-delà.',  baseCost: 20e6,  baseProd: 7.8e3, unlockAt: 5e6 },
  { id: 'quantsing', icon: '💫', name: 'Singularité Quantique', desc: 'Une anomalie qui ne dort jamais.', baseCost: 330e6, baseProd: 44e3, unlockAt: 50e6 },
  { id: 'godtier',  icon: '👑', name: 'Mineur Suprême',    desc: 'La perfection de l\'engineering.',      baseCost: 5.1e9, baseProd: 260e3, unlockAt: 500e6 },
  { id: 'apocalypse', icon: '☢', name: 'Moteur Apocalypse', desc: 'Ne demandez pas de quoi il s\'agit.', baseCost: 75e9, baseProd: 1.7e6, unlockAt: 5e9 },
];

const UPGRADES = [
  // Click upgrades
  { id: 'pick_steel',  icon: '⛏', name: 'Pioche en Acier',       desc: 'Clics x2 plus puissants.',              cost: 100,    type: 'click', value: 2,    req: (s) => s.totalOre >= 100 },
  { id: 'pick_gold',   icon: '⛏', name: 'Pioche en Or',          desc: 'Clics x5 ( cumulatif ).',               cost: 5e3,    type: 'click', value: 5,    req: (s) => s.totalOre >= 5e3 },
  { id: 'pick_diamond',icon: '⛏', name: 'Pioche en Diamant',     desc: 'Clics x10 ( cumulatif ).',              cost: 100e3,  type: 'click', value: 10,   req: (s) => s.totalOre >= 100e3 },
  { id: 'pick_void',   icon: '⛏', name: 'Pioche du Vide',        desc: 'Clics x100 ( cumulatif ).',             cost: 10e6,   type: 'click', value: 100,  req: (s) => s.totalOre >= 10e6 },
  // Global production multipliers
  { id: 'training',    icon: '📚', name: 'Formation des Équipes', desc: 'Production x2 partout.',                cost: 500,    type: 'global', value: 2,  req: (s) => s.totalOre >= 500 },
  { id: 'automation',  icon: '⚙', name: 'Automatisation Avancée',desc: 'Production x3 partout.',                cost: 25e3,   type: 'global', value: 3,  req: (s) => s.totalOre >= 25e3 },
  { id: 'overclock',   icon: '⏩', name: 'Overclocking',          desc: 'Production x5 partout.',                cost: 5e6,    type: 'global', value: 5,  req: (s) => s.totalOre >= 5e6 },
  { id: 'singular_up', icon: '🌀', name: 'Moteur de Singularité', desc: 'Production x10 partout.',               cost: 1e9,    type: 'global', value: 10, req: (s) => s.totalOre >= 1e9 },
  { id: 'god_up',      icon: '🌟', name: 'Conscience Collective', desc: 'Production x50 partout.',               cost: 1e12,   type: 'global', value: 50, req: (s) => s.totalOre >= 1e12 },
];

const ACHIEVEMENTS = [
  { id: 'first_ore',   icon: '🪨', name: 'Première Peau de Roc',  desc: 'Mine 1 minerai.',                    check: (s) => s.totalOre >= 1 },
  { id: 'hundred',     icon: '💯', name: 'Centaine',               desc: 'Mine 100 minerais au total.',         check: (s) => s.totalOre >= 100 },
  { id: 'first_bot',   icon: '🤖', name: 'Premier Recrue',         desc: 'Achète un Robot Mineur.',            check: (s) => s.generators.bot > 0 },
  { id: 'ten_thousand',icon: '🔟', name: 'Dipole',                 desc: 'Mine 10 000 minerais au total.',      check: (s) => s.totalOre >= 10000 },
  { id: 'million',     icon: '💰', name: 'Millioniare',            desc: 'Mine 1 000 000 minerais au total.',   check: (s) => s.totalOre >= 1e6 },
  { id: 'click_100',   icon: '👆', name: 'Poing de Fer',           desc: 'Clique 100 fois.',                   check: (s) => s.totalClicks >= 100 },
  { id: 'click_1000',  icon: '✊', name: 'Marteau Thémbrien',      desc: 'Clique 1 000 fois.',                 check: (s) => s.totalClicks >= 1000 },
  { id: 'gen_10',      icon: '🏭', name: 'Usine à Minai',          desc: 'Possède 10 générateurs au total.',   check: (s) => totalGenCount(s) >= 10 },
  { id: 'gen_100',     icon: '🏗', name: 'Empire Minier',          desc: 'Possède 100 générateurs au total.',  check: (s) => totalGenCount(s) >= 100 },
  { id: 'first_prestige', icon: '💎', name: 'Descente',            desc: 'Effectue ta première descente.',     check: (s) => s.totalGemsEarned >= 1 },
  { id: 'gem_10',      icon: '🔮', name: 'Collectionneuse',        desc: 'Possède 10 gemmes en vie.',          check: (s) => s.gems >= 10 },
  { id: 'billion',     icon: '🚀', name: 'Milliardaire',           desc: 'Mine 1 milliard de minerais.',        check: (s) => s.totalOre >= 1e9 },
];

const LAYERS = [
  { name: 'Surface',        mult: 1 },
  { name: 'Caverne de Fer', mult: 2 },
  { name: 'Veines d\'Or',   mult: 5 },
  { name: 'Profondeurs de Diamant', mult: 10 },
  { name: 'Creux de Cristal', mult: 25 },
  { name: 'Cœur de Magma',  mult: 50 },
  { name: 'Faille du Vide', mult: 100 },
];

/* ---------- State ---------- */

function freshState() {
  const generators = {};
  GENERATORS.forEach(g => generators[g.id] = 0);
  return {
    ore: 0,
    totalOre: 0,
    totalClicks: 0,
    gems: 0,
    totalGemsEarned: 0,
    generators,
    upgradesOwned: {},
    achievementsUnlocked: {},
    layerIndex: 0,
    lastTick: Date.now(),
    lastSave: Date.now(),
    startedAt: Date.now(),
  };
}

let state = freshState();

/* ---------- Derived values ---------- */

function clickPower() {
  let base = 1;
  for (const u of UPGRADES) {
    if (u.type === 'click' && state.upgradesOwned[u.id]) base *= u.value;
  }
  return base * (1 + state.gems * 0.01);
}

function globalMultiplier() {
  let mult = 1 + state.gems * 0.01; // gem bonus
  for (const u of UPGRADES) {
    if (u.type === 'global' && state.upgradesOwned[u.id]) mult *= u.value;
  }
  const layer = LAYERS[state.layerIndex] || LAYERS[0];
  return mult * layer.mult;
}

function generatorProduction(gen) {
  return gen.baseProd * state.generators[gen.id] * globalMultiplier();
}

function totalProduction() {
  return GENERATORS.reduce((sum, g) => sum + generatorProduction(g), 0);
}

function generatorCost(gen) {
  const count = state.generators[gen.id];
  return Math.ceil(gen.baseCost * Math.pow(1.15, count));
}

function totalGenCount(s = state) {
  return Object.values(s.generators).reduce((a, b) => a + b, 0);
}

function prestigeGain() {
  // 1 gem per 1M total ore this run, scaled
  const threshold = 1e6;
  return Math.floor(Math.pow(state.totalOre / threshold, 0.5));
}

function currentLayerUnlocked() {
  // Unlock next layer at certain total ore milestones
  const milestones = [0, 1e4, 1e6, 1e8, 1e10, 1e12, 1e15];
  let idx = 0;
  for (let i = 0; i < milestones.length; i++) {
    if (state.totalOre >= milestones[i]) idx = i;
  }
  return idx;
}

/* ---------- Actions ---------- */

function doClick(x, y) {
  const amount = clickPower();
  state.ore += amount;
  state.totalOre += amount;
  state.totalClicks++;
  spawnParticle(x, y, '+' + fmt(amount));
  checkAchievements();
  updateUI();
}

function buyGenerator(id) {
  const gen = GENERATORS.find(g => g.id === id);
  if (!gen) return;
  const cost = generatorCost(gen);
  if (state.ore < cost) return;
  state.ore -= cost;
  state.generators[id]++;
  playSound('buy');
  checkAchievements();
  updateUI();
}

function buyUpgrade(id) {
  const upg = UPGRADES.find(u => u.id === id);
  if (!upg || state.upgradesOwned[id]) return;
  if (state.ore < upg.cost) return;
  if (upg.req && !upg.req(state)) return;
  state.ore -= upg.cost;
  state.upgradesOwned[id] = true;
  playSound('upgrade');
  toast(`Amélioration acquise : ${upg.name}`);
  checkAchievements();
  updateUI();
}

function doPrestige() {
  const gain = prestigeGain();
  if (gain < 1) return;
  state.gems += gain;
  state.totalGemsEarned += gain;
  const keptGems = state.gems;
  const keptTotalGems = state.totalGemsEarned;
  const keptAchievements = state.achievementsUnlocked;
  const keptTotalOre = state.totalOre; // keep for achievements
  state = freshState();
  state.gems = keptGems;
  state.totalGemsEarned = keptTotalGems;
  state.achievementsUnlocked = keptAchievements;
  state.totalOre = keptTotalOre;
  playSound('prestige');
  toast(`Descente effectuée ! +${gain} gemmes 💎`);
  checkAchievements();
  updateUI();
  save();
}

function collectOffline() {
  const modal = document.getElementById('offline-modal');
  modal.classList.remove('open');
}

/* ---------- Tick ---------- */

let lastFrame = performance.now();

function tick(now) {
  const delta = (now - lastFrame) / 1000;
  lastFrame = now;

  const prod = totalProduction();
  if (prod > 0) {
    const gained = prod * delta;
    state.ore += gained;
    state.totalOre += gained;
  }

  // Auto-save every 10s
  if (now - state.lastSave > 10000) {
    save();
    state.lastSave = now;
  }

  updateUI();
  requestAnimationFrame(tick);
}

/* ---------- UI rendering ---------- */

const $ = (id) => document.getElementById(id);

let uiCache = {};

function updateUI() {
  // Top bar
  $('ore-count').textContent = fmt(state.ore);
  $('ore-per-sec').textContent = fmt(totalProduction());
  $('click-power').textContent = '+' + fmt(clickPower());

  const gemsStat = $('gems-stat');
  if (state.gems > 0 || state.totalGemsEarned > 0) {
    gemsStat.style.display = '';
    $('gem-count').textContent = fmt(state.gems);
  }

  // Layer info
  const maxLayer = currentLayerUnlocked();
  const layer = LAYERS[state.layerIndex];
  $('layer-name').textContent = 'Couche: ' + layer.name;
  $('layer-mult').textContent = 'x' + layer.mult + ' production';

  // Generator list
  renderGenerators();
  renderUpgrades();
  renderPrestige();
  renderAchievements();
}

function renderGenerators() {
  const list = $('generator-list');
  const prod = totalProduction();

  GENERATORS.forEach((gen, i) => {
    let card = uiCache['gen_' + gen.id];
    const unlocked = state.totalOre >= gen.unlockAt || state.generators[gen.id] > 0;
    const cost = generatorCost(gen);
    const affordable = state.ore >= cost;

    if (!card) {
      card = document.createElement('div');
      card.className = 'gen-card';
      card.innerHTML = `
        <div class="gen-icon">${gen.icon}</div>
        <div class="gen-info">
          <div class="gen-name">${gen.name}</div>
          <div class="gen-desc">${gen.desc}</div>
          <div class="gen-stats">
            <span>Possédés: <span class="gen-count" data-role="count">0</span></span>
            <span>Prod: <span data-role="prod">0</span>/s</span>
          </div>
        </div>
        <button class="gen-buy" data-id="${gen.id}">
          <span class="cost" data-role="cost">0</span>
          <span class="buy-label">Acheter</span>
        </button>`;
      card.querySelector('.gen-buy').addEventListener('click', () => buyGenerator(gen.id));
      list.appendChild(card);
      uiCache['gen_' + gen.id] = card;
    }

    card.classList.toggle('locked', !unlocked);
    card.classList.toggle('affordable', affordable && unlocked);
    card.querySelector('[data-role="count"]').textContent = state.generators[gen.id];
    card.querySelector('[data-role="prod"]').textContent = fmt(generatorProduction(gen));
    const costEl = card.querySelector('[data-role="cost"]');
    costEl.textContent = fmt(cost);
    costEl.style.color = affordable ? 'var(--accent-bright)' : 'var(--text-dim)';
    card.querySelector('.gen-buy').disabled = !affordable || !unlocked;
  });
}

function renderUpgrades() {
  const list = $('upgrade-list');

  UPGRADES.forEach((upg) => {
    let card = uiCache['upg_' + upg.id];
    const owned = !!state.upgradesOwned[upg.id];
    const reqMet = !upg.req || upg.req(state);
    const affordable = state.ore >= upg.cost;

    if (!card) {
      card = document.createElement('div');
      card.className = 'upg-card';
      card.innerHTML = `
        <div class="upg-icon">${upg.icon}</div>
        <div class="upg-info">
          <div class="upg-name">${upg.name}</div>
          <div class="upg-desc">${upg.desc}</div>
        </div>
        <button class="upg-buy" data-id="${upg.id}">${fmt(upg.cost)}</button>`;
      card.querySelector('.upg-buy').addEventListener('click', () => buyUpgrade(upg.id));
      list.appendChild(card);
      uiCache['upg_' + upg.id] = card;
    }

    card.classList.toggle('purchased', owned);
    card.classList.toggle('locked', !reqMet && !owned);
    const btn = card.querySelector('.upg-buy');
    btn.disabled = owned || !affordable || !reqMet;
    if (owned) {
      btn.textContent = '✓ Acquise';
    } else {
      btn.textContent = fmt(upg.cost);
      btn.style.color = affordable ? 'var(--accent-bright)' : 'var(--text-dim)';
    }
  });
}

function renderPrestige() {
  const gain = prestigeGain();
  const tabPrestige = $('tab-prestige');
  const canPrestige = gain >= 1;

  tabPrestige.style.display = state.totalOre >= 1e5 ? '' : 'none';

  $('prestige-gain').textContent = fmt(gain);
  $('prestige-mult').textContent = 'x' + (1 + state.gems * 0.01).toFixed(2);
  $('btn-prestige').disabled = !canPrestige;
}

function renderAchievements() {
  const list = $('achievement-list');

  ACHIEVEMENTS.forEach((ach) => {
    let card = uiCache['ach_' + ach.id];
    const unlocked = !!state.achievementsUnlocked[ach.id];

    if (!card) {
      card = document.createElement('div');
      card.className = 'ach-card';
      card.innerHTML = `
        <div class="ach-icon">${ach.icon}</div>
        <div class="ach-info">
          <div class="ach-name">${ach.name}</div>
          <div class="ach-desc">${ach.desc}</div>
        </div>
        <div class="ach-check"></div>`;
      list.appendChild(card);
      uiCache['ach_' + ach.id] = card;
    }

    card.classList.toggle('unlocked', unlocked);
    card.classList.toggle('locked', !unlocked);
    card.querySelector('.ach-check').textContent = unlocked ? '✓' : '';
  });
}

/* ---------- Particles ---------- */

function spawnParticle(x, y, text) {
  const container = $('particles');
  const p = document.createElement('div');
  p.className = 'particle';
  p.textContent = text;
  p.style.left = x + 'px';
  p.style.top = y + 'px';
  container.appendChild(p);
  setTimeout(() => p.remove(), 900);
}

/* ---------- Toasts ---------- */

function toast(message, type = '') {
  const container = $('toasts');
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = message;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

/* ---------- Achievements ---------- */

function checkAchievements() {
  ACHIEVEMENTS.forEach((ach) => {
    if (!state.achievementsUnlocked[ach.id] && ach.check(state)) {
      state.achievementsUnlocked[ach.id] = true;
      toast(`Succès débloqué : ${ach.name}`, 'achievement');
      playSound('achievement');
    }
  });
}

/* ---------- Sound (Web Audio API) ---------- */

let audioCtx = null;

function playSound(type) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    if (type === 'buy') {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.1);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'upgrade') {
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.15);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now); osc.stop(now + 0.15);
    } else if (type === 'achievement') {
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.1);
      osc.frequency.setValueAtTime(784, now + 0.2);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now); osc.stop(now + 0.4);
    } else if (type === 'prestige') {
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.5);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now); osc.stop(now + 0.5);
    }
  } catch (e) { /* audio not available */ }
}

/* ---------- Save / Load ---------- */

const SAVE_KEY = 'deepmine_save_v1';

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) { /* storage full or unavailable */ }
}

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const loaded = JSON.parse(raw);
    // Merge with fresh state to handle schema changes
    state = { ...freshState(), ...loaded };
    state.generators = { ...freshState().generators, ...loaded.generators };

    // Offline progress
    const now = Date.now();
    const elapsed = Math.min((now - state.lastTick) / 1000, 8 * 3600); // cap 8h
    if (elapsed > 60) {
      const prod = totalProduction();
      const gained = prod * elapsed * 0.5; // 50% efficiency offline
      if (gained > 0) {
        state.ore += gained;
        state.totalOre += gained;
        showOfflineModal(gained, elapsed);
      }
    }
    state.lastTick = now;
    return true;
  } catch (e) {
    return false;
  }
}

function showOfflineModal(gained, elapsedSeconds) {
  const hours = Math.floor(elapsedSeconds / 3600);
  const mins = Math.floor((elapsedSeconds % 3600) / 60);
  const timeStr = hours > 0 ? `${hours}h ${mins}min` : `${mins}min`;
  $('offline-text').innerHTML =
    `Tes machines ont travaillé pendant <strong>${timeStr}</strong>.<br><br>` +
    `Elles ont extrait <strong class="accent">${fmt(gained)} minerais</strong> (50% d'efficacité).`;
  $('offline-modal').classList.add('open');
}

/* ---------- Settings ---------- */

function exportSave() {
  const data = JSON.stringify(state);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'deepmine-save.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importSave() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const loaded = JSON.parse(ev.target.result);
        state = { ...freshState(), ...loaded };
        state.generators = { ...freshState().generators, ...loaded.generators };
        save();
        updateUI();
        toast('Sauvegarde importée !');
        $('settings-modal').classList.remove('open');
      } catch (err) {
        toast('Fichier invalide.');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function resetGame() {
  if (!confirm('Effacer TOUTES les données ? Cette action est irréversible.')) return;
  localStorage.removeItem(SAVE_KEY);
  state = freshState();
  uiCache = {};
  $('generator-list').innerHTML = '';
  $('upgrade-list').innerHTML = '';
  $('achievement-list').innerHTML = '';
  $('settings-modal').classList.remove('open');
  updateUI();
  toast('Partie réinitialisée.');
}

/* ---------- Tabs ---------- */

function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      $('panel-' + tab.dataset.tab).classList.add('active');
    });
  });
}

/* ---------- Event listeners ---------- */

function initEvents() {
  // Mine button
  const mineBtn = $('mine-btn');
  mineBtn.addEventListener('pointerdown', (e) => {
    const rect = mineBtn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    mineBtn.classList.add('pressed');
    doClick(x, y);
    playSound('click');
  });
  mineBtn.addEventListener('pointerup', () => mineBtn.classList.remove('pressed'));
  mineBtn.addEventListener('pointerleave', () => mineBtn.classList.remove('pressed'));

  // Settings
  $('btn-settings').addEventListener('click', () => $('settings-modal').classList.add('open'));
  $('btn-close-settings').addEventListener('click', () => $('settings-modal').classList.remove('open'));
  $('btn-export').addEventListener('click', exportSave);
  $('btn-import').addEventListener('click', importSave);
  $('btn-reset').addEventListener('click', resetGame);

  // Offline modal
  $('btn-collect-offline').addEventListener('click', collectOffline);

  // Prestige
  $('btn-prestige').addEventListener('click', () => {
    if (confirm('Descendre réinitialisera tes minerais et générateurs. Continuer ?')) doPrestige();
  });

  // Close modals on backdrop click
  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal && modal.id !== 'offline-modal') modal.classList.remove('open');
    });
  });

  // Keyboard: space to mine
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      const rect = mineBtn.getBoundingClientRect();
      doClick(rect.width / 2, rect.height / 2);
      mineBtn.classList.add('pressed');
      setTimeout(() => mineBtn.classList.remove('pressed'), 100);
    }
  });

  // Save on exit
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
}

/* ---------- Init ---------- */

function init() {
  load();
  initTabs();
  initEvents();
  updateUI();
  checkAchievements();
  requestAnimationFrame(tick);
}

init();
