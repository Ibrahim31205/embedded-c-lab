// js/sensors.js
// Interactive simulator for Chapters 7, 8 & 9: HC-SR04 Ultrasonic, MCP9808 I2C, MPU-6050 IMU.

const TASKS_STORAGE_KEY = "stm32_f767zi_lab_tasks";

const SENSOR_DOCS = {
  hcsr04: {
    id: "ch7-hcsr04",
    checkLabel: "Mark Ch 7 (HC-SR04 Ultrasonic) done on Lab Hub",
    pins: ["5V", "GND", "D12", "D13"],
    baud: "Arduino Serial Monitor · 9600 baud",
    tasks: {
      t1: {
        tag: "Ch 7: HC-SR04 Task 1 (Single Shot)",
        concept:
          "The STM32 sends a 10 µs HIGH pulse on D12 (TRIG), prompting the HC-SR04 to emit an 8-cycle 40 kHz ultrasonic burst. pulseIn(D13, HIGH) times how many microseconds the ECHO pin stays HIGH while the sound wave travels to the obstacle and back. Dividing (duration * 0.0343 cm/µs) by 2 converts round-trip time into one-way distance.",
        title: "Chapter 7 · Task 1: Measure Distance via pulseIn()",
        code: `#define TRIG_PIN 12  // Trigger pin (Zio D12)
#define ECHO_PIN 13  // Echo pin (Zio D13)

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
}

void loop() {
  float distance = measureDistance();
  Serial.print("Distance: ");
  Serial.print(distance);
  Serial.println(" cm");
  delay(1000);
}

float measureDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH);
  float distance = (duration * 0.0343) / 2;
  return distance;
}`
      },
      t2: {
        tag: "Ch 7: HC-SR04 Task 2 (10-Sample Average)",
        concept:
          "Single ultrasonic pings suffer from acoustic reflections and microsecond timing jitter. measureDistanceSmooth(10) takes 10 consecutive readings spaced 5 ms apart and returns their arithmetic mean, stabilizing the output on the Serial Monitor.",
        title: "Chapter 7 · Task 2: Average Over 10 Measurements",
        code: `#define TRIG_PIN 12
#define ECHO_PIN 13

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
}

void loop() {
  Serial.print("Distance: ");
  Serial.print(measureDistanceSmooth(10));
  Serial.println(" cm");
  delay(1000);
}

float measureDistanceSmooth(int numMeasurements) {
  float totalDistance = 0.0;
  for (int i = 0; i < numMeasurements; i++) {
    totalDistance += measureDistance();
    delay(5);
  }
  return totalDistance / numMeasurements;
}`
      },
      t3: {
        tag: "Ch 7: HC-SR04 Task 3 (EXTI Calibrate + PB0 PWM)",
        concept:
          "During startup, loop() continuously updates minDistance and maxDistance until pressing B1 USER (PC13) triggers a FALLING edge hardware interrupt (attachInterrupt -> completeCalibration). Once calibrationComplete becomes true, the smoothed distance is mapped to 0–255 PWM to fade LD1 (PB0).",
        title: "Chapter 7 · Task 3: Calibrate Until Button Interrupt & Fade PB0",
        code: `#define TRIG_PIN 12
#define ECHO_PIN 13
#define LED_PIN PB0     // Built-in Green LED (LD1)
#define BUTTON_PIN PC13 // Built-in User Button

volatile bool calibrationComplete = false;
float minDistance = 1000;
float maxDistance = 0;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT);

  attachInterrupt(digitalPinToInterrupt(BUTTON_PIN), completeCalibration, FALLING);
  analogWriteResolution(8); // 0-255 PWM
}

void loop() {
  if (!calibrationComplete) {
    float distance = measureDistance();
    if (distance < minDistance) minDistance = distance;
    if (distance > maxDistance) maxDistance = distance;
    Serial.print("Calibrating... Min: ");
    Serial.print(minDistance);
    Serial.print(" cm, Max: ");
    Serial.println(maxDistance);
    delay(500);
  } else {
    float currentDistance = measureDistanceSmooth(10);
    int brightness = map(currentDistance, minDistance, maxDistance, 0, 255);
    brightness = constrain(brightness, 0, 255);
    analogWrite(LED_PIN, brightness);
    Serial.print("Distance(cm):");
    Serial.print(currentDistance);
    Serial.print(",LED Brightness:");
    Serial.println(brightness);
    delay(200);
  }
}

void completeCalibration() {
  calibrationComplete = true;
  Serial.println("Calibration complete.");
}`
      }
    }
  },

  mcp9808: {
    id: "ch8-mcp9808",
    checkLabel: "Mark Ch 8 (MCP9808 I²C Temp) done on Lab Hub",
    pins: ["3.3V", "GND", "D14/SDA", "D15/SCL"],
    baud: "Arduino Serial Monitor · 9600 baud",
    tasks: {
      t1: {
        tag: "Ch 8: MCP9808 Task 1 (Seeed_MCP9808 Library)",
        concept:
          "The MCP9808 sits on I2C1 (D14/SDA, D15/SCL) at 7-bit address 0x18. In Task 1, Seeed_MCP9808 wraps all Wire.h register transactions inside sensor.init() and sensor.get_temp(&celsius), returning a ready-to-use float in °C.",
        title: "Chapter 8 · Task 1: Read Temperature via Seeed_MCP9808 Library",
        code: `#include "Seeed_MCP9808.h"

MCP9808 sensor;

void setup() {
  Serial.begin(9600);
  if (sensor.init()) {
    Serial.println("Sensor init failed.");
    return;
  }
  Serial.println("Sensor init success.");
}

void loop() {
  float celsius = 0;
  sensor.get_temp(&celsius);
  float fahrenheit = celsius * 9 / 5 + 32;
  Serial.print("Temperature: ");
  Serial.print(celsius);
  Serial.print("C/");
  Serial.print(fahrenheit);
  Serial.println("F");
  delay(1000);
}`
      },
      t2: {
        tag: "Ch 8: MCP9808 Task 2 (Direct Wire.h Register Read)",
        concept:
          "Without a sensor library, the STM32 writes 0x03 to Resolution Register 0x08 (0.0625°C/LSB), points to Ambient Temp Register 0x05, and reads 2 bytes. The top 3 bits of MSB are alert flags and bit 4 (0x10) is the sign bit—masking with 0x0FFF extracts the 12-bit magnitude, and subtracting 256 when (msb & 0x10) is set handles sub-zero temperatures.",
        title: "Chapter 8 · Task 2: Direct I²C Register Decoding with Wire.h",
        code: `#include <Wire.h>

#define MCP9808_I2C_ADDRESS 0x18
#define AMBIENT_TEMP_REG 0x05
#define RESOLUTION_REG 0x08
#define RESOLUTION_0_0625_DEGREE 0x03

void setup() {
  Wire.begin();
  Serial.begin(9600);
  if (initSensor()) {
    Serial.println("Sensor init failed.");
  } else {
    Serial.println("Sensor init success.");
  }
}

void loop() {
  float celsius = readTemperature();
  float fahrenheit = celsius * 9.0 / 5.0 + 32;
  Serial.print("Temperature: ");
  Serial.print(celsius);
  Serial.print(" C / ");
  Serial.print(fahrenheit);
  Serial.println(" F");
  delay(1000);
}

bool initSensor() {
  Wire.beginTransmission(MCP9808_I2C_ADDRESS);
  Wire.write(RESOLUTION_REG);
  Wire.write(RESOLUTION_0_0625_DEGREE);
  return (Wire.endTransmission() != 0);
}

float readTemperature() {
  Wire.beginTransmission(MCP9808_I2C_ADDRESS);
  Wire.write(AMBIENT_TEMP_REG);
  Wire.endTransmission();

  Wire.requestFrom(MCP9808_I2C_ADDRESS, 2);
  if (Wire.available() < 2) return NAN;

  uint8_t msb = Wire.read();
  uint8_t lsb = Wire.read();

  uint16_t rawTemp = ((uint16_t)msb << 8) | lsb;
  rawTemp &= 0x0FFF;                 // Clear alert & sign bits
  float temp = rawTemp * 0.0625;     // 0.0625°C per LSB
  if (msb & 0x10) temp -= 256;       // Apply negative sign bit
  return temp;
}`
      }
    }
  },

  mpu6050: {
    id: "ch9-mpu6050",
    checkLabel: "Mark Ch 9 (MPU-6050 Accel + Gyro) done on Lab Hub",
    pins: ["3.3V", "GND", "D14/SDA", "D15/SCL"],
    baud: "Arduino Serial Plotter / Monitor · 115200 baud",
    tasks: {
      t1: {
        tag: "Ch 9: MPU-6050 Task 1 (Raw 6-Axis Stream)",
        concept:
          "The MPU-6050 shares the same I2C1 bus at address 0x68. accelgyro.initialize() wakes the sensor from sleep mode, and getMotion6() burst-reads six 16-bit signed integers (ax, ay, az, gx, gy, gz). At rest on a flat desk, az reads ~ +16384 LSB (+1g). Printing 'label:value,' format feeds the Arduino Serial Plotter directly.",
        title: "Chapter 9 · Task 1: Raw Accelerometer & Gyroscope Stream",
        code: `#include "Wire.h"
#include "MPU6050.h"

MPU6050 accelgyro; // Default I2C address 0x68
int16_t ax, ay, az;
int16_t gx, gy, gz;

void setup() {
  Wire.begin();
  Serial.begin(115200);
  Serial.println("Initializing I2C devices...");
  accelgyro.initialize();
  Serial.println(accelgyro.testConnection() ? "MPU6050 connection successful" : "MPU6050 connection failed");
}

void loop() {
  accelgyro.getMotion6(&ax, &ay, &az, &gx, &gy, &gz);

  Serial.print("ax:"); Serial.print(ax);
  Serial.print(",ay:"); Serial.print(ay);
  Serial.print(",az:"); Serial.print(az);
  Serial.print(",gx:"); Serial.print(gx);
  Serial.print(",gy:"); Serial.print(gy);
  Serial.print(",gz:"); Serial.println(gz);
}`
      },
      t2: {
        tag: "Ch 9: MPU-6050 Task 2 (20-Sample Moving Average)",
        concept:
          "MEMS accelerometers and gyroscopes exhibit high-frequency vibration noise. getMotion6Smooth() accumulates 20 consecutive 16-bit readings into 32-bit long integers (preventing 16-bit overflow!) and divides by 20, visibly smoothing the Serial Plotter waveforms.",
        title: "Chapter 9 · Task 2: Average Readings Over 20 Samples",
        code: `#include "Wire.h"
#include "MPU6050.h"

MPU6050 accelgyro;
int16_t ax, ay, az;
int16_t gx, gy, gz;

void setup() {
  Wire.begin();
  Serial.begin(115200);
  accelgyro.initialize();
  Serial.println(accelgyro.testConnection() ? "MPU6050 connection successful" : "MPU6050 connection failed");
}

void loop() {
  getMotion6Smooth(&ax, &ay, &az, &gx, &gy, &gz, 20);

  Serial.print("ax:"); Serial.print(ax);
  Serial.print(",ay:"); Serial.print(ay);
  Serial.print(",az:"); Serial.print(az);
  Serial.print(",gx:"); Serial.print(gx);
  Serial.print(",gy:"); Serial.print(gy);
  Serial.print(",gz:"); Serial.println(gz);
  delay(10);
}

void getMotion6Smooth(int16_t* ax, int16_t* ay, int16_t* az,
                      int16_t* gx, int16_t* gy, int16_t* gz, int nSamples) {
  long axTotal = 0, ayTotal = 0, azTotal = 0;
  long gxTotal = 0, gyTotal = 0, gzTotal = 0;

  for (int i = 0; i < nSamples; i++) {
    accelgyro.getMotion6(ax, ay, az, gx, gy, gz);
    axTotal += *ax; ayTotal += *ay; azTotal += *az;
    gxTotal += *gx; gyTotal += *gy; gzTotal += *gz;
  }

  *ax = axTotal / nSamples; *ay = ayTotal / nSamples; *az = azTotal / nSamples;
  *gx = gxTotal / nSamples; *gy = gyTotal / nSamples; *gz = gzTotal / nSamples;
}`
      }
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const board = new NucleoF767ZIBoard("#sensorVirtualBoard", {
    defaultNote: "Highlighted Zio pins show the active wiring for the selected sensor."
  });

  // Active chapter & sub-task state
  let activeSensor = "hcsr04";
  let subTask = { hcsr04: "t1", mcp9808: "t1", mpu6050: "t1" };
  let loopHandle = null;

  // HC-SR04 Task 3 calibration state
  let usCalibDone = false;
  let usMinDist = 1000;
  let usMaxDist = 0;

  // MPU-6050 Serial Plotter ring buffer
  const PLOT_POINTS = 70;
  let plotHistory = [];

  // Shared DOM
  const serialLog = document.getElementById("sensorSerialLog");
  const sensorBaudLabel = document.getElementById("sensorBaudLabel");
  const sensorStreamTag = document.getElementById("sensorStreamTag");
  const clearSensorLogBtn = document.getElementById("clearSensorLogBtn");
  const conceptExplain = document.getElementById("conceptExplain");
  const sketchContainer = document.getElementById("sensorSketchContainer");
  const currentSensorCheck = document.getElementById("currentSensorCheck");
  const currentSensorCheckLabel = document.getElementById("currentSensorCheckLabel");

  // HC-SR04 DOM
  const distSlider = document.getElementById("distSlider");
  const distTargetLabel = document.getElementById("distTargetLabel");
  const usNoiseToggle = document.getElementById("usNoiseToggle");
  const usCalibBar = document.getElementById("usCalibBar");
  const usCalibStatus = document.getElementById("usCalibStatus");
  const usFinishCalibBtn = document.getElementById("usFinishCalibBtn");
  const usResetCalibBtn = document.getElementById("usResetCalibBtn");
  const echoPulseBar = document.getElementById("echoPulseBar");
  const echoDurationLabel = document.getElementById("echoDurationLabel");

  // MCP9808 DOM
  const tempSlider = document.getElementById("tempSlider");
  const tempTargetLabel = document.getElementById("tempTargetLabel");
  const mcpResSelect = document.getElementById("mcpResSelect");

  // MPU-6050 DOM
  const pitchSlider = document.getElementById("pitchSlider");
  const rollSlider = document.getElementById("rollSlider");
  const yawRateSlider = document.getElementById("yawRateSlider");
  const imuNoiseToggle = document.getElementById("imuNoiseToggle");
  const plotterCanvas = document.getElementById("imuPlotterCanvas");
  const plotterCtx = plotterCanvas.getContext("2d");

  // ---------- Serial Logger ----------
  function appendLog(type, tag, text) {
    const line = document.createElement("div");
    line.className = `log-line log-${type}`;
    const t = document.createElement("span");
    t.className = "log-tag";
    t.textContent = tag;
    const m = document.createElement("span");
    m.textContent = text;
    line.append(t, m);
    serialLog.appendChild(line);
    if (serialLog.children.length > 55) {
      serialLog.removeChild(serialLog.firstChild);
    }
    serialLog.scrollTop = serialLog.scrollHeight;
  }

  function stopLoop() {
    if (loopHandle) {
      clearInterval(loopHandle);
      loopHandle = null;
    }
  }

  // =========================================================================
  // CHAPTER 7: HC-SR04 SIMULATION
  // =========================================================================
  function sampleUltrasonic(numSamples) {
    const base = Number(distSlider.value);
    const noisy = usNoiseToggle.checked;
    let sum = 0;
    for (let i = 0; i < numSamples; i++) {
      const jitter = noisy ? (Math.random() - 0.5) * 2.4 : 0;
      sum += Math.max(2, base + jitter);
    }
    return sum / numSamples;
  }

  function updateUltrasonicVisuals(cm) {
    const durationUs = Math.round((cm * 2) / 0.0343);
    const pct = Math.min(100, Math.max(4, Math.round((cm / 150) * 100)));

    echoPulseBar.style.width = `${pct}%`;
    echoDurationLabel.textContent = `${durationUs} µs`;
    document.getElementById("usUsReadout").textContent = `${durationUs} µs`;
    document.getElementById("usCmReadout").textContent = `${cm.toFixed(2)} cm`;
  }

  function resetUsCalibration() {
    usCalibDone = false;
    usMinDist = 1000;
    usMaxDist = 0;
    board.setLed("PB0", 0);
    document.getElementById("usPwmReadout").textContent = "Calibrating...";
    usCalibStatus.textContent = "Calibrating... Sweep distance slider, then press B1 (PC13)";
  }

  function finishUsCalibration() {
    if (activeSensor !== "hcsr04" || subTask.hcsr04 !== "t3" || usCalibDone) return;
    usCalibDone = true;
    board.setCpuStatus("IRQ: EXTI13", "irq");
    usCalibStatus.textContent = `Locked [${usMinDist.toFixed(1)}, ${usMaxDist.toFixed(1)} cm] -> Fading PB0`;
    appendLog("sys", "ISR", `Calibration complete. Range: ${usMinDist.toFixed(2)} - ${usMaxDist.toFixed(2)} cm`);
    setTimeout(() => {
      if (activeSensor === "hcsr04") board.setCpuStatus("loop(): pulseIn()", "active");
    }, 250);
  }

  function runUltrasonicLoop() {
    stopLoop();
    const task = subTask.hcsr04;
    usCalibBar.classList.toggle("hidden", task !== "t3");

    if (task !== "t3") {
      board.setLed("PB0", 0);
      document.getElementById("usPwmReadout").textContent = "N/A (Task 3)";
    } else {
      resetUsCalibration();
    }

    const step = () => {
      board.pulseUart("tx");
      if (task === "t1") {
        const d = sampleUltrasonic(1);
        updateUltrasonicVisuals(d);
        appendLog("tx", "9600", `Distance: ${d.toFixed(2)} cm`);
      } else if (task === "t2") {
        const d = sampleUltrasonic(10);
        updateUltrasonicVisuals(d);
        appendLog("tx", "AVG10", `Distance: ${d.toFixed(2)} cm`);
      } else if (task === "t3") {
        if (!usCalibDone) {
          const d = sampleUltrasonic(1);
          updateUltrasonicVisuals(d);
          if (d < usMinDist) usMinDist = d;
          if (d > usMaxDist) usMaxDist = d;
          usCalibStatus.textContent = `Calibrating... Min: ${usMinDist.toFixed(1)} cm, Max: ${usMaxDist.toFixed(1)} cm`;
          appendLog("rx", "CAL", `Calibrating... Min: ${usMinDist.toFixed(2)} cm, Max: ${usMaxDist.toFixed(2)} cm`);
        } else {
          const d = sampleUltrasonic(10);
          updateUltrasonicVisuals(d);
          let pwm = 0;
          if (usMaxDist > usMinDist) {
            const rawMap = ((d - usMinDist) * 255) / (usMaxDist - usMinDist);
            pwm = Math.round(Math.max(0, Math.min(255, rawMap)));
          }
          board.setLed("PB0", pwm);
          document.getElementById("usPwmReadout").textContent = `${pwm} / 255`;
          appendLog("tx", "PLOT", `Distance(cm):${d.toFixed(2)},LED Brightness:${pwm}`);
        }
      }
    };

    step();
    loopHandle = setInterval(step, task === "t3" ? 450 : 950);
  }

  // =========================================================================
  // CHAPTER 8: MCP9808 I2C REGISTER SIMULATION
  // =========================================================================
  function decodeMcp9808() {
    const targetC = Number(tempSlider.value);
    const resCode = mcpResSelect.value;
    tempTargetLabel.textContent = `${targetC.toFixed(2)} °C`;

    // Quantize according to Resolution Register (0x08)
    const stepMap = { "0x00": 0.5, "0x01": 0.25, "0x02": 0.125, "0x03": 0.0625 };
    const step = stepMap[resCode] || 0.0625;
    const quantizedC = Math.round(targetC / step) * step;

    // Encode into MCP9808 13-bit signed two's complement (bits 12..0)
    const isNeg = quantizedC < 0;
    const raw13 = (isNeg ? Math.round((quantizedC + 256) / 0.0625) : Math.round(quantizedC / 0.0625)) & 0x1fff;
    const msb = (raw13 >> 8) & 0x1f;
    const lsb = raw13 & 0xff;

    // Decode using exact lab manual C logic
    const rawTemp = ((msb << 8) | lsb) & 0x0fff;
    let decodedC = rawTemp * 0.0625;
    if (msb & 0x10) decodedC -= 256;
    const decodedF = (decodedC * 9) / 5 + 32;

    document.getElementById("mcpMsbHex").textContent = `0x${msb.toString(16).toUpperCase().padStart(2, "0")}`;
    document.getElementById("mcpMsbBin").textContent = msb.toString(2).padStart(8, "0");
    document.getElementById("mcpLsbHex").textContent = `0x${lsb.toString(16).toUpperCase().padStart(2, "0")}`;
    document.getElementById("mcpLsbBin").textContent = lsb.toString(2).padStart(8, "0");

    document.getElementById("mcpSignReadout").textContent = isNeg ? "1 (Negative: -256)" : "0 (Positive)";
    document.getElementById("mcpRawReadout").textContent = `${rawTemp} (0x${rawTemp.toString(16).toUpperCase().padStart(3, "0")})`;
    document.getElementById("mcpOutputReadout").textContent = `${decodedC.toFixed(2)}°C / ${decodedF.toFixed(1)}°F`;

    return { decodedC, decodedF, msb, lsb };
  }

  function runMcp9808Loop() {
    stopLoop();
    const task = subTask.mcp9808;
    appendLog("sys", "I2C", task === "t1" ? "Seeed MCP9808 sensor.init() -> OK (0x18)" : `Wire.begin() -> Reg 0x08 = ${mcpResSelect.value}`);

    const step = () => {
      const { decodedC, decodedF, msb, lsb } = decodeMcp9808();
      board.pulseUart("tx");
      if (task === "t1") {
        appendLog("tx", "9600", `Temperature: ${decodedC.toFixed(2)}C/${decodedF.toFixed(2)}F`);
      } else {
        appendLog(
          "tx",
          "WIRE",
          `[0x18 Reg 0x05 -> 0x${msb.toString(16).toUpperCase().padStart(2, "0")} 0x${lsb.toString(16).toUpperCase().padStart(2, "0")}] Temperature: ${decodedC.toFixed(2)} C / ${decodedF.toFixed(2)} F`
        );
      }
    };

    step();
    loopHandle = setInterval(step, 1000);
  }

  // =========================================================================
  // CHAPTER 9: MPU-6050 + SERIAL PLOTTER
  // =========================================================================
  function readSingleImuSample() {
    const pitchRad = (Number(pitchSlider.value) * Math.PI) / 180;
    const rollRad = (Number(rollSlider.value) * Math.PI) / 180;
    const yawDegPerSec = Number(yawRateSlider.value);
    const noisy = imuNoiseToggle.checked;

    const n = (amp) => (noisy ? Math.round((Math.random() - 0.5) * 2 * amp) : 0);

    const ax = Math.max(-32768, Math.min(32767, Math.round(Math.sin(pitchRad) * 16384) + n(950)));
    const ay = Math.max(-32768, Math.min(32767, Math.round(Math.sin(rollRad) * 16384) + n(950)));
    const az = Math.max(-32768, Math.min(32767, Math.round(Math.cos(pitchRad) * Math.cos(rollRad) * 16384) + n(950)));

    const gx = n(450);
    const gy = n(450);
    const gz = Math.max(-32768, Math.min(32767, Math.round(yawDegPerSec * 131) + n(500)));

    return { ax, ay, az, gx, gy, gz };
  }

  function drawImuPlotter() {
    const w = plotterCanvas.width;
    const h = plotterCanvas.height;
    plotterCtx.clearRect(0, 0, w, h);

    // Center 0-line & ±1g grid lines
    const midY = h / 2;
    plotterCtx.strokeStyle = "#1d243b";
    plotterCtx.lineWidth = 1;
    [0.2, 0.5, 0.8].forEach((f) => {
      plotterCtx.beginPath();
      plotterCtx.moveTo(0, h * f);
      plotterCtx.lineTo(w, h * f);
      plotterCtx.stroke();
    });

    if (plotHistory.length < 2) return;

    const series = [
      { key: "ax", color: "#f87171" },
      { key: "ay", color: "#34f5a4" },
      { key: "az", color: "#60a5fa" },
      { key: "gz", color: "#c084fc" }
    ];

    series.forEach((s) => {
      plotterCtx.strokeStyle = s.color;
      plotterCtx.lineWidth = 2;
      plotterCtx.beginPath();

      plotHistory.forEach((pt, idx) => {
        const x = (idx / (PLOT_POINTS - 1)) * w;
        const norm = Math.max(-1, Math.min(1, pt[s.key] / 24000));
        const y = midY - norm * (h * 0.44);
        if (idx === 0) plotterCtx.moveTo(x, y);
        else plotterCtx.lineTo(x, y);
      });

      plotterCtx.stroke();
    });
  }

  function runMpu6050Loop() {
    stopLoop();
    const task = subTask.mpu6050;
    plotHistory = [];
    document.getElementById("imuModeReadout").textContent =
      task === "t1" ? "Raw (1 sample)" : "Smoothed (20-sample avg)";

    appendLog("sys", "MPU", "MPU6050 connection successful (0x68)");

    const step = () => {
      const samples = task === "t2" ? 20 : 1;
      let axT = 0, ayT = 0, azT = 0, gxT = 0, gyT = 0, gzT = 0;

      for (let i = 0; i < samples; i++) {
        const s = readSingleImuSample();
        axT += s.ax; ayT += s.ay; azT += s.az;
        gxT += s.gx; gyT += s.gy; gzT += s.gz;
      }

      const avg = {
        ax: Math.round(axT / samples),
        ay: Math.round(ayT / samples),
        az: Math.round(azT / samples),
        gx: Math.round(gxT / samples),
        gy: Math.round(gyT / samples),
        gz: Math.round(gzT / samples)
      };

      document.getElementById("imuAccelReadout").textContent = `${avg.ax}, ${avg.ay}, ${avg.az}`;
      document.getElementById("imuGyroReadout").textContent = `${avg.gx}, ${avg.gy}, ${avg.gz}`;

      plotHistory.push(avg);
      if (plotHistory.length > PLOT_POINTS) plotHistory.shift();
      drawImuPlotter();

      board.pulseUart("tx");
      appendLog(
        "tx",
        task === "t2" ? "AVG20" : "RAW",
        `ax:${avg.ax},ay:${avg.ay},az:${avg.az},gx:${avg.gx},gy:${avg.gy},gz:${avg.gz}`
      );
    };

    step();
    loopHandle = setInterval(step, 260);
  }

  // =========================================================================
  // SKETCH RENDERER & HUB PROGRESS SYNC
  // =========================================================================
  function renderSensorSketch() {
    const ch = SENSOR_DOCS[activeSensor];
    const t = ch.tasks[subTask[activeSensor]];

    sketchContainer.innerHTML = "";
    const card = document.createElement("div");
    card.className = "code-block-card";

    const bar = document.createElement("div");
    bar.className = "code-block-bar";

    const span = document.createElement("span");
    span.textContent = t.title;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-outline btn-sm";
    copyBtn.textContent = "Copy";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(t.code);
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = "Copy"), 1200);
      } catch {
        copyBtn.textContent = "Select & Copy";
      }
    });

    const pre = document.createElement("pre");
    pre.className = "code-pre";
    pre.textContent = t.code;

    bar.append(span, copyBtn);
    card.append(bar, pre);
    sketchContainer.appendChild(card);
  }

  function syncSensorCheckbox() {
    const ch = SENSOR_DOCS[activeSensor];
    let state = {};
    try {
      state = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY)) || {};
    } catch {
      state = {};
    }
    currentSensorCheck.checked = Boolean(state[ch.id]);
    currentSensorCheckLabel.textContent = ch.checkLabel;
  }

  currentSensorCheck.addEventListener("change", () => {
    const ch = SENSOR_DOCS[activeSensor];
    let state = {};
    try {
      state = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY)) || {};
    } catch {
      state = {};
    }
    state[ch.id] = currentSensorCheck.checked;
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(state));
  });

  // =========================================================================
  // SWITCH SENSOR CHAPTER
  // =========================================================================
  function selectSensor(sensorKey) {
    stopLoop();
    board.setLed("PB0", 0);
    activeSensor = sensorKey;

    const ch = SENSOR_DOCS[sensorKey];
    const t = ch.tasks[subTask[sensorKey]];

    document.querySelectorAll("[data-sensor-tab]").forEach((btn) => {
      const active = btn.dataset.sensorTab === sensorKey;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    ["hcsr04", "mcp9808", "mpu6050"].forEach((k) => {
      document.getElementById(`panel-${k}`).classList.toggle("hidden", k !== sensorKey);
    });

    board.highlightPins(ch.pins);
    board.setCpuStatus(
      sensorKey === "hcsr04" ? "loop(): pulseIn()" : "I2C1: Wire.h",
      "active"
    );

    sensorBaudLabel.textContent = ch.baud;
    sensorStreamTag.textContent = t.tag;
    conceptExplain.textContent = t.concept;

    renderSensorSketch();
    syncSensorCheckbox();

    if (sensorKey === "hcsr04") runUltrasonicLoop();
    else if (sensorKey === "mcp9808") runMcp9808Loop();
    else if (sensorKey === "mpu6050") runMpu6050Loop();
  }

  // ---------- Event Listeners ----------
  document.querySelectorAll("[data-sensor-tab]").forEach((btn) => {
    btn.addEventListener("click", () => selectSensor(btn.dataset.sensorTab));
  });

  // HC-SR04 task buttons & controls
  document.querySelectorAll("[data-us-task]").forEach((btn) => {
    btn.addEventListener("click", () => {
      subTask.hcsr04 = btn.dataset.usTask;
      document.querySelectorAll("[data-us-task]").forEach((b) => {
        b.classList.toggle("active", b.dataset.usTask === subTask.hcsr04);
      });
      selectSensor("hcsr04");
    });
  });

  distSlider.addEventListener("input", () => {
    distTargetLabel.textContent = `${Number(distSlider.value).toFixed(1)} cm`;
  });

  usFinishCalibBtn.addEventListener("click", finishUsCalibration);
  usResetCalibBtn.addEventListener("click", resetUsCalibration);
  board.onButtonPress(finishUsCalibration);

  // MCP9808 task buttons & controls
  document.querySelectorAll("[data-temp-task]").forEach((btn) => {
    btn.addEventListener("click", () => {
      subTask.mcp9808 = btn.dataset.tempTask;
      document.querySelectorAll("[data-temp-task]").forEach((b) => {
        b.classList.toggle("active", b.dataset.tempTask === subTask.mcp9808);
      });
      selectSensor("mcp9808");
    });
  });

  tempSlider.addEventListener("input", decodeMcp9808);
  mcpResSelect.addEventListener("change", () => {
    decodeMcp9808();
    if (activeSensor === "mcp9808") runMcp9808Loop();
  });

  // MPU-6050 task buttons & sliders
  document.querySelectorAll("[data-imu-task]").forEach((btn) => {
    btn.addEventListener("click", () => {
      subTask.mpu6050 = btn.dataset.imuTask;
      document.querySelectorAll("[data-imu-task]").forEach((b) => {
        b.classList.toggle("active", b.dataset.imuTask === subTask.mpu6050);
      });
      selectSensor("mpu6050");
    });
  });

  pitchSlider.addEventListener("input", () => {
    document.getElementById("pitchVal").textContent = `${pitchSlider.value}°`;
  });

  rollSlider.addEventListener("input", () => {
    document.getElementById("rollVal").textContent = `${rollSlider.value}°`;
  });

  yawRateSlider.addEventListener("input", () => {
    document.getElementById("yawRateVal").textContent = `${yawRateSlider.value} °/s`;
  });

  clearSensorLogBtn.addEventListener("click", () => {
    serialLog.innerHTML = "";
  });

  board.onReset(() => selectSensor(activeSensor));

  // Start on Chapter 7
  selectSensor("hcsr04");
});
