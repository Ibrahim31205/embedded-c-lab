// js/gpio-hal.js
// Interactive simulator for Chapter 4: 3-Bit LED Binary Counter (HAL_Delay, TIM7 IRQ, PC13 EXTI + Debounce).

const TASKS_STORAGE_KEY = "stm32_f767zi_lab_tasks";

const GPIO_HAL_TASKS = {
  delay: {
    id: "ch4-delay",
    label: "Task 1: HAL_Delay(1000)",
    checkLabel: "Mark Task 1 (HAL_Delay Counter) done on Lab Hub",
    concept:
      "Inside while(1), a for loop runs i from 0 to 7 and masks each bit with bitwise AND (& 0x01, & 0x02, & 0x04) to drive PB0, PB7, and PB14 via HAL_GPIO_WritePin(). Calling HAL_Delay(1000) traps the CPU in a busy-wait loop watching the SysTick counter for 1000 ms—no other code in main() can execute until that second finishes.",
    single: `int main(void) {
  MX_GPIO_Init();

  /* USER CODE BEGIN WHILE */
  while (1) {
    // 3-bit binary counter loop (0 to 7)
    for (uint8_t i = 0; i < 8; i++) {
      HAL_GPIO_WritePin(GPIOB, GPIO_PIN_0,  (i & 0x01) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD1 (LSB)
      HAL_GPIO_WritePin(GPIOB, GPIO_PIN_7,  (i & 0x02) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD2
      HAL_GPIO_WritePin(GPIOB, GPIO_PIN_14, (i & 0x04) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD3 (MSB)
      HAL_Delay(1000); // 1-second blocking delay
    }
    /* USER CODE END WHILE */
    /* USER CODE BEGIN 3 */
  }
  /* USER CODE END 3 */
}`,
    parts: [
      {
        slot: "USER CODE BEGIN WHILE (inside while(1))",
        code: `for (uint8_t i = 0; i < 8; i++) {
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_0,  (i & 0x01) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD1 (LSB)
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_7,  (i & 0x02) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD2
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_14, (i & 0x04) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD3 (MSB)
  HAL_Delay(1000); // 1-second delay
}`
      }
    ]
  },

  timer: {
    id: "ch4-timer",
    label: "Task 2: TIM7 Interrupt",
    checkLabel: "Mark Task 2 (TIM7 Interrupt Counter) done on Lab Hub",
    concept:
      "Instead of wasting CPU cycles in HAL_Delay(), TIM7 counts autonomously in hardware using the 96 MHz APB1 Timer Clock (PSC = 48000-1, ARR = 2000-1 -> 1.000 s). Your while(1) loop stays completely free to execute other tasks. Every second, TIM7 overflows, NVIC fires HAL_TIM_PeriodElapsedCallback(), and increment_counter() updates the 3 LEDs. The counter variable is volatile so the compiler always reads its latest value from RAM.",
    single: `/* USER CODE BEGIN PV */
volatile uint8_t counter = 0; // 3-bit counter
/* USER CODE END PV */

/* USER CODE BEGIN 0 */
void increment_counter(void) {
  counter = (counter + 1) % 8;
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_0,  (counter & 0x01) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD1 (LSB)
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_7,  (counter & 0x02) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD2
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_14, (counter & 0x04) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD3 (MSB)
}
/* USER CODE END 0 */

int main(void) {
  MX_GPIO_Init();
  MX_TIM7_Init();

  /* USER CODE BEGIN 2 */
  HAL_TIM_Base_Start_IT(&htim7); // Start TIM7 in interrupt mode
  /* USER CODE END 2 */

  while (1) {
    // CPU is free to run other tasks here!
  }
}

/* USER CODE BEGIN 4 */
void HAL_TIM_PeriodElapsedCallback(TIM_HandleTypeDef *htim) {
  if (htim->Instance == TIM7) {
    increment_counter();
  }
}
/* USER CODE END 4 */`,
    parts: [
      {
        slot: "USER CODE BEGIN PV (global variable)",
        code: `volatile uint8_t counter = 0; // 3-bit counter`
      },
      {
        slot: "USER CODE BEGIN 0 (helper function before main)",
        code: `void increment_counter(void) {
  counter = (counter + 1) % 8;
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_0,  (counter & 0x01) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD1 (LSB)
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_7,  (counter & 0x02) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD2
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_14, (counter & 0x04) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD3 (MSB)
}`
      },
      {
        slot: "USER CODE BEGIN 2 (inside main, after HAL init)",
        code: `HAL_TIM_Base_Start_IT(&htim7); // Start timer in interrupt mode`
      },
      {
        slot: "USER CODE BEGIN 4 (after main, TIM7 ISR callback)",
        code: `void HAL_TIM_PeriodElapsedCallback(TIM_HandleTypeDef *htim) {
  if (htim->Instance == TIM7) {
    increment_counter();
  }
}`
      }
    ]
  },

  exti: {
    id: "ch4-exti",
    label: "Task 3: PC13 EXTI + Debounce",
    checkLabel: "Mark Task 3 (PC13 Button EXTI + Debounce) done on Lab Hub",
    concept:
      "PC13 (USER_BUTTON) is routed to EXTI Line 13 configured for falling-edge detection. Pressing the button triggers NVIC EXTI15_10_IRQn -> HAL_GPIO_EXTI_Callback(GPIO_PIN_13). Because physical switch contacts physically bounce open/closed for several milliseconds, the ISR compares HAL_GetTick() against last_interrupt_time and ignores any edges arriving within DEBOUNCE_DELAY_MS (50 ms).",
    single: `/* USER CODE BEGIN PD */
#define DEBOUNCE_DELAY_MS 50 // Debounce window in ms
/* USER CODE END PD */

/* USER CODE BEGIN PV */
volatile uint8_t counter = 0;
volatile uint32_t last_interrupt_time = 0;
/* USER CODE END PV */

/* USER CODE BEGIN 0 */
void increment_counter(void) {
  counter = (counter + 1) % 8;
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_0,  (counter & 0x01) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD1 (LSB)
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_7,  (counter & 0x02) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD2
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_14, (counter & 0x04) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD3 (MSB)
}
/* USER CODE END 0 */

int main(void) {
  MX_GPIO_Init();

  while (1) {
    // Everything is event-driven via EXTI13 interrupts
  }
}

/* USER CODE BEGIN 4 */
void HAL_GPIO_EXTI_Callback(uint16_t GPIO_Pin) {
  if (GPIO_Pin == GPIO_PIN_13) {
    uint32_t current_time = HAL_GetTick();
    if ((current_time - last_interrupt_time) > DEBOUNCE_DELAY_MS) {
      last_interrupt_time = current_time;
      increment_counter();
    }
  }
}
/* USER CODE END 4 */`,
    parts: [
      {
        slot: "USER CODE BEGIN PD (debounce macro)",
        code: `#define DEBOUNCE_DELAY_MS 50 // Debounce delay in milliseconds`
      },
      {
        slot: "USER CODE BEGIN PV (volatile globals)",
        code: `volatile uint8_t counter = 0;
volatile uint32_t last_interrupt_time = 0;`
      },
      {
        slot: "USER CODE BEGIN 0 (helper function before main)",
        code: `void increment_counter(void) {
  counter = (counter + 1) % 8;
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_0,  (counter & 0x01) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD1 (LSB)
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_7,  (counter & 0x02) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD2
  HAL_GPIO_WritePin(GPIOB, GPIO_PIN_14, (counter & 0x04) ? GPIO_PIN_SET : GPIO_PIN_RESET); // LD3 (MSB)
}`
      },
      {
        slot: "USER CODE BEGIN 4 (EXTI13 callback with HAL_GetTick debounce)",
        code: `void HAL_GPIO_EXTI_Callback(uint16_t GPIO_Pin) {
  if (GPIO_Pin == GPIO_PIN_13) {
    uint32_t current_time = HAL_GetTick();
    if ((current_time - last_interrupt_time) > DEBOUNCE_DELAY_MS) {
      last_interrupt_time = current_time;
      increment_counter();
    }
  }
}`
      }
    ]
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const board = new NucleoF767ZIBoard("#gpioVirtualBoard", {
    defaultNote: "LD1 (PB0), LD2 (PB7), LD3 (PB14) show the live 3-bit counter. Press B1 (PC13) in Task 3."
  });

  // State
  let currentTask = "delay";
  let codeView = "single";
  let counter = 0;
  let isRunning = false;

  // Timers / animation handles
  let delayRaf = null;
  let delayStepStart = 0;
  let blockedMisses = 0;

  let tim7Interval = null;
  let freeLoopInterval = null;
  let freeLoopCount = 0;
  let tim7Irqs = 0;

  // EXTI debounce state
  let lastIrqTick = -1000;
  let rawEdges = 0;
  let acceptedEdges = 0;
  let filteredEdges = 0;
  const bootTime = performance.now();

  // DOM refs
  const decVal = document.getElementById("decVal");
  const binVal = document.getElementById("binVal");
  const startStopBtn = document.getElementById("startStopBtn");
  const resetCounterBtn = document.getElementById("resetCounterBtn");
  const traceLog = document.getElementById("eventTraceLog");
  const traceModeLabel = document.getElementById("traceModeLabel");
  const clearEventLogBtn = document.getElementById("clearEventLogBtn");
  const conceptExplain = document.getElementById("conceptExplain");
  const codeContainer = document.getElementById("codeContainer");
  const currentTaskCheck = document.getElementById("currentTaskCheck");
  const currentTaskCheckLabel = document.getElementById("currentTaskCheckLabel");
  const truthTableBody = document.getElementById("truthTableBody");

  // Task 1 refs
  const delayMsRange = document.getElementById("delayMsRange");
  const delayMsLabel = document.getElementById("delayMsLabel");
  const delayBarFill = document.getElementById("delayBarFill");
  const delayBarPct = document.getElementById("delayBarPct");
  const testBlockingBtn = document.getElementById("testBlockingBtn");
  const blockedMissCount = document.getElementById("blockedMissCount");

  // Task 2 refs
  const tim7Psc = document.getElementById("tim7Psc");
  const tim7Arr = document.getElementById("tim7Arr");
  const resetTim7Btn = document.getElementById("resetTim7Btn");
  const tim7PeriodVal = document.getElementById("tim7PeriodVal");
  const freeLoopCycles = document.getElementById("freeLoopCycles");
  const tim7IrqCount = document.getElementById("tim7IrqCount");

  // Task 3 refs
  const debounceSlider = document.getElementById("debounceSlider");
  const debounceLabel = document.getElementById("debounceLabel");
  const bounceSimToggle = document.getElementById("bounceSimToggle");
  const pressPc13Btn = document.getElementById("pressPc13Btn");
  const rawEdgeCount = document.getElementById("rawEdgeCount");
  const acceptedEdgeCount = document.getElementById("acceptedEdgeCount");
  const filteredEdgeCount = document.getElementById("filteredEdgeCount");

  // ---------- Build Truth Table ----------
  function buildTruthTable() {
    truthTableBody.innerHTML = "";
    for (let i = 0; i < 8; i++) {
      const b2 = (i & 0x04) ? 1 : 0;
      const b1 = (i & 0x02) ? 1 : 0;
      const b0 = (i & 0x01) ? 1 : 0;
      const tr = document.createElement("tr");
      tr.dataset.rowVal = String(i);
      tr.innerHTML = `
        <td>${i}</td>
        <td><code>${b2}${b1}${b0}</code></td>
        <td>${b2 ? "ON (Red)" : "OFF"}</td>
        <td>${b1 ? "ON (Blue)" : "OFF"}</td>
        <td>${b0 ? "ON (Green)" : "OFF"}</td>
      `;
      truthTableBody.appendChild(tr);
    }
  }

  // ---------- Trace Logger ----------
  function appendTrace(type, tag, msg) {
    const line = document.createElement("div");
    line.className = `log-line log-${type}`;
    const t = document.createElement("span");
    t.className = "log-tag";
    t.textContent = tag;
    const m = document.createElement("span");
    m.textContent = msg;
    line.append(t, m);
    traceLog.appendChild(line);
    traceLog.scrollTop = traceLog.scrollHeight;
  }

  // ---------- Update LEDs + Bitwise Cards + Truth Table ----------
  function applyCounter(val) {
    counter = ((val % 8) + 8) % 8;
    const bin = counter.toString(2).padStart(3, "0");
    const b2 = (counter & 0x04) ? 1 : 0;
    const b1 = (counter & 0x02) ? 1 : 0;
    const b0 = (counter & 0x01) ? 1 : 0;

    decVal.textContent = String(counter);
    binVal.textContent = bin;

    document.getElementById("bitVal2").textContent = String(b2);
    document.getElementById("bitVal1").textContent = String(b1);
    document.getElementById("bitVal0").textContent = String(b0);

    document.getElementById("bitCard2").className = `bit-card ${b2 ? "is-high-red" : ""}`;
    document.getElementById("bitCard1").className = `bit-card ${b1 ? "is-high-blue" : ""}`;
    document.getElementById("bitCard0").className = `bit-card ${b0 ? "is-high-green" : ""}`;

    board.setBinary3Bit(counter);

    truthTableBody.querySelectorAll("tr").forEach((tr) => {
      tr.classList.toggle("truth-table-active", Number(tr.dataset.rowVal) === counter);
    });
  }

  // ---------- Stop All Active Loops ----------
  function stopAllRunners() {
    isRunning = false;
    if (delayRaf) {
      cancelAnimationFrame(delayRaf);
      delayRaf = null;
    }
    if (tim7Interval) {
      clearInterval(tim7Interval);
      tim7Interval = null;
    }
    if (freeLoopInterval) {
      clearInterval(freeLoopInterval);
      freeLoopInterval = null;
    }
    delayBarFill.style.width = "0%";
    delayBarPct.textContent = "Idle";
    updateStartStopButton();
  }

  function updateStartStopButton() {
    if (currentTask === "exti") {
      startStopBtn.classList.add("hidden");
      return;
    }
    startStopBtn.classList.remove("hidden");
    startStopBtn.textContent = isRunning ? "Stop" : "Start";
    startStopBtn.className = isRunning ? "btn btn-danger-outline btn-sm" : "btn btn-teal btn-sm";
  }

  // ---------- Task 1 Runner: HAL_Delay Busy-Wait ----------
  function startDelayRunner() {
    stopAllRunners();
    isRunning = true;
    updateStartStopButton();
    delayStepStart = performance.now();
    board.setCpuStatus("BLOCKED: HAL_Delay", "blocked");
    appendTrace("err", "DELAY", `Entered for-loop at i=${counter}; CPU stalled inside HAL_Delay(${delayMsRange.value})`);

    function tick(now) {
      if (!isRunning || currentTask !== "delay") return;
      const duration = Number(delayMsRange.value);
      const elapsed = now - delayStepStart;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));

      delayBarFill.style.width = `${pct}%`;
      delayBarPct.textContent = `${Math.min(duration, Math.round(elapsed))} / ${duration} ms`;

      if (elapsed >= duration) {
        delayStepStart = now;
        applyCounter(counter + 1);
        appendTrace("tx", "GPIO", `HAL_GPIO_WritePin -> count = ${counter} (${counter.toString(2).padStart(3, "0")}) -> blocking again`);
        board.setInspector("HAL_Delay", `Updated LEDs to ${counter.toString(2).padStart(3, "0")}, stalling CPU ${duration} ms`);
      }
      delayRaf = requestAnimationFrame(tick);
    }

    delayRaf = requestAnimationFrame(tick);
  }

  // ---------- Task 2 Runner: TIM7 Hardware Interrupt ----------
  function calcTim7Ms() {
    const psc = Math.max(1, Number(tim7Psc.value) || 48000);
    const arr = Math.max(1, Number(tim7Arr.value) || 2000);
    const sec = (psc * arr) / 96_000_000;
    tim7PeriodVal.textContent = `${sec.toFixed(3)} s`;
    return Math.max(150, Math.round(sec * 1000));
  }

  function startTim7Runner() {
    stopAllRunners();
    isRunning = true;
    updateStartStopButton();
    const ms = calcTim7Ms();

    board.setCpuStatus("CPU: main() Free", "active");
    appendTrace("sys", "TIM7", `HAL_TIM_Base_Start_IT(&htim7) started (period = ${(ms / 1000).toFixed(3)} s). Main loop is free!`);

    freeLoopInterval = setInterval(() => {
      freeLoopCount += 420;
      freeLoopCycles.textContent = freeLoopCount.toLocaleString();
    }, 60);

    tim7Interval = setInterval(() => {
      tim7Irqs++;
      tim7IrqCount.textContent = String(tim7Irqs);
      board.setCpuStatus("IRQ: TIM7", "irq");
      applyCounter(counter + 1);
      appendTrace("rx", "TIM7", `PeriodElapsedCallback -> increment_counter() -> ${counter} (${counter.toString(2).padStart(3, "0")})`);
      board.setInspector("TIM7 ISR", `IRQ #${tim7Irqs} updated LEDs to ${counter.toString(2).padStart(3, "0")}`);
      setTimeout(() => {
        if (currentTask === "timer" && isRunning) board.setCpuStatus("CPU: main() Free", "active");
      }, 180);
    }, ms);
  }

  // ---------- Task 3 Handler: PC13 EXTI + Debounce ----------
  function handleExtiEdge(edgeLabel) {
    const nowTick = Math.round(performance.now() - bootTime);
    const debounceMs = Number(debounceSlider.value);
    const delta = nowTick - lastIrqTick;

    rawEdges++;
    rawEdgeCount.textContent = String(rawEdges);

    if (delta > debounceMs) {
      lastIrqTick = nowTick;
      acceptedEdges++;
      acceptedEdgeCount.textContent = String(acceptedEdges);
      board.setCpuStatus("IRQ: EXTI13", "irq");
      applyCounter(counter + 1);
      appendTrace(
        "tx",
        "EXTI",
        `[${edgeLabel}] tick=${nowTick}ms (Δ=${delta}ms > ${debounceMs}ms) -> ACCEPTED -> count=${counter} (${counter.toString(2).padStart(3, "0")})`
      );
      board.setInspector("EXTI13", `Valid press accepted -> LEDs = ${counter.toString(2).padStart(3, "0")}`);
      setTimeout(() => {
        if (currentTask === "exti") board.setCpuStatus("CPU: main() Free", "active");
      }, 200);
    } else {
      filteredEdges++;
      filteredEdgeCount.textContent = String(filteredEdges);
      appendTrace(
        "err",
        "BOUNCE",
        `[${edgeLabel}] tick=${nowTick}ms (Δ=${delta}ms ≤ ${debounceMs}ms) -> IGNORED by debounce`
      );
    }
  }

  function triggerPc13Press() {
    if (currentTask !== "exti") {
      appendTrace("sys", "INFO", "PC13 EXTI is configured in Task 3. Switch to Task 3 to test button interrupts.");
      return;
    }

    handleExtiEdge("Edge 1");

    if (bounceSimToggle.checked) {
      setTimeout(() => handleExtiEdge("Bounce 2"), 15);
      setTimeout(() => handleExtiEdge("Bounce 3"), 30);
    }
  }

  // ---------- Render Manual Code (Single vs Parts) ----------
  function renderCode() {
    const task = GPIO_HAL_TASKS[currentTask];
    codeContainer.innerHTML = "";

    const blocks =
      codeView === "single"
        ? [{ slot: `Core/Src/main.c — ${task.label} (Single View)`, code: task.single }]
        : task.parts;

    blocks.forEach((b) => {
      const card = document.createElement("div");
      card.className = "code-block-card";

      const bar = document.createElement("div");
      bar.className = "code-block-bar";

      const title = document.createElement("span");
      title.textContent = b.slot;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-outline btn-sm";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(b.code);
          copyBtn.textContent = "Copied!";
          setTimeout(() => (copyBtn.textContent = "Copy"), 1200);
        } catch {
          copyBtn.textContent = "Select & Copy";
        }
      });

      const pre = document.createElement("pre");
      pre.className = "code-pre";
      pre.textContent = b.code;

      bar.append(title, copyBtn);
      card.append(bar, pre);
      codeContainer.appendChild(card);
    });
  }

  // ---------- Progress Sync with Hub ----------
  function syncTaskCheckbox() {
    const task = GPIO_HAL_TASKS[currentTask];
    let state = {};
    try {
      state = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY)) || {};
    } catch {
      state = {};
    }
    currentTaskCheck.checked = Boolean(state[task.id]);
    currentTaskCheckLabel.textContent = task.checkLabel;
  }

  currentTaskCheck.addEventListener("change", () => {
    const task = GPIO_HAL_TASKS[currentTask];
    let state = {};
    try {
      state = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY)) || {};
    } catch {
      state = {};
    }
    state[task.id] = currentTaskCheck.checked;
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(state));
  });

  // ---------- Select Task ----------
  function selectTask(taskKey) {
    stopAllRunners();
    currentTask = taskKey;
    const task = GPIO_HAL_TASKS[taskKey];

    document.querySelectorAll("[data-gpio-task]").forEach((btn) => {
      const active = btn.dataset.gpioTask === taskKey;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    ["delay", "timer", "exti"].forEach((k) => {
      document.getElementById(`ctrl-${k}`).classList.toggle("hidden", k !== taskKey);
    });

    traceModeLabel.textContent = task.label;
    conceptExplain.textContent = task.concept;
    applyCounter(0);
    renderCode();
    syncTaskCheckbox();
    updateStartStopButton();

    if (taskKey === "delay") {
      board.setCpuStatus("CPU: Ready (Polling)", "active");
      appendTrace("sys", "MODE", "Task 1 selected. Click Start to run blocking HAL_Delay(1000) counter.");
    } else if (taskKey === "timer") {
      calcTim7Ms();
      freeLoopCount = 0;
      tim7Irqs = 0;
      freeLoopCycles.textContent = "0";
      tim7IrqCount.textContent = "0";
      board.setCpuStatus("CPU: main() Free", "active");
      appendTrace("sys", "MODE", "Task 2 selected. Click Start to launch TIM7 interrupt mode.");
    } else if (taskKey === "exti") {
      rawEdges = 0;
      acceptedEdges = 0;
      filteredEdges = 0;
      rawEdgeCount.textContent = "0";
      acceptedEdgeCount.textContent = "0";
      filteredEdgeCount.textContent = "0";
      board.setCpuStatus("CPU: main() Free", "active");
      appendTrace("sys", "MODE", "Task 3 armed on GPIO_EXTI13 (PC13). Press B1 USER on the board or button above!");
    }
  }

  // ---------- Event Bindings ----------
  document.querySelectorAll("[data-gpio-task]").forEach((btn) => {
    btn.addEventListener("click", () => selectTask(btn.dataset.gpioTask));
  });

  document.querySelectorAll("[data-code-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      codeView = btn.dataset.codeView;
      document.querySelectorAll("[data-code-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.codeView === codeView);
      });
      renderCode();
    });
  });

  startStopBtn.addEventListener("click", () => {
    if (isRunning) {
      stopAllRunners();
      board.setCpuStatus("CPU: Paused", "active");
      appendTrace("sys", "STOP", "Simulation paused.");
    } else if (currentTask === "delay") {
      startDelayRunner();
    } else if (currentTask === "timer") {
      startTim7Runner();
    }
  });

  resetCounterBtn.addEventListener("click", () => {
    applyCounter(0);
    blockedMisses = 0;
    blockedMissCount.textContent = "0";
    appendTrace("sys", "RESET", "Counter reset to 0 (000).");
  });

  delayMsRange.addEventListener("input", () => {
    delayMsLabel.textContent = `${delayMsRange.value} ms`;
  });

  testBlockingBtn.addEventListener("click", () => {
    if (isRunning && currentTask === "delay") {
      blockedMisses++;
      blockedMissCount.textContent = String(blockedMisses);
      appendTrace("err", "STALL", "Background task BLOCKED! CPU is stuck inside HAL_Delay() and cannot respond.");
    } else {
      appendTrace("sys", "INFO", "Click Start first so HAL_Delay() is actively stalling the CPU.");
    }
  });

  tim7Psc.addEventListener("input", () => {
    calcTim7Ms();
    if (isRunning && currentTask === "timer") startTim7Runner();
  });

  tim7Arr.addEventListener("input", () => {
    calcTim7Ms();
    if (isRunning && currentTask === "timer") startTim7Runner();
  });

  resetTim7Btn.addEventListener("click", () => {
    tim7Psc.value = 48000;
    tim7Arr.value = 2000;
    calcTim7Ms();
    if (isRunning && currentTask === "timer") startTim7Runner();
  });

  debounceSlider.addEventListener("input", () => {
    debounceLabel.textContent = `${debounceSlider.value} ms`;
  });

  pressPc13Btn.addEventListener("click", triggerPc13Press);
  board.onButtonPress(triggerPc13Press);

  board.onReset(() => {
    stopAllRunners();
    applyCounter(0);
    appendTrace("sys", "NRST", "Hardware reset button pressed.");
  });

  clearEventLogBtn.addEventListener("click", () => {
    traceLog.innerHTML = "";
  });

  // Boot
  buildTruthTable();
  selectTask("delay");
});
