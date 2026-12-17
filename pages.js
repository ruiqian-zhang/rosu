export const projects = [
  [
    "Wheel-legged biped",
    "October 2026 · ESP32 / SimpleFOC",
    "I worked with four teammates to integrate the robot’s electronics. Two buck converters supply the leg servos and ESP32. I drove both wheel motors with field-oriented control and checked the wheel encoders and inertial sensor over I²C.",
  ],
  [
    "ECG heart monitor",
    "November 2026 · Analog circuits",
    "A teammate and I built a four-stage amplifier and filter circuit. We measured a total gain of 2,115 V/V and 32.7 dB of rejection at 60 Hz.",
  ],
  [
    "12-key smart locker",
    "May 2026 · Embedded C",
    "I built a battery-powered ATmega328P controller that watches motor current. When the latch jams, the controller detects the obstruction and reverses the servo within one second.",
  ],
  [
    "Microcontroller development board",
    "March 2025 · EasyEDA",
    "I designed the schematic and two-layer PCB for an STC89C52RC development board, then selected and sourced the components for assembly.",
  ],
];
const posts = [
  [
    "How a locker knows it’s stuck",
    "Embedded systems",
    "A keypad tells the locker when to move the latch. It can’t tell whether the latch made it all the way across. For that, I watched what the motor was drawing.",
    "I measured the voltage across a one-ohm shunt. At that resistance, a reading in millivolts corresponds directly to the current in milliamps. The ATmega328P averaged four samples and checked how long the current stayed high.",
    "That timing check let the controller distinguish a short spike from a sustained obstruction. When the latch jammed, the servo returned to its previous position within a second.",
  ],
  [
    "Designing around the capacitors I had",
    "Analog design",
    "For our ECG circuit, we wanted a notch right at 60 Hz to suppress mains interference. Two capacitors with the same printed value can measure differently, and the mismatch matters when you’re trying to cancel one frequency.",
    "I measured the capacitors first, matched them within 1.1%, and chose resistors around the measured values. On the bench, the finished filter reduced the 60 Hz signal by 32.7 dB. That left about 2.3% of the original voltage amplitude.",
  ],
  [
    "A quarter turn off course",
    "Robotics",
    "A steering problem on a competition robot came down to a disagreement about which way was forward. The yaw motor’s zero position was off by 90 degrees. Correcting that offset restored steering.",
    "It’s a useful check to keep on a bring-up list. Point the mechanism in a known direction, read the reported angle, and compare the two before adjusting control gains. A controller can track its target perfectly and still point the wheel sideways.",
  ],
];
const list = (entries) =>
  entries
    .map(
      ([name, tag, ...copy]) =>
        `<details><summary>${name}</summary><h3>${tag}</h3>${copy.map((p) => "<p>" + p + "</p>").join("")}</details>`,
    )
    .join("");
export const pages = {
  about: [
    "Mckray",
    `<h2>Hi, I’m Ruiqian (Rhema) Zhang.</h2><p>I study electrical engineering at Virginia Tech. I work on robot electronics and wireless power transfer, and I built this menu around my love of rhythm games.</p><button class="row" data-page="resume">View résumé →</button><button class="row" data-page="contact">Contact me →</button>`,
  ],
  resume: [
    "Résumé",
    `<h2>Ruiqian (Rhema) Zhang</h2>Virginia Tech · B.S. Electrical Engineering<br>Expected May 2028<p>Tau Beta Pi · Dean’s List with Distinction</p>
 <h3>Undergraduate Researcher</h3>Center for Power Electronic Systems · Sep 2026 – present
 <p>Modeling wireless power supplies for gate drivers and sensors, with PCB coils and electromagnetic simulation.</p>
 <h3>Electrical and Embedded Engineer</h3>RoboGrinder · Sep 2024 – present
 <p>Designed a 72 W buck converter with 93.4% simulated efficiency. Led electronics support for four competition robots. Our team placed second in 3v3 at ARC 2026.</p>
 <h3>Electrical Hardware Engineer</h3>VT Competitive Robotics Organization · Sep 2025 – May 2026
 <p>Designed and fabricated a Teensy 4.1 control board for five motors, eleven servos and four solenoids. Verified power rails and PWM signals with an oscilloscope.</p>
 <h3>Tools and languages</h3><p>Altium Designer, KiCad, LTspice, C/C++, Python, ESP32, STM32, CAN, SPI, I²C</p>
 <button class="row" id="print">Print or save as PDF ↓</button>`,
  ],
  browse: [
    "Browse",
    ["Projects", "Résumé", "Blog", "Contact"]
      .map(
        (name, i) =>
          `<button class="row" data-page="${["projects", "resume", "blog", "contact"][i]}">${name} →</button>`,
      )
      .join(""),
  ],
  blog: ["Blog", list(posts)],
  contact: [
    "Contact me",
    `<h2>Let’s talk hardware.</h2><p>Have a robotics project in mind or a question about one of my builds? Send me a message on LinkedIn.</p><a class="row" href="https://www.linkedin.com/in/ruiqianzhang/" target="_blank" rel="noopener">Ruiqian Zhang on LinkedIn ↗</a>`,
  ],
};
