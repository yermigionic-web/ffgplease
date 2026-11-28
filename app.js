const DEFAULT_NAME = "김건운";
const MOOD_FILE = {
  neutral: ["neutral", "n"],
  approve: ["approve", "a"],
  reject: ["reject", "r"],
};
const TIMING = {
  enterDelay: 40,
  exitDuration: 380,
  reactDelay: 480,
  readCorrect: 820,
  readWrong: 640,
};

const state = {
  playerName: DEFAULT_NAME,
  dayIdx: 0,
  docIdx: 0,
  strikes: 0,
  approveCount: 0,
  rejectCount: 0,
  wrongApprove: 0,
  wrongReject: 0,
  locked: true,
  ended: false,
  survived: false,
  muted: false,
  started: false,
  pendingAction: null,
};

const BGM_FILES = {
  main: "bgm/bgm-main.mp3",
  danger: "bgm/bgm-danger.mp3",
  ending: "bgm/bgm-ending.mp3",
  great: "bgm/bgm-great.mp3",
};
const BGM_VOLUME = 0.3;
const BGM_FADE = 0.8;

let audioCtx = null;
let masterGain = null;
let noiseBuffer = null;
let bgmSlots = null;
let bgmActive = 0;
let bgmName = null;
let bgmFadeSerial = 0;
let bgmUnlocked = false;

const $ = (id) => document.getElementById(id);

function fmt(text) {
  return String(text ?? "").split("{name}").join(state.playerName);
}

function withObj(name) {
  const code = name.charCodeAt(name.length - 1);
  if (code < 0xAC00 || code > 0xD7A3) return `${name}를`;
  return (code - 0xAC00) % 28 > 0 ? `${name}을` : `${name}를`;
}

function characterOf(ref) {
  if (ref && typeof ref === "object") {
    const key = ref.charKey;
    const meta = CHARACTERS[key] || {};
    return {
      id: key,
      name: ref.char || meta.name || key || "승조원",
      rank: ref.rank || meta.rank || "승조원",
    };
  }
  const meta = CHARACTERS[ref] || {};
  return {
    id: ref,
    name: meta.name || ref || "승조원",
    rank: meta.rank || "승조원",
  };
}

function spriteFileKey(charKey) {
  const meta = CHARACTERS[charKey];
  return (meta && meta.file) || charKey;
}

function spriteSrc(charKey, mood) {
  const pair = MOOD_FILE[mood] || MOOD_FILE.neutral;
  return `assets/character/${pair[0]}/${spriteFileKey(charKey)}-${pair[1]}.png`;
}

function currentDoc() {
  const day = DAYS_DATA[state.dayIdx] || [];
  return day[state.docIdx] || null;
}

function tendencyKey() {
  if (state.wrongApprove === 0 && state.wrongReject === 0) return "straight";
  if (state.wrongApprove > state.wrongReject) return "lenient";
  if (state.wrongReject > state.wrongApprove) return "harsh";
  return "mixed";
}

function tendencyLabel() {
  return {
    straight: "원칙",
    lenient: "방임",
    harsh: "과잉",
    mixed: "혼선",
  }[tendencyKey()];
}

function ensureAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === "suspended") audioCtx.resume();
  if (!masterGain) {
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.8;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

function playTone(freq, type, duration, vol, delay) {
  if (state.muted) return;
  const ac = ensureAudio();
  if (!ac || !masterGain) return;
  const start = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(Math.max(vol, 0.0001), start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playNoise(duration, vol, delay) {
  if (state.muted) return;
  const ac = ensureAudio();
  if (!ac || !masterGain) return;
  if (!noiseBuffer || noiseBuffer.sampleRate !== ac.sampleRate) {
    const length = Math.floor(ac.sampleRate * 0.25);
    noiseBuffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const start = ac.currentTime + (delay || 0);
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(420, start);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(Math.max(vol, 0.0001), start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start(start);
  src.stop(start + duration);
}

function sfxClick() {
  playTone(980, "square", 0.03, 0.035);
}

function sfxEnter() {
  playTone(660, "square", 0.05, 0.05, 0);
  playTone(880, "square", 0.07, 0.045, 0.07);
}

function sfxBoot() {
  playTone(220, "square", 0.06, 0.05, 0);
  playTone(440, "square", 0.08, 0.045, 0.08);
  playTone(660, "square", 0.1, 0.04, 0.16);
}

function sfxStamp() {
  playNoise(0.08, 0.32);
  playTone(150, "square", 0.08, 0.2, 0);
  playTone(74, "triangle", 0.16, 0.18, 0.035);
}

function sfxError() {
  playTone(196, "sawtooth", 0.14, 0.1, 0);
  playTone(146, "sawtooth", 0.18, 0.1, 0.15);
  playTone(98, "square", 0.24, 0.07, 0.32);
}

function sfxDayEnd() {
  playTone(523, "square", 0.09, 0.05, 0);
  playTone(659, "square", 0.09, 0.05, 0.11);
  playTone(784, "square", 0.16, 0.055, 0.22);
}

function sfxClear() {
  sfxDayEnd();
  playTone(1046, "square", 0.2, 0.05, 0.42);
}

function sfxDoom() {
  playTone(110, "square", 0.35, 0.09, 0);
  playTone(82, "sawtooth", 0.45, 0.07, 0.16);
}

function desiredBgm() {
  if (!state.started) return null;
  if (state.ended) return state.survived ? "great" : "ending";
  if (state.dayIdx >= 5 || state.strikes >= 2) return "danger";
  return "main";
}

function ensureBgmGraph() {
  const ac = ensureAudio();
  if (!ac) return null;
  if (bgmSlots) return ac;
  bgmSlots = [0, 1].map(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "auto";
    const source = ac.createMediaElementSource(audio);
    const gain = ac.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(ac.destination);
    return { audio, gain };
  });
  return ac;
}

function rampGain(param, value, seconds) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const duration = Math.max(seconds, 0.05);
  param.cancelScheduledValues(now);
  const current = param.value;
  param.setValueAtTime(current, now);
  if (value <= 0.0001) {
    param.linearRampToValueAtTime(0, now + duration);
    return;
  }
  param.setValueAtTime(Math.max(current, 0.0001), now);
  param.exponentialRampToValueAtTime(value, now + duration);
}

function pauseSlotLater(slot, serial) {
  window.setTimeout(() => {
    if (serial !== bgmFadeSerial) return;
    if (!bgmSlots || slot === bgmSlots[bgmActive]) return;
    slot.audio.pause();
  }, BGM_FADE * 1000 + 60);
}

function unlockBgmSlots() {
  if (bgmUnlocked || !bgmSlots || !audioCtx) return;
  bgmUnlocked = true;
  bgmSlots.forEach((slot) => {
    if (!slot.audio.getAttribute("src")) slot.audio.src = BGM_FILES.main;
    slot.gain.gain.setValueAtTime(0, audioCtx.currentTime);
    slot.audio.play().catch(() => {});
  });
  window.setTimeout(() => {
    if (!bgmSlots) return;
    bgmSlots.forEach((slot, index) => {
      if (index !== bgmActive && slot.gain.gain.value < 0.02) slot.audio.pause();
    });
  }, 400);
}

function syncBgm() {
  const ac = ensureBgmGraph();
  if (!ac || !bgmSlots) return;
  if (!state.muted) unlockBgmSlots();
  const next = desiredBgm();
  const level = state.muted ? 0 : BGM_VOLUME;

  if (!next) {
    bgmFadeSerial += 1;
    const serial = bgmFadeSerial;
    bgmSlots.forEach((slot) => rampGain(slot.gain.gain, 0, BGM_FADE));
    window.setTimeout(() => {
      if (serial !== bgmFadeSerial || desiredBgm()) return;
      bgmSlots.forEach((slot) => slot.audio.pause());
    }, BGM_FADE * 1000 + 60);
    bgmName = null;
    return;
  }

  if (next === bgmName) {
    const slot = bgmSlots[bgmActive];
    if (state.muted) {
      rampGain(slot.gain.gain, 0, 0.15);
      slot.audio.pause();
      return;
    }
    if (slot.audio.paused) {
      slot.audio.play().catch(() => {});
    }
    rampGain(slot.gain.gain, BGM_VOLUME, 0.45);
    return;
  }

  const outgoing = bgmSlots[bgmActive];
  const incomingIndex = 1 - bgmActive;
  const incoming = bgmSlots[incomingIndex];
  bgmFadeSerial += 1;
  const serial = bgmFadeSerial;
  incoming.audio.src = BGM_FILES[next];
  incoming.audio.currentTime = 0;
  incoming.gain.gain.cancelScheduledValues(ac.currentTime);
  incoming.gain.gain.setValueAtTime(0, ac.currentTime);

  if (level > 0) {
    incoming.audio.play().then(() => {
      if (serial !== bgmFadeSerial || state.muted || desiredBgm() !== next) return;
      rampGain(incoming.gain.gain, BGM_VOLUME, BGM_FADE);
    }).catch(() => {});
    rampGain(outgoing.gain.gain, 0, BGM_FADE);
    pauseSlotLater(outgoing, serial);
  } else {
    incoming.audio.pause();
    rampGain(outgoing.gain.gain, 0, 0.15);
    outgoing.audio.pause();
  }

  bgmActive = incomingIndex;
  bgmName = next;
}

function pressButton(button) {
  if (!button) return;
  button.classList.add("hit");
  window.setTimeout(() => button.classList.remove("hit"), 90);
}

function setDecisionEnabled(enabled) {
  $("btn-approve").disabled = !enabled;
  $("btn-reject").disabled = !enabled;
}

function updateHud() {
  const docs = DAYS_DATA[state.dayIdx] || [];
  const rule = RULES_BY_DAY[state.dayIdx];
  const dayName = rule ? rule.dayName : "?";
  const pos = docs.length ? `${Math.min(state.docIdx + 1, docs.length)}/${docs.length}` : "-/-";
  const dayNo = Math.min(state.dayIdx + 1, Math.max(DAYS_DATA.length, 1));
  $("day-label").textContent = state.started
    ? `DAY ${dayNo} (${dayName}): ${pos}`
    : "접속 대기: --";
  $("strike-count").textContent = `오류 ${state.strikes}/3`;
  for (let i = 1; i <= 3; i += 1) {
    $(`led-${i}`).classList.toggle("on", i <= state.strikes);
  }
  $("officer-tag").textContent = `당직사관: ${state.started ? state.playerName : "---"}`;
}

function renderRulebook() {
  const okList = $("rule-ok-list");
  const noList = $("rule-no-list");
  okList.replaceChildren();
  noList.replaceChildren();
  const last = Math.min(state.dayIdx, RULES_BY_DAY.length - 1);
  RULES_BY_DAY.forEach((rule, index) => {
    if (index > state.dayIdx) return;
    rule.ok.forEach((text) => okList.append(ruleItem(rule.dayName, text, index === last)));
    rule.no.forEach((text) => noList.append(ruleItem(rule.dayName, text, index === last)));
  });
  const today = RULES_BY_DAY[state.dayIdx];
  $("rule-note").textContent = today
    ? `오늘(${today.dayName})까지 하달된 지침만 유효합니다. 내일 지침은 내일 열립니다.`
    : "하달된 지침이 없습니다.";
}

function ruleItem(dayName, text, isNew) {
  const li = document.createElement("li");
  li.textContent = `[${dayName}] ${text}`;
  if (isNew) li.classList.add("is-new");
  return li;
}

function toggleRulebook(open) {
  if (!state.started) return;
  $("rule-modal").classList.toggle("open", open);
  if (open) {
    sfxClick();
    const box = $("rule-scroll");
    box.scrollTop = box.scrollHeight;
  }
}

function preloadMoods(charId) {
  Object.keys(MOOD_FILE).forEach((mood) => {
    const img = new Image();
    img.src = spriteSrc(charId, mood);
  });
}

function setSprite(charId, mood, animateEnter) {
  const wrap = $("sprite-wrap");
  const img = $("sprite-img");
  const person = characterOf(charId);
  img.alt = `${person.rank} ${person.name}`;
  img.src = spriteSrc(charId, mood);
  if (!animateEnter) return;
  wrap.className = "sprite-wrap no-trans";
  $("booth").classList.remove("lit");
  window.requestAnimationFrame(() => {
    wrap.classList.remove("no-trans");
    window.setTimeout(() => {
      wrap.classList.add("entered");
      $("booth").classList.add("lit");
    }, TIMING.enterDelay);
  });
}

function setDialogue(person, line) {
  $("char-name").textContent = `${person.rank} ${person.name}`;
  $("char-line").textContent = fmt(line);
}

function showStamp(isApprove) {
  const stamp = $("stamp-mark");
  const bang = $("stamp-bang");
  const paper = $("doc-paper");
  stamp.textContent = isApprove ? "승인" : "반려";
  stamp.className = "stamp-mark";
  bang.className = "stamp-bang";
  void stamp.offsetWidth;
  stamp.className = `stamp-mark show ${isApprove ? "approve" : "reject"}`;
  bang.className = `stamp-bang show ${isApprove ? "approve" : "reject"}`;
  paper.classList.remove("impact");
  void paper.offsetWidth;
  paper.classList.add("impact");
}

function clearStamp() {
  $("stamp-mark").className = "stamp-mark";
  $("stamp-bang").className = "stamp-bang";
  $("doc-paper").classList.remove("impact");
}

function fillPaper(doc) {
  const paper = $("doc-paper");
  $("doc-id").textContent = `문서번호: ${doc.id}`;
  const weather = $("doc-weather");
  weather.textContent = `해상상태: ${doc.weather}`;
  weather.classList.toggle("storm", String(doc.weather).includes("황천"));
  $("doc-title").textContent = doc.title;
  $("doc-dept").textContent = `부서: ${doc.dept}`;
  $("doc-author").textContent = `기안: ${doc.author}`;
  $("doc-body").textContent = fmt(doc.body);
  $("doc-footer").textContent = `최종 결재관: 당직사관 ${state.playerName} (인)`;
  paper.classList.remove("arrive");
  void paper.offsetWidth;
  paper.classList.add("arrive");
  $("desk-area").scrollTop = 0;
}

function loadDocument() {
  const doc = currentDoc();
  if (!doc) {
    $("char-line").textContent = "오늘 서류가 없습니다. data.js의 DAYS_DATA를 확인하세요.";
    return;
  }
  state.locked = true;
  setDecisionEnabled(false);
  clearStamp();
  fillPaper(doc);
  updateHud();
  const person = characterOf(doc);
  setDialogue(person, doc.intro);
  setSprite(doc.charKey, "neutral", true);
  preloadMoods(doc.charKey);
  sfxEnter();
  window.setTimeout(() => {
    if (state.ended) return;
    state.locked = false;
    setDecisionEnabled(true);
  }, TIMING.enterDelay + 80);
}

function shakeScreen() {
  const shell = $("game-shell");
  shell.classList.remove("shake");
  void shell.offsetWidth;
  shell.classList.add("shake");
  window.setTimeout(() => shell.classList.remove("shake"), 300);
  const flash = $("alert-flash");
  flash.classList.remove("on");
  void flash.offsetWidth;
  flash.classList.add("on");
}

function handleDecision(isApprove) {
  if (state.locked || state.ended || !state.started) return;
  const doc = currentDoc();
  if (!doc) return;
  state.locked = true;
  setDecisionEnabled(false);
  pressButton($(isApprove ? "btn-approve" : "btn-reject"));
  sfxStamp();
  showStamp(isApprove);
  setSprite(doc.charKey, isApprove ? "approve" : "reject", false);
  setDialogue(characterOf(doc), isApprove ? doc.approveLine : doc.rejectLine);

  if (isApprove) state.approveCount += 1;
  else state.rejectCount += 1;

  const correct = isApprove === Boolean(doc.shouldApprove);
  if (!correct) {
    if (isApprove) state.wrongApprove += 1;
    else state.wrongReject += 1;
  }

  window.setTimeout(() => {
    if (!correct) {
      registerStrike(doc);
      return;
    }
    window.setTimeout(proceedNext, TIMING.readCorrect);
  }, TIMING.reactDelay);
}

function registerStrike(doc) {
  state.strikes += 1;
  sfxError();
  shakeScreen();
  updateHud();
  syncBgm();
  if (state.strikes >= 3) {
    window.setTimeout(() => showEnding(false, doc), TIMING.readWrong);
    return;
  }
  const warnerId = state.strikes === 1 ? "kimchaeyoon" : "hansejin";
  const line = state.strikes === 1
    ? `${state.playerName} 당직사관님, 방금 결재 건은 명백한 규정 위반입니다. 상부에서 행정실로 전화 오기 전에 시말서 양식 미리 띄워뒀습니다. 서명만 하십시오.`
    : `${state.playerName} 당직사관, 오류가 벌써 두 번째야. 난 절차대로 보고만 받았을 뿐이니까, 한 번만 더 실수하면 내 결재 라인으로 못 덮어줘. 알아서 잘해.`;
  window.setTimeout(() => {
    showWarning(warnerId, line, doc.mistakeReason, proceedNext);
  }, TIMING.readWrong);
}

function proceedNext() {
  if (state.ended) return;
  const wrap = $("sprite-wrap");
  wrap.classList.remove("entered");
  wrap.classList.add("exiting");
  $("booth").classList.remove("lit");

  window.setTimeout(() => {
    if (state.ended) return;
    state.docIdx += 1;
    const docs = DAYS_DATA[state.dayIdx] || [];
    if (state.docIdx < docs.length) {
      loadDocument();
      return;
    }
    state.dayIdx += 1;
    state.docIdx = 0;
    if (state.dayIdx >= DAYS_DATA.length) {
      showEnding(true);
      return;
    }
    syncBgm();
    sfxDayEnd();
    renderRulebook();
    showDayBriefing();
  }, TIMING.exitDuration);
}

function closeEventModal() {
  $("event-modal").classList.remove("open");
  $("event-box").classList.remove("danger", "good");
  $("event-title").classList.remove("danger", "good");
  const action = state.pendingAction;
  state.pendingAction = null;
  if (action) action();
}

function openEventShell(title, tone) {
  const box = $("event-box");
  const heading = $("event-title");
  box.classList.remove("danger", "good");
  heading.classList.remove("danger", "good");
  if (tone) {
    box.classList.add(tone);
    heading.classList.add(tone);
  }
  heading.textContent = title;
  $("save-status").hidden = true;
  $("event-modal").classList.add("open");
}

function showDayBriefing() {
  const rule = RULES_BY_DAY[state.dayIdx];
  const desc = $("event-desc");
  desc.replaceChildren();
  $("warn-row").hidden = true;
  $("event-plain").hidden = false;
  $("result-card").hidden = true;
  $("btn-save").hidden = true;

  const intro = document.createElement("p");
  intro.textContent = `${state.playerName} 당직사관님, 금일 결재 지침이 하달되었습니다.`;
  desc.append(intro);

  if (rule) {
    appendBrief(desc, "해도 되는 것", rule.ok, "ok");
    appendBrief(desc, "하지 말 것", rule.no, "no");
  }

  const dayName = rule ? rule.dayName : "?";
  openEventShell(`[DAY ${state.dayIdx + 1} (${dayName}) 일과 개시]`, null);
  $("event-btn").textContent = "근무 시작";
  state.pendingAction = loadDocument;
  updateHud();
}

function appendBrief(parent, label, items, kind) {
  const head = document.createElement("div");
  head.className = `brief-label ${kind}`;
  head.textContent = label;
  parent.append(head);
  items.forEach((item) => {
    const line = document.createElement("div");
    line.className = "brief-item";
    line.textContent = `- ${item}`;
    parent.append(line);
  });
}

function showWarning(charId, line, reason, next) {
  const person = characterOf(charId);
  $("event-plain").hidden = false;
  $("result-card").hidden = true;
  $("btn-save").hidden = true;
  $("warn-row").hidden = false;
  const portrait = $("warn-portrait");
  portrait.src = spriteSrc(charId, "reject");
  portrait.alt = `${person.rank} ${person.name}`;
  $("warn-copy").textContent = `${person.rank} ${person.name}: "${line}"`;
  const desc = $("event-desc");
  desc.replaceChildren();
  const reasonLine = document.createElement("p");
  reasonLine.className = "reason-line";
  reasonLine.textContent = `사유: ${fmt(reason)}`;
  desc.append(reasonLine);
  openEventShell(`[행정 오류 경고 ${state.strikes}/3]`, "danger");
  $("event-btn").textContent = "알겠습니다";
  state.pendingAction = next;
}

function endingSpeaker(survived) {
  if (!survived || state.strikes === 0) return "leeseoim";
  if (state.strikes === 1) return "hansejin";
  return "kimchaeyoon";
}

function survivalComment() {
  const name = state.playerName;
  const tend = tendencyKey();
  if (state.strikes === 0) {
    return `이서임 함장: "그래, ${name}. 이 정도면 건운함 당직 맡겨둘 만하군. 내일 출동 준비해라. 표창은 서류일 뿐이고, 출동은 서류가 아니다."`;
  }
  if (state.strikes === 1 && tend === "lenient") {
    return `한세진 대위: "표창은 올립니다, ${name} 당직사관. 다만 통과시키면 안 되는 서류에 도장을 찍으셨어요. 한 건은 제가 덮습니다. 두 건은 보고서예요."`;
  }
  if (state.strikes === 1 && tend === "harsh") {
    return `한세진 대위: "${name} 당직사관, 막아야 할 건 잘 봤는데 통과시킬 서류까지 반려했네요. 표창은 나가지만 그 반려 한 건은 기록에 남습니다."`;
  }
  if (state.strikes === 1) {
    return `한세진 대위: "한 번은 넘겼네요, ${name} 당직사관. 표창은 나가지만 시말서는 기록에 남습니다."`;
  }
  if (tend === "lenient") {
    return `김채윤 일병: "생존은 하셨습니다, ${name} 당직사관님. 승인 도장이 후하셔서 표창 문구는 '큰 사고는 없었다'로 적어둡니다."`;
  }
  if (tend === "harsh") {
    return `김채윤 일병: "${name} 당직사관님, 반려 도장도 소모품입니다. 오류 두 번. 표창은 나가되, 다음 주 규정집은 제가 책상 위에 올려두겠습니다."`;
  }
  return `김채윤 일병: "오류 두 번이면 표창 문구를 제가 아주 건조하게 적어둡니다. ${name} 당직사관님, 다음 주는 규정집부터 펴세요."`;
}

function punishmentComment(doc) {
  const name = state.playerName;
  const reason = doc ? fmt(doc.mistakeReason) : "행정 오류 3회 누적";
  return {
    line: `나 때는 이보다 빡빡한 당직도 눈 하나 깜짝 안 하고 넘겼어. 서류 몇 장도 못 거르면서 무슨 당직사관이야. ${name}, 즉시 보직 해임한다.`,
    violation: `[최종 위반] ${reason}`,
    posting: "[후속 발령] 갑판부 김서담 중사 휘하 '우천 시 함수 깡깡이 특별반' 편입 및 3일 연속 새벽뱃(02~06시) 투입.",
  };
}

function tendencyFootnote() {
  if (tendencyKey() === "straight") return "부당 승인 0건, 부당 반려 0건.";
  if (tendencyKey() === "lenient") {
    return `부당 승인 ${state.wrongApprove}건. 도장을 너무 쉽게 찍었습니다.`;
  }
  if (tendencyKey() === "harsh") {
    return `부당 반려 ${state.wrongReject}건. 통과시킬 서류까지 막았습니다.`;
  }
  return `부당 승인 ${state.wrongApprove}건, 부당 반려 ${state.wrongReject}건. 기준이 서류마다 흔들렸습니다.`;
}

function showEnding(survived, lastDoc) {
  state.ended = true;
  state.survived = survived;
  state.locked = true;
  setDecisionEnabled(false);
  syncBgm();
  if (survived) sfxClear();
  else sfxDoom();

  const speakerId = endingSpeaker(survived);
  const speaker = characterOf(speakerId);
  const order = survived ? null : punishmentComment(lastDoc);
  $("event-plain").hidden = true;
  $("result-card").hidden = false;
  $("btn-save").hidden = false;
  $("result-card").classList.toggle("punish", !survived);
  $("result-card").classList.toggle("commend", survived);

  $("rc-kicker").textContent = "FFG-332 건운함 행정망";
  $("rc-heading").textContent = survived ? "당직사관 표창장" : "당직사관 보직 해임 및 징계 처분서";
  $("rc-sub").textContent = survived ? "6일 생존 완료" : "GAME OVER";
  const portrait = $("rc-portrait");
  portrait.src = spriteSrc(speakerId, survived ? "neutral" : "reject");
  portrait.alt = `${speaker.rank} ${speaker.name}`;
  $("rc-who").textContent = `${speaker.rank} ${speaker.name}`;
  $("rc-comment").textContent = survived ? survivalComment() : order.line;
  $("rc-name").textContent = state.playerName;
  $("rc-strikes").textContent = `${state.strikes}/3`;
  $("rc-tendency").textContent = tendencyLabel();
  $("rc-tally").textContent = `승인 ${state.approveCount} / 반려 ${state.rejectCount}`;
  $("rc-duty").textContent = survived
    ? "근무: 월요일부터 토요일까지 완주"
    : order.violation;
  $("rc-reason").textContent = survived ? tendencyFootnote() : order.posting;
  $("rc-stamp").textContent = survived ? "표창" : "징계";

  openEventShell(
    survived ? "[6일 생존 완료: 건운함 당직사관 표창]" : "[GAME OVER: 당직사관 보직 해임 및 징계 처분서]",
    survived ? "good" : "danger"
  );
  $("event-btn").textContent = "처음부터 다시 근무";
  state.pendingAction = () => window.location.reload();
}

async function saveResultCard() {
  const status = $("save-status");
  const button = $("btn-save");
  status.hidden = false;
  if (typeof html2canvas !== "function") {
    status.textContent = "저장 부품(html2canvas)을 불러오지 못했습니다. 연결을 확인하고 다시 누르세요.";
    return;
  }
  button.disabled = true;
  status.textContent = "결과서를 인화하는 중...";
  try {
    const portrait = $("rc-portrait");
    if (portrait && !portrait.complete) {
      await new Promise((resolve) => {
        portrait.addEventListener("load", resolve, { once: true });
        portrait.addEventListener("error", resolve, { once: true });
      });
    }
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const canvas = await html2canvas($("result-card"), {
      backgroundColor: "#e8e2d0",
      scale: 2,
      useCORS: true,
    });
    const link = document.createElement("a");
    const safeName = state.playerName.replace(/[\\/:*?"<>|]/g, "") || DEFAULT_NAME;
    link.href = canvas.toDataURL("image/png");
    link.download = `FFG-332_${safeName}_결과서.png`;
    link.click();
    status.textContent = "결과서를 저장했습니다.";
  } catch (error) {
    status.textContent = "인화에 실패했습니다. 다시 눌러 보세요.";
  } finally {
    button.disabled = false;
  }
}

function startGame() {
  if (state.started) return;
  ensureAudio();
  const typed = $("player-name-input").value.trim();
  state.playerName = typed || DEFAULT_NAME;
  state.started = true;
  state.dayIdx = 0;
  state.docIdx = 0;
  $("login-modal").classList.remove("open");
  $("char-name").textContent = "행정망";
  $("char-line").textContent = `${state.playerName} 당직사관 로그인 완료. 금일 지침을 확인하십시오.`;
  $("doc-footer").textContent = `최종 결재관: 당직사관 ${state.playerName} (인)`;
  sfxBoot();
  syncBgm();
  renderRulebook();
  updateHud();
  showDayBriefing();
}

function toggleMute() {
  state.muted = !state.muted;
  const button = $("btn-mute");
  button.classList.toggle("off", state.muted);
  button.textContent = state.muted ? "음소거" : "소리";
  button.setAttribute("aria-pressed", state.muted ? "true" : "false");
  button.setAttribute("aria-label", state.muted ? "소리 켜기" : "소리 끄기");
  if (!state.muted) ensureAudio();
  syncBgm();
  if (!state.muted) sfxClick();
}

function guardCharacterImages() {
  document.querySelectorAll("#sprite-wrap, #sprite-img, .portrait-frame, .portrait-frame img").forEach((node) => {
    node.addEventListener("contextmenu", (event) => event.preventDefault());
    node.addEventListener("dragstart", (event) => event.preventDefault());
  });
}

function bindUi() {
  guardCharacterImages();
  $("btn-start").addEventListener("click", () => {
    pressButton($("btn-start"));
    startGame();
  });
  $("player-name-input").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) startGame();
  });
  $("btn-rule").addEventListener("click", () => {
    pressButton($("btn-rule"));
    toggleRulebook(true);
  });
  $("btn-rule-close").addEventListener("click", () => {
    sfxClick();
    toggleRulebook(false);
  });
  $("rule-modal").addEventListener("click", (event) => {
    if (event.target === $("rule-modal")) toggleRulebook(false);
  });
  $("btn-approve").addEventListener("click", () => handleDecision(true));
  $("btn-reject").addEventListener("click", () => handleDecision(false));
  $("btn-mute").addEventListener("click", toggleMute);
  $("game-shell").addEventListener("pointerdown", () => {
    if (!state.started || state.muted || !bgmSlots || !bgmName) return;
    const slot = bgmSlots[bgmActive];
    if (slot.audio.paused) slot.audio.play().catch(() => {});
  });
  $("event-btn").addEventListener("click", () => {
    sfxClick();
    closeEventModal();
  });
  $("btn-save").addEventListener("click", () => {
    sfxClick();
    saveResultCard();
  });
}

bindUi();
updateHud();
