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
    `<h2 class="profile-intro">Hi, I'm Ruiqian Zhang</h2>
    <p>I study electrical engineering at Virginia Tech. I work on robot electronics and wireless power transfer, and I built this menu around my love of rhythm games.</p>
    <div class="profile-links" role="navigation" aria-label="Contact Ruiqian">
      <a href="https://www.linkedin.com/in/ruiqianzhang/" target="_blank" rel="noopener" title="LinkedIn" aria-label="LinkedIn">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="4" cy="4" r="2.2"/><path d="M2 8h4v14H2zm7 0h4v2c1-1.7 2.6-2.4 4.4-2.4 3.5 0 4.6 2.3 4.6 6V22h-4v-7.7c0-1.9-.4-3.1-2.2-3.1-2 0-2.8 1.4-2.8 3.3V22H9z"/></svg>
      </a>
      <a href="https://github.com/ruiqian-zhang" target="_blank" rel="noopener" title="GitHub" aria-label="GitHub">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .6a11.7 11.7 0 0 0-3.7 22.8c.6.1.8-.2.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.4-1.3-5.4-5.8 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 5.8 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.7.8 1.2 1.9 1.2 3.2 0 4.5-2.8 5.5-5.4 5.8.4.4.8 1.1.8 2.2v3.2c0 .4.2.7.8.6A11.7 11.7 0 0 0 12 .6Z"/></svg>
      </a>
      <a href="https://x.com/rhemazhang" target="_blank" rel="noopener" title="X" aria-label="X">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M2 2h6.5l5.1 6.9L19.6 2H22l-7.3 8.4L22.8 22h-6.5l-5.6-7.6L4 22H1.6l8-9.1zm3.3 1.7 11.9 16.6h2.3L7.6 3.7z"/></svg>
      </a>
      <a href="mailto:rhema@vt.edu" title="rhema@vt.edu" aria-label="Email Ruiqian"><i data-lucide="mail"></i></a>
    </div>`,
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
