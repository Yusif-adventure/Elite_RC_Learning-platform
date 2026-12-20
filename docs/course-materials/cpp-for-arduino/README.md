# C++ for Arduino: From Blink to Build

Lesson materials for the beginner Robotics course. There are no videos for now.

| Folder | What is in it |
| --- | --- |
| `lesson-*.md` | Each lesson, block by block, ready to paste into the course builder |
| `pdfs/` | The finished slides (PDF and PowerPoint) and exercise sheets to upload as PDF blocks |
| `templates/` | HTML templates for the template blocks (pin 13 LED, Serial Monitor, Spot the bug, flip card) |
| `source/` | The HTML the PDFs are printed from, the shared slide styles, and the PowerPoint builder |

## Rebuilding the PDFs

Print a source file with headless Chrome, for example:

```
chrome --headless=new --no-pdf-header-footer --print-to-pdf="pdfs/Lesson 2 slides.pdf" source/lesson-02-slides.html
```

## Rebuilding the PowerPoints

`source/slides-pptx.js` needs [pptxgenjs](https://www.npmjs.com/package/pptxgenjs) and a theme script that takes `(file, theme)`:

```
node source/slides-pptx.js 2 "pdfs/Lesson 2 slides.pptx" path/to/apply_theme.js
```
