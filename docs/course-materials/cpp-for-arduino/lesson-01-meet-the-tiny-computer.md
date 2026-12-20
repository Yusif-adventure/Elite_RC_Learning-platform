# Lesson 1: Meet the Tiny Computer

**Section:** Hello, Arduino · **Lesson title in the builder:** `Meet the Tiny Computer`
**Time:** about 30 minutes · **Needs:** nothing (an Arduino and USB cable are a bonus)

**By the end, learners can:**
- say what a microcontroller is and spot where they hide in RC gear;
- name the parts of an Arduino Uno that matter today;
- explain what a sketch (`.ino` file) is and how it gets onto the board;
- read the Blink sketch and change how fast it blinks.

There is no video for now: the text, picture, puzzles and LED block teach the lesson, and the slides are there to review or print.

How to build it: in the course builder, open this lesson with **Open full page**, add the blocks below in
order, then press **Preview lesson** to check it before saving.

---

## Block 1 · Text (the hook)

Paste exactly:

```
# Your RC gear is full of tiny computers 🤖

Your transmitter, your receiver, your ESC, the flight controller in a drone: each one has a tiny computer inside, quietly running a program over and over, thousands of times a second.

Today you meet one of those tiny computers face to face: the **Arduino**. By the end of this lesson you will know how a program gets onto it, and you will make it blink on command.

> No coding experience needed. If you can follow a recipe, you can do this.
```

## Block 2 · Text (what a microcontroller is)

```
## What is a microcontroller?

A **microcontroller** is a complete little computer squeezed onto one chip: it has a brain (the processor), memory for your program, and pins that connect to the outside world.

Your laptop does a thousand things at once. A microcontroller does **one job, over and over, forever**. That makes it perfect for gadgets:

- **ESC:** reads the throttle signal and drives the motor.
- **Receiver:** listens to the radio and sends signals to your servos.
- **Flight controller:** reads sensors hundreds of times a second to keep a drone level.

The **Arduino Uno** is a board built around a microcontroller called the **ATmega328P**, with everything you need to start: a USB port, power, and pins you can plug things into.

> Fun fact: the Uno's chip runs at 16 million steps a second and holds 32 KB of program. That is smaller than one photo on your phone, and it is plenty.
```

## Block 3 · Image

Upload a labelled photo or drawing of an Arduino Uno. Label: **USB port**, **power jack**,
**ATmega328P chip**, **digital pins 0 to 13**, **analog pins A0 to A5**, **the L LED (pin 13)**,
**reset button**.

- **Describe the picture:** `An Arduino Uno with its USB port, power jack, main chip, pin headers, reset button and the small L LED next to pin 13 labelled.`
- **Caption:** `Meet the Uno. Today we only need the USB port and the L LED.`

## Block 4 · Text (sketches, and how code reaches the board)

````
## Sketches: programs for Arduino

A program for Arduino is called a **sketch**. It is saved as a file ending in **.ino**, inside a folder with the same name. Sketches are written in **C++**, using some handy commands Arduino adds.

Here is the most famous sketch of all, **Blink**:

```cpp
void setup() {
  pinMode(13, OUTPUT);     // pin 13 will send power out
}

void loop() {
  digitalWrite(13, HIGH);  // LED on
  delay(1000);             // wait 1000 ms (1 second)
  digitalWrite(13, LOW);   // LED off
  delay(1000);             // wait 1 second
}
```

Do not worry about every word yet. Just notice:

- `setup()` runs **once**, when the board starts.
- `loop()` runs **again and again, forever**.
- `delay(1000)` means "wait 1000 milliseconds", which is 1 second.

## From your screen to the board

1. **Write** the sketch in the Arduino IDE.
2. **Verify** (the ✓ button): the IDE checks your code and **compiles** it, turning it into instructions the chip understands.
3. **Upload** (the → button): the compiled program travels down the USB cable into the board's memory.
4. **Run:** the board starts your sketch straight away, and runs it every time it gets power, even after you unplug it.
````

Note: the code block above sits inside the text block. When you paste, keep the three backticks
and the word `cpp` on their own lines exactly as shown.

## Block 5 · Template: Pin 13 LED

Add the **Pin 13 LED** template and fill in:

| Field | Value |
| --- | --- |
| On time | `1000` |
| Off time | `1000` |
| Caption | `Drag the sliders. Can you make it blink like a heartbeat? (Hint: two quick blinks, then a rest.)` |

## Block 6 · Flip card (add 3 flip card blocks)

| Front | Back |
| --- | --- |
| `What is a sketch?` | `A program for Arduino, saved as a .ino file.` |
| `What does Upload do?` | `It compiles your sketch and sends it down the USB cable into the board's memory.` |
| `Which part of a sketch runs forever?` | `loop(). setup() runs once at the start, then loop() repeats forever.` |

## Block 7 · Arrange the lines

- **Title:** `Put Blink back together`
- **Instructions:** `Oh no, someone dropped the Blink sketch! Put the lines back in order so the LED blinks once a second.`
- **Code in the right order:**

```
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}
```

(The two `delay(1000);` lines and the two `}` lines are the same, so either one counts in either spot.)

## Block 8 · Arrange the lines (the journey)

- **Title:** `From idea to blinking LED`
- **Instructions:** `Put the steps in the order they happen.`
- **Code in the right order:**

```
Write the sketch in the Arduino IDE
Plug the Arduino in with a USB cable
Pick the board and port in the Tools menu
Press Verify to check and compile the code
Press Upload to send it to the board
Watch the L LED blink
```

## Block 9 · Text (try it, if you have a board)

```
## Try it on your Arduino (optional today)

Got a board and a USB cable? Let's make it blink. No board yet? No problem: the puzzles above have you covered, and you will need one from Lesson 6.

1. Install **Arduino IDE 2** from arduino.cc/en/software (free).
2. Plug in your Arduino with the USB cable.
3. In the IDE choose **Tools > Board > Arduino Uno** (or your board), then **Tools > Port** and pick the one that appeared when you plugged in.
4. Open **File > Examples > 01.Basics > Blink**.
5. Press **Upload** (→). Wait for **Done uploading.**

**It works when:** the little **L** LED turns on for 1 second, off for 1 second, forever.

**Challenge:** change both `1000`s to `100`. Upload again. Now it flickers! Then try `2000` and `200`.

> Stuck? The most common problem is the wrong **Port**. Unplug the board, look at the list, plug it back in, and choose the one that appears. A charge-only USB cable will not work either, so try another cable.
```

## Block 10 · PDF (add two PDF blocks)

Put a short text block before them: `## Take it with you` and `The slides to review, and an exercise sheet to print and fill in.`

- `Lesson 1 slides.pdf`: the lesson's 11 slides, to review or print.
- `Lesson 1 exercise sheet.pdf`: the three exercises below.

---

## Lesson quiz (12 questions)

Paste each question into the quiz editor. ✓ marks the correct answer.

1. **What is a microcontroller?**
   - ✓ A small computer on a single chip that runs one program over and over
   - A tiny screen that shows code
   - A cable that connects an Arduino to a laptop
   - A battery that powers RC models

   *Explanation:* A microcontroller has a processor, memory and pins on one chip, and it runs one program repeatedly.

2. **Which of these RC parts usually has a microcontroller inside?**
   - ✓ An electronic speed controller (ESC)
   - A propeller
   - A wheel
   - A plastic canopy

   *Explanation:* An ESC reads the throttle signal and controls the motor, which needs a tiny computer.

3. **What file extension does an Arduino sketch use?**
   - ✓ `.ino`
   - `.exe`
   - `.txt`
   - `.ard`

   *Explanation:* Sketches are saved as `.ino` files, inside a folder with the same name.

4. **What does the Verify (✓) button do?**
   - ✓ Checks and compiles your code without sending it to the board
   - Sends your code to the board
   - Deletes your sketch
   - Turns the LED on

   *Explanation:* Verify only compiles. Upload compiles **and** sends the program to the board.

5. **What does "compiling" mean?**
   - ✓ Turning your code into instructions the chip can run
   - Saving the sketch to your desktop
   - Charging the Arduino
   - Checking your spelling in comments

   *Explanation:* The compiler translates C++ into machine instructions for the microcontroller.

6. **On an Arduino Uno, which pin is the built-in L LED connected to?**
   - ✓ 13
   - 0
   - 7
   - A0

   *Explanation:* The small LED marked L is wired to digital pin 13.

7. **How often does `setup()` run?**
   - ✓ Once, when the board starts
   - Forever
   - Every second
   - Only when you press Verify

   *Explanation:* `setup()` runs once at power-up or reset; then `loop()` takes over.

8. **What does this line do?**

   ```cpp
   delay(1000);
   ```

   - ✓ Waits for 1 second
   - Waits for 1000 seconds
   - Blinks the LED 1000 times
   - Turns pin 1000 on

   *Explanation:* `delay` counts in milliseconds, and 1000 ms is 1 second.

9. **How will the LED blink with this `loop()`?**

   ```cpp
   void loop() {
     digitalWrite(13, HIGH);
     delay(200);
     digitalWrite(13, LOW);
     delay(800);
   }
   ```

   - ✓ A short flash, then a longer gap, once every second
   - On for 800 ms and off for 200 ms
   - It stays on all the time
   - It blinks only once and stops

   *Explanation:* On for 200 ms, off for 800 ms: 1000 ms in total, so one quick flash a second. `loop()` repeats it forever.

10. **You upload Blink, unplug the Arduino, then plug it back in. What happens?**
    - ✓ Blink starts running again by itself
    - Nothing until you upload again
    - The sketch is deleted
    - The board asks you to press Verify

    *Explanation:* The sketch is stored in the board's memory and runs every time the board gets power.

11. **Upload fails with an error about the port. What should you check first?**
    - ✓ That the right port is chosen in Tools > Port, and the USB cable carries data
    - That your sketch has comments
    - That the LED is on
    - That the file name ends in `.txt`

    *Explanation:* The IDE needs to know which USB port the board is on, and some cables only carry power.

12. **Which part of the sketch keeps repeating forever?**
    - ✓ `loop()`
    - `setup()`
    - `pinMode()`
    - The comments

    *Explanation:* After `setup()` runs once, `loop()` runs again and again for as long as the board has power.

---

## Exercise sheet (for the PDF)

**Exercise 1: Puzzle warm-up (no board needed)**
Solve both arrange-the-lines puzzles in the lesson. Then, without looking, write Blink from memory on paper.
*It works when:* your paper version has `setup()` with `pinMode`, and `loop()` with two `digitalWrite` and two `delay` lines.
*Hint:* on, wait, off, wait.

**Exercise 2: Speed it up (board)**
Upload Blink, then change it so the LED flashes fast: 100 ms on, 100 ms off.
*It works when:* the L LED flickers about 5 times a second.
*Hint:* there are two `1000`s to change.

**Exercise 3: The heartbeat (board, or the pin 13 LED block)**
Make a heartbeat: two quick blinks, then a rest.
*It works when:* you see blink-blink, pause, blink-blink, pause.
*Hint:* you can use more than two `digitalWrite` lines in `loop()`.

**Solutions (last page)**

```cpp
// Exercise 2
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(100);
  digitalWrite(13, LOW);
  delay(100);
}
```

```cpp
// Exercise 3: the heartbeat
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(100);
  digitalWrite(13, LOW);
  delay(100);
  digitalWrite(13, HIGH);
  delay(100);
  digitalWrite(13, LOW);
  delay(700);
}
```
