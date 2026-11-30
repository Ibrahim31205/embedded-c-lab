// js/nucleo-board.js
// Reusable Virtual STM32 Nucleo-144 F767ZI Board component for all lab pages.

class NucleoF767ZIBoard {
  constructor(selector, options = {}) {
    this.root = typeof selector === "string" ? document.querySelector(selector) : selector;
    if (!this.root) return;

    this.options = {
      defaultNote: "Click B1 (PC13) or any pin/LED to inspect hardware mapping.",
      ...options
    };

    this.ledValues = { PB0: 0, PB7: 0, PB14: 0 };
    this.buttonHandlers = [];
    this.resetHandlers = [];

    this.pinDocs = {
      "5V": "5V Power Rail — Supplies HC-SR04 VCC (Ch 7)",
      "3.3V": "3.3V Power Rail — Supplies MCP9808 & MPU-6050 VCC (Ch 8, Ch 9)",
      GND: "Common Ground Reference",
      A0: "Analog Input A0 (PA3) — Potentiometer Calibration (Ch 6)",
      D12: "Zio D12 (PA6) — HC-SR04 TRIG Output Pulse (Ch 7)",
      D13: "Zio D13 (PA5) — HC-SR04 ECHO Input pulseIn (Ch 7)",
      "D14/SDA": "I2C1 SDA (PB9) — Data line for MCP9808 (0x18) & MPU-6050 (0x68)",
      "D15/SCL": "I2C1 SCL (PB8) — Clock line for MCP9808 & MPU-6050",
      PB0: "LD1 Green (LED_BUILTIN) — LSB of 3-bit counter (Ch 4) & PWM Fade (Ch 6/7)",
      PB7: "LD2 Blue — Bit 1 of 3-bit counter (Ch 4) & Calibration indicator (Ch 6)",
      PB14: "LD3 Red — MSB of 3-bit counter (Ch 4) & Sequence blink (Ch 6)",
      PC13: "B1 USER Button — GPIO_EXTI13 Falling Edge (Ch 4, Ch 6, Ch 7)"
    };

    this.render();
    this.bindEvents();
  }

  render() {
    this.root.innerHTML = `
      <div class="nucleo-shell" role="region" aria-label="Virtual STM32 Nucleo-144 F767ZI Board">
        <div class="nucleo-top">
          <div class="stlink-block">
            <span class="usb-port">ST-LINK USB</span>
            <div class="uart-leds" title="USART3 PD8 TX / PD9 RX (9600 bps)">
              <span class="uart-led"><span class="uart-dot" data-uart="tx"></span>TX</span>
              <span class="uart-led"><span class="uart-dot" data-uart="rx"></span>RX</span>
            </div>
          </div>
          <span class="board-title-tag">NUCLEO-F767ZI</span>
        </div>

        <div class="nucleo-pcb">
          <div class="zio-rail" aria-label="Left Power and Analog Header">
            <button type="button" class="zio-pin power-pin" data-pin="5V">5V</button>
            <button type="button" class="zio-pin power-pin" data-pin="3.3V">3.3V</button>
            <button type="button" class="zio-pin" data-pin="GND">GND</button>
            <button type="button" class="zio-pin" data-pin="A0">A0</button>
          </div>

          <div class="pcb-center">
            <div class="mcu-chip">
              <div class="mcu-chip-name">STM32F767ZIT6</div>
              <div class="mcu-chip-sub">Cortex-M7 · USART3 · TIM7</div>
              <span class="cpu-pill state-active" data-cpu-pill>CPU: Ready</span>
            </div>

            <div class="led-bank" aria-label="Onboard User LEDs">
              <button type="button" class="led-unit" data-pin="PB14" title="LD3 Red (MSB)">
                <span class="led-bulb" data-led="PB14"></span>
                <span class="led-name">LD3</span>
                <span class="led-pin">PB14</span>
              </button>
              <button type="button" class="led-unit" data-pin="PB7" title="LD2 Blue (Bit 1)">
                <span class="led-bulb" data-led="PB7"></span>
                <span class="led-name">LD2</span>
                <span class="led-pin">PB7</span>
              </button>
              <button type="button" class="led-unit" data-pin="PB0" title="LD1 Green (LSB)">
                <span class="led-bulb" data-led="PB0"></span>
                <span class="led-name">LD1</span>
                <span class="led-pin">PB0</span>
              </button>
            </div>

            <div class="board-buttons">
              <button type="button" class="hw-btn hw-btn-user" data-hw-btn="user">
                B1 USER (PC13)
              </button>
              <button type="button" class="hw-btn hw-btn-reset" data-hw-btn="reset">
                B2 RESET
              </button>
            </div>
          </div>

          <div class="zio-rail" aria-label="Right Digital and I2C Header">
            <button type="button" class="zio-pin" data-pin="D15/SCL">D15/SCL</button>
            <button type="button" class="zio-pin" data-pin="D14/SDA">D14/SDA</button>
            <button type="button" class="zio-pin" data-pin="D13">D13</button>
            <button type="button" class="zio-pin" data-pin="D12">D12</button>
          </div>
        </div>

        <div class="board-inspector" data-inspector>
          <span>${this.options.defaultNote}</span>
        </div>
      </div>
    `;
  }

  bindEvents() {
    this.root.querySelectorAll("[data-pin]").forEach((el) => {
      el.addEventListener("click", () => {
        const pin = el.dataset.pin;
        this.setInspector(pin, this.pinDocs[pin] || "STM32 Nucleo-144 header pin");
      });
    });

    const userBtn = this.root.querySelector('[data-hw-btn="user"]');
    if (userBtn) {
      userBtn.addEventListener("click", () => {
        this.setInspector("PC13", "B1 USER pressed -> Falling edge on GPIO_EXTI13");
        this.buttonHandlers.forEach((fn) => fn());
      });
    }

    const resetBtn = this.root.querySelector('[data-hw-btn="reset"]');
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        this.setBinary3Bit(0);
        this.setCpuStatus("CPU: Reset -> main()", "active");
        this.setInspector("NRST", "Board reset triggered -> peripheral state cleared");
        this.resetHandlers.forEach((fn) => fn());
      });
    }
  }

  setLed(pin, value) {
    const pwm = typeof value === "boolean"
      ? (value ? 255 : 0)
      : Math.max(0, Math.min(255, Number(value) || 0));
    this.ledValues[pin] = pwm;

    const bulb = this.root.querySelector(`[data-led="${pin}"]`);
    if (!bulb) return;

    const ratio = pwm / 255;
    const colors = {
      PB0: { rgb: "24, 214, 134", border: "#34f5a4" },
      PB7: { rgb: "59, 130, 246", border: "#60a5fa" },
      PB14: { rgb: "239, 68, 68", border: "#f87171" }
    };

    const c = colors[pin];
    if (!c || pwm === 0) {
      bulb.style.background = "#1a2033";
      bulb.style.borderColor = "#3c466b";
      bulb.style.boxShadow = "none";
      return;
    }

    const alpha = (0.25 + 0.75 * ratio).toFixed(2);
    const glow = Math.round(6 + 16 * ratio);
    bulb.style.background = `rgba(${c.rgb}, ${alpha})`;
    bulb.style.borderColor = c.border;
    bulb.style.boxShadow = `0 0 ${glow}px rgba(${c.rgb}, ${alpha})`;
  }

  setBinary3Bit(val) {
    const n = ((val % 8) + 8) % 8;
    this.setLed("PB0", Boolean(n & 0x01));
    this.setLed("PB7", Boolean(n & 0x02));
    this.setLed("PB14", Boolean(n & 0x04));
  }

  setCpuStatus(label, state = "active") {
    const pill = this.root.querySelector("[data-cpu-pill]");
    if (!pill) return;
    pill.textContent = label;
    pill.className = `cpu-pill state-${state}`;
  }

  pulseUart(direction = "tx") {
    const dot = this.root.querySelector(`[data-uart="${direction}"]`);
    if (!dot) return;
    const cls = direction === "tx" ? "tx-on" : "rx-on";
    dot.classList.add(cls);
    setTimeout(() => dot.classList.remove(cls), 180);
  }

  highlightPins(pins = []) {
    const set = new Set(pins);
    this.root.querySelectorAll(".zio-pin").forEach((el) => {
      el.classList.toggle("active-pin", set.has(el.dataset.pin));
    });
  }

  setInspector(tag, message) {
    const box = this.root.querySelector("[data-inspector]");
    if (box) {
      box.innerHTML = `<span><strong>${tag}:</strong> ${message}</span>`;
    }
  }

  onButtonPress(fn) {
    this.buttonHandlers.push(fn);
  }

  onReset(fn) {
    this.resetHandlers.push(fn);
  }
}

window.NucleoF767ZIBoard = NucleoF767ZIBoard;
