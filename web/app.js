const cycle = ["chest", "back", "shoulders", "legs"];

const partNames = {
  chest: "胸",
  back: "背",
  shoulders: "肩",
  legs: "腿",
};

const exerciseLibrary = {
  chest: [
    { name: "杠铃卧推", sets: 4, reps: 8, rpe: 8, tip: "主训练，注意肩胛收紧" },
    { name: "上斜哑铃卧推", sets: 4, reps: 10, rpe: 7.5, tip: "偏上胸，动作底部保持控制" },
    { name: "绳索夹胸", sets: 3, reps: 12, rpe: 7, tip: "收缩峰值停 1 秒" },
    { name: "俯卧撑", sets: 3, reps: 15, rpe: 7, tip: "适合作为收尾或居家训练" },
  ],
  back: [
    { name: "引体向上", sets: 4, reps: 6, rpe: 8, tip: "先拉肩胛，再拉肘" },
    { name: "高位下拉", sets: 4, reps: 10, rpe: 7.5, tip: "感受背阔肌发力" },
    { name: "坐姿划船", sets: 4, reps: 10, rpe: 7.5, tip: "躯干稳定，不耸肩" },
    { name: "罗马尼亚硬拉", sets: 3, reps: 8, rpe: 8, tip: "后链强度高，腰背保持中立" },
  ],
  shoulders: [
    { name: "哑铃推举", sets: 4, reps: 8, rpe: 8, tip: "主练三角肌前中束" },
    { name: "侧平举", sets: 4, reps: 12, rpe: 7.5, tip: "小重量高质量" },
    { name: "面拉", sets: 3, reps: 15, rpe: 7, tip: "保护肩部，补后束" },
    { name: "俯身飞鸟", sets: 3, reps: 12, rpe: 7, tip: "后束发力，不借腰" },
  ],
  legs: [
    { name: "深蹲", sets: 4, reps: 6, rpe: 8, tip: "主训练，逐组热身" },
    { name: "腿举", sets: 4, reps: 10, rpe: 8, tip: "容量动作，别锁死膝盖" },
    { name: "保加利亚分腿蹲", sets: 3, reps: 10, rpe: 7.5, tip: "左右都算同一组" },
    { name: "腿弯举", sets: 3, reps: 12, rpe: 7, tip: "补腘绳肌，动作慢放" },
  ],
};

const storageKey = "workout-log-v1";

const els = {
  installButton: document.querySelector("#installButton"),
  currentFocus: document.querySelector("#currentFocus"),
  nextFocus: document.querySelector("#nextFocus"),
  intensityLabel: document.querySelector("#intensityLabel"),
  restLabel: document.querySelector("#restLabel"),
  workoutDate: document.querySelector("#workoutDate"),
  exerciseRows: document.querySelector("#exerciseRows"),
  addRowButton: document.querySelector("#addRowButton"),
  saveWorkoutButton: document.querySelector("#saveWorkoutButton"),
  recommendations: document.querySelector("#recommendations"),
  recommendFocusBadge: document.querySelector("#recommendFocusBadge"),
  historyList: document.querySelector("#historyList"),
  clearHistoryButton: document.querySelector("#clearHistoryButton"),
  template: document.querySelector("#exerciseRowTemplate"),
};

let deferredInstallPrompt = null;
let workouts = readWorkouts();
let draftDirty = false;

function readWorkouts() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || [];
  } catch {
    return [];
  }
}

function writeWorkouts() {
  localStorage.setItem(storageKey, JSON.stringify(workouts));
}

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function getNextPart(part) {
  if (!part) return "chest";
  const index = cycle.indexOf(part);
  return cycle[(index + 1) % cycle.length];
}

function getDominantPart(items) {
  const totals = items.reduce((acc, item) => {
    acc[item.part] = (acc[item.part] || 0) + Number(item.sets || 0);
    return acc;
  }, {});

  return Object.entries(totals).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

function calculateAnalysis(items) {
  if (!items.length) {
    return {
      focus: null,
      next: getNextPart(workouts[0]?.analysis?.focus),
      intensity: "待评估",
      rest: "先记录训练",
      totalSets: 0,
      volume: 0,
    };
  }

  const focus = getDominantPart(items);
  const totalSets = items.reduce((sum, item) => sum + Number(item.sets || 0), 0);
  const volume = items.reduce((sum, item) => {
    return sum + Number(item.sets || 0) * Number(item.reps || 0) * Number(item.weight || 0);
  }, 0);
  const weightedRpe = items.reduce((sum, item) => sum + Number(item.rpe || 0) * Number(item.sets || 0), 0);
  const avgRpe = totalSets ? weightedRpe / totalSets : 0;
  const hardSets = items.reduce((sum, item) => sum + (Number(item.rpe || 0) >= 8 ? Number(item.sets || 0) : 0), 0);
  const score = totalSets * avgRpe + hardSets * 4 + volume / 650;

  let intensity = "中等";
  let rest = "建议休息 24-48 小时；如果同部位仍酸痛，下一练降低重量或减少 1-2 组。";

  if (score < 58) {
    intensity = "偏轻";
    rest = "建议休息 12-24 小时；下一次可以按计划推进，或给主项增加 1 组。";
  } else if (score > 118 || avgRpe >= 8.5 || hardSets >= 10) {
    intensity = "偏高";
    rest = "建议休息 48-72 小时；睡眠和碳水优先，下一次同部位避免冲极限。";
  }

  return {
    focus,
    next: getNextPart(focus),
    intensity,
    rest,
    totalSets,
    volume,
    avgRpe,
  };
}

function createOption(value, text) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = text;
  return option;
}

function fillExerciseOptions(select, part, selectedName) {
  select.replaceChildren();
  exerciseLibrary[part].forEach((exercise) => {
    select.append(createOption(exercise.name, exercise.name));
  });
  if (selectedName) select.value = selectedName;
}

function markDraftDirty() {
  draftDirty = true;
}

function addExerciseRow(seed = {}, options = {}) {
  if (options.dirty) markDraftDirty();

  const node = els.template.content.firstElementChild.cloneNode(true);
  const partSelect = node.querySelector(".part-select");
  const exerciseSelect = node.querySelector(".exercise-select");
  const setsInput = node.querySelector(".sets-input");
  const repsInput = node.querySelector(".reps-input");
  const weightInput = node.querySelector(".weight-input");
  const rpeInput = node.querySelector(".rpe-input");

  cycle.forEach((part) => partSelect.append(createOption(part, partNames[part])));

  const part = seed.part || getNextPart(workouts[0]?.analysis?.focus);
  const exercise = seed.exercise || exerciseLibrary[part][0];
  partSelect.value = part;
  fillExerciseOptions(exerciseSelect, part, seed.exercise || exercise.name);
  setsInput.value = seed.sets ?? exercise.sets;
  repsInput.value = seed.reps ?? exercise.reps;
  weightInput.value = seed.weight ?? 0;
  rpeInput.value = seed.rpe ?? exercise.rpe;

  partSelect.addEventListener("change", () => {
    markDraftDirty();
    const firstExercise = exerciseLibrary[partSelect.value][0];
    fillExerciseOptions(exerciseSelect, partSelect.value, firstExercise.name);
    setsInput.value = firstExercise.sets;
    repsInput.value = firstExercise.reps;
    rpeInput.value = firstExercise.rpe;
    updateLiveSummary();
  });

  node.querySelector(".remove-row").addEventListener("click", () => {
    markDraftDirty();
    node.remove();
    if (!els.exerciseRows.children.length) addExerciseRow();
    updateLiveSummary();
  });

  node.addEventListener("input", () => {
    markDraftDirty();
    updateLiveSummary();
  });
  node.addEventListener("change", () => {
    markDraftDirty();
    updateLiveSummary();
  });
  els.exerciseRows.append(node);
  updateLiveSummary();
}

function collectRows() {
  return Array.from(els.exerciseRows.querySelectorAll(".exercise-row")).map((row) => ({
    part: row.querySelector(".part-select").value,
    exercise: row.querySelector(".exercise-select").value,
    sets: Number(row.querySelector(".sets-input").value || 0),
    reps: Number(row.querySelector(".reps-input").value || 0),
    weight: Number(row.querySelector(".weight-input").value || 0),
    rpe: Number(row.querySelector(".rpe-input").value || 0),
  })).filter((item) => item.sets > 0 && item.reps > 0);
}

function collectDraft() {
  return draftDirty ? collectRows() : [];
}

function updateLiveSummary() {
  const items = collectDraft();
  const analysis = calculateAnalysis(items);
  const lastFocus = workouts[0]?.analysis?.focus || null;
  const next = analysis.focus ? analysis.next : getNextPart(lastFocus);

  els.currentFocus.textContent = analysis.focus ? partNames[analysis.focus] : "待记录";
  els.nextFocus.textContent = partNames[next];
  els.intensityLabel.textContent = analysis.intensity;
  els.restLabel.textContent = analysis.rest.replace("建议休息 ", "");
  renderRecommendations(next);
}

function renderRecommendations(part) {
  els.recommendFocusBadge.textContent = partNames[part];
  els.recommendations.replaceChildren();

  exerciseLibrary[part].forEach((exercise) => {
    const card = document.createElement("article");
    card.className = "recommendation-card";
    card.innerHTML = `
      <div>
        <strong>${exercise.name}</strong>
        <small>${exercise.sets} 组 x ${exercise.reps} 次，RPE ${exercise.rpe}。${exercise.tip}</small>
      </div>
    `;
    const button = document.createElement("button");
    button.className = "chip-button";
    button.type = "button";
    button.textContent = "加入";
    button.addEventListener("click", () => addExerciseRow({
      part,
      exercise: exercise.name,
      sets: exercise.sets,
      reps: exercise.reps,
      rpe: exercise.rpe,
      weight: 0,
    }, { dirty: true }));
    card.append(button);
    els.recommendations.append(card);
  });
}

function saveWorkout() {
  const items = collectRows();
  if (!items.length) return;

  const analysis = calculateAnalysis(items);
  workouts.unshift({
    id: crypto.randomUUID(),
    date: els.workoutDate.value || todayString(),
    items,
    analysis,
  });
  writeWorkouts();
  renderHistory();
  resetDraft(analysis.next);
}

function resetDraft(nextPart = "chest") {
  els.exerciseRows.replaceChildren();
  draftDirty = false;
  addExerciseRow({ part: nextPart });
}

function deleteWorkout(id) {
  workouts = workouts.filter((workout) => workout.id !== id);
  writeWorkouts();
  renderHistory();
  updateLiveSummary();
}

function renderHistory() {
  els.historyList.replaceChildren();

  if (!workouts.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "还没有保存过训练。保存第一次训练后，这里会显示历史记录和恢复建议。";
    els.historyList.append(empty);
    return;
  }

  workouts.forEach((workout) => {
    const card = document.createElement("article");
    card.className = "history-card";
    const itemText = workout.items.map((item) => {
      const weightText = item.weight ? `，${item.weight}kg` : "";
      return `<li>${partNames[item.part]} · ${item.exercise}: ${item.sets} 组 x ${item.reps} 次${weightText}，RPE ${item.rpe}</li>`;
    }).join("");

    card.innerHTML = `
      <header>
        <div>
          <strong>${workout.date} · ${partNames[workout.analysis.focus]}日</strong>
          <div class="history-meta">${workout.analysis.intensity}强度 · ${workout.analysis.totalSets} 组 · 下一练 ${partNames[workout.analysis.next]}</div>
        </div>
      </header>
      <ul>${itemText}</ul>
    `;

    const button = document.createElement("button");
    button.className = "ghost-button";
    button.type = "button";
    button.textContent = "删除";
    button.addEventListener("click", () => deleteWorkout(workout.id));
    card.querySelector("header").append(button);
    els.historyList.append(card);
  });
}

function clearHistory() {
  if (!workouts.length) return;
  const confirmed = confirm("确定清空所有训练历史吗？");
  if (!confirmed) return;
  workouts = [];
  writeWorkouts();
  renderHistory();
  updateLiveSummary();
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  els.installButton.hidden = false;
});

els.installButton.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
});

els.addRowButton.addEventListener("click", () => addExerciseRow({}, { dirty: true }));
els.saveWorkoutButton.addEventListener("click", saveWorkout);
els.clearHistoryButton.addEventListener("click", clearHistory);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

els.installButton.hidden = true;
els.workoutDate.value = todayString();
renderHistory();
resetDraft(getNextPart(workouts[0]?.analysis?.focus));
