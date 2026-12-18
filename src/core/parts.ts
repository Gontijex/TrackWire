/**
 * The parts a programmable injection is usually built with, and what each of
 * their pins is for.
 *
 * The pinouts are copied from the wiring guides named in `from`, and say what
 * goes on which pin, not where the pin is: the guides show that in drawings of
 * the connector, and the number moulded on the part settles it.
 */
export type PinRole =
  | "v12"
  | "v5"
  | "batteryNeg"
  | "headGround"
  | "sensorNeg"
  | "signal"
  | "signalNeg"
  | "shield"
  | "ignition"
  | "ignition14"
  | "ignition23"
  | "ignition16"
  | "ignition34"
  | "ignition25"
  | "ignitionPower"
  | "command"
  | "stepper"
  | "positive"
  | "negative"
  | "pumpCurrent"
  | "virtualGround"
  | "heaterNeg"
  | "heaterPos"
  | "trim"
  | "nernst"
  | "motorPos"
  | "motorNeg"
  | "signal1"
  | "signal2";

export type PartGroup = "ignition" | "injection" | "sensors" | "actuators" | "chassis";

export interface Part {
  /** also the id of the symbol it is drawn with */
  id: string;
  group: PartGroup;
  /** name in the interface */
  labelKey: string;
  /** codes it is sold under, as the guide gives them */
  codes?: string;
  /** coil charging time, as the guide gives it */
  dwell?: string;
  pins: readonly (readonly [pin: string, role: PinRole])[];
  /**
   * Arrangement of its face, when the real part has been seen: without it the
   * face is a guess, and says so.
   */
  face?: string;
  from?: string;
}

const FT = "FuelTech";
const OT = "Octtane";

const part = (
  id: string,
  group: PartGroup,
  pins: Part["pins"],
  more: Partial<Pick<Part, "codes" | "dwell" | "from" | "face">> = {},
): Part => ({ id: `part-${id}`, group, labelKey: `part.${id}`, pins, ...more });

export const PARTS: readonly Part[] = [
  part(
    "coil-r8",
    "ignition",
    [
      ["1", "v12"],
      ["2", "batteryNeg"],
      ["3", "ignition"],
      ["4", "headGround"],
    ],
    {
      codes: "06x 905 115 · 0 221 604 800",
      dwell: "2,8 ms",
      from: FT,
    },
  ),
  part(
    "coil-onix",
    "ignition",
    [
      ["A", "headGround"],
      ["B", "batteryNeg"],
      ["C", "ignition"],
      ["D", "v12"],
    ],
    {
      codes: "12611424",
      dwell: "4,5 ms",
      from: FT,
    },
  ),
  part(
    "coil-gol",
    "ignition",
    [
      ["1", "batteryNeg"],
      ["2", "ignition"],
      ["3", "headGround"],
      ["4", "v12"],
    ],
    {
      codes: "030905110B · 030905110D",
      dwell: "2,8 ms",
      from: FT,
    },
  ),
  part(
    "coil-marea",
    "ignition",
    [
      ["1", "ignitionPower"],
      ["2", "batteryNeg"],
      ["3", "v12"],
    ],
    {
      codes: "0 221 504 014 · 0 221 504 460",
      from: FT,
    },
  ),
  part(
    "coil-corsa",
    "ignition",
    [
      ["A", "ignition23"],
      ["B", "ignition14"],
      ["C", "batteryNeg"],
      ["D", "v12"],
    ],
    {
      codes: "DF20013 · 10450424",
      dwell: "2,0 ms (14 V)",
      from: FT,
    },
  ),
  part(
    "coil-corsa-square",
    "ignition",
    [
      ["1", "v12"],
      ["2", "batteryNeg"],
      ["3", "ignition14"],
      ["4", "ignition23"],
    ],
    {
      from: FT,
    },
  ),
  part(
    "coil-golf",
    "ignition",
    [
      ["1", "ignition14"],
      ["2", "v12"],
      ["3", "ignition23"],
      ["4", "batteryNeg"],
    ],
    {
      codes: "032 905 106 B/D · F000ZS0210",
      from: FT,
    },
  ),
  part(
    "coil-celta",
    "ignition",
    [
      ["A", "ignitionPower"],
      ["B", "v12"],
      ["C", "ignitionPower"],
    ],
    {
      codes: "F000ZS0213 · 0 221 503 011",
      from: OT,
    },
  ),
  part(
    "coil-vr6",
    "ignition",
    [
      ["1", "headGround"],
      ["2", "ignition16"],
      ["3", "ignition34"],
      ["4", "ignition25"],
      ["5", "v12"],
    ],
    { codes: "021905106", from: OT },
  ),
  part(
    "distributor",
    "ignition",
    [
      ["+", "v12"],
      ["S", "signal"],
      ["-", "sensorNeg"],
    ],
    { from: OT },
  ),

  part("injector-ev1", "injection", [
    ["1", "v12"],
    ["2", "command"],
  ]),
  part("injector-ev6", "injection", [
    ["1", "v12"],
    ["2", "command"],
  ]),
  part("pump", "injection", [
    ["+", "positive"],
    ["-", "negative"],
  ]),
  part(
    "flex",
    "injection",
    [
      ["1", "v12"],
      ["2", "sensorNeg"],
      ["3", "signal"],
    ],
    {
      codes: "13577429 · AEM 30-2200",
      from: FT,
    },
  ),

  part(
    "crank-vr",
    "sensors",
    [
      ["1", "signal"],
      ["2", "signalNeg"],
      ["3", "shield"],
    ],
    { from: FT },
  ),
  part(
    "crank-hall",
    "sensors",
    [
      ["1", "v5"],
      ["2", "signal"],
      ["3", "sensorNeg"],
    ],
    { from: FT },
  ),
  part(
    "cam-hall",
    "sensors",
    [
      ["1", "v5"],
      ["2", "signal"],
      ["3", "sensorNeg"],
    ],
    { from: FT },
  ),
  part(
    "tps-gol",
    "sensors",
    [
      ["A", "sensorNeg"],
      ["B", "v5"],
      ["C", "signal"],
    ],
    {
      codes: "PF2C · PF6C",
      from: OT,
      face: "oval",
    },
  ),
  part(
    "tps-corsa",
    "sensors",
    [
      ["A", "v5"],
      ["B", "sensorNeg"],
      ["C", "signal"],
    ],
    { from: OT, face: "oval" },
  ),
  part(
    "map",
    "sensors",
    [
      ["1", "v5"],
      ["2", "sensorNeg"],
      ["3", "signal"],
    ],
    { codes: "DS1740", from: FT },
  ),
  part("temperature", "sensors", [
    ["1", "signal"],
    ["2", "sensorNeg"],
  ]),
  part(
    "lambda",
    "sensors",
    [
      ["1", "pumpCurrent"],
      ["2", "virtualGround"],
      ["3", "heaterNeg"],
      ["4", "heaterPos"],
      ["5", "trim"],
      ["6", "nernst"],
    ],
    { codes: "LSU 4.9", from: "Bosch" },
  ),
  // the same five leads as the 4.9, on other pins: copying one onto the other
  // puts the heater on the pump cell
  part(
    "lambda-42",
    "sensors",
    [
      ["1", "pumpCurrent"],
      ["2", "nernst"],
      ["3", "virtualGround"],
      ["4", "heaterNeg"],
      ["5", "heaterPos"],
      ["6", "trim"],
    ],
    { codes: "LSU 4.2 · 0 258 007", from: "Bosch" },
  ),
  part("lambda-narrow", "sensors", [
    ["S", "signal"],
    ["S-", "signalNeg"],
    ["H+", "heaterPos"],
    ["H-", "heaterNeg"],
  ]),
  part(
    "speed",
    "sensors",
    [
      ["1", "v12"],
      ["2", "signal"],
      ["3", "sensorNeg"],
    ],
    { codes: "DS2509", from: FT },
  ),
  part("pressure", "sensors", [
    ["1", "signal"],
    ["2", "negative"],
  ]),
  // 0-10 bar, 1-5 V out, fed with 12 V (8-30 V), 1/8" NPT: oil, fuel, water
  // or boost. Pins as the PS-10B sheet gives them for the current version; an
  // older one wired differently says so on its body.
  part(
    "ps10",
    "sensors",
    [
      ["1", "signal"],
      ["2", "sensorNeg"],
      ["3", "v12"],
    ],
    { codes: "PS-10B · 5005000694", from: FT },
  ),

  part(
    "idle-pwm",
    "actuators",
    [
      ["1", "v12"],
      ["2", "command"],
    ],
    { codes: "0280140516", from: FT },
  ),
  part(
    "idle-step",
    "actuators",
    [
      ["A", "stepper"],
      ["B", "stepper"],
      ["C", "stepper"],
      ["D", "stepper"],
    ],
    {
      codes: "93.214.071 · ICD00124",
      from: FT,
    },
  ),
  part("fan", "actuators", [
    ["+", "positive"],
    ["-", "negative"],
  ]),
  part("throttle", "actuators", [
    ["M+", "motorPos"],
    ["M-", "motorNeg"],
    ["5V", "v5"],
    ["GND", "sensorNeg"],
    ["S1", "signal1"],
    ["S2", "signal2"],
  ]),
  part("vvt", "actuators", [
    ["1", "v12"],
    ["2", "command"],
  ]),
  part("vtec", "actuators", [["1", "command"]]),
  part("vtec-switch", "sensors", [["1", "signal"]]),
  part("solenoid", "actuators", [
    ["1", "v12"],
    ["2", "command"],
  ]),
  part("nitrous", "chassis", [
    ["+", "positive"],
    ["-", "negative"],
  ]),
  part("abs-vr", "chassis", [
    ["1", "signal"],
    ["2", "signalNeg"],
  ]),
  part("abs-active", "chassis", [
    ["1", "v12"],
    ["2", "signal"],
  ]),
  part("traction", "chassis", [
    ["5V", "v5"],
    ["S", "signal"],
    ["GND", "sensorNeg"],
  ]),
  part("battery-pos", "actuators", [["+", "positive"]]),
  part("battery-neg", "actuators", [["-", "negative"]]),
  part("starter", "actuators", [
    ["30", "positive"],
    ["50", "command"],
  ]),
  part("alternator", "actuators", [["B+", "positive"]]),
  part("compressor", "actuators", [
    ["+", "positive"],
    ["-", "negative"],
  ]),
  part("key", "actuators", [
    ["30", "positive"],
    ["15", "v12"],
  ]),
];

export const PART_GROUPS: readonly PartGroup[] = ["ignition", "injection", "sensors", "actuators", "chassis"];

export const partOf = (style: string | undefined): Part | undefined => PARTS.find((p) => p.id === style);
