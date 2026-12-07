// 1. ระบบนาฬิกาเวลาจริง
function updateClock() {
  const now = new Date();
  document.getElementById("clockTime").textContent = now.toLocaleTimeString("th-TH");
  document.getElementById("clockDate").textContent = now.toLocaleDateString("th-TH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}
setInterval(updateClock, 1000);
updateClock();

// 2. ระบบเก็บข้อมูลตารางและสถิติวันต่อเนื่อง (localStorage)
let tasks = JSON.parse(localStorage.getItem("myDisciplineTasks")) || [];
let streakData = JSON.parse(localStorage.getItem("myDisciplineStreak")) || { count: 0, lastDate: "" };
let currentFilter = "all";

function renderStreak() {
  document.getElementById("streakDisplay").textContent = `🔥 วินัยต่อเนื่อง: ${streakData.count} วัน`;
}

function completeDayStreak() {
  if (tasks.length === 0) {
    return alert("กรุณาเพิ่มรายการตารางหรือกฎก่อนบันทึกความสำเร็จครับ");
  }
  const allDone = tasks.every(t => t.done);
  if (!allDone) {
    return alert("ยังมีรายการที่ทำไม่ครบครับ ลองติ๊กให้ครบ 100% ก่อนกดบันทึกวันนะครับ!");
  }

  const todayStr = new Date().toLocaleDateString("th-TH");
  if (streakData.lastDate === todayStr) {
    return alert("วันนี้คุณกดบันทึกวินัยต่อเนื่องไปแล้วครับ สุดยอดมาก!");
  }

  streakData.count += 1;
  streakData.lastDate = todayStr;
  localStorage.setItem("myDisciplineStreak", JSON.stringify(streakData));
  renderStreak();
  alert(`ยอดเยี่ยม! บันทึกวินัยต่อเนื่องครบ ${streakData.count} วันแล้วครับ!`);
}

function setFilter(filterType) {
  currentFilter = filterType;
  document.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active"));
  document.getElementById("filter-" + filterType).classList.add("active");
  saveAndRender();
}

function saveAndRender() {
  tasks.sort((a, b) => {
    if (!a.time && !b.time) return 0;
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time.localeCompare(b.time);
  });

  localStorage.setItem("myDisciplineTasks", JSON.stringify(tasks));
  const list = document.getElementById("taskList");
  list.innerHTML = "";

  let doneCount = 0;
  tasks.forEach(item => { if (item.done) doneCount++; });

  const visibleTasks = tasks
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => currentFilter === "all" || item.type === currentFilter);

  if (visibleTasks.length === 0) {
    list.innerHTML = `<div class="empty-state">ไม่มีรายการในหมวดหมู่นี้ ลองเพิ่มรายการใหม่ด้านบนได้เลยครับ</div>`;
  } else {
    visibleTasks.forEach(({ item, idx }) => {
      const isRule = item.type === "rule";
      const li = document.createElement("li");
      if (isRule) li.classList.add("type-rule");
      if (item.done) li.classList.add("done");

      const tagHtml = isRule
        ? `<span class="tag tag-rule">กฎเหล็ก</span>`
        : `<span class="tag tag-schedule">ตารางเวลา</span>`;

      const timeHtml = item.time ? `<strong>${item.time}</strong> : ` : "";

      li.innerHTML = `
        <label style="display:flex; align-items:center; gap:10px; cursor:pointer; flex:1;">
          <input type="checkbox" ${item.done ? "checked" : ""} onchange="toggleDone(${idx})" />
          ${tagHtml}
          <span class="item-text">${timeHtml}${item.text}</span>
        </label>
        <div class="item-actions">
          <button class="edit-btn" onclick="editTask(${idx})">แก้ไข</button>
          <button class="del-btn" onclick="deleteTask(${idx})">ลบ</button>
        </div>
      `;
      list.appendChild(li);
    });
  }

  const total = tasks.length;
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  document.getElementById("totalCount").textContent = total;
  document.getElementById("doneCount").textContent = doneCount;
  document.getElementById("remainCount").textContent = total - doneCount;
  document.getElementById("percentBadge").textContent = percent + "%";
  document.getElementById("progressFill").style.width = percent + "%";
}

function addTask() {
  const type = document.getElementById("typeInput").value;
  const time = document.getElementById("timeInput").value;
  const text = document.getElementById("taskInput").value.trim();
  if (!text) return alert("กรุณาพิมพ์รายการก่อนครับ");

  tasks.push({ type, time, text, done: false });
  document.getElementById("taskInput").value = "";
  saveAndRender();
}

function editTask(index) {
  const newText = prompt("แก้ไขข้อความรายการ:", tasks[index].text);
  if (newText !== null && newText.trim() !== "") {
    tasks[index].text = newText.trim();
    saveAndRender();
  }
}

function toggleDone(index) {
  tasks[index].done = !tasks[index].done;
  saveAndRender();
}

function deleteTask(index) {
  tasks.splice(index, 1);
  saveAndRender();
}

function resetDailyChecks() {
  if (tasks.length === 0) return;
  tasks.forEach(item => item.done = false);
  saveAndRender();
}

function clearCompleted() {
  tasks = tasks.filter(item => !item.done);
  saveAndRender();
}

// 3. ระบบจับเวลาเลือกเองได้อิสระ (ชั่วโมง / นาที / วินาที)
let focusSeconds = 60;
let initialCustomSeconds = 60;
let focusInterval = null;

function getCustomInputSeconds() {
  const h = Math.max(0, Math.min(99, parseInt(document.getElementById("hourInput").value, 10) || 0));
  const m = Math.max(0, Math.min(59, parseInt(document.getElementById("minInput").value, 10) || 0));
  const s = Math.max(0, Math.min(59, parseInt(document.getElementById("secInput").value, 10) || 0));
  return (h * 3600) + (m * 60) + s;
}

function syncCustomTimer() {
  if (focusInterval) {
    clearInterval(focusInterval);
    focusInterval = null;
  }
  initialCustomSeconds = getCustomInputSeconds();
  focusSeconds = initialCustomSeconds;
  updateFocusDisplay();
}

function updateFocusDisplay() {
  const hrs = String(Math.floor(focusSeconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((focusSeconds % 3600) / 60)).padStart(2, "0");
  const secs = String(focusSeconds % 60).padStart(2, "0");
  document.getElementById("focusTimer").textContent = `${hrs}:${mins}:${secs}`;
}

function startFocus() {
  if (focusInterval) return;
  if (focusSeconds <= 0) {
    initialCustomSeconds = getCustomInputSeconds();
    focusSeconds = initialCustomSeconds;
  }
  if (focusSeconds <= 0) {
    return alert("กรุณาใส่เวลาอย่างน้อย 1 วินาทีก่อนเริ่มจับเวลาครับ");
  }

  focusInterval = setInterval(() => {
    if (focusSeconds > 0) {
      focusSeconds--;
      updateFocusDisplay();
    } else {
      clearInterval(focusInterval);
      focusInterval = null;
      alert("ครบเวลาที่ตั้งไว้แล้วครับ!");
    }
  }, 1000);
}

function pauseFocus() {
  clearInterval(focusInterval);
  focusInterval = null;
}

function resetFocus() {
  pauseFocus();
  focusSeconds = getCustomInputSeconds();
  updateFocusDisplay();
}

// เริ่มทำงานครั้งแรก
renderStreak();
saveAndRender();
syncCustomTimer();