const workTimes = [15 * 60, 25 * 60, 45 * 60];
let currentWorkTimeIndex = 1;
let worktime = workTimes[currentWorkTimeIndex];

const toggleBtn = document.getElementById("worktime-toggle");
toggleBtn.textContent = worktime / 60;

toggleBtn.addEventListener("click", () => {
  currentWorkTimeIndex = (currentWorkTimeIndex + 1) % workTimes.length;
  worktime = workTimes[currentWorkTimeIndex];
  toggleBtn.textContent = worktime / 60;

  chrome.runtime.sendMessage({ action: "updateWorktime", newWorktime: worktime });
});


function format(seconds) {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

function refresh() {
  chrome.runtime.sendMessage({ action: "status" }, response => {
    const { timeLeft, isRunning, isBreak } = response;

    const timerElem = document.getElementById("timer");
    timerElem.textContent = format(timeLeft);

    // Toggle CSS classes for timer color
    timerElem.classList.toggle("break", isBreak);
    timerElem.classList.toggle("work", !isBreak);

    // Update start/stop icon visibility
    document.getElementById("start-icon").style.display = isRunning ? "none" : "inline";
    document.getElementById("stop-icon").style.display = isRunning ? "inline" : "none";

    // Update mode icon color classes
    const modeIcon = document.getElementById("mode-icon-svg");
    modeIcon.classList.remove("break", "work");
    modeIcon.classList.add(isBreak ? "break" : "work");
  });
}


document.getElementById("toggle").onclick = () => {
  chrome.runtime.sendMessage({ action: "toggle" }, refresh);
};

document.getElementById("reset").onclick = () => {
  chrome.runtime.sendMessage({ action: "reset" }, refresh);
};

document.getElementById("change").onclick = () => {
  chrome.runtime.sendMessage({ action: "change" }, refresh);
};
setInterval(refresh, 500);
refresh();
