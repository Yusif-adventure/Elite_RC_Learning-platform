// Builds the PowerPoint decks for "C++ for Arduino: From Blink to Build".
// Usage: node slides.js <lesson number> <output.pptx> <apply_theme.js>
const path = require("path");
const pptxgen = require("pptxgenjs");
const { applyTheme } = require(process.argv[4]);

const LESSON = Number(process.argv[2]);
const OUT = process.argv[3];
const BOARD = path.join(__dirname, "board.png");

const THEME = {
  name: "Elite RC",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "071C3B", lt1: "FFFFFF", dk2: "10233E", lt2: "E9F4FF",
    accent1: "1371E8", accent2: "0F9AA4", accent3: "FFC83D",
    accent4: "0BA77A", accent5: "37B8F6", accent6: "7C5CFF",
    hlink: "1371E8", folHlink: "0F9AA4",
  },
};
const HEX = {
  navy: "071C3B", ink: "10233E", muted: "5D6F85", blue: "1371E8", teal: "0F9AA4", yellow: "FFC83D",
  gold: "E0A400", green: "0BA77A", cyan: "37B8F6", purple: "7C5CFF", coral: "FF6B6B", red: "B4232F",
};
const TINT = { blue: "E7F0FF", teal: "DEF6F5", yellow: "FFF4D1", coral: "FFE8E8", purple: "EFEAFF", green: "E1F7EF" };
const RAINBOW = ["blue", "teal", "yellow", "coral", "purple", "green"];
const CODE = { text: "E9F4FF", comment: "8FB3D9", keyword: "79D5FF", number: "FFD23A" };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.author = "Elite RC Learning Hub";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

const W = 13.333;
const M = 0.85;
const CW = W - 2 * M;
const TOP = 2.05; // content starts here
const TIP_Y = 5.95; // tips sit here, above the footer

pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  objects: [
    { text: { text: "ELITE RC LEARNING HUB", options: { x: M, y: 6.98, w: 4, h: 0.3, fontSize: 10, bold: true, color: "9FB0C3", charSpacing: 2, margin: 0, isTextBox: true } } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 1.0, w: CW - 1.5, h: 0.85, fontSize: 40, bold: true, color: C.text1, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
  slideNumber: { x: W - 1.2, y: 6.98, w: 0.5, h: 0.3, fontSize: 11, bold: true, color: "9FB0C3", align: "right" },
});
pres.defineSlideMaster({
  title: "DARK",
  background: { color: C.text1 },
  objects: [
    { text: { text: "ELITE RC LEARNING HUB", options: { x: M, y: 6.98, w: 4, h: 0.3, fontSize: 10, bold: true, color: "6F8DB0", charSpacing: 2, margin: 0, isTextBox: true } } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.0, w: 6.4, h: 2.3, fontSize: 50, bold: true, color: C.background1, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
  slideNumber: { x: W - 1.2, y: 6.98, w: 0.5, h: 0.3, fontSize: 11, bold: true, color: "6F8DB0", align: "right" },
});

// Text runs from "plain **bold** `code`".
function runs(text, base = {}) {
  const { strongColor, codeColor, breakLine, ...rest } = base;
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(/(\*\*[^*]+\*\*|`[^`]+`)/g)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), options: { ...rest } });
    const token = match[0];
    parts.push(token.startsWith("**")
      ? { text: token.slice(2, -2), options: { ...rest, bold: true, color: strongColor ?? HEX.navy } }
      : { text: token.slice(1, -1), options: { ...rest, fontFace: "Consolas", fontSize: rest.fontSize ? Math.round(rest.fontSize * 0.9) : undefined, color: codeColor ?? HEX.blue } });
    last = match.index + token.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), options: { ...rest } });
  if (breakLine && parts.length) parts[parts.length - 1].options.breakLine = true;
  return parts;
}
const tb = (slide, content, options) => slide.addText(content, { margin: 0, isTextBox: true, ...options });
const shadow = () => ({ type: "outer", color: "0B2347", opacity: 0.08, blur: 10, offset: 3, angle: 90 });

let slideIndex = 0;
function content(section, eyebrow, title) {
  slideIndex += 1;
  const slide = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  const corner = ["yellow", "teal", "purple"][slideIndex % 3];
  slide.addShape(pres.shapes.OVAL, { x: 10.55, y: -1.75, w: 4.6, h: 4.6, fill: { color: TINT[corner] }, line: { type: "none" }, objectName: "Corner shape" });
  const pill = ["teal", "purple", "blue"][slideIndex % 3];
  const w = 0.4 + eyebrow.length * 0.125;
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 0.55, w, h: 0.38, rectRadius: 0.19, fill: { color: HEX[pill] }, line: { type: "none" }, objectName: "Eyebrow" });
  tb(slide, eyebrow.toUpperCase(), { x: M, y: 0.55, w, h: 0.38, fontSize: 12, bold: true, color: "FFFFFF", align: "center", valign: "middle", charSpacing: 2 });
  slide.addText(title, { placeholder: "title" });
  return slide;
}
function dark(section) {
  slideIndex += 1;
  const slide = pres.addSlide({ masterName: "DARK", sectionTitle: section });
  slide.addShape(pres.shapes.OVAL, { x: 8.6, y: -2.2, w: 6.5, h: 6.5, fill: { color: HEX.cyan, transparency: 82 }, line: { type: "none" }, objectName: "Glow" });
  slide.addShape(pres.shapes.OVAL, { x: -2.4, y: 4.4, w: 5.6, h: 5.6, fill: { color: HEX.purple, transparency: 78 }, line: { type: "none" }, objectName: "Glow" });
  return slide;
}
function tip(slide, text, { y = TIP_Y, h = 0.75 } = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y, w: CW, h, rectRadius: 0.16, fill: { color: TINT.yellow }, line: { type: "none" }, objectName: "Tip box" });
  tb(slide, "💡", { x: M + 0.25, y, w: 0.55, h, fontSize: 24, valign: "middle" });
  tb(slide, runs(text, { fontSize: 18, color: HEX.navy }), { x: M + 0.9, y, w: CW - 1.15, h, valign: "middle", objectName: "Tip" });
}
function card(slide, { x, y, w, h, colour, name }) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.2, fill: { color: TINT[colour] }, line: { type: "none" }, shadow: shadow(), objectName: name });
}
function iconSquare(slide, symbol, x, y, colour, { size = 0.95, font, fontSize } = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: size, h: size, rectRadius: 0.22, fill: { color: HEX[colour === "yellow" ? "yellow" : colour] }, line: { type: "none" }, objectName: `Icon ${symbol}` });
  tb(slide, symbol, { x, y, w: size, h: size, fontSize: fontSize ?? size * 34, bold: Boolean(font), fontFace: font, color: colour === "yellow" ? HEX.navy : "FFFFFF", align: "center", valign: "middle" });
}
function check(slide, x, y, text, { w = 5.6, h = 0.7, size = 20, colour = "green", textColour = HEX.ink, strongColor, codeColor } = {}) {
  slide.addShape(pres.shapes.OVAL, { x, y: y + 0.04, w: 0.46, h: 0.46, fill: { color: HEX[colour] }, line: { type: "none" }, objectName: "Tick" });
  tb(slide, "✓", { x, y: y + 0.04, w: 0.46, h: 0.46, fontSize: 16, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
  tb(slide, runs(text, { fontSize: size, color: textColour, strongColor, codeColor }), { x: x + 0.65, y, w, h, valign: "top" });
}
const TICKS = ["green", "blue", "purple", "teal"];
function codeBox(slide, lines, { x, y, w, h, size = 18 }) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.2, fill: { color: HEX.navy }, line: { type: "none" }, objectName: "Code box" });
  const parts = [];
  lines.forEach((line, index) => {
    const segments = Array.isArray(line) ? line : [[line, "text"]];
    segments.forEach(([text, kind], s) => {
      parts.push({ text: text || " ", options: { fontFace: "Consolas", fontSize: size, color: CODE[kind], breakLine: index < lines.length - 1 && s === segments.length - 1 } });
    });
  });
  tb(slide, parts, { x: x + 0.4, y: y + 0.3, w: w - 0.7, h: h - 0.5, valign: "top", lineSpacingMultiple: 1.15, objectName: "Code" });
}
function cardsRow(slide, items, { y = TOP, h = 3.6, symbolFont } = {}) {
  const gap = 0.35;
  const cw = (CW - gap * (items.length - 1)) / items.length;
  items.forEach(([symbol, head, body], i) => {
    const x = M + i * (cw + gap);
    const colour = RAINBOW[i];
    card(slide, { x, y, w: cw, h, colour, name: `${head} card` });
    iconSquare(slide, symbol, x + 0.4, y + 0.4, colour, { font: symbolFont, fontSize: symbolFont ? 30 : undefined });
    tb(slide, head, { x: x + 0.4, y: y + 1.55, w: cw - 0.8, h: 0.55, fontSize: 24, bold: true, color: HEX.navy });
    tb(slide, runs(body, { fontSize: 17, color: HEX.muted }), { x: x + 0.4, y: y + 2.15, w: cw - 0.8, h: h - 2.35, valign: "top" });
  });
}
function steps(slide, items, { y = TOP, h = 3.6 } = {}) {
  const gap = 0.35;
  const sw = (CW - gap * (items.length - 1)) / items.length;
  const solid = ["blue", "teal", "gold", "coral"];
  items.forEach(([head, body], i) => {
    const x = M + i * (sw + gap);
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: sw, h, rectRadius: 0.2, fill: { color: TINT[RAINBOW[i]] }, line: { type: "none" }, objectName: `Step ${i + 1}` });
    slide.addShape(pres.shapes.OVAL, { x: x + sw / 2 - 0.4, y: y + 0.45, w: 0.8, h: 0.8, fill: { color: HEX[solid[i]] }, line: { type: "none" }, objectName: `Step ${i + 1} number` });
    tb(slide, String(i + 1), { x: x + sw / 2 - 0.4, y: y + 0.45, w: 0.8, h: 0.8, fontSize: 26, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
    tb(slide, head, { x: x + 0.2, y: y + 1.45, w: sw - 0.4, h: 0.55, fontSize: 22, bold: true, color: HEX.navy, align: "center" });
    tb(slide, runs(body, { fontSize: 16, color: HEX.muted }), { x: x + 0.25, y: y + 2.05, w: sw - 0.5, h: h - 2.2, align: "center", valign: "top" });
  });
}
function titleSlide(section, pillText, title, lead, notes) {
  const slide = dark(section);
  const w = 0.5 + pillText.length * 0.13;
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 1.3, w, h: 0.46, rectRadius: 0.23, fill: { type: "none" }, line: { color: HEX.cyan, width: 1.5 }, objectName: "Course pill" });
  tb(slide, pillText, { x: M, y: 1.3, w, h: 0.46, fontSize: 12, bold: true, color: HEX.cyan, align: "center", valign: "middle", charSpacing: 2 });
  slide.addText(title, { placeholder: "title" });
  tb(slide, lead, { x: M, y: 4.5, w: 6.2, h: 1.3, fontSize: 20, color: "CFE6FF", valign: "top" });
  slide.addImage({ path: BOARD, x: 7.1, y: 1.4, w: 5.6, h: 4.03, altText: "A friendly cartoon Arduino board with a smiling chip and a glowing pin 13 LED" });
  slide.addNotes(notes);
}
function recapSlide(section, title, points, next, notes) {
  const slide = dark(section);
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 0.55, w: 1.2, h: 0.38, rectRadius: 0.19, fill: { color: HEX.cyan }, line: { type: "none" }, objectName: "Eyebrow" });
  tb(slide, "RECAP", { x: M, y: 0.55, w: 1.2, h: 0.38, fontSize: 12, bold: true, color: HEX.navy, align: "center", valign: "middle", charSpacing: 2 });
  tb(slide, title, { x: M, y: 1.0, w: CW, h: 0.85, fontSize: 40, bold: true, color: "FFFFFF" });
  points.forEach((text, i) => check(slide, M, 2.15 + i * 0.78, text, { w: CW - 0.7, h: 0.6, colour: TICKS[i % 4], textColour: "DCEBFA", strongColor: "FFFFFF", codeColor: HEX.cyan }));
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 5.35, w: CW, h: 1.25, rectRadius: 0.2, fill: { color: "4F5BEA" }, line: { type: "none" }, objectName: "Next lesson" });
  tb(slide, "NEXT LESSON", { x: M + 0.4, y: 5.55, w: 4, h: 0.32, fontSize: 12, bold: true, color: "CFE6FF", charSpacing: 3 });
  tb(slide, next, { x: M + 0.4, y: 5.9, w: CW - 0.8, h: 0.55, fontSize: 24, bold: true, color: "FFFFFF" });
  slide.addNotes(notes);
}

// ---------------------------------------------------------------- Lesson 1
function lesson1() {
  pres.title = "Meet the Tiny Computer";
  pres.subject = "C++ for Arduino, Lesson 1";
  pres.addSection({ title: "Welcome" });
  titleSlide("Welcome", "C++ FOR ARDUINO · LESSON 1", "Meet the Tiny Computer",
    "What a microcontroller is, how a sketch gets onto the board, and your very first blink.",
    "Hold up an ESC or a receiver: there's a computer in here. Today we meet its cousin, the Arduino. No coding experience needed: if you can follow a recipe, you can do this.");

  pres.addSection({ title: "The tiny computer" });
  {
    const s = content("The tiny computer", "Hidden in plain sight", "Your RC gear is full of tiny computers");
    cardsRow(s, [
      ["⚡", "ESC", "Reads your throttle signal and drives the motor, thousands of times a second."],
      ["📡", "Receiver", "Listens to the radio and tells each servo where to move."],
      ["🚁", "Flight controller", "Reads sensors hundreds of times a second to keep a drone level."],
    ]);
    tip(s, "Each one has a **microcontroller** inside, running one program over and over.");
    s.addNotes("Pass an ESC and a receiver around if you can. Each has a small chip running one program forever.");
  }
  {
    const s = content("The tiny computer", "The big idea", "What is a microcontroller?");
    tb(s, runs("A whole little computer squeezed onto **one chip**:", { fontSize: 21, color: HEX.ink }), { x: M, y: TOP, w: 6.0, h: 0.55 });
    check(s, M, 2.85, "**A brain** (the processor) that follows instructions", { w: 5.4, h: 0.9, colour: "green" });
    check(s, M, 3.8, "**Memory** that holds your program, even when unplugged", { w: 5.4, h: 0.9, colour: "blue" });
    check(s, M, 4.75, "**Pins** that connect to LEDs, buttons, servos and sensors", { w: 5.4, h: 0.9, colour: "purple" });
    card(s, { x: 7.2, y: TOP, w: 5.28, h: 3.6, colour: "yellow", name: "Laptop vs microcontroller" });
    tb(s, "Laptop vs microcontroller", { x: 7.6, y: 2.4, w: 4.6, h: 0.55, fontSize: 24, bold: true, color: HEX.navy });
    tb(s, [
      ...runs("💻  A laptop does a thousand things at once.", { fontSize: 19, color: HEX.ink, breakLine: true }),
      ...runs("🤖  A microcontroller does **one job, over and over, forever**. That makes it perfect for gadgets.", { fontSize: 19, color: HEX.ink }),
    ], { x: 7.6, y: 3.1, w: 4.55, h: 2.3, valign: "top", paraSpaceAfter: 12 });
    tip(s, "Fun fact: the Arduino Uno's chip does **16 million** steps every second.");
    s.addNotes("A microcontroller is a computer on one chip: processor, memory and pins. Unlike a laptop, it does one job forever, which is exactly what an ESC or flight controller needs.");
  }
  {
    const s = content("The tiny computer", "Board tour", "Meet the Arduino Uno");
    s.addImage({ path: BOARD, x: M, y: TOP, w: 5.0, h: 3.6, altText: "The Arduino board with its USB port, power jack, chip, pins and L LED" });
    [
      ["USB port", "power and code come in here", "blue"],
      ["Power jack", "run it from a battery instead", "teal"],
      ["The chip", "the ATmega328P: the brain", "yellow"],
      ["Pins", "digital 0–13, analog A0–A5", "purple"],
      ["L LED", "a tiny light wired to pin 13", "coral"],
    ].forEach(([name, text, colour], i) => {
      const y = TOP + 0.1 + i * 0.72;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.55, y, w: 1.9, h: 0.52, rectRadius: 0.12, fill: { color: TINT[colour] }, line: { type: "none" }, objectName: `Label ${name}` });
      tb(s, name, { x: 6.55, y, w: 1.9, h: 0.52, fontSize: 16, bold: true, color: colour === "yellow" ? "8A5A00" : HEX[colour], align: "center", valign: "middle" });
      tb(s, text, { x: 8.65, y, w: 3.85, h: 0.52, fontSize: 18, color: HEX.ink, valign: "middle" });
    });
    tip(s, "Today we only need the **USB port** and the **L LED**.");
    s.addNotes("Point at each part on a real board: USB port, power jack, the chip, the pin headers, and the little L LED next to pin 13.");
  }

  pres.addSection({ title: "Your first sketch" });
  {
    const s = content("Your first sketch", "Programs for Arduino", "Say hello to the sketch");
    check(s, M, TOP + 0.05, "A program for Arduino is called a **sketch**", { colour: "green" });
    check(s, M, TOP + 0.9, "It is saved as a file ending in `.ino`", { colour: "blue" });
    check(s, M, TOP + 1.75, "It lives in a folder with the same name", { colour: "purple" });
    check(s, M, TOP + 2.6, "Written in **C++**, plus handy commands Arduino adds", { colour: "teal", h: 0.9 });
    card(s, { x: 7.2, y: TOP, w: 5.28, h: 3.6, colour: "teal", name: "Sketch folder" });
    iconSquare(s, "📁", 9.4, TOP + 0.45, "teal");
    tb(s, [
      { text: "Blink/", options: { fontFace: "Consolas", fontSize: 24, color: HEX.navy, breakLine: true } },
      { text: "└── Blink.ino", options: { fontFace: "Consolas", fontSize: 24, color: HEX.blue } },
    ], { x: 8.75, y: TOP + 1.7, w: 3.6, h: 1.3, align: "left", valign: "top" });
    tip(s, "Your sketches live in your **Sketchbook** (usually **Documents → Arduino**). Find them with **File → Sketchbook**.");
    s.addNotes("A sketch is just a program. Show the Blink folder in the Sketchbook and the .ino file inside it.");
  }
  {
    const s = content("Your first sketch", "The most famous sketch", "Blink");
    codeBox(s, [
      [["void ", "keyword"], ["setup() {", "text"]],
      [["  pinMode(", "text"], ["13", "number"], [", OUTPUT);     ", "text"], ["// pin 13 is an output", "comment"]],
      "}",
      "",
      [["void ", "keyword"], ["loop() {", "text"]],
      [["  digitalWrite(", "text"], ["13", "number"], [", HIGH);  ", "text"], ["// LED on", "comment"]],
      [["  delay(", "text"], ["1000", "number"], [");             ", "text"], ["// wait 1 second", "comment"]],
      [["  digitalWrite(", "text"], ["13", "number"], [", LOW);   ", "text"], ["// LED off", "comment"]],
      [["  delay(", "text"], ["1000", "number"], [");             ", "text"], ["// wait 1 second", "comment"]],
      "}",
    ], { x: M, y: TOP, w: 7.15, h: 3.95, size: 17 });
    tb(s, "Don't worry about every word yet. Just spot:", { x: 8.35, y: TOP, w: 4.15, h: 0.85, fontSize: 20, color: HEX.ink, valign: "top" });
    check(s, 8.35, TOP + 1.05, "`setup()` and `loop()`", { w: 3.45, colour: "green" });
    check(s, 8.35, TOP + 1.85, "`HIGH` = on, `LOW` = off", { w: 3.45, colour: "blue" });
    check(s, 8.35, TOP + 2.65, "`delay(1000)` = wait 1000 milliseconds: **1 second**", { w: 3.45, h: 1.3, colour: "purple" });
    s.addNotes("Read Blink line by line, but only stress setup, loop, HIGH and LOW, and that delay counts in milliseconds.");
  }
  {
    const s = content("Your first sketch", "The shape of every sketch", "Once, then forever");
    const half = (CW - 0.35) / 2;
    card(s, { x: M, y: TOP, w: half, h: 3.55, colour: "yellow", name: "setup card" });
    card(s, { x: M + half + 0.35, y: TOP, w: half, h: 3.55, colour: "green", name: "loop card" });
    iconSquare(s, "1", M + 0.45, TOP + 0.45, "yellow", { font: "Consolas", fontSize: 28 });
    iconSquare(s, "🔁", M + half + 0.8, TOP + 0.45, "green");
    tb(s, [{ text: "setup()", options: { fontFace: "Consolas", bold: true } }, { text: " runs once", options: { bold: true } }], { x: M + 0.45, y: TOP + 1.6, w: half - 0.9, h: 0.6, fontSize: 26, color: HEX.navy });
    tb(s, "When the board powers up or resets. Get things ready here, like telling pin 13 it is an output.", { x: M + 0.45, y: TOP + 2.3, w: half - 0.9, h: 1.1, fontSize: 18, color: HEX.ink, valign: "top" });
    tb(s, [{ text: "loop()", options: { fontFace: "Consolas", bold: true } }, { text: " runs forever", options: { bold: true } }], { x: M + half + 0.8, y: TOP + 1.6, w: half - 0.9, h: 0.6, fontSize: 26, color: HEX.navy });
    tb(s, runs("Straight after `setup()`, again and again, as long as the board has power. Your blinking lives here.", { fontSize: 18, color: HEX.ink }), { x: M + half + 0.8, y: TOP + 2.3, w: half - 0.9, h: 1.1, valign: "top" });
    tip(s, "Think of a pre-flight check (**setup**), then flying the plane (**loop**) until the battery runs out.");
    s.addNotes("Use the RC analogy: setup is the pre-flight check, loop is flying until the battery dies.");
  }
  {
    const s = content("Your first sketch", "Code to board", "From your screen to the chip");
    steps(s, [
      ["Write", "Type the sketch in the Arduino IDE."],
      ["Verify ✓", "The IDE checks and **compiles** it into chip instructions."],
      ["Upload →", "The program travels down the USB cable into memory."],
      ["Run", "It starts at once, and every time the board gets power."],
    ]);
    tip(s, "Unplug it and plug it back in: Blink keeps going. The sketch stays in the board's memory.");
    s.addNotes("Demo in the IDE: open File, Examples, 01.Basics, Blink. Press Verify, then Upload. Then unplug and replug to show it keeps running.");
  }
  {
    const s = content("Your first sketch", "Arduino IDE 2", "The buttons that matter");
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: TOP, w: CW, h: 2.45, rectRadius: 0.18, fill: { color: "FFFFFF" }, line: { color: "C9D4E0", width: 1.25 }, shadow: shadow(), objectName: "IDE window" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: TOP, w: CW, h: 0.95, rectRadius: 0.18, fill: { color: "17323F" }, line: { type: "none" }, objectName: "IDE toolbar" });
    [["✓", "Verify", M + 0.3], ["→", "Upload", M + 2.3]].forEach(([icon, name, x]) => {
      s.addShape(pres.shapes.OVAL, { x, y: TOP + 0.15, w: 0.65, h: 0.65, fill: { color: "00979C" }, line: { type: "none" }, objectName: `${name} button` });
      tb(s, icon, { x, y: TOP + 0.15, w: 0.65, h: 0.65, fontSize: 22, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
      tb(s, name, { x: x + 0.8, y: TOP + 0.15, w: 1.1, h: 0.65, fontSize: 18, color: "E2EDF2", valign: "middle" });
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: W - M - 3.2, y: TOP + 0.22, w: 2.95, h: 0.52, rectRadius: 0.08, fill: { color: "0E2530" }, line: { type: "none" }, objectName: "Board and port menu" });
    tb(s, "Arduino Uno · COM3 ▾", { x: W - M - 3.2, y: TOP + 0.22, w: 2.95, h: 0.52, fontSize: 15, color: "CFE3EA", align: "center", valign: "middle" });
    tb(s, [{ text: "void setup() {", options: { breakLine: true } }, { text: "  pinMode(13, OUTPUT);", options: { breakLine: true } }, { text: "}" }], { x: M + 0.35, y: TOP + 1.1, w: 6, h: 1.2, fontFace: "Consolas", fontSize: 17, color: "42566B", valign: "top" });
    [["Tools → Board", "pick **Arduino Uno** (or your board)", "blue", M], ["Tools → Port", "pick the one that appears when you plug in", "purple", 6.95]].forEach(([name, text, colour, x]) => {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.85, w: 2.05, h: 0.55, rectRadius: 0.12, fill: { color: TINT[colour] }, line: { type: "none" }, objectName: `Label ${name}` });
      tb(s, name, { x, y: 4.85, w: 2.05, h: 0.55, fontSize: 16, bold: true, color: HEX[colour], align: "center", valign: "middle" });
      tb(s, runs(text, { fontSize: 18, color: HEX.ink }), { x: x + 2.25, y: 4.73, w: 3.4, h: 0.8, valign: "middle" });
    });
    tip(s, "Upload fails? It is almost always the **port**, or a charge-only USB cable. Try another cable!");
    s.addNotes("Show Tools, Board and Tools, Port. Unplug the board to show which port disappears, then plug it back in.");
  }

  pres.addSection({ title: "Your turn" });
  {
    const s = content("Your turn", "Your turn", "Make it blink your way");
    cardsRow(s, [
      ["🐢", "Slow", "Change both `1000`s to `2000`. A sleepy blink."],
      ["🐇", "Fast", "Change both to `100`. It flickers about 5 times a second!"],
      ["💓", "Heartbeat", "Two quick blinks, then a rest. Hint: add more `digitalWrite` lines."],
    ]);
    tip(s, "No board yet? Use the **pin 13 LED** block in the lesson and drag its sliders.");
    s.addNotes("Change 1000 to 100 live, then set the heartbeat challenge.");
  }
  recapSlide("Your turn", "You met the tiny computer! 🎉", [
    "A **microcontroller** is a computer on one chip that runs one program forever",
    "A **sketch** is a `.ino` file written in C++",
    "**Verify** compiles, **Upload** sends it to the board, then it **runs**",
    "`setup()` runs once; `loop()` runs forever",
  ], "setup(), loop() and the Semicolon Police 🚓", "Recap the four ideas, then tease the Semicolon Police: next time we break Blink on purpose and learn to read the error messages.");
}

// ---------------------------------------------------------------- Lesson 2
function lesson2() {
  pres.title = "setup(), loop() and the Semicolon Police";
  pres.subject = "C++ for Arduino, Lesson 2";
  pres.addSection({ title: "Welcome" });
  titleSlide("Welcome", "C++ FOR ARDUINO · LESSON 2 🚓", "setup(), loop() and the Semicolon Police",
    "The rules every sketch follows, and how to read the compiler's error messages like a detective.",
    "Last lesson Blink just worked. Today we break it on purpose. The compiler is the Semicolon Police: strict and fussy, but very helpful once you can read its tickets.");

  pres.addSection({ title: "The rules" });
  {
    const s = content("The rules", "Every sketch", "The shape of every sketch");
    codeBox(s, [
      [["void ", "keyword"], ["setup() {", "text"]],
      [["  // runs ONCE, when the board starts", "comment"]],
      "}",
      "",
      [["void ", "keyword"], ["loop() {", "text"]],
      [["  // runs AGAIN and AGAIN, forever", "comment"]],
      "}",
    ], { x: M, y: TOP, w: 6.6, h: 3.6, size: 19 });
    check(s, 7.85, TOP + 0.2, "`setup()` is the pre-flight check: things you do once, like `pinMode(13, OUTPUT);`", { w: 4.0, h: 1.5, colour: "green" });
    check(s, 7.85, TOP + 1.9, "`loop()` is the flight: what the board does over and over", { w: 4.0, h: 1.2, colour: "blue" });
    tip(s, "Every sketch needs **both**, even if one of them is empty. Leave one out and the compiler complains!");
    s.addNotes("Every sketch has these two parts. setup runs once, loop runs forever. Both must be there.");
  }
  {
    const s = content("The rules", "The law", "Three rules the Semicolon Police enforce");
    cardsRow(s, [
      [";", "End with a semicolon", "Every instruction ends with `;` like a full stop."],
      ["{ }", "Braces in pairs", "Every `{` opens a block and needs a `}` to close it."],
      ["Aa", "Exact spelling", "`pinMode` works. `pinmode` and `PinMode` don't."],
    ], { symbolFont: "Consolas" });
    tip(s, "No semicolon after `void setup()`, after `{` or after `}`: those start or end a block, they aren't instructions.");
    s.addNotes("Three rules: semicolons end instructions, braces come in pairs, spelling and capitals must be exact.");
  }
  {
    const s = content("The rules", "Spot the difference", "One tiny semicolon");
    const half = (CW - 0.35) / 2;
    [["✗ Broken", "coral", [[["  digitalWrite(", "text"], ["13", "number"], [", HIGH)", "text"]], [["  delay(", "text"], ["1000", "number"], [");", "text"]]], "The compiler stops: **expected ';' before 'delay'**", HEX.red],
      ["✓ Fixed", "green", [[["  digitalWrite(", "text"], ["13", "number"], [", HIGH);", "text"]], [["  delay(", "text"], ["1000", "number"], [");", "text"]]], "Verify says **Done compiling**. 🎉", "067A56"]]
      .forEach(([head, colour, code, text, headColour], i) => {
        const x = M + i * (half + 0.35);
        card(s, { x, y: TOP, w: half, h: 3.6, colour, name: head });
        tb(s, head, { x: x + 0.4, y: TOP + 0.3, w: half - 0.8, h: 0.6, fontSize: 26, bold: true, color: headColour });
        codeBox(s, code, { x: x + 0.4, y: TOP + 1.05, w: half - 0.8, h: 1.45, size: 18 });
        tb(s, runs(text, { fontSize: 18, color: HEX.ink }), { x: x + 0.4, y: TOP + 2.7, w: half - 0.8, h: 0.7, valign: "top" });
      });
    tip(s, "The compiler can't guess what you meant. One missing character stops the whole sketch, so end every instruction with `;` as a habit.");
    s.addNotes("Show the two side by side. One missing semicolon and nothing compiles.");
  }
  {
    const s = content("The rules", "Notes to yourself", "Comments: the compiler ignores them");
    codeBox(s, [
      [["// One line starts with two slashes.", "comment"]],
      "",
      [["/* Several lines start with slash-star", "comment"]],
      [["   and end with star-slash. */", "comment"]],
      "",
      [["delay(", "text"], ["1000", "number"], [");  ", "text"], ["// or after an instruction", "comment"]],
    ], { x: M, y: TOP, w: 7.0, h: 3.6, size: 18 });
    check(s, 8.2, TOP + 0.2, "Comments are notes for **humans**, including future you", { w: 3.65, h: 1.0, colour: "green" });
    check(s, 8.2, TOP + 1.3, "They never break a sketch", { w: 3.65, h: 0.6, colour: "blue" });
    check(s, 8.2, TOP + 2.1, "Indent lines inside `{ }`, or use **Tools → Auto Format** (Ctrl+T)", { w: 3.65, h: 1.3, colour: "purple" });
    tip(s, "Good comments explain **why**, not just what: `delay(1000); // so the blink is easy to see`");
    s.addNotes("Comments are for humans. Show both styles and Auto Format.");
  }
  {
    const s = content("The rules", "Capital letters matter", "To C++, these are different words");
    [["digitalWrite", "✓ the real one", "green", "067A56"], ["digitalwrite", "✗ small w", "coral", HEX.red], ["DigitalWrite", "✗ capital D", "coral", HEX.red], ["high", "✗ must be HIGH", "coral", HEX.red]]
      .forEach(([word, note, colour, textColour], i) => {
        const y = TOP + i * 0.92;
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y, w: 6.6, h: 0.75, rectRadius: 0.16, fill: { color: TINT[colour] }, line: { type: "none" }, objectName: `Case ${word}` });
        tb(s, word, { x: M + 0.35, y, w: 4, h: 0.75, fontFace: "Consolas", fontSize: 24, color: textColour, valign: "middle" });
        tb(s, note, { x: M + 4.1, y, w: 2.25, h: 0.75, fontSize: 16, bold: true, color: textColour, align: "right", valign: "middle" });
      });
    card(s, { x: 7.85, y: TOP, w: 4.63, h: 3.55, colour: "purple", name: "camelCase" });
    tb(s, "camelCase 🐫", { x: 8.25, y: TOP + 0.35, w: 3.9, h: 0.6, fontSize: 26, bold: true, color: HEX.navy });
    tb(s, [
      ...runs("Arduino commands start lowercase, and each new word gets a capital: `pinMode`, `digitalWrite`, `analogRead`.", { fontSize: 17, color: HEX.ink, breakLine: true }),
      ...runs("Built-in words like `HIGH`, `LOW` and `OUTPUT` are ALL CAPITALS.", { fontSize: 17, color: HEX.ink }),
    ], { x: 8.25, y: TOP + 1.1, w: 3.9, h: 2.3, valign: "top", paraSpaceAfter: 10 });
    tip(s, "Arduino IDE 2 colours real Arduino words. If a command stays plain, check its spelling!");
    s.addNotes("C++ is case-sensitive. Only the exact spelling with the right capitals works.");
  }
  {
    const s = content("The rules", "Behind the scenes", "Where do these commands come from?");
    let x = M;
    ["pinMode", "digitalWrite", "delay", "HIGH", "LOW", "OUTPUT"].forEach((word) => {
      const w = 0.55 + word.length * 0.19;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: TOP, w, h: 0.62, rectRadius: 0.31, fill: { color: HEX.navy }, line: { type: "none" }, objectName: `Chip ${word}` });
      tb(s, word, { x, y: TOP, w, h: 0.62, fontFace: "Consolas", fontSize: 19, bold: true, color: CODE.keyword, align: "center", valign: "middle" });
      x += w + 0.2;
    });
    tb(s, runs("These are **Arduino's own commands**, built on top of C++. The Arduino IDE quietly adds them to every sketch for you.", { fontSize: 21, color: HEX.ink }), { x: M, y: TOP + 0.9, w: CW, h: 1.0, valign: "top" });
    codeBox(s, [
      [["#include ", "keyword"], ["<Arduino.h>   ", "text"], ["// the IDE adds this to your sketch for you", "comment"]],
      "",
      [["void ", "keyword"], ["setup() { ... }   ", "text"], ["// then your own code follows", "comment"]],
    ], { x: M, y: TOP + 1.95, w: CW, h: 1.8, size: 19 });
    tip(s, "Everything in this course works on a real board straight away. C++ for computers uses words like `cout` to talk to a screen instead of an LED.");
    s.addNotes("These commands are Arduino's, built on C++. That's why the course uses them from day one.");
  }

  pres.addSection({ title: "Error messages" });
  {
    const s = content("Error messages", "Reading the police report", "What an error message tells you");
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: TOP, w: CW, h: 1.15, rectRadius: 0.2, fill: { color: HEX.navy }, line: { type: "none" }, objectName: "Error line" });
    tb(s, [
      { text: "Blink.ino", options: { color: CODE.keyword } },
      { text: ":", options: { color: CODE.text } },
      { text: "7", options: { color: CODE.number } },
      { text: ":", options: { color: CODE.text } },
      { text: "3", options: { color: CODE.number } },
      { text: ": error: ", options: { color: CODE.text } },
      { text: "expected ';' before 'delay'", options: { color: "FF9AA4" } },
    ], { x: M + 0.45, y: TOP, w: CW - 0.9, h: 1.15, fontFace: "Consolas", fontSize: 24, valign: "middle", objectName: "Error message" });
    const third = (CW - 0.7) / 3;
    [["File", "The sketch with the problem.", "blue", "blue"], ["Line : column", "Line 7, 3 characters in. Check this line **and the one above**.", "yellow", "gold"], ["Message", "What went wrong, in the compiler's words.", "coral", "coral"]]
      .forEach(([name, text, tint, solid], i) => {
        const x = M + i * (third + 0.35);
        card(s, { x, y: TOP + 1.45, w: third, h: 2.1, colour: tint, name });
        const lw = 0.4 + name.length * 0.13;
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.35, y: TOP + 1.75, w: lw, h: 0.45, rectRadius: 0.1, fill: { color: HEX[solid] }, line: { type: "none" }, objectName: `${name} label` });
        tb(s, name, { x: x + 0.35, y: TOP + 1.75, w: lw, h: 0.45, fontSize: 15, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
        tb(s, runs(text, { fontSize: 17, color: HEX.ink }), { x: x + 0.35, y: TOP + 2.35, w: third - 0.7, h: 1.1, valign: "top" });
      });
    tip(s, "The red text appears at the bottom of the Arduino IDE after you press **Verify**. Look for the first line with the word **error** in it.");
    s.addNotes("Read the error from left to right: file, line, column, message. A missing semicolon is noticed on the next line, so check the line above too.");
  }
  {
    const s = content("Error messages", "Tickets you'll get a lot", "Three common errors, decoded");
    const gap = 0.35;
    const cw = (CW - gap * 2) / 3;
    [["expected ';' before 'delay'", "A semicolon is missing just before `delay`. Check the line above."],
      ["'pinmode' was not declared in this scope", "\"I don't know that word.\" Check spelling and capitals: `pinMode`."],
      ["expected '}' at end of input", "A `{` was opened and never closed. Count your braces!"]]
      .forEach(([ticket, meaning], i) => {
        const x = M + i * (cw + gap);
        card(s, { x, y: TOP, w: cw, h: 3.6, colour: RAINBOW[i], name: `Error ${i + 1}` });
        iconSquare(s, "🚨", x + 0.4, TOP + 0.4, ["blue", "teal", "yellow"][i]);
        tb(s, ticket, { x: x + 0.4, y: TOP + 1.5, w: cw - 0.8, h: 0.9, fontFace: "Consolas", fontSize: 16, bold: true, color: HEX.red, valign: "top" });
        tb(s, runs(meaning, { fontSize: 17, color: HEX.ink }), { x: x + 0.4, y: TOP + 2.45, w: cw - 0.8, h: 1.0, valign: "top" });
      });
    tip(s, "Start an error notebook: each time you meet a new message, write down what it meant. They come back!");
    s.addNotes("These three cover most beginner errors. Practise reading them out loud.");
  }
  {
    const s = content("Error messages", "Detective mode", "Fix it like a pro");
    steps(s, [
      ["Verify ✓", "Check the sketch. No board needed!"],
      ["First error", "Scroll to the **first** red error. Ignore the rest."],
      ["Go to the line", "Check that line and the one above it."],
      ["Fix & repeat", "Fix it, Verify again, repeat until it compiles."],
    ]);
    tip(s, "One mistake can cause a pile of errors. Fixing the first often makes the rest disappear!");
    s.addNotes("Live: break three things, then fix only the first error and watch the others vanish.");
  }
  recapSlide("Error messages", "You can face the Semicolon Police! 🚓", [
    "`setup()` runs once; `loop()` runs forever",
    "Instructions end with `;` and braces come in pairs",
    "Spelling and capitals must be exact",
    "Read errors as **file : line : column : message**, and fix the first one first",
  ], "Talk to Me: The Serial Monitor 💬", "Recap, then tease the Serial Monitor: next time the board starts talking back to us.");
}

(LESSON === 1 ? lesson1 : lesson2)();
(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
