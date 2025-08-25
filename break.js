// Helper function to format seconds to mm:ss
function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

// Total length of the semicircle path (calculated roughly as arc length)
const totalLength = 251.2; 

const progressPath = document.getElementById("progress");
const timeText = document.querySelector("text");
const msgElem = document.getElementById("message");

chrome.storage.local.get(["worktime", "breaktime"], (result) => {
  if (chrome.runtime.lastError) {
    msgElem.textContent = "Failed to load break info.";
    return;
  }
  const workMin = Math.floor((result.worktime || 2700) / 60);
  const breakTime = result.breaktime || 900;
  const breakMin = Math.floor(breakTime / 60);

  msgElem.textContent = `${workMin} min work over, enjoy ${breakMin} min break!`;

  let timeLeft = breakTime;

  // Initialize progress and text
  updateTimer(timeLeft, breakTime);

  const interval = setInterval(() => {
    timeLeft--;
    if (timeLeft < 0) {
      clearInterval(interval);
      timeText.textContent = "00:00";
      progressPath.style.strokeDashoffset = totalLength;
      return;
    }
    updateTimer(timeLeft, breakTime);
  }, 1000);
});

function updateTimer(timeLeft, totalTime) {
  timeText.textContent = formatTime(timeLeft);

  // Calculate progress as strokeDashoffset
  const progress = (timeLeft / totalTime) * totalLength;
  progressPath.style.strokeDashoffset = progress;
}
