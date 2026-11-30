// js/gpio-arduino.js
// Interactive simulator for Chapter 6: GPIO using STM32Duino (Blink, Debounce, PWM Fading, A0 Calibration).

const TASKS_STORAGE_KEY = "stm32_f767zi_lab_tasks";

const DUINO_PARTS = {
  blink: {
    id: "ch6-blink",
    label: "Part 1: Simple Blink",
    checkLabel: "Mark Part 1 (Simple Blink) done on Lab Hub",
    pins: [],
    concept:
      "Under the hood, STM32Duino maps Arduino's pinMode(PB0, OUTPUT) and digitalWrite() straight to STM32 HAL GPIO registers. On the Nucleo-F767ZI, LED_BUILTIN resolves to PB0 (LD1 Green). The lab task expands setup() and loop() to toggle all three onboard LEDs (PB0, PB7, PB14) together.",
    baseTitle: "File -> Examples -> 01.Basics -> Blink (PB0 / LED_BUILTIN)",
    baseCode: `void setup() {
  // On Nucleo-F767ZI, LED_BUILTIN maps to PB0 (LD1 Green)
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(1000);
  digitalWrite(LED_BUILTIN, LOW);
  delay(1000);
}`,
    taskTitle: "Task Solution: Blink All 3 Onboard LEDs (PB0, PB7, PB14)",
    taskCode: `const int leds[] = {PB0, PB7, PB14};

void setup() {
  for (int i = 0; i < 3; i++) {
    pinMode(leds[i], OUTPUT);
  }
}

void loop() {
  for (int i = 0; i < 3; i++) digitalWrite(leds[i], HIGH);
  delay(1000);
  for (int i = 0; i < 3; i++) digitalWrite(leds[i], LOW);
  delay(1000);
}`
  },

  debounce: {
    id: "ch6-debounce",
    label: "Part 2: Debounce Input",
    checkLabel: "Mark Part 2 (Debounce Input) done on Lab Hub",
    pins: [],
    concept:
      "Instead of hardware interrupts like Chapter 4, Arduino's Debounce sketch polls digitalRead(PC13) inside loop() and checks millis() to verify the pin stayed stable for 50 ms before accepting the press. The lab task cycles an index through PB0 -> PB7 -> PB14 -> OFF on each clean press.",
    baseTitle: "File -> Examples -> 02.Digital -> Debounce (PC13 -> PB0)",
    baseCode: `const int btnPin = PC13;
const int ledPin = PB0;

int ledState = LOW;
int buttonState;
int lastButtonState = LOW;
unsigned long lastDebounceTime = 0;
unsigned long debounceDelay = 50;

void setup() {
  pinMode(btnPin, INPUT);
  pinMode(ledPin, OUTPUT);
  digitalWrite(ledPin, ledState);
}

void loop() {
  int reading = digitalRead(btnPin);
  if (reading != lastButtonState) {
    lastDebounceTime = millis();
  }
  if ((millis() - lastDebounceTime) > debounceDelay) {
    if (reading != buttonState) {
      buttonState = reading;
      if (buttonState == HIGH) {
        ledState = !ledState;
        digitalWrite(ledPin, ledState);
      }
    }
  }
  lastButtonState = reading;
}`,
    taskTitle: "Task Solution: Cycle PB0 -> PB7 -> PB14 on Each Debounced Press",
    taskCode: `const int btnPin = PC13;
const int leds[] = {PB0, PB7, PB14};

int stage = 0; // 0=OFF, 1=PB0, 2=PB7, 3=PB14
int buttonState = LOW;
int lastButtonState = LOW;
unsigned long lastDebounceTime = 0;
const unsigned long debounceDelay = 50;

void setup() {
  pinMode(btnPin, INPUT);
  for (int i = 0; i < 3; i++) pinMode(leds[i], OUTPUT);
}

void loop() {
  int reading = digitalRead(btnPin);
  if (reading != lastButtonState) lastDebounceTime = millis();

  if ((millis() - lastDebounceTime) > debounceDelay) {
    if (reading != buttonState) {
      buttonState = reading;
      if (buttonState == HIGH) {
        stage = (stage + 1) % 4;
        digitalWrite(PB0,  stage == 1 ? HIGH : LOW);
        digitalWrite(PB7,  stage == 2 ? HIGH : LOW);
        digitalWrite(PB14, stage == 3 ? HIGH : LOW);
      }
    }
  }
  lastButtonState = reading;
}`
  },

  fading: {
    id: "ch6-fading",
    label: "Part 3: PWM Fading",
    checkLabel: "Mark Part 3 (PWM Fading) done on Lab Hub",
    pins: [],
    concept:
      "Microcontroller GPIO pins cannot output a true analog voltage like 1.65V—instead, analogWrite(pin, 0..255) uses an internal STM32 hardware timer to switch the pin ON and OFF hundreds of times per second (Pulse Width Modulation). Your eye averages the duty cycle into smooth brightness. Writing (255 - fadeValue) to PB7 fades it in exact opposition to PB0.",
    baseTitle: "File -> Examples -> 03.Analog -> Fading (PB0)",
    baseCode: `int ledPin = PB0; // LD1 Green

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  for (int fadeValue = 0; fadeValue <= 255; fadeValue += 5) {
    analogWrite(ledPin, fadeValue);
    delay(30);
  }
  for (int fadeValue = 255; fadeValue >= 0; fadeValue -= 5) {
    analogWrite(ledPin, fadeValue);
    delay(30);
  }
}`,
    taskTitle: "Task Solution: Alternately Fade PB0 and PB7",
    taskCode: `const int led1 = PB0; // LD1 Green
const int led2 = PB7; // LD2 Blue

void setup() {
  pinMode(led1, OUTPUT);
  pinMode(led2, OUTPUT);
}

void loop() {
  for (int v = 0; v <= 255; v += 5) {
    analogWrite(led1, v);        // PB0 fades in
    analogWrite(led2, 255 - v);  // PB7 fades out
    delay(30);
  }
  for (int v = 255; v >= 0; v -= 5) {
    analogWrite(led1, v);        // PB0 fades out
    analogWrite(led2, 255 - v);  // PB7 fades in
    delay(30);
  }
}`
  },

  calib: {
    id: "ch6-calib",
    label: "Part 4: A0 Calibration",
    checkLabel: "Mark Part 4 (Analog Calibration) done on Lab Hub",
    pins: ["3.3V", "GND", "A0"],
    concept:
      "The STM32's ADC converts the potentiometer voltage on A0 (0–3.3V) into a 10-bit integer (0–1023 in default Arduino resolution). Because real potentiometers or sensors rarely hit exact 0 and 1023, the calibration phase lights up PB7 (Blue) while recording observed sensorMin and sensorMax. Afterward, constrain() and map() stretch that exact physical range cleanly onto 0–255 PWM on PB0.",
    baseTitle: "Lab Manual Example: 10-Second Potentiometer Calibration (A0 -> PB0, PB7 indicator)",
    baseCode: `const int sensorPin = A0;
const int ledPin = PB0;
const int indicatorLed = PB7;

int sensorValue = 0;
int sensorMin = 1023;
int sensorMax = 0;

void setup() {
  Serial.begin(115200);
  pinMode(indicatorLed, OUTPUT);
  digitalWrite(indicatorLed, HIGH);

  // Calibrate during the first 10 seconds
  while (millis() < 10000) {
    sensorValue = analogRead(sensorPin);
    if (sensorValue > sensorMax) sensorMax = sensorValue;
    if (sensorValue < sensorMin) sensorMin = sensorValue;

    Serial.print("sensorMin:"); Serial.print(sensorMin);
    Serial.print(",sensorMax:"); Serial.print(sensorMax);
    Serial.print(",sensorValue:"); Serial.println(sensorValue);
  }

  Serial.println("Calibration Done.");
  digitalWrite(indicatorLed, LOW);
}

void loop() {
  sensorValue = analogRead(sensorPin);
  sensorValue = constrain(sensorValue, sensorMin, sensorMax);
  sensorValue = map(sensorValue, sensorMin, sensorMax, 0, 255);
  analogWrite(ledPin, sensorValue);
}`,
    taskTitle: "Task Solution: Calibrate Until User Button (PC13) Is Pressed",
    taskCode: `const int sensorPin = A0;
const int ledPin = PB0;
const int indicatorLed = PB7;
const int buttonPin = PC13;

int sensorValue = 0;
int sensorMin = 1023;
int sensorMax = 0;

void setup() {
  Serial.begin(115200);
  pinMode(indicatorLed, OUTPUT);
  pinMode(buttonPin, INPUT);
  digitalWrite(indicatorLed, HIGH);

  // Calibrate until B1 USER (PC13) is pressed
  while (digitalRead(buttonPin) == LOW) {
    sensorValue = analogRead(sensorPin);
    if (sensorValue > sensorMax) sensorMax = sensorValue;
    if (sensorValue < sensorMin) sensorMin = sensorValue;

    Serial.print("sensorMin:"); Serial.print(sensorMin);
    Serial.print(",sensorMax:"); Serial.print(sensorMax);
    Serial.print(",sensorValue:"); Serial.println(sensorValue);
    delay(100);
  }

  Serial.println("Calibration Done (Button Pressed).");
  digitalWrite(indicatorLed, LOW);
}

void loop() {
  sensorValue = analogRead(sensorPin);
  sensorValue = constrain(sensorValue, sensorMin, sensorMax);
  sensorValue = map(sensorValue, sensorMin, sensorMax, 0, 255);
  analogWrite(ledPin, sensorValue);
}`
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const board = new NucleoF767ZIBoard("#duinoVirtualBoard", {
    defaultNote: "STM32Duino running on Nucleo-F767ZI (PB0, PB7, PB14, PC13, A0)."
  });

  // Global part & code view state
  let currentPart = "blink";
  let sketchView = "base";

  // Part 1: Blink state
  let blinkMode = "base";
  let blinkRunning = false;
  let blinkHigh = false;
  let blinkTimer = null;

  // Part 2: Debounce state
  let debounceMode = "base";
  let debounceStage = 0;
  let debounceValid = 0;
  let debounceNoise = 0;
  let lastDebounceTick = -1000;
  const bootMs = performance.now();

  // Part 3: Fading state
  let fadeMode = "base";
  let fadeRunning = false;
  let fadeValue = 0;
  let fadeDir = 1;
  let fadeTimer = null;

  // Part 4: Calibration state
  let calibMode = "base";
  let calibState = "idle"; // 'idle' | 'calibrating' | 'running'
  let sensorMin = 1023;
  let sensorMax = 0;
  let calibTimer = null;
  let calibStartMs = 0;

  // Shared DOM
  const serialLog = document.getElementById("duinoSerialLog");
  const serialModeTag = document.getElementById("serialModeTag");
  const clearSerialBtn = document.getElementById("clearSerialBtn");
  const conceptExplain = document.getElementById("conceptExplain");
  const sketchContainer = document.getElementById("sketchContainer");
  const currentPartCheck = document.getElementById("currentPartCheck");
  const currentPartCheckLabel = document.getElementById("currentPartCheckLabel");

  // Part 1 DOM
  const blinkToggleBtn = document.getElementById("blinkToggleBtn");
  const blinkDelaySlider = document.getElementById("blinkDelaySlider");
  const blinkDelayLabel = document.getElementById("blinkDelayLabel");

  // Part 2 DOM
  const debouncePressBtn = document.getElementById("debouncePressBtn");
  const duinoDebounceSlider = document.getElementById("duinoDebounceSlider");
  const duinoDebounceLabel = document.getElementById("duinoDebounceLabel");
  const duinoBounceCheck = document.getElementById("duinoBounceCheck");

  // Part 3 DOM
  const fadeToggleBtn = document.getElementById("fadeToggleBtn");
  const fadeSpeedSlider = document.getElementById("fadeSpeedSlider");
  const fadeSpeedLabel = document.getElementById("fadeSpeedLabel");
  const pwmCanvas = document.getElementById("pwmCanvas");
  const pwmCtx = pwmCanvas.getContext("2d");

  // Part 4 DOM
  const potSlider = document.getElementById("potSlider");
  const potRawVal = document.getElementById("potRawVal");
  const potVoltVal = document.getElementById("potVoltVal");
  const startCalibBtn = document.getElementById("startCalibBtn");
  const stopCalibBtn = document.getElementById("stopCalibBtn");
  const calibPhaseBadge = document.getElementById("calibPhaseBadge");
  const calibTimerText = document.getElementById("calibTimerText");
  const calibMinVal = document.getElementById("calibMinVal");
  const calibMaxVal = document.getElementById("calibMaxVal");
  const calibPwmVal = document.getElementById("calibPwmVal");

  // ---------- Serial Monitor Helper ----------
  function appendSerial(type, tag, text) {
    const line = document.createElement("div");
    line.className = `log-line log-${type}`;
    const t = document.createElement("span");
    t.className = "log-tag";
    t.textContent = tag;
    const m = document.createElement("span");
    m.textContent = text;
    line.append(t, m);
    serialLog.appendChild(line);
    if (serialLog.children.length > 60) {
      serialLog.removeChild(serialLog.firstChild);
    }
    serialLog.scrollTop = serialLog.scrollHeight;
  }

  // ---------- Stop All Active Intervals ----------
  function stopAllParts() {
    if (blinkTimer) {
      clearInterval(blinkTimer);
      blinkTimer = null;
    }
    blinkRunning = false;

    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    fadeRunning = false;

    if (calibTimer) {
      clearInterval(calibTimer);
      calibTimer = null;
    }

    board.setBinary3Bit(0);
  }

  // =========================================================================
  // PART 1: SIMPLE BLINK
  // =========================================================================
  function updateBlinkUi() {
    const pb0 = blinkHigh;
    const pb7 = blinkMode === "task" && blinkHigh;
    const pb14 = blinkMode === "task" && blinkHigh;

    board.setLed("PB0", pb0);
    board.setLed("PB7", pb7);
    board.setLed("PB14", pb14);

    document.getElementById("blinkStatePb0").textContent = pb0 ? "HIGH (1)" : "LOW (0)";
    document.getElementById("blinkStatePb7").textContent = pb7 ? "HIGH (1)" : "LOW (0)";
    document.getElementById("blinkStatePb14").textContent = pb14 ? "HIGH (1)" : "LOW (0)";
  }

  function startBlink() {
    if (blinkTimer) clearInterval(blinkTimer);
    blinkRunning = true;
    blinkToggleBtn.textContent = "Stop Blink";
    blinkToggleBtn.className = "btn btn-danger-outline btn-sm";
    board.setCpuStatus("loop(): delay()", "blocked");

    const ms = Number(blinkDelaySlider.value);
    blinkHigh = true;
    updateBlinkUi();

    blinkTimer = setInterval(() => {
      blinkHigh = !blinkHigh;
      updateBlinkUi();
      const targetPins = blinkMode === "task" ? "PB0, PB7, PB14" : "LED_BUILTIN (PB0)";
      board.setInspector("digitalWrite", `${targetPins} -> ${blinkHigh ? "HIGH" : "LOW"}`);
    }, ms);
  }

  function stopBlink() {
    if (blinkTimer) {
      clearInterval(blinkTimer);
      blinkTimer = null;
    }
    blinkRunning = false;
    blinkHigh = false;
    updateBlinkUi();
    blinkToggleBtn.textContent = "Start Blink";
    blinkToggleBtn.className = "btn btn-teal btn-sm";
    board.setCpuStatus("CPU: Paused", "active");
  }

  // =========================================================================
  // PART 2: DEBOUNCE INPUT
  // =========================================================================
  function applyDebounceLed() {
    if (debounceMode === "base") {
      const on = debounceStage % 2 === 1;
      board.setLed("PB0", on);
      board.setLed("PB7", false);
      board.setLed("PB14", false);
      document.getElementById("debounceStageReadout").textContent = on ? "PB0 ON" : "PB0 OFF";
    } else {
      const s = debounceStage % 4;
      board.setLed("PB0", s === 1);
      board.setLed("PB7", s === 2);
      board.setLed("PB14", s === 3);
      const names = ["ALL OFF", "LD1 (PB0)", "LD2 (PB7)", "LD3 (PB14)"];
      document.getElementById("debounceStageReadout").textContent = names[s];
    }
  }

  function processDebounceEdge(label) {
    const now = Math.round(performance.now() - bootMs);
    const delay = Number(duinoDebounceSlider.value);
    const delta = now - lastDebounceTick;

    if (delta > delay) {
      lastDebounceTick = now;
      debounceValid++;
      debounceStage++;
      applyDebounceLed();
      document.getElementById("debounceValidCount").textContent = String(debounceValid);
      appendSerial(
        "tx",
        "PRESS",
        `[${label}] Δ=${delta}ms > ${delay}ms -> accepted -> ${document.getElementById("debounceStageReadout").textContent}`
      );
      board.setInspector("Debounce", `Clean press -> ${document.getElementById("debounceStageReadout").textContent}`);
    } else {
      debounceNoise++;
      document.getElementById("debounceNoiseCount").textContent = String(debounceNoise);
      appendSerial("err", "NOISE", `[${label}] Δ=${delta}ms ≤ ${delay}ms -> bounce filtered out`);
    }
  }

  function triggerDebounceButton() {
    if (currentPart === "calib" && calibState === "calibrating" && calibMode === "task") {
      finishCalibration("Button PC13 pressed");
      return;
    }
    if (currentPart !== "debounce") return;

    processDebounceEdge("Press 1");
    if (duinoBounceCheck.checked) {
      setTimeout(() => processDebounceEdge("Bounce 2"), 15);
      setTimeout(() => processDebounceEdge("Bounce 3"), 30);
    }
  }

  // =========================================================================
  // PART 3: PWM FADING + OSCILLOSCOPE CANVAS
  // =========================================================================
  function drawPwmWave(dutyGreen, dutyBlue) {
    const w = pwmCanvas.width;
    const h = pwmCanvas.height;
    pwmCtx.clearRect(0, 0, w, h);

    // Subtle horizontal grid
    pwmCtx.strokeStyle = "#1c2238";
    pwmCtx.lineWidth = 1;
    [22, 52, 68, 98].forEach((y) => {
      pwmCtx.beginPath();
      pwmCtx.moveTo(0, y);
      pwmCtx.lineTo(w, y);
      pwmCtx.stroke();
    });

    function drawChannel(duty0to255, yHigh, yLow, color) {
      const cycles = 4;
      const periodW = w / cycles;
      const highW = (duty0to255 / 255) * periodW;

      pwmCtx.strokeStyle = color;
      pwmCtx.lineWidth = 2.4;
      pwmCtx.beginPath();

      for (let i = 0; i < cycles; i++) {
        const x0 = i * periodW;
        const xFall = x0 + highW;
        const xEnd = x0 + periodW;

        if (duty0to255 <= 0) {
          if (i === 0) pwmCtx.moveTo(x0, yLow);
          pwmCtx.lineTo(xEnd, yLow);
        } else if (duty0to255 >= 255) {
          if (i === 0) pwmCtx.moveTo(x0, yHigh);
          pwmCtx.lineTo(xEnd, yHigh);
        } else {
          if (i === 0) pwmCtx.moveTo(x0, yLow);
          pwmCtx.lineTo(x0, yHigh);
          pwmCtx.lineTo(xFall, yHigh);
          pwmCtx.lineTo(xFall, yLow);
          pwmCtx.lineTo(xEnd, yLow);
        }
      }
      pwmCtx.stroke();
    }

    drawChannel(dutyGreen, 22, 52, "#34f5a4");
    if (fadeMode === "task") {
      drawChannel(dutyBlue, 68, 98, "#60a5fa");
    } else {
      drawChannel(0, 68, 98, "#334155");
    }
  }

  function updateFadeUi() {
    const pb0Val = fadeValue;
    const pb7Val = fadeMode === "task" ? 255 - fadeValue : 0;

    board.setLed("PB0", pb0Val);
    board.setLed("PB7", pb7Val);
    board.setLed("PB14", 0);

    const p0 = Math.round((pb0Val / 255) * 100);
    const p7 = Math.round((pb7Val / 255) * 100);

    document.getElementById("pwmPb0Text").textContent = `${pb0Val} / 255 (${p0}%)`;
    document.getElementById("pwmPb7Text").textContent = `${pb7Val} / 255 (${p7}%)`;
    document.getElementById("pwmPb0Bar").style.width = `${p0}%`;
    document.getElementById("pwmPb7Bar").style.width = `${p7}%`;

    drawPwmWave(pb0Val, pb7Val);
  }

  function startFade() {
    if (fadeTimer) clearInterval(fadeTimer);
    fadeRunning = true;
    fadeToggleBtn.textContent = "Pause Fade";
    fadeToggleBtn.className = "btn btn-danger-outline btn-sm";
    board.setCpuStatus("PWM: analogWrite()", "active");

    fadeTimer = setInterval(() => {
      const step = Number(fadeSpeedSlider.value);
      fadeValue += fadeDir * step;
      if (fadeValue >= 255) {
        fadeValue = 255;
        fadeDir = -1;
      } else if (fadeValue <= 0) {
        fadeValue = 0;
        fadeDir = 1;
      }
      updateFadeUi();
    }, 30);
  }

  function stopFade() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    fadeRunning = false;
    fadeToggleBtn.textContent = "Resume Fade";
    fadeToggleBtn.className = "btn btn-teal btn-sm";
    board.setCpuStatus("CPU: Paused", "active");
  }

  // =========================================================================
  // PART 4: A0 POTENTIOMETER CALIBRATION
  // =========================================================================
  function updatePotReadout() {
    const raw = Number(potSlider.value);
    const volts = (raw / 1023) * 3.3;
    potRawVal.textContent = String(raw);
    potVoltVal.textContent = volts.toFixed(2);

    if (calibState === "running") {
      applyMappedLed(raw);
    }
  }

  function applyMappedLed(raw) {
    const min = Math.min(sensorMin, sensorMax);
    const max = Math.max(sensorMin, sensorMax);
    let pwm = 0;
    if (max > min) {
      const clamped = Math.max(min, Math.min(max, raw));
      pwm = Math.round(((clamped - min) * 255) / (max - min));
    } else {
      pwm = Math.round((raw / 1023) * 255);
    }

    board.setLed("PB0", pwm);
    board.setLed("PB7", 0);
    calibPwmVal.textContent = `${pwm} / 255`;
    board.setInspector("map(A0)", `raw=${raw} in [${min}, ${max}] -> analogWrite(PB0, ${pwm})`);
  }

  function finishCalibration(reason) {
    if (calibTimer) {
      clearInterval(calibTimer);
      calibTimer = null;
    }
    calibState = "running";
    board.setLed("PB7", false); // Indicator LED OFF
    board.setCpuStatus("loop(): map -> PWM", "active");
    board.pulseUart("tx");

    calibPhaseBadge.textContent = "Calibrated · Live PWM";
    calibPhaseBadge.className = "calib-badge running";
    stopCalibBtn.classList.add("hidden");
    calibTimerText.textContent = `Done (${reason}). Drag A0 knob to control PB0 brightness!`;

    appendSerial("tx", "DONE", `Calibration Done (${reason}). Range locked: [${sensorMin}, ${sensorMax}]`);
    applyMappedLed(Number(potSlider.value));
  }

  function startCalibration() {
    if (calibTimer) clearInterval(calibTimer);
    calibState = "calibrating";
    sensorMin = 1023;
    sensorMax = 0;
    calibStartMs = performance.now();

    board.setLed("PB0", 0);
    board.setLed("PB7", true); // Indicator LED ON during calibration
    board.setCpuStatus("setup(): Calibrating", "irq");

    calibPhaseBadge.textContent = "Calibrating (PB7 ON)";
    calibPhaseBadge.className = "calib-badge calibrating";
    stopCalibBtn.classList.toggle("hidden", calibMode !== "task");

    appendSerial("sys", "CAL", "PB7 HIGH -> Sweep the A0 potentiometer knob to record min & max!");

    calibTimer = setInterval(() => {
      const raw = Number(potSlider.value);
      if (raw < sensorMin) sensorMin = raw;
      if (raw > sensorMax) sensorMax = raw;

      calibMinVal.textContent = String(sensorMin);
      calibMaxVal.textContent = String(sensorMax);
      board.pulseUart("tx");
      appendSerial("tx", "115200", `sensorMin:${sensorMin},sensorMax:${sensorMax},sensorValue:${raw}`);

      if (calibMode === "base") {
        const elapsedSec = (performance.now() - calibStartMs) / 1000;
        const left = Math.max(0, 10 - elapsedSec);
        calibTimerText.textContent = `Calibrating: ${left.toFixed(1)} s remaining...`;
        if (elapsedSec >= 10) {
          finishCalibration("10.0 s window complete");
        }
      } else {
        calibTimerText.textContent = "Sweep A0 knob, then press B1 USER (PC13) to finish.";
      }
    }, 350);
  }

  // =========================================================================
  // SKETCH VIEWER & PROGRESS SYNC
  // =========================================================================
  function renderSketch() {
    const part = DUINO_PARTS[currentPart];
    const title = sketchView === "base" ? part.baseTitle : part.taskTitle;
    const code = sketchView === "base" ? part.baseCode : part.taskCode;

    sketchContainer.innerHTML = "";
    const card = document.createElement("div");
    card.className = "code-block-card";

    const bar = document.createElement("div");
    bar.className = "code-block-bar";

    const span = document.createElement("span");
    span.textContent = title;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-outline btn-sm";
    copyBtn.textContent = "Copy";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = "Copy"), 1200);
      } catch {
        copyBtn.textContent = "Select & Copy";
      }
    });

    const pre = document.createElement("pre");
    pre.className = "code-pre";
    pre.textContent = code;

    bar.append(span, copyBtn);
    card.append(bar, pre);
    sketchContainer.appendChild(card);
  }

  function syncPartCheckbox() {
    const part = DUINO_PARTS[currentPart];
    let state = {};
    try {
      state = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY)) || {};
    } catch {
      state = {};
    }
    currentPartCheck.checked = Boolean(state[part.id]);
    currentPartCheckLabel.textContent = part.checkLabel;
  }

  currentPartCheck.addEventListener("change", () => {
    const part = DUINO_PARTS[currentPart];
    let state = {};
    try {
      state = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY)) || {};
    } catch {
      state = {};
    }
    state[part.id] = currentPartCheck.checked;
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(state));
  });

  // =========================================================================
  // PART SWITCHER
  // =========================================================================
  function selectPart(partKey) {
    stopAllParts();
    currentPart = partKey;
    const part = DUINO_PARTS[partKey];

    document.querySelectorAll("[data-duino-part]").forEach((btn) => {
      const active = btn.dataset.duinoPart === partKey;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    ["blink", "debounce", "fading", "calib"].forEach((k) => {
      document.getElementById(`ctrl-${k}`).classList.toggle("hidden", k !== partKey);
    });

    board.highlightPins(part.pins);
    serialModeTag.textContent = part.label;
    conceptExplain.textContent = part.concept;
    renderSketch();
    syncPartCheckbox();

    if (partKey === "blink") {
      startBlink();
      appendSerial("sys", "SKETCH", "Loaded Part 1 (Blink). Toggle Base vs Task above.");
    } else if (partKey === "debounce") {
      debounceStage = 0;
      debounceValid = 0;
      debounceNoise = 0;
      document.getElementById("debounceValidCount").textContent = "0";
      document.getElementById("debounceNoiseCount").textContent = "0";
      applyDebounceLed();
      board.setCpuStatus("loop(): Polling PC13", "active");
      appendSerial("sys", "SKETCH", "Loaded Part 2 (Debounce). Press B1 USER (PC13) to test.");
    } else if (partKey === "fading") {
      fadeValue = 0;
      fadeDir = 1;
      startFade();
      appendSerial("sys", "SKETCH", "Loaded Part 3 (PWM Fading). Watch PB0 & PB7 duty cycles.");
    } else if (partKey === "calib") {
      calibState = "idle";
      sensorMin = 1023;
      sensorMax = 0;
      calibMinVal.textContent = "1023";
      calibMaxVal.textContent = "0";
      calibPwmVal.textContent = "0 / 255";
      calibPhaseBadge.textContent = "Idle";
      calibPhaseBadge.className = "calib-badge";
      stopCalibBtn.classList.add("hidden");
      calibTimerText.textContent = "Click Start Calibration, then drag the A0 knob!";
      updatePotReadout();
      board.setCpuStatus("ADC Ready (A0)", "active");
      appendSerial("sys", "SKETCH", "Loaded Part 4 (Calibration). Click Start Calibration to begin.");
    }
  }

  // ---------- Event Listeners ----------
  document.querySelectorAll("[data-duino-part]").forEach((btn) => {
    btn.addEventListener("click", () => selectPart(btn.dataset.duinoPart));
  });

  document.querySelectorAll("[data-sketch-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sketchView = btn.dataset.sketchView;
      document.querySelectorAll("[data-sketch-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.sketchView === sketchView);
      });
      renderSketch();
    });
  });

  // Part 1 listeners
  document.querySelectorAll("[data-blink-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      blinkMode = btn.dataset.blinkMode;
      document.querySelectorAll("[data-blink-mode]").forEach((b) => {
        b.classList.toggle("active", b.dataset.blinkMode === blinkMode);
      });
      sketchView = blinkMode;
      document.querySelectorAll("[data-sketch-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.sketchView === sketchView);
      });
      renderSketch();
      updateBlinkUi();
    });
  });

  blinkToggleBtn.addEventListener("click", () => {
    if (blinkRunning) stopBlink();
    else startBlink();
  });

  blinkDelaySlider.addEventListener("input", () => {
    blinkDelayLabel.textContent = `${blinkDelaySlider.value} ms`;
    if (blinkRunning) startBlink();
  });

  // Part 2 listeners
  document.querySelectorAll("[data-debounce-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      debounceMode = btn.dataset.debounceMode;
      debounceStage = 0;
      document.querySelectorAll("[data-debounce-mode]").forEach((b) => {
        b.classList.toggle("active", b.dataset.debounceMode === debounceMode);
      });
      sketchView = debounceMode;
      document.querySelectorAll("[data-sketch-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.sketchView === sketchView);
      });
      renderSketch();
      applyDebounceLed();
    });
  });

  duinoDebounceSlider.addEventListener("input", () => {
    duinoDebounceLabel.textContent = `${duinoDebounceSlider.value} ms`;
  });

  debouncePressBtn.addEventListener("click", triggerDebounceButton);
  board.onButtonPress(triggerDebounceButton);

  // Part 3 listeners
  document.querySelectorAll("[data-fade-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      fadeMode = btn.dataset.fadeMode;
      document.querySelectorAll("[data-fade-mode]").forEach((b) => {
        b.classList.toggle("active", b.dataset.fadeMode === fadeMode);
      });
      sketchView = fadeMode;
      document.querySelectorAll("[data-sketch-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.sketchView === sketchView);
      });
      renderSketch();
      updateFadeUi();
    });
  });

  fadeToggleBtn.addEventListener("click", () => {
    if (fadeRunning) stopFade();
    else startFade();
  });

  fadeSpeedSlider.addEventListener("input", () => {
    fadeSpeedLabel.textContent = `${fadeSpeedSlider.value} / 30 ms`;
  });

  // Part 4 listeners
  document.querySelectorAll("[data-calib-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      calibMode = btn.dataset.calibMode;
      document.querySelectorAll("[data-calib-mode]").forEach((b) => {
        b.classList.toggle("active", b.dataset.calibMode === calibMode);
      });
      sketchView = calibMode;
      document.querySelectorAll("[data-sketch-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.sketchView === sketchView);
      });
      renderSketch();
      if (calibState === "calibrating") startCalibration();
    });
  });

  potSlider.addEventListener("input", updatePotReadout);
  startCalibBtn.addEventListener("click", startCalibration);
  stopCalibBtn.addEventListener("click", () => {
    if (calibState === "calibrating") finishCalibration("Button PC13 pressed");
  });

  clearSerialBtn.addEventListener("click", () => {
    serialLog.innerHTML = "";
  });

  board.onReset(() => selectPart(currentPart));

  // Boot Part 1
  selectPart("blink");
});
