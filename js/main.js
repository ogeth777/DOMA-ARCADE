import { SKINS } from './skins.js';
import { Game } from './game.js';

const el = (id) => document.getElementById(id);

const canvas = el('gameCanvas');

const screens = {
  hud: el('hud'),
  menu: el('menuScreen'),
  pause: el('pauseScreen'),
  gameOver: el('gameOverScreen'),
  skinsModal: el('skinsModal'),
  howToModal: el('howToModal'),
  settingsModal: el('settingsModal'),
};

let game;
let resetConfirmTimer = null;
let resetArmed = false;

const ui = {
  onRunStart(g) {
    screens.menu.classList.add('hidden');
    screens.pause.classList.add('hidden');
    screens.gameOver.classList.add('hidden');
    screens.hud.classList.remove('hidden');
    el('hudBest').textContent = g.saveManager.data.bestScore.toLocaleString();
    this.updateHud(g);
  },

  updateHud(g) {
    el('hudScore').textContent = Math.floor(g.score).toLocaleString();
    el('hudBest').textContent = Math.max(
      g.saveManager.data.bestScore,
      Math.floor(g.score)
    ).toLocaleString();
    el('hudDistance').textContent = `${Math.floor(g.distance)}m`;
    el('hudCoins').textContent = g.runCoins;
    el('hudDoma').textContent = g.runDoma;

    const multEl = el('hudMultiplier');
    const effMult = g.multiplier * (g.player.powerups.doubleScore > 0 ? 2 : 1);
    multEl.textContent = `x${effMult}`;
    multEl.classList.toggle('hot', effMult >= 3);

    const comboPct = g.comboTimer > 0 ? Math.min(100, (g.comboTimer / 3.2) * 100) : 0;
    el('hudComboFill').style.width = `${comboPct}%`;

    // Active powerup pills
    const bar = el('hudPowerups');
    const active = [];
    if (g.player.powerups.shield) {
      active.push({ label: 'SHIELD', time: 'ACTIVE', color: '#00f5ff' });
    }
    if (g.player.powerups.magnet > 0) {
      active.push({ label: 'MAGNET', time: `${g.player.powerups.magnet.toFixed(1)}s`, color: '#c77dff' });
    }
    if (g.player.powerups.doubleScore > 0) {
      active.push({ label: '2X SCORE', time: `${g.player.powerups.doubleScore.toFixed(1)}s`, color: '#ffd166' });
    }
    if (g.player.powerups.speedBoost > 0) {
      active.push({ label: 'BOOST', time: `${g.player.powerups.speedBoost.toFixed(1)}s`, color: '#38bdf8' });
    }
    if (g.player.powerups.invincible > 0) {
      active.push({ label: 'PHASE', time: `${g.player.powerups.invincible.toFixed(1)}s`, color: '#ffffff' });
    }

    bar.innerHTML = active
      .map(
        (p) =>
          `<div class="powerup-pill" style="border-color:${p.color};color:${p.color}">
             <span>${p.label}</span>
             <span>${p.time}</span>
           </div>`
      )
      .join('');
  },

  showZoneBanner(text) {
    const banner = el('zoneBanner');
    banner.textContent = text;
    banner.classList.remove('hidden');
  },

  hideZoneBanner() {
    el('zoneBanner').classList.add('hidden');
  },

  showMobileHint() {
    const hint = el('mobileHint');
    hint.classList.remove('hidden');
    window.setTimeout(() => hint.classList.add('hidden'), 3600);
  },

  showPause() {
    screens.pause.classList.remove('hidden');
  },

  hidePause() {
    screens.pause.classList.add('hidden');
  },

  showMenu(saveData) {
    screens.hud.classList.add('hidden');
    screens.pause.classList.add('hidden');
    screens.gameOver.classList.add('hidden');
    screens.menu.classList.remove('hidden');
    el('menuBestScore').textContent = saveData.bestScore.toLocaleString();
    el('menuBestDist').textContent = `${saveData.bestDistance}m`;
    el('menuCoins').textContent = saveData.coins.toLocaleString();
  },

  showGameOver(summary) {
    screens.pause.classList.add('hidden');
    screens.gameOver.classList.remove('hidden');
    el('goScore').textContent = summary.score.toLocaleString();
    el('goBest').textContent = summary.bestScore.toLocaleString();
    el('goDistance').textContent = `${summary.distance}m`;
    el('goCoins').textContent = `+${summary.coins}`;
    el('goDoma').textContent = summary.doma;
    el('goCombo').textContent = `x${summary.maxMultiplier}`;
    el('newRecordBadge').classList.toggle('hidden', !summary.isNewRecord);
  },
};

function syncMuteButtons() {
  const muted = game.audio.muted;
  el('btnHudMute').textContent = muted ? '🔇' : '🔊';
  el('btnMenuMute').textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
}

function renderSkinsModal() {
  const save = game.saveManager.data;
  el('skinsCoinBank').textContent = save.coins.toLocaleString();
  const grid = el('skinsGrid');
  grid.innerHTML = '';

  for (const skin of SKINS) {
    const unlocked = save.unlockedSkins.includes(skin.id);
    const equipped = save.selectedSkin === skin.id;

    const card = document.createElement('div');
    card.className = `skin-card ${equipped ? 'equipped' : ''}`;

    const previewBg = `linear-gradient(135deg, ${skin.secondary}, #060b20)`;
    card.innerHTML = `
      <div class="skin-preview" style="background:${previewBg}">
        <div class="skin-swatch" style="background:${skin.primary};color:${skin.primary};border:2px solid ${skin.visor}"></div>
        <span style="font-family:var(--font-mono);font-size:0.74rem;color:${skin.primary}">${equipped ? 'ACTIVE' : unlocked ? 'UNLOCKED' : `${skin.cost} COINS`}</span>
      </div>
      <div>
        <div class="skin-name">${skin.name}</div>
        <div class="skin-sub">${skin.subtitle}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.type = 'button';

    if (equipped) {
      btn.className = 'btn btn-ghost';
      btn.textContent = 'EQUIPPED';
      btn.disabled = true;
    } else if (unlocked) {
      btn.className = 'btn btn-secondary';
      btn.textContent = 'EQUIP';
      btn.addEventListener('click', () => {
        game.audio.playClick();
        save.selectedSkin = skin.id;
        game.saveManager.save();
        renderSkinsModal();
      });
    } else if (save.coins >= skin.cost) {
      btn.className = 'btn btn-primary';
      btn.textContent = `UNLOCK (${skin.cost})`;
      btn.addEventListener('click', () => {
        save.coins -= skin.cost;
        save.unlockedSkins.push(skin.id);
        save.selectedSkin = skin.id;
        game.saveManager.save();
        game.audio.playUnlock();
        renderSkinsModal();
        ui.showMenu(save);
      });
    } else {
      btn.className = 'btn btn-ghost';
      btn.textContent = `NEED ${skin.cost} COINS`;
      btn.disabled = true;
    }

    card.appendChild(btn);
    grid.appendChild(card);
  }
}

function syncSettingsModal() {
  const { settings } = game.saveManager.data;
  el('optMusic').checked = settings.music;
  el('optSfx').checked = settings.sfx;
  el('optShake').checked = settings.shake;
}

game = new Game(canvas, ui);
ui.showMenu(game.saveManager.data);
syncMuteButtons();
game.startLoop();

// Button bindings
el('btnStart').addEventListener('click', () => {
  game.audio.playClick();
  game.startNewRun();
});

el('btnResume').addEventListener('click', () => {
  game.audio.playClick();
  game.resume();
});

el('btnPauseRestart').addEventListener('click', () => {
  game.audio.playClick();
  game.startNewRun();
});

el('btnRestart').addEventListener('click', () => {
  game.audio.playClick();
  game.startNewRun();
});

el('btnPauseMenu').addEventListener('click', () => {
  game.audio.playClick();
  game.returnToMenu();
});

el('btnGoMenu').addEventListener('click', () => {
  game.audio.playClick();
  game.returnToMenu();
});

el('btnHudPause').addEventListener('click', () => {
  game.audio.playClick();
  if (game.state === 'playing') game.pause();
  else if (game.state === 'paused') game.resume();
});

el('btnHudMute').addEventListener('click', () => {
  game.toggleMute();
  syncMuteButtons();
});

el('btnMenuMute').addEventListener('click', () => {
  game.toggleMute();
  syncMuteButtons();
});

// Skins modal
const openSkins = () => {
  game.audio.playClick();
  renderSkinsModal();
  screens.skinsModal.classList.remove('hidden');
};
el('btnSkins').addEventListener('click', openSkins);
el('btnGoSkins').addEventListener('click', openSkins);
el('btnCloseSkins').addEventListener('click', () => {
  game.audio.playClick();
  screens.skinsModal.classList.add('hidden');
});

// How to play modal
el('btnHowTo').addEventListener('click', () => {
  game.audio.playClick();
  screens.howToModal.classList.remove('hidden');
});
el('btnCloseHowTo').addEventListener('click', () => {
  game.audio.playClick();
  screens.howToModal.classList.add('hidden');
});

// Settings modal
const openSettings = () => {
  game.audio.playClick();
  syncSettingsModal();
  screens.settingsModal.classList.remove('hidden');
};
el('btnSettings').addEventListener('click', openSettings);
el('btnPauseSettings').addEventListener('click', openSettings);

el('optMusic').addEventListener('change', (e) => {
  game.saveManager.data.settings.music = e.target.checked;
  game.saveManager.save();
  game.applySettingsToAudio();
});

el('optSfx').addEventListener('change', (e) => {
  game.saveManager.data.settings.sfx = e.target.checked;
  game.saveManager.save();
  game.applySettingsToAudio();
});

el('optShake').addEventListener('change', (e) => {
  game.saveManager.data.settings.shake = e.target.checked;
  game.saveManager.save();
});

el('btnCloseSettings').addEventListener('click', () => {
  game.audio.playClick();
  screens.settingsModal.classList.add('hidden');
});

el('btnResetSave').addEventListener('click', () => {
  const btn = el('btnResetSave');
  if (!resetArmed) {
    resetArmed = true;
    btn.textContent = 'CLICK AGAIN TO CONFIRM RESET';
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = window.setTimeout(() => {
      resetArmed = false;
      btn.textContent = 'RESET LOCAL DATA';
    }, 3000);
    return;
  }

  clearTimeout(resetConfirmTimer);
  resetArmed = false;
  btn.textContent = 'RESET LOCAL DATA';
  const fresh = game.saveManager.reset();
  game.applySettingsToAudio();
  syncSettingsModal();
  ui.showMenu(fresh);
  screens.settingsModal.classList.add('hidden');
});