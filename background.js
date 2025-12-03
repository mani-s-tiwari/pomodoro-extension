let workTimer = null;
let breakTimer = null;
let breaktime = 5 * 60; // 5 minutes
let worktime = 25 * 60; // 25 minutes

let timeLeft = worktime;
let isRunning = false;
let isBreak = false;
let breakTabId = null;

function storeTimes() {
  chrome.storage.local.set({
    worktime: worktime,
    breaktime: breaktime
  });
}

// Call storeTimes initially
storeTimes();

function updateBadge() {
  if (isNaN(timeLeft) || timeLeft < 0) {
    chrome.action.setBadgeText({ text: "" });
    return;
  }

  const mins = Math.floor(timeLeft / 60).toString();
  chrome.action.setBadgeText({ text: mins });
}

function setBadgeColor(color) {
  chrome.action.setBadgeBackgroundColor({ color });
}

function clearAllTimers() {
  if (workTimer) clearInterval(workTimer);
  if (breakTimer) clearInterval(breakTimer);
  workTimer = null;
  breakTimer = null;
  isRunning = false;
}

function startWorkTimer() {
  if (!isRunning) {
    isBreak = false;
    setBadgeColor("#FF0000"); // Red for work
    updateBadge();
    workTimer = setInterval(tickWork, 1000);
    isRunning = true;
  }
}

function startBreakTimer() {
  if (!isRunning) {
    isBreak = true;
    setBadgeColor("#00FF00"); // Green for break
    updateBadge();
    breakTimer = setInterval(tickBreak, 1000);
    isRunning = true;
  }
}

function stopWorkTimer() {
  clearInterval(workTimer);
  workTimer = null;
  setBadgeColor("#808080"); // Gray when paused
  isRunning = false;
}

function stopBreakTimer() {
  clearInterval(breakTimer);
  breakTimer = null;
  if (breakTabId !== null) {
    chrome.tabs.remove(breakTabId);
    breakTabId = null;
  }
  setBadgeColor("#808080"); // Gray when paused
  isRunning = false;
}

function resetTimer() {
  clearAllTimers();
  timeLeft = isBreak ? breaktime : worktime;
  updateBadge();
}

function changeTimer() {
  resetTimer();
  isBreak = !isBreak;
  isBreak ? startBreakTimer() : startWorkTimer();
}

function tickWork() {
  timeLeft--;
  updateBadge();

  if (timeLeft <= 0) {
    clearAllTimers();
    chrome.action.setBadgeText({ text: "Break" });
    timeLeft = breaktime;
    storeTimes();

    chrome.tabs.create({ url: chrome.runtime.getURL("break.html") }, (tab) => {
      breakTabId = tab.id;
      startBreakTimer();

      setTimeout(() => {
        if (breakTabId !== null) {
          chrome.tabs.remove(breakTabId);
          breakTabId = null;
        }
      }, breaktime * 1000);
    });
  }
}

function tickBreak() {
  timeLeft--;
  updateBadge();

  if (timeLeft <= 0) {
    clearAllTimers();
    chrome.action.setBadgeText({ text: "Work" });
    timeLeft = worktime;
    startWorkTimer();
  }
}

// Start timer automatically on browser startup
chrome.runtime.onStartup.addListener(() => {
  resetTimer();
  startWorkTimer();
});

// Set badge color on install
chrome.runtime.onInstalled.addListener(() => {
  resetTimer();
  setBadgeColor("#FF0000");
});

// Messaging interface for popup or content scripts
chrome.runtime.onMessage.addListener((msg, _, sendResponse) => {
  let response = { running: isRunning, timeLeft };

  switch (msg.action) {
    case "status":
      response = { timeLeft, isRunning, isBreak };
      break;
    case "start":
      isBreak ? startBreakTimer() : startWorkTimer();
      break;
    case "stop":
      isBreak ? stopBreakTimer() : stopWorkTimer();
      break;
    case "reset":
      resetTimer();
      break;
    case "change":
      changeTimer();
      break;
    case "toggle":
      if (isRunning) {
        isBreak ? stopBreakTimer() : stopWorkTimer();
      } else {
        isBreak ? startBreakTimer() : startWorkTimer();
      }
      break;
    case "updateWorktime":
      worktime = msg.newWorktime;
      if (worktime === 15 * 60) breaktime = 3 * 60;
      else if (worktime === 25 * 60) breaktime = 5 * 60;
      else if (worktime === 45 * 60) breaktime = 15 * 60;

      timeLeft = isBreak ? breaktime : worktime;
      resetTimer();
      storeTimes();
      updateBadge();
      response = { updated: true, newWorktime: worktime, newBreaktime: breaktime };
      break;
  }

  sendResponse(response);
  return true; // Needed to handle async sendResponse
});

// Handle extension being suspended and resumed
chrome.runtime.onSuspend.addListener(() => {
  stopWorkTimer();
  stopBreakTimer();
});

chrome.runtime.onSuspendCanceled.addListener(() => {
  if (isRunning) {
    isBreak ? startBreakTimer() : startWorkTimer();
  }
});
