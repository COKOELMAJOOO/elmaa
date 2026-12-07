const TASKS_STORAGE_KEY = 'discipline_tasks_v1';
const STREAK_STORAGE_KEY = 'discipline_streak_v1';
const CHARACTER_STORAGE_KEY = 'discipline_character_v1';

const CHARACTER_TIERS = {
  great: {
    label: 'ดีเยี่ยม',
    speech: 'ดีเยี่ยม',
    badgeClass: 'great'
  },
  okay: {
    label: 'โอเค',
    speech: 'โอเค',
    badgeClass: 'okay'
  },
  bad: {
    label: 'ยอดแย่',
    speech: 'ยอดแย่',
    badgeClass: 'bad'
  }
};

let tasks = loadTasks();
let streakCount = loadStreak();
let currentFilter = 'all';
let characterState = loadCharacterState();
let activeTier = 'bad';

// จับเวลาตามใจ
let timerInterval = null;
let remainingSeconds = 60;

function loadTasks() {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
}

function loadStreak() {
  const val = parseInt(localStorage.getItem(STREAK_STORAGE_KEY) || '0', 10);
  return Number.isNaN(val) ? 0 : val;
}

function saveStreak() {
  localStorage.setItem(STREAK_STORAGE_KEY, String(streakCount));
}

function renderStreak() {
  const el = document.getElementById('streakDisplay');
  if (el) {
    el.textContent = `🔥 วินัยต่อเนื่อง: ${streakCount} วัน`;
  }
}

function completeDayStreak() {
  streakCount += 1;
  saveStreak();
  renderStreak();
}

function addTask() {
  const typeEl = document.getElementById('typeInput');
  const timeEl = document.getElementById('timeInput');
  const titleEl = document.getElementById('taskInput');
  if (!titleEl) return;

  const title = titleEl.value.trim();
  if (!title) {
    titleEl.focus();
    return;
  }

  tasks.push({
    id: Date.now(),
    type: typeEl ? typeEl.value : 'schedule',
    time: timeEl ? timeEl.value : '',
    title,
    done: false
  });

  titleEl.value = '';
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map((item) =>
    item.id === id ? { ...item, done: !item.done } : item
  );
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((item) => item.id !== id);
  saveTasks();
  renderTasks();
}

function resetDailyChecks() {
  tasks = tasks.map((item) => ({ ...item, done: false }));
  saveTasks();
  renderTasks();
}

function clearCompleted() {
  tasks = tasks.filter((item) => !item.done);
  saveTasks();
  renderTasks();
}

function setFilter(filter) {
  currentFilter = filter;
  ['all', 'schedule', 'rule'].forEach((key) => {
    const btn = document.getElementById(`filter-${key}`);
    if (btn) {
      btn.classList.toggle('active', key === filter);
    }
  });
  renderTasks();
}

function renderSummary() {
  const totalCount = tasks.length;
  const doneCount = tasks.filter((t) => t.done).length;
  const remainCount = totalCount - doneCount;
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const totalEl = document.getElementById('totalCount');
  const doneEl = document.getElementById('doneCount');
  const remainEl = document.getElementById('remainCount');
  const badgeEl = document.getElementById('percentBadge');
  const fillEl = document.getElementById('progressFill');

  if (totalEl) totalEl.textContent = String(totalCount);
  if (doneEl) doneEl.textContent = String(doneCount);
  if (remainEl) remainEl.textContent = String(remainCount);
  if (badgeEl) badgeEl.textContent = `${percent}%`;
  if (fillEl) fillEl.style.width = `${percent}%`;

  updateCharacterAssistant(doneCount, totalCount);
}

function renderTasks() {
  const listEl = document.getElementById('taskList');
  if (!listEl) {
    renderSummary();
    return;
  }

  const filtered = tasks.filter((item) => {
    if (currentFilter === 'all') return true;
    return item.type === currentFilter;
  });

  listEl.innerHTML = '';

  if (filtered.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'ไม่มีรายการในหมวดหมู่นี้ ลองเพิ่มรายการใหม่ด้านบนได้เลยครับ';
    listEl.appendChild(empty);
  } else {
    filtered.forEach((item) => {
      const li = document.createElement('li');
      li.className = `task-item${item.done ? ' done' : ''}`;

      const left = document.createElement('div');
      left.className = 'task-left';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-checkbox';
      checkbox.checked = Boolean(item.done);
      checkbox.onchange = () => toggleTask(item.id);

      const badge = document.createElement('span');
      badge.className = `task-badge${item.type === 'rule' ? ' rule' : ''}`;
      badge.textContent = item.type === 'rule' ? 'กฎเหล็ก' : 'ตารางเวลา';

      const title = document.createElement('span');
      title.className = 'task-title';
      title.textContent = item.title;

      left.appendChild(checkbox);
      left.appendChild(badge);

      if (item.time) {
        const timeSpan = document.createElement('span');
        timeSpan.className = 'task-time';
        timeSpan.textContent = item.time;
        left.appendChild(timeSpan);
      }

      left.appendChild(title);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-task-btn';
      delBtn.title = 'ลบรายการ';
      delBtn.textContent = '✕';
      delBtn.onclick = () => deleteTask(item.id);

      li.appendChild(left);
      li.appendChild(delBtn);
      listEl.appendChild(li);
    });
  }

  renderSummary();
}

// นาฬิกาปัจจุบัน
function updateClock() {
  const now = new Date();
  const timeEl = document.getElementById('clockTime');
  const dateEl = document.getElementById('clockDate');

  if (timeEl) {
    timeEl.textContent = now.toLocaleTimeString('th-TH', { hour12: false });
  }
  if (dateEl) {
    dateEl.textContent = now.toLocaleDateString('th-TH', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}

// จับเวลาตามใจ
function formatHMS(totalSec) {
  const s = Math.max(0, totalSec);
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

function renderTimer() {
  const el = document.getElementById('focusTimer');
  if (el) {
    el.textContent = formatHMS(remainingSeconds);
  }
}

function syncCustomTimer() {
  if (timerInterval) return;
  const h = Math.max(0, parseInt(document.getElementById('hourInput')?.value || '0', 10) || 0);
  const m = Math.max(0, parseInt(document.getElementById('minInput')?.value || '0', 10) || 0);
  const s = Math.max(0, parseInt(document.getElementById('secInput')?.value || '0', 10) || 0);
  remainingSeconds = h * 3600 + m * 60 + s;
  renderTimer();
}

function startFocus() {
  if (timerInterval) return;
  if (remainingSeconds <= 0) {
    syncCustomTimer();
    if (remainingSeconds <= 0) return;
  }
  timerInterval = setInterval(() => {
    if (remainingSeconds > 0) {
      remainingSeconds -= 1;
      renderTimer();
    } else {
      pauseFocus();
    }
  }, 1000);
}

function pauseFocus() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function resetFocus() {
  pauseFocus();
  syncCustomTimer();
}

// ระบบผู้ช่วยตัวการ์ตูน
function loadCharacterState() {
  try {
    const raw = localStorage.getItem(CHARACTER_STORAGE_KEY);
    if (!raw) {
      return {
        images: { great: '', okay: '', bad: '' },
        thresholds: { target: 5, great: 5, okay: 3, badMax: 0 }
      };
    }
    const parsed = JSON.parse(raw);
    return {
      images: {
        great: parsed?.images?.great || '',
        okay: parsed?.images?.okay || '',
        bad: parsed?.images?.bad || ''
      },
      thresholds: {
        target: Math.max(1, parseInt(parsed?.thresholds?.target ?? 5, 10) || 5),
        great: Math.max(1, parseInt(parsed?.thresholds?.great ?? 5, 10) || 5),
        okay: Math.max(1, parseInt(parsed?.thresholds?.okay ?? 3, 10) || 3),
        badMax: Math.max(0, parseInt(parsed?.thresholds?.badMax ?? 0, 10) || 0)
      }
    };
  } catch (e) {
    return {
      images: { great: '', okay: '', bad: '' },
      thresholds: { target: 5, great: 5, okay: 3, badMax: 0 }
    };
  }
}

function saveCharacterState() {
  try {
    localStorage.setItem(CHARACTER_STORAGE_KEY, JSON.stringify(characterState));
  } catch (e) {
    alert('รูปภาพมีขนาดใหญ่เกินพื้นที่เก็บในเบราว์เซอร์ ลองเลือกรูปที่เล็กลงดูครับ');
  }
}

function syncThresholdInputs() {
  const t = characterState.thresholds;
  const targetEl = document.getElementById('goalTargetInput');
  const greatEl = document.getElementById('greatReqInput');
  const okayEl = document.getElementById('okayReqInput');
  const badEl = document.getElementById('badMaxInput');

  if (targetEl) targetEl.value = String(t.target);
  if (greatEl) greatEl.value = String(t.great);
  if (okayEl) okayEl.value = String(t.okay);
  if (badEl) badEl.value = String(t.badMax);
}

function updateCharacterThresholds() {
  const targetVal = Math.max(1, parseInt(document.getElementById('goalTargetInput')?.value || '5', 10) || 5);
  let greatVal = Math.max(1, parseInt(document.getElementById('greatReqInput')?.value || '5', 10) || 5);
  let okayVal = Math.max(1, parseInt(document.getElementById('okayReqInput')?.value || '3', 10) || 3);
  const badVal = Math.max(0, parseInt(document.getElementById('badMaxInput')?.value || '0', 10) || 0);

  if (okayVal > greatVal) {
    okayVal = greatVal;
  }

  characterState.thresholds = {
    target: targetVal,
    great: greatVal,
    okay: okayVal,
    badMax: badVal
  };

  saveCharacterState();
  renderSummary();
}

function syncGoalToTotalTasks() {
  const count = Math.max(1, tasks.length);
  const okaySuggest = Math.max(1, Math.ceil(count * 0.6));

  characterState.thresholds = {
    target: count,
    great: count,
    okay: Math.min(count, okaySuggest),
    badMax: 0
  };

  syncThresholdInputs();
  saveCharacterState();
  renderSummary();
}

function resolveTier(doneCount) {
  const { great, okay, badMax } = characterState.thresholds;
  if (doneCount >= great) return 'great';
  if (doneCount <= badMax) return 'bad';
  if (doneCount >= okay) return 'okay';
  return 'bad';
}

function selectCharacterTier(tier) {
  if (!CHARACTER_TIERS[tier]) return;
  activeTier = tier;
  renderCharacterView();
}

function updateCharacterAssistant(doneCount = 0, totalCount = 0) {
  const safeDone = Number(doneCount) || 0;
  const safeTotal = Number(totalCount) || 0;
  activeTier = resolveTier(safeDone);
  renderCharacterView(safeDone, safeTotal);
}

function renderCharacterView(doneCount = 0, totalCount = 0) {
  const info = CHARACTER_TIERS[activeTier] || CHARACTER_TIERS.bad;
  const imgSrc = characterState.images[activeTier] || '';
  const targetRef = characterState.thresholds.target;

  const badgeEl = document.getElementById('characterMoodBadge');
  const speechEl = document.getElementById('characterSpeech');
  const scoreEl = document.getElementById('characterScoreText');
  const slotLabelEl = document.getElementById('currentSlotLabel');
  const imgEl = document.getElementById('characterImage');
  const placeholderEl = document.getElementById('characterPlaceholder');
  const dropzoneEl = document.getElementById('characterDropzone');

  if (badgeEl) {
    badgeEl.textContent = info.label;
    badgeEl.className = `character-mood-badge ${info.badgeClass}`;
  }

  if (speechEl) {
    speechEl.textContent = info.speech;
  }

  if (scoreEl) {
    scoreEl.textContent = `ทำสำเร็จ ${doneCount} / เป้า ${targetRef} (ตาราง ${totalCount} ข้อ)`;
  }

  if (slotLabelEl) {
    slotLabelEl.textContent = info.label;
  }

  if (imgEl && placeholderEl && dropzoneEl) {
    if (imgSrc) {
      imgEl.src = imgSrc;
      imgEl.classList.remove('hidden');
      placeholderEl.classList.add('hidden');
      dropzoneEl.classList.add('has-image');
    } else {
      imgEl.removeAttribute('src');
      imgEl.classList.add('hidden');
      placeholderEl.classList.remove('hidden');
      dropzoneEl.classList.remove('has-image');
    }
  }

  ['great', 'okay', 'bad'].forEach((tierKey) => {
    const btn = document.getElementById(`tierBtn-${tierKey}`);
    if (btn) {
      btn.classList.toggle('active', tierKey === activeTier);
    }
  });
}

function removeCharacterImage() {
  characterState.images[activeTier] = '';
  saveCharacterState();
  renderCharacterView();
}

document.addEventListener('DOMContentLoaded', () => {
  syncThresholdInputs();

  const fileInput = document.getElementById('characterImageInput');
  if (fileInput) {
    fileInput.addEventListener('change', (event) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          characterState.images[activeTier] = reader.result;
          saveCharacterState();
          renderCharacterView();
        }
      };
      reader.readAsDataURL(file);
      event.target.value = '';
    });
  }

  renderStreak();
  renderTasks();
  updateClock();
  setInterval(updateClock, 1000);
  syncCustomTimer();
});
