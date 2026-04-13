// ── STATE ──
let stories = [];
let editId = null;
let ejConfig = {};

// ── INIT ──
function init() {
  loadData();
  setDefaultDate();
  renderDashboard();
  startChecker();
  checkNotifStatus();
}

function loadData() {
  try {
    const raw = localStorage.getItem('ig_stories');
    stories = raw ? JSON.parse(raw) : [];
  } catch(e) { stories = []; }
  try {
    const raw = localStorage.getItem('ig_ej_config');
    if (raw) {
      ejConfig = JSON.parse(raw);
      document.getElementById('ej-service').value  = ejConfig.service  || '';
      document.getElementById('ej-template').value = ejConfig.template || '';
      document.getElementById('ej-pubkey').value   = ejConfig.pubkey   || '';
      document.getElementById('ej-email').value    = ejConfig.email    || '';
    }
  } catch(e) {}
}

function setDefaultDate() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  document.getElementById('schedule-date').value = now.toISOString().slice(0,10);
}

// ── NAVIGATION ──
function switchPanel(name, el) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-' + name).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
  if (name === 'dashboard') renderDashboard();
}

// ── FILE HANDLING ──
let previewDataUrl = null;

function handleFile(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    previewDataUrl = e.target.result;
    document.getElementById('preview-img').src = previewDataUrl;
    document.getElementById('preview-wrap').style.display = 'block';
    document.getElementById('upload-placeholder').style.display = 'none';
    document.getElementById('phone-bg').style.backgroundImage = `url('${previewDataUrl}')`;
  };
  reader.readAsDataURL(file);
}

function removeImage(e) {
  e.stopPropagation();
  previewDataUrl = null;
  document.getElementById('preview-img').src = '';
  document.getElementById('preview-wrap').style.display = 'none';
  document.getElementById('upload-placeholder').style.display = 'block';
  document.getElementById('phone-bg').style.backgroundImage = '';
  document.getElementById('file-input').value = '';
}

// ── CAPTION LIVE PREVIEW ──
function updateCaption() {
  const val = document.getElementById('caption').value;
  document.getElementById('char-count').textContent = val.length;
  const preview = val || 'Ton texte apparaît ici...';
  document.getElementById('phone-caption').textContent = preview.slice(0, 120);
}

// ── SAVE STORY ──
function saveStory() {
  const dateVal  = document.getElementById('schedule-date').value;
  const timeVal  = document.getElementById('schedule-time').value;
  const caption  = document.getElementById('caption').value.trim();
  const remind   = parseInt(document.getElementById('remind-before').value);
  const tags     = document.getElementById('tags').value.trim();
  const note     = document.getElementById('note').value.trim();

  if (!dateVal || !timeVal) { showToast('Choisis une date et une heure'); return; }

  const scheduledAt = new Date(`${dateVal}T${timeVal}`).getTime();
  if (scheduledAt <= Date.now()) { showToast('La date doit être dans le futur'); return; }

  const story = {
    id:          editId || Date.now().toString(),
    caption,
    scheduledAt,
    remindBefore: remind,
    tags,
    note,
    image:       previewDataUrl,
    notified:    false,
    createdAt:   Date.now()
  };

  if (editId) {
    stories = stories.map(s => s.id === editId ? story : s);
    editId = null;
  } else {
    stories.push(story);
  }

  persist();
  scheduleNotification(story);
  resetForm();
  showToast('Story programmée ✓');
  switchPanel('dashboard', document.querySelector('[data-panel="dashboard"]'));
}

// ── RESET FORM ──
function resetForm() {
  document.getElementById('caption').value = '';
  document.getElementById('tags').value    = '';
  document.getElementById('note').value    = '';
  document.getElementById('char-count').textContent = '0';
  document.getElementById('phone-caption').textContent = 'Ton texte apparaît ici...';
  previewDataUrl = null;
  document.getElementById('preview-img').src = '';
  document.getElementById('preview-wrap').style.display = 'none';
  document.getElementById('upload-placeholder').style.display = 'block';
  document.getElementById('phone-bg').style.backgroundImage = '';
  document.getElementById('file-input').value = '';
  document.getElementById('remind-before').value = '15';
  setDefaultDate();
  editId = null;
}

// ── DASHBOARD ──
function renderDashboard() {
  const now    = Date.now();
  const filter = document.getElementById('filter-status')?.value || 'all';

  const upcoming = stories.filter(s => s.scheduledAt > now);
  const soon     = stories.filter(s => s.scheduledAt > now && s.scheduledAt - now < 86400000);
  const past     = stories.filter(s => s.scheduledAt <= now);

  document.getElementById('stat-total').textContent    = stories.length;
  document.getElementById('stat-upcoming').textContent = upcoming.length;
  document.getElementById('stat-soon').textContent     = soon.length;
  document.getElementById('stat-past').textContent     = past.length;

  let filtered = stories;
  if (filter === 'scheduled') filtered = upcoming.filter(s => s.scheduledAt - now >= 86400000);
  if (filter === 'soon')      filtered = soon;
  if (filter === 'past')      filtered = past;

  if (!filtered.length) {
    document.getElementById('story-list').innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4"/></svg>
        <p>Aucune story ici.</p>
      </div>`;
    return;
  }

  const sorted = [...filtered].sort((a,b) => a.scheduledAt - b.scheduledAt);
  document.getElementById('story-list').innerHTML = `<div class="story-grid">${sorted.map(storyCard).join('')}</div>`;
}

function storyCard(s) {
  const now   = Date.now();
  const isPast = s.scheduledAt < now;
  const isSoon = !isPast && (s.scheduledAt - now < 86400000);
  const badgeClass = isPast ? 'badge-past' : isSoon ? 'badge-soon' : 'badge-scheduled';
  const badgeLabel = isPast ? 'Passée' : isSoon ? 'Bientôt' : 'Programmée';
  const d    = new Date(s.scheduledAt);
  const date = d.toLocaleDateString('fr-FR', {day:'2-digit', month:'short'}) + ' · ' +
               d.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});

  return `<div class="story-card">
    <div class="story-thumb">
      ${s.image
        ? `<img src="${s.image}" alt="">`
        : `<div class="story-thumb-empty">📷</div>`}
    </div>
    <div class="story-body">
      <span class="badge ${badgeClass}">${badgeLabel}</span>
      <div class="story-date">${date}</div>
      <div class="story-caption">${s.caption || '<em>Pas de texte</em>'}</div>
    </div>
    <div class="story-actions">
      <button class="btn-sm" onclick="viewStory('${s.id}')">Voir</button>
      <button class="btn-sm" onclick="editStory('${s.id}')">Éditer</button>
      <button class="btn-sm danger" onclick="deleteStory('${s.id}')">Sup.</button>
    </div>
  </div>`;
}

// ── VIEW / EDIT / DELETE ──
function viewStory(id) {
  const s = stories.find(x => x.id === id);
  if (!s) return;
  const d    = new Date(s.scheduledAt);
  const date = d.toLocaleDateString('fr-FR', {weekday:'long', day:'2-digit', month:'long', year:'numeric'}) +
               ' à ' + d.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});

  document.getElementById('modal-box').innerHTML = `
    ${s.image ? `<img src="${s.image}" alt="">` : ''}
    <div class="modal-date">${date}</div>
    <div class="modal-caption">${s.caption || '<em style="color:#555">Pas de texte</em>'}</div>
    ${s.tags ? `<div style="font-size:12px;color:#555;margin-top:8px">Tags : ${s.tags}</div>` : ''}
    ${s.note ? `<div style="font-size:12px;color:#555;margin-top:4px">Note : ${s.note}</div>` : ''}
    <div class="modal-actions">
      <button class="btn-primary" onclick="copyCaption('${id}')">Copier le texte</button>
      <button class="btn-secondary" onclick="closeModal()">Fermer</button>
    </div>`;
  document.getElementById('modal-overlay').classList.add('open');
}

function copyCaption(id) {
  const s = stories.find(x => x.id === id);
  if (s?.caption) {
    navigator.clipboard.writeText(s.caption);
    showToast('Texte copié dans le presse-papiers ✓');
  }
}

function closeModal(e) {
  if (!e || e.target === document.getElementById('modal-overlay')) {
    document.getElementById('modal-overlay').classList.remove('open');
  }
}

function editStory(id) {
  const s = stories.find(x => x.id === id);
  if (!s) return;
  editId = id;
  document.getElementById('caption').value = s.caption || '';
  document.getElementById('tags').value    = s.tags    || '';
  document.getElementById('note').value    = s.note    || '';
  document.getElementById('remind-before').value = s.remindBefore || 15;
  updateCaption();

  const d = new Date(s.scheduledAt);
  document.getElementById('schedule-date').value = d.toISOString().slice(0,10);
  document.getElementById('schedule-time').value = d.toTimeString().slice(0,5);

  if (s.image) {
    previewDataUrl = s.image;
    document.getElementById('preview-img').src = s.image;
    document.getElementById('preview-wrap').style.display = 'block';
    document.getElementById('upload-placeholder').style.display = 'none';
    document.getElementById('phone-bg').style.backgroundImage = `url('${s.image}')`;
  }
  switchPanel('add', document.querySelector('[data-panel="add"]'));
}

function deleteStory(id) {
  if (!confirm('Supprimer cette story ?')) return;
  stories = stories.filter(s => s.id !== id);
  persist();
  renderDashboard();
  showToast('Story supprimée');
}

function clearAll() {
  if (!confirm('Supprimer TOUTES les stories ? Cette action est irréversible.')) return;
  stories = [];
  persist();
  renderDashboard();
  showToast('Toutes les stories supprimées');
}

// ── PERSIST ──
function persist() {
  try { localStorage.setItem('ig_stories', JSON.stringify(stories)); } catch(e) {}
}

// ── EMAILJS ──
function saveEmailJS() {
  ejConfig = {
    service:  document.getElementById('ej-service').value.trim(),
    template: document.getElementById('ej-template').value.trim(),
    pubkey:   document.getElementById('ej-pubkey').value.trim(),
    email:    document.getElementById('ej-email').value.trim()
  };
  localStorage.setItem('ig_ej_config', JSON.stringify(ejConfig));
  showToast('Configuration EmailJS sauvegardée ✓');
}

function testEmail() {
  if (!ejConfig.service) { showToast('Configure d\'abord EmailJS ci-dessus'); return; }
  sendEmailReminder({
    caption: 'Ceci est un email de test depuis Story Planner.',
    scheduledAt: Date.now() + 60000
  });
}

function sendEmailReminder(story) {
  if (!document.getElementById('toggle-email')?.checked) return;
  if (!ejConfig.service || !ejConfig.template || !ejConfig.pubkey) return;

  const d = new Date(story.scheduledAt);
  const dateStr = d.toLocaleString('fr-FR');

  if (window.emailjs) {
    dispatchEmail(dateStr, story);
    return;
  }

  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
  script.onload = () => {
    window.emailjs.init({ publicKey: ejConfig.pubkey });
    dispatchEmail(dateStr, story);
  };
  document.head.appendChild(script);
}

function dispatchEmail(dateStr, story) {
  window.emailjs.send(ejConfig.service, ejConfig.template, {
    to_email:      ejConfig.email,
    story_date:    dateStr,
    story_caption: story.caption || '(pas de texte)',
  })
  .then(() => showToast('Email envoyé ✓'))
  .catch(() => showToast('Erreur email — vérifie ta configuration'));
}

// ── BROWSER NOTIFICATIONS ──
function requestNotif() {
  if (!('Notification' in window)) { showToast('Notifications non supportées dans ce navigateur'); return; }
  Notification.requestPermission().then(perm => {
    if (perm === 'granted') {
      showToast('Notifications activées ✓');
      document.getElementById('notif-btn').innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        Notifications actives`;
    } else {
      showToast('Permission refusée — vérifie les réglages du navigateur');
    }
  });
}

function checkNotifStatus() {
  if ('Notification' in window && Notification.permission === 'granted') {
    document.getElementById('notif-btn').innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
      Notifications actives`;
  }
}

function scheduleNotification(story) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (!document.getElementById('toggle-browser')?.checked) return;
  const delay = story.scheduledAt - story.remindBefore * 60000 - Date.now();
  if (delay > 0 && delay < 2147483647) {
    setTimeout(() => {
      new Notification('⏰ Story Instagram à poster !', {
        body: story.caption ? story.caption.slice(0,80) + '…' : 'Heure de poster ta story',
        icon: 'https://www.instagram.com/favicon.ico',
        tag: story.id
      });
    }, delay);
  }
}

// ── BACKGROUND CHECKER (checks every 30s) ──
function startChecker() {
  setInterval(() => {
    const now = Date.now();
    let changed = false;
    stories.forEach(s => {
      if (!s.notified && s.scheduledAt - s.remindBefore * 60000 <= now) {
        s.notified = true;
        changed = true;
        triggerReminder(s);
      }
    });
    if (changed) { persist(); renderDashboard(); }
  }, 30000);
}

function triggerReminder(story) {
  if (document.getElementById('toggle-browser')?.checked && Notification.permission === 'granted') {
    const d = new Date(story.scheduledAt);
    new Notification('⏰ Story à poster !', {
      body: `${d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})} — ${story.caption?.slice(0,60) || 'Pas de texte'}`,
      icon: 'https://www.instagram.com/favicon.ico',
      tag: 'remind-' + story.id
    });
  }
  sendEmailReminder(story);
}

// ── EXPORT ──
function exportData() {
  const blob = new Blob([JSON.stringify(stories, null, 2)], { type: 'application/json' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = `stories_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  showToast('Export téléchargé');
}

// ── TOAST ──
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 3000);
}

// ── KEYBOARD SHORTCUTS ──
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

// ── START ──
init();
