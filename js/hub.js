// js/hub.js
// Mounts the interactive Nucleo-F767ZI preview, IDE setup tabs, and 14-task progress tracker.

const TASKS_STORAGE_KEY = "stm32_f767zi_lab_tasks";

document.addEventListener("DOMContentLoaded", () => {
  initHeroBoard();
  initIdeTabs();
  initProgressTracker();
});

function initHeroBoard() {
  const boardEl = document.getElementById("virtualBoard");
  if (!boardEl || typeof NucleoF767ZIBoard === "undefined") return;

  const board = new NucleoF767ZIBoard(boardEl, {
    defaultNote: "Press B1 (PC13) to test 3-bit binary LEDs or click any header pin."
  });

  const readout = document.getElementById("quickCountReadout");
  const pingBtn = document.getElementById("pulseUartBtn");
  let count = 0;

  function updateCounterDisplay(val) {
    const bin = val.toString(2).padStart(3, "0");
    board.setBinary3Bit(val);
    if (readout) readout.textContent = `${val} (${bin})`;
  }

  board.highlightPins(["5V", "3.3V", "GND", "A0", "D12", "D13", "D14/SDA", "D15/SCL"]);

  board.onButtonPress(() => {
    count = (count + 1) % 8;
    board.setCpuStatus("IRQ: EXTI13", "irq");
    updateCounterDisplay(count);
    setTimeout(() => board.setCpuStatus("CPU: Ready", "active"), 260);
  });

  board.onReset(() => {
    count = 0;
    updateCounterDisplay(0);
    board.pulseUart("tx");
  });

  if (pingBtn) {
    pingBtn.addEventListener("click", () => {
      board.pulseUart("tx");
      setTimeout(() => board.pulseUart("rx"), 140);
      board.setInspector("USART3", "PD8 TX -> 'Hello, UART!' @ 9600 8N1 (ST-LINK VCP)");
    });
  }
}

function initIdeTabs() {
  const tabs = document.querySelectorAll("[data-ide]");
  const panels = {
    cubeide: document.getElementById("panel-cubeide"),
    arduino: document.getElementById("panel-arduino")
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.ide;
      tabs.forEach((t) => {
        const isActive = t.dataset.ide === target;
        t.classList.toggle("active", isActive);
        t.setAttribute("aria-selected", String(isActive));
      });

      Object.entries(panels).forEach(([key, panel]) => {
        if (panel) panel.classList.toggle("active", key === target);
      });
    });
  });
}

function initProgressTracker() {
  const checkboxes = document.querySelectorAll("input[data-task]");
  const fill = document.getElementById("progressFill");
  const label = document.getElementById("progressLabel");
  const bar = document.getElementById("progressBar");
  const resetBtn = document.getElementById("resetProgress");

  if (!checkboxes.length) return;

  let state = {};
  try {
    state = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY)) || {};
  } catch {
    state = {};
  }

  function updateUI() {
    let completed = 0;
    checkboxes.forEach((box) => {
      const done = Boolean(state[box.dataset.task]);
      box.checked = done;
      box.closest(".check-item")?.classList.toggle("done", done);
      if (done) completed++;
    });

    const pct = Math.round((completed / checkboxes.length) * 100);
    if (fill) fill.style.width = `${pct}%`;
    if (bar) bar.setAttribute("aria-valuenow", String(pct));
    if (label) label.textContent = `${completed} / ${checkboxes.length} done`;
  }

  checkboxes.forEach((box) => {
    box.addEventListener("change", () => {
      state[box.dataset.task] = box.checked;
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(state));
      updateUI();
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state = {};
      localStorage.removeItem(TASKS_STORAGE_KEY);
      updateUI();
    });
  }

  updateUI();
}
