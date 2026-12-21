// Keys preserve the original selector names. Titles follow the linked write-ups.
export const projectData = {
  "Wheel-legged biped": {
    title: "TOBY: Wheeled Bipedal Robot",
    url: "https://ruiqian.dev/projects/toby/",
    category: "Project",
    field: "Robotics",
    tag: "October 2026 · ESP32 / SimpleFOC",
    summary:
      "At Cal Hacks 13.0, our team of four built TOBY, a robot with a wheel on each articulated leg. I handled power distribution, motor control and the sensors that measure wheel motion and body tilt.",
    facts: [
      ["Controller", "ESP32"],
      ["Battery", "11.1 V"],
      ["Motors", "Brushless"],
      ["IMU", "MPU-6050"],
    ],
    tools: ["ESP32", "SimpleFOC", "MPU-6050", "Fusion 360"],
    sections: [
      [
        "Power and feedback",
        "I split the battery supply into a 5 V rail for the controller and a 6 V rail for the leg servos. The ESP32 reads magnetic wheel encoders and drives the motors through SimpleFOC. An inertial sensor measures acceleration and rotation.",
      ],
      [
        "What happened on the bench",
        "The enclosure left too little room for wiring, and a short on the servo communication board damaged the leg servos. We finished the prototype but couldn’t test self-balancing. My next step would be to test the legs and wheels independently before combining them.",
      ],
    ],
  },
  "ECG heart monitor": {
    title: "Analog Electrocardiogram (ECG) System",
    url: "https://ruiqian.dev/projects/analog-ecg/",
    category: "Project",
    field: "Analog circuits",
    tag: "December 2026 · Analog circuits",
    summary:
      "Vicky Ji and I built a single-lead ECG for Virginia Tech’s ECE 3074 lab. Our four-stage circuit amplified the millivolt signal at the skin enough to capture a recognizable heartbeat on the bench.",
    facts: [
      ["Stages", "4"],
      ["10 Hz gain", "2,115 V/V"],
      ["Notch", "60 Hz"],
      ["Rejection", "32.7 dB"],
    ],
    tools: ["LTspice", "Analog Discovery 2", "WaveForms", "LF356N"],
    sections: [
      [
        "From electrodes to waveform",
        "We used seven op-amps on a ±5 V supply. The first three amplified the voltage difference between electrodes. A band-pass stage removed DC offsets, a low-pass filter reduced high-frequency noise and a notch filter targeted mains interference.",
      ],
      [
        "Checking the measurements",
        "When the first frequency sweep looked wrong, I tested a single 10 Hz signal and probed the input and output separately. We measured 2,115 V/V of gain at 10 Hz. At 60 Hz the response was 32.7 dB lower.",
      ],
    ],
  },
  "12-key smart locker": {
    title: "Personal Smart Locker",
    url: "https://ruiqian.dev/projects/locker/",
    category: "Project",
    field: "Embedded systems",
    tag: "February 2026 · Embedded C",
    summary:
      "Keshav Desai and I built a battery-powered locker for ECE 2804. The controller reads a 12-key pad, checks a six-digit code and waits for the servo to finish moving before it signals a successful unlock.",
    facts: [
      ["Controller", "ATmega328P"],
      ["Keypad", "12 keys"],
      ["Battery", "9 V"],
      ["Standby", "70 µA"],
    ],
    tools: [
      "Tinkercad",
      "Arduino Uno",
      "ATmega328P",
      "Oscilloscope",
      "Multimeter",
    ],
    sections: [
      [
        "Twelve keys on two inputs",
        "The keypad normally needed seven pins. We had four available. I split the keys into two groups of six so each analog input only had to distinguish six voltages, then measured each key to set the thresholds in firmware.",
      ],
      [
        "Keeping the readings stable",
        "Servo startup disturbed the keypad readings. A 100 µF capacitor supplied the initial current and a 100 nF capacitor filtered switching noise. I also programmed the buzzer to cancel the success tone if the latch jammed.",
      ],
      [
        "Standby power",
        "We measured about 70 µA in power-down mode. A 600 mAh battery would last an estimated 357 days at that current, before accounting for active use.",
      ],
    ],
  },
  "Microcontroller development board": {
    title: "Microcontroller Development Board",
    url: "https://ruiqian.dev/projects/dev-board/",
    category: "Project",
    field: "PCB design",
    tag: "March 2025 · EasyEDA",
    summary:
      "I designed my first printed circuit board as a training project with RoboGrinder at Virginia Tech. I built it around an STC89C52RC microcontroller and soldered every component by hand.",
    facts: [
      ["Chip", "STC89C52RC"],
      ["PCB", "2 layers"],
      ["Design", "EasyEDA"],
      ["Team", "RoboGrinder"],
    ],
    tools: ["EasyEDA", "STC89C52RC", "Soldering iron"],
    sections: [
      [
        "Routing the board",
        "I brought the microcontroller signals out to labeled headers so I could reach them after assembly. The USB connector, power supply and reset circuitry all had to fit alongside those traces.",
      ],
      [
        "From layout to hardware",
        "I routed the connections across the top and bottom copper layers in EasyEDA. Hand soldering the finished board was my first chance to see how the component placement on screen translated to a physical build.",
      ],
    ],
  },
  "Series–Series Wireless Power Transfer": {
    title: "Series–Series Wireless Power Transfer",
    url: "https://ruiqian.dev/projects/wireless-power/",
    category: "Project",
    field: "Power electronics",
    tag: "September 2026 · LTspice / Ansys",
    summary:
      "At Virginia Tech’s Center for Power Electronics Systems, I’m studying how to supply power wirelessly to gate drivers and sensors inside high-voltage converters. Dr. Liyan Zhu mentors this work.",
    facts: [
      ["Lab", "CPES"],
      ["Circuit", "LTspice"],
      ["Windings", "Ansys"],
      ["Status", "In progress"],
    ],
    tools: ["LTspice", "Ansys"],
    sections: [
      [
        "Modeling the supply",
        "I use LTspice to model the series–series resonant circuit and Ansys to characterize the windings on the printed circuit board.",
      ],
      [
        "Comparing coil layouts",
        "Changing the winding geometry or the placement of a relay coil affects how strongly the coils couple. I’m comparing those changes against power losses and the amount of power that reaches the load.",
      ],
    ],
  },
  "Project Stargazer": {
    title: "Project Stargazer",
    url: "https://ruiqian.dev/projects/stargazer/",
    category: "Project",
    field: "Web development",
    tag: "April 2026 · React / Vite",
    summary:
      "I built a dashboard to follow Artemis II without juggling browser tabs. It brings together live broadcasts, a mission clock, crew profiles and the weather at Kennedy Space Center.",
    facts: [
      ["Mission", "Artemis II"],
      ["Layouts", "4"],
      ["Video", "YouTube"],
      ["Weather", "Open-Meteo"],
    ],
    tools: ["React", "Vite", "SVG", "YouTube", "Open-Meteo"],
    sections: [
      [
        "Watching multiple feeds",
        "Gallery and Triple put several broadcasts side by side. Focused and Cinema give one feed most of the screen while keeping the others available for quick switching.",
      ],
      [
        "Navigating the mission",
        "The timeline keeps moving after a drag, then settles on the closest milestone. It works with touch, a mouse or a trackpad. News and weather load independently so either feed can stall without interrupting the rest of the dashboard.",
      ],
    ],
  },
  "MePad V1": {
    title: "MePad V1",
    url: "https://ruiqian.dev/projects/mepad/",
    category: "Project",
    field: "Embedded systems",
    tag: "January 2026 · EasyEDA / Fusion 360",
    summary:
      "I designed a compact programmable USB keypad with nine keys and two rotary controls. I wanted one knob for audio and another for scrolling through a webpage or scrubbing a Premiere Pro timeline.",
    facts: [
      ["Controller", "ATmega32U4"],
      ["Keys", "9"],
      ["Knobs", "2"],
      ["Interface", "USB"],
    ],
    tools: [
      "Keyboard Layout Editor",
      "kbfirmware.com",
      "EasyEDA",
      "Fusion 360",
    ],
    sections: [
      [
        "Switches and firmware",
        "I mapped the keys in Keyboard Layout Editor and built an initial firmware configuration. Wiring the switches as a matrix saved controller pins. Diodes keep simultaneous presses from registering extra keys.",
      ],
      [
        "Fitting the PCB",
        "I checked component placement against the planned enclosure and revised the microcontroller layout to simplify routing. In June I finished the traces and copper pours, then placed ground vias around each crystal oscillator for isolation.",
      ],
    ],
  },
  "Robot Camera Hub": {
    title: "Robot Camera Hub",
    url: "https://ruiqian.dev/projects/camera-hub/",
    category: "Project",
    field: "PCB design",
    tag: "March 2025 · USB 2.0 / EasyEDA",
    summary:
      "I designed a four-port USB hub for RoboGrinder’s autonomous robot at Virginia Tech. The cameras share a single connection to the robot, and the board regulates their power.",
    facts: [
      ["Ports", "4"],
      ["Interface", "USB 2.0"],
      ["PCB", "2 layers"],
      ["Team", "RoboGrinder"],
    ],
    tools: ["EasyEDA", "USB 2.0"],
    sections: [
      [
        "Camera wiring",
        "The hub gives each camera its own port while combining all four connections into one upstream interface. That simplified the cable routing on the robot.",
      ],
      [
        "Power distribution",
        "I laid out the regulator and USB connections together in EasyEDA. The main design constraint was finding room for the power paths to all four ports alongside the data traces on just two copper layers.",
      ],
    ],
  },
};
