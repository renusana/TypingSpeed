
// Fetches random sentence from quotable.io with local fallback
// Measures time and calculates WPM (using word count of target sentence)

const API_BASE = "https://api.quotable.io/random";
const newBtn = document.getElementById("newBtn");
const resetBtn = document.getElementById("resetBtn");
const lengthSelect = document.getElementById("lengthSelect");
const targetEl = document.getElementById("target");
const inputArea = document.getElementById("inputArea");
const timeEl = document.getElementById("time");
const wpmEl = document.getElementById("wpm");
const accEl = document.getElementById("accuracy");
const messageEl = document.getElementById("message");

// Local fallback sentences
const FALLBACK = [
  "A calm sea is the background for bright stars to shimmer far above the horizon.",
  "Learning to type quickly and accurately will help you get more work done with less stress.",
  "Quiet mornings are often the best time to plan your day and set clear goals.",
  "Curiosity is the compass that leads us to new ideas and unexpected discoveries.",
  "Small consistent steps often create the biggest changes over time."
];

let targetText = "";
let startTime = null;
let timerInterval = null;
let finished = false;

function chooseLengthParams() {
  const v = lengthSelect.value;
  if (v === "short") return {minLength: 20, maxLength: 60};
  if (v === "long") return {minLength: 120, maxLength: 220};
  return {minLength: 60, maxLength: 120}; // medium
}

async function fetchSentence() {
  const {minLength, maxLength} = chooseLengthParams();
  const url = `${API_BASE}?minLength=${minLength}&maxLength=${maxLength}`;
  targetEl.textContent = "Loading sentence…";
  messageEl.textContent = "Fetching sentence...";
  inputArea.value = "";
  stopTimer();

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Network response not OK");
    const json = await res.json();
    // quotable returns {content: "...", author: "..."}
    targetText = (json.content || json.quote || "").trim();
    if (!targetText) throw new Error("Empty sentence");
    showTarget();
    messageEl.textContent = "Start typing to begin the test.";
  } catch (err) {
    // fallback
    targetText = FALLBACK[Math.floor(Math.random() * FALLBACK.length)];
    showTarget();
    messageEl.textContent = "Using fallback sentence (offline or API error).";
    console.warn("Fetch sentence failed:", err);
  }
}

function showTarget() {
  // Display with per-character span so we can highlight correctness
  targetEl.innerHTML = "";
  for (let i = 0; i < targetText.length; i++) {
    const span = document.createElement("span");
    span.textContent = targetText[i];
    span.className = "neutral";
    targetEl.appendChild(span);
  }
}

function startTimerIfNeeded() {
  if (startTime !== null) return;
  startTime = performance.now();
  timerInterval = setInterval(updateTimer, 50);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  startTime = null;
}

function updateTimer() {
  if (!startTime) return;
  const elapsedMs = performance.now() - startTime;
  timeEl.textContent = (elapsedMs / 1000).toFixed(2);
  // Do not compute WPM during typing; compute on finish for accuracy
}

function computeResults() {
  const elapsedMs = performance.now() - startTime;
  const elapsedMinutes = elapsedMs / 60000;
  const words = targetText.trim().split(/\s+/).length;
  const wpm = elapsedMinutes > 0 ? Math.round(words / elapsedMinutes) : 0;

  // accuracy: compare characters
  const typed = inputArea.value;
  let correctChars = 0;
  for (let i = 0; i < Math.min(typed.length, targetText.length); i++) {
    if (typed[i] === targetText[i]) correctChars++;
  }
  const accuracy = targetText.length > 0 ? Math.round((correctChars / targetText.length) * 100) : 0;

  timeEl.textContent = (elapsedMs / 1000).toFixed(2);
  wpmEl.textContent = wpm;
  accEl.textContent = accuracy + "%";

  messageEl.innerHTML = finished
    ? `Finished! <strong>${words}</strong> words in <strong>${(elapsedMs / 1000).toFixed(2)}s</strong>.`
    : "Keep typing…";
}

function highlightText() {
  const typed = inputArea.value;
  const spans = targetEl.querySelectorAll("span");
  let correctCount = 0;
  for (let i = 0; i < spans.length; i++) {
    const ch = spans[i].textContent;
    if (i < typed.length) {
      if (typed[i] === ch) {
        spans[i].className = "correct";
        correctCount++;
      } else {
        spans[i].className = "incorrect";
      }
    } else {
      spans[i].className = "neutral";
    }
  }
  // update accuracy live (character based)
  const accuracy = targetText.length > 0 ? Math.round((correctCount / targetText.length) * 100) : 0;
  accEl.textContent = accuracy + "%";
}

inputArea.addEventListener("input", (e) => {
  if (!targetText) return;
  if (finished) return; // don't update after finish unless reset/new
  if (inputArea.value.length === 0) {
    // user cleared after typing: reset start
    // do not reset timer automatically; user may want to resume
  }
  startTimerIfNeeded();
  highlightText();

  // If exact match, finish test
  if (inputArea.value === targetText) {
    finished = true;
    computeResults();
    stopTimer();
    messageEl.innerHTML = "✅ Exact match — test complete! Click <strong>New Sentence</strong> to try again.";
  }
});

newBtn.addEventListener("click", async () => {
  finished = false;
  wpmEl.textContent = "0";
  accEl.textContent = "0%";
  timeEl.textContent = "0.00";
  inputArea.value = "";
  await fetchSentence();
  inputArea.focus();
});

resetBtn.addEventListener("click", () => {
  finished = false;
  stopTimer();
  inputArea.value = "";
  wpmEl.textContent = "0";
  accEl.textContent = "0%";
  timeEl.textContent = "0.00";
  messageEl.textContent = "Reset. Click New Sentence to fetch a new one, or start typing to retry.";
});

// load initial sentence on page open
fetchSentence();
