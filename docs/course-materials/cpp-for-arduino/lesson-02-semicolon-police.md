# Lesson 2: setup(), loop() and the Semicolon Police

**Section:** Hello, Arduino · **Lesson title in the builder:** `setup(), loop() and the Semicolon Police`
**Time:** about 30 minutes · **Needs:** nothing for the blocks; the Arduino IDE for the bug hunt (no board needed: Verify works without one)

**By the end, learners can:**
- explain what goes in `setup()` and what goes in `loop()`;
- use semicolons, curly braces and comments correctly;
- remember that C++ cares about capital letters;
- read an error message: which file, which line, what went wrong;
- fix a broken sketch, starting with the first error.

**What this lesson uses:** text, three **Spot the bug** blocks (new template: `docs/courses/templates/spot-the-bug.html`), two **Arrange the lines** puzzles, three **Flip card** blocks (built in: **+ Flip card** in Add a block), two PDFs (slides and an exercise sheet, in `docs/courses/lessons/pdfs/`) and a quiz. No video: the try-it steps and the bug hunt let learners see the error messages for themselves.

How to build it: open the lesson with **Open full page**, add the blocks in order, then **Preview lesson**. Save the Spot the bug template once first (paste the file into an HTML block, then **Save as template**).

---

## Block 1 · Text (the hook)

```
# Meet the Semicolon Police 🚓

Last lesson, Blink just worked. Today we break it. On purpose.

Every language has rules. In English, a missing full stop is a bit messy. In C++, one missing **semicolon** and the whole sketch refuses to upload. The compiler is the Semicolon Police: strict, fussy, and actually very helpful once you learn to read its tickets.

By the end of this lesson you will spot broken code like a detective, and fix it before the police even arrive. 🔍
```

## Block 2 · Text (the shape of every sketch)

````
## The shape of every sketch

Every Arduino sketch has the same two parts:

```cpp
void setup() {
  // runs ONCE, when the board starts
}

void loop() {
  // runs AGAIN and AGAIN, forever
}
```

- **`setup()`** is the pre-flight check: things you set up once, like `pinMode(13, OUTPUT);`.
- **`loop()`** is the flight: the things your board does over and over.

## The three rules the Semicolon Police enforce

1. **Every instruction ends with a semicolon** `;` like a full stop at the end of a sentence.
2. **Curly braces come in pairs.** Every `{` opens a block and needs a matching `}` to close it.
3. **Spelling and capital letters must be exact.** `pinMode` works. `pinmode` and `PinMode` do not.

> Where do semicolons NOT go? After `void setup()`, after a `{`, or after a `}`. Those start or end a block; they are not instructions.
````

## Block 3 · Arrange the lines

- **Title:** `Rebuild the skeleton`
- **Instructions:** `Put this sketch back together. Remember: setup first, then loop, and every { needs its }.`
- **Code in the right order:**

```
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
```

## Block 4 · Template: Spot the bug (missing semicolon)

| Field | Value |
| --- | --- |
| Code | see below |
| Bug line | `6` |
| Explanation | `Line 6 is missing its semicolon. digitalWrite(13, HIGH) is an instruction, so it needs a ; at the end, just like a full stop.` |
| Hint | `Look at the very end of each line inside loop().` |

Code:

```
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH)
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}
```

## Block 5 · Text (comments, capitals and tidy code)

````
## Notes to yourself: comments

The compiler ignores **comments**. They are notes for humans, including future you.

```cpp
// A comment on one line starts with two slashes.

/* A comment over several lines
   starts with slash-star and ends with star-slash. */

delay(1000);   // You can also put a comment after an instruction.
```

## C++ cares about capital letters

To C++, `digitalWrite`, `digitalwrite` and `DigitalWrite` are three completely different words, and only the first one exists. The same goes for `HIGH`, `LOW` and `OUTPUT`: always in capitals.

> Pro tip: Arduino commands use **camelCase**. The first word is lowercase and each new word starts with a capital: `pinMode`, `digitalWrite`, `analogRead`.

## Tidy code is easier to fix

Spaces and new lines don't matter to the compiler, but they matter a lot to you. Indent the lines inside `{ }` by two spaces so you can see what belongs where. In the Arduino IDE, **Tools → Auto Format** (or **Ctrl+T**) tidies your sketch for you.
````

## Block 6 · Template: Spot the bug (capital letters)

| Field | Value |
| --- | --- |
| Code | see below |
| Bug line | `8` |
| Explanation | `Line 8 says digitalwrite with a small w. C++ only knows digitalWrite, with a capital W, so it says digitalwrite was not declared in this scope.` |
| Hint | `Every word here is spelled right... but are the capital letters?` |

Code (the blank line counts: line 4 is blank, so the buggy line is line 8):

```
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(200);
  digitalwrite(13, LOW);
  delay(200);
}
```

## Block 7 · Text (where these commands come from)

```
## Wait, where do these commands come from?

`pinMode`, `digitalWrite`, `delay`, `HIGH`, `LOW` and `OUTPUT` are not plain C++. They are **Arduino's own commands**, built on top of C++, and the Arduino IDE quietly adds them to every sketch for you.

That is why this course always uses them, and why everything you learn here works on a real board straight away. When you later see C++ code for computers with things like `cout`, that is the same language talking to a screen instead of an LED.
```

## Block 8 · Text (reading the police report)

````
## Reading the police report: error messages

Press **Verify** (✓) and if something is wrong, the bottom of the Arduino IDE fills with red text. Don't panic: it's a report telling you exactly where to look. A typical line looks something like this:

```
Blink.ino:7:3: error: expected ';' before 'delay'
```

Read it from left to right:

1. **`Blink.ino`** is the file with the problem.
2. **`7`** is the **line number**. **`3`** is how far along the line (the column).
3. **`expected ';' before 'delay'`** is what went wrong: a semicolon was missing before the word `delay`.

> The compiler notices a missing semicolon when it reaches the NEXT word, so the line number can point at the line just after the real mistake. Always check the line it names AND the line above.

## Try it now (30 seconds)

Open Blink in the Arduino IDE, delete the semicolon at the end of any line, and press **Verify**. Read the red message: which line does it name? Put the semicolon back and Verify again: the error is gone. You just met the Semicolon Police! 🚓

## How to fix errors like a pro

1. Scroll to the **first** red error. Ignore the rest for now.
2. Go to its line number (and the line above).
3. Fix it, then press **Verify** again.
4. Repeat. One mistake often causes a pile of errors, so fixing the first can make the others vanish.

Three messages you will meet a lot:

- **expected ';' before ...** means a semicolon is missing just before that word.
- **'something' was not declared in this scope** means "I don't know that word". Check spelling and capital letters.
- **expected '}' at end of input** means a `{` was opened and never closed.
````

## Block 9 · Flip card (add 3 flip card blocks)

| Front | Back |
| --- | --- |
| `expected ';' before 'delay'` | `A semicolon is missing just before delay. Check the end of the line above it.` |
| `'pinmode' was not declared in this scope` | `C++ doesn't know the word pinmode. It's pinMode, with a capital M.` |
| `expected '}' at end of input` | `A { was opened and never closed. Count your curly braces!` |

## Block 10 · Arrange the lines (fixing steps)

- **Title:** `Fix it like a pro`
- **Instructions:** `Put the steps for fixing an error in the right order.`
- **Code in the right order:**

```
Press Verify to check the sketch
Scroll to the first red error
Read its line number
Check that line and the line above
Fix the mistake
Press Verify again
```

## Block 11 · Template: Spot the bug (capital letters on a constant)

| Field | Value |
| --- | --- |
| Code | see below |
| Bug line | `2` |
| Explanation | `OUTPUT must be in capitals. Arduino's built-in words like OUTPUT, HIGH and LOW are always written in capital letters.` |
| Hint | `The commands are spelled right this time. Look at the words inside the brackets.` |

Code:

```
void setup() {
  pinMode(13, output);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}
```

## Block 12 · Text (the bug hunt)

````
## 🔍 The big bug hunt

This sketch has **5 bugs**. Your mission: make it compile.

1. Open the Arduino IDE and start a new sketch (**File → New Sketch**).
2. Delete what is there and type or paste this:

```cpp
// Blink, but the Semicolon Police are NOT happy
void setup() {
  pinmode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH)
  delay(1000);
  digitalwrite(13, LOW);
  Delay(1000);
```

3. Press **Verify** (✓). You don't need a board plugged in!
4. Fix the **first** error, Verify again, and repeat until it works.

**It works when:** the bottom of the IDE says **Done compiling** and shows how much memory the sketch uses, with no red text.

> No Arduino IDE yet? Find all 5 bugs on paper first, then check your answers at the bottom of the lesson.

## ✍️ Bonus challenge: explain it

Once it compiles, add a comment to **every line** saying what it does in your own words, like:

```cpp
delay(1000);   // wait for one second
```

Press **Verify** again. Comments never break a sketch!
````

## Block 13 · PDF (add two PDF blocks)

Put a short text block before them: `## Take it with you` and `The slides to review, and an exercise sheet to print and fill in.`

- `Lesson 2 slides.pdf`: 11 slides covering the rules, comments, capitals and reading error messages.
- `Lesson 2 exercise sheet.pdf`: the bug hunt, "find the bug" on paper, and a comment challenge, with answers on the last page.

## Block 14 · Text (answers)

````
## Answers (no peeking until you've tried!)

The 5 bugs:

1. `pinmode` should be `pinMode` (capital M).
2. `digitalWrite(13, HIGH)` is missing its `;`.
3. `digitalwrite` should be `digitalWrite` (capital W).
4. `Delay` should be `delay` (small d).
5. The last `}` is missing, to close `loop()`.

The fixed sketch:

```cpp
// Blink, and the Semicolon Police are happy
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

If you have your board plugged in, press **Upload**: it should blink once a second, just like Lesson 1. 🎉
````

---

## Lesson quiz (12 questions)

Paste each question into the quiz editor. ✓ marks the correct answer. Code goes between lines of three backticks, exactly as shown.

1. **How many times does `setup()` run?**
   - ✓ Once, when the board starts
   - Forever
   - Twice
   - Only when you press Verify

   *Explanation:* `setup()` runs once at power-up or reset. Then `loop()` takes over.

2. **What does a semicolon `;` do in C++?**
   - ✓ Marks the end of an instruction, like a full stop
   - Starts a comment
   - Opens a block of code
   - Makes the LED turn on

   *Explanation:* Each instruction ends with a semicolon so the compiler knows where one stops and the next begins.

3. **Which line is missing a semicolon?**

   ```cpp
   void loop() {
     digitalWrite(13, HIGH);
     delay(500)
     digitalWrite(13, LOW);
   }
   ```

   - ✓ `delay(500)`
   - `void loop() {`
   - `digitalWrite(13, LOW);`
   - The last `}`

   *Explanation:* `delay(500)` is an instruction, so it needs a `;` at the end.

4. **Where should a semicolon NOT go?**
   - ✓ After `void setup()`
   - After `delay(1000)`
   - After `pinMode(13, OUTPUT)`
   - After `digitalWrite(13, LOW)`

   *Explanation:* `void setup()` starts a block with `{`. It is not an instruction, so it does not get a semicolon.

5. **Which of these will the compiler understand?**
   - ✓ `digitalWrite(13, HIGH);`
   - `digitalwrite(13, HIGH);`
   - `DigitalWrite(13, HIGH);`
   - `digitalWrite(13, high);`

   *Explanation:* C++ is case-sensitive. Only `digitalWrite` with a capital W, and `HIGH` in capitals, are real Arduino words.

6. **What does the compiler do with this line?**

   ```cpp
   // turn the LED on
   ```

   - ✓ Ignores it: it is a comment for humans
   - Turns the LED on
   - Shows an error
   - Prints the words on the screen

   *Explanation:* Anything after `//` on a line is a comment, and the compiler skips it.

7. **You see this error. Which line is the problem on?**

   ```
   Blink.ino:12:5: error: expected ';' before 'delay'
   ```

   - ✓ Line 12, or the line just above it
   - Line 5
   - The last line of the sketch
   - It doesn't say

   *Explanation:* The first number after the file name is the line. A missing semicolon is often on the line above, where the instruction ended.

8. **What does "'pinmode' was not declared in this scope" mean?**
   - ✓ The compiler doesn't know the word `pinmode`. It should be `pinMode`
   - The LED is broken
   - The board is not plugged in
   - A semicolon is missing

   *Explanation:* "Not declared in this scope" means "I don't know that word". Here it's the wrong capital letters.

9. **What does "expected '}' at end of input" mean?**
   - ✓ A `{` was opened but never closed with `}`
   - There are too many semicolons
   - The sketch is too long
   - You forgot `setup()`

   *Explanation:* The compiler reached the end of the file still waiting for a closing brace.

10. **Your sketch shows 6 red errors. What should you fix first?**
    - ✓ The first error in the list
    - The last error in the list
    - The longest error
    - All of them at the same time

    *Explanation:* One mistake can cause many errors after it. Fixing the first often makes the rest disappear.

11. **Do you need a board plugged in to press Verify?**
    - ✓ No, Verify only checks and compiles your code
    - Yes, always
    - Only for long sketches
    - Only on Windows

    *Explanation:* Verify compiles on your computer. You only need the board for Upload.

12. **How many bugs are in this code?**

    ```cpp
    void setup() {
      pinMode(13, OUTPUT)
    }

    void loop() {
      digitalWrite(13, high);
      delay(1000);
    }
    ```

    - ✓ 2
    - 0
    - 1
    - 3

    *Explanation:* `pinMode(13, OUTPUT)` is missing its `;`, and `high` should be `HIGH` in capitals.
