import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addPastedQuestions,
  emptyFinalExam,
  emptyQuestion,
  emptyQuiz,
  finalExamDraftFrom,
  finalExamFromDraft,
  markCorrect,
  moveItem,
  parseChoiceList,
  parseQuizText,
  pasteChoices,
  passMarkProblem,
  questionProblem,
  replaceWithPasted,
  withFreshKeys,
  quizDraftFrom,
  quizFromDraft,
  quizProblem,
  withoutAssessments,
  type QuestionDraft,
  type SavedQuiz,
} from "../features/staff/quizDrafts.ts";

const saved: SavedQuiz = {
  id: "quiz1",
  title: "Knowledge check",
  questions: [
    {
      id: "q1",
      questionText: "Which control keeps the aircraft level?",
      explanation: "The ailerons control roll.",
      choices: [
        { id: "c1", text: "Ailerons", isCorrect: true },
        { id: "c2", text: "Landing gear", isCorrect: false },
      ],
    },
    {
      id: "q2",
      questionText: "What powers a brushless motor?",
      explanation: null,
      choices: [
        { id: "c3", text: "A servo", isCorrect: false },
        { id: "c4", text: "An ESC", isCorrect: true },
      ],
    },
  ],
};

function question(overrides: Partial<QuestionDraft> = {}): QuestionDraft {
  return {
    ...emptyQuestion(),
    questionText: "Which control keeps the aircraft level?",
    choices: [
      { key: 1, text: "Ailerons", isCorrect: true },
      { key: 2, text: "Landing gear", isCorrect: false },
    ],
    ...overrides,
  };
}

test("a saved quiz goes back to the server unchanged, ids included, after a round trip through the builder", () => {
  const draft = quizDraftFrom(saved);

  assert.deepEqual(quizFromDraft(draft), {
    ...saved,
    questions: saved.questions.map((item) => ({ ...item, explanation: item.explanation ?? "" })),
  });
});

test("every question and choice in a draft gets its own key for the page to track", () => {
  const draft = quizDraftFrom(saved);
  const keys = draft.questions.flatMap((item) => [item.key, ...item.choices.map((choice) => choice.key)]);

  assert.equal(new Set(keys).size, keys.length);
});

test("the server gets trimmed text from the builder", () => {
  const draft = quizDraftFrom(saved);
  draft.questions[0].questionText = "  Which control rolls the aircraft?  ";
  draft.questions[0].explanation = "  ";
  draft.questions[0].choices[1].text = " Rudder ";

  const sent = quizFromDraft(draft);

  assert.equal(sent.questions[0].questionText, "Which control rolls the aircraft?");
  assert.equal(sent.questions[0].explanation, "");
  assert.equal(sent.questions[0].choices[1].text, "Rudder");
});

test("a new quiz starts with one question that has two empty answer choices", () => {
  const quiz = emptyQuiz();

  assert.equal(quiz.questions.length, 1);
  assert.equal(quiz.questions[0].choices.length, 2);
  assert.equal(quiz.questions[0].choices.some((choice) => choice.isCorrect), false);
});

test("a new final exam starts at the default 80% pass mark", () => {
  assert.equal(emptyFinalExam().passMark, "80");
});

test("the final exam pass mark goes to the server as a number and comes back as text", () => {
  const draft = finalExamDraftFrom({ ...saved, passMark: 80 });

  assert.equal(draft.passMark, "80");
  assert.equal(finalExamFromDraft({ ...draft, passMark: " 65 " }).passMark, 65);
});

test("a complete question has no problem", () => {
  assert.equal(questionProblem(question()), "");
});

test("a question without text asks for the question", () => {
  assert.match(questionProblem(question({ questionText: "  " })), /write the question/i);
});

test("a question needs at least two answer choices", () => {
  const [onlyChoice] = question().choices;

  assert.match(questionProblem(question({ choices: [onlyChoice] })), /two answer choices/i);
});

test("an empty answer choice must be filled in or removed", () => {
  const choices = [...question().choices, { key: 3, text: " ", isCorrect: false }];

  assert.match(questionProblem(question({ choices })), /every answer choice/i);
});

test("a question without a correct answer asks for one", () => {
  const choices = question().choices.map((choice) => ({ ...choice, isCorrect: false }));

  assert.match(questionProblem(question({ choices })), /correct answer/i);
});

test("a quiz problem names the quiz and the question number", () => {
  const draft = quizDraftFrom(saved);
  draft.questions[1].choices = draft.questions[1].choices.map((choice) => ({ ...choice, isCorrect: false }));

  const problem = quizProblem(draft, 'Lesson "Welcome" quiz');

  assert.match(problem, /^Lesson "Welcome" quiz, question 2: /);
  assert.match(problem, /correct answer/i);
});

test("a quiz with no questions asks for a question or removing the quiz", () => {
  assert.match(quizProblem({ questions: [] }, "The final exam"), /^The final exam needs at least one question/);
});

// `saved` has two good questions; repeat them to reach a given count.
function quizWith(count: number) {
  const draft = quizDraftFrom(saved);
  return {
    ...draft,
    questions: Array.from({ length: count }, (_, index) => ({ ...draft.questions[index % 2], key: index + 1 })),
  };
}

test("a complete lesson quiz of 10 to 25 questions has no problem", () => {
  assert.equal(quizProblem(quizWith(10), 'Lesson "Welcome" quiz'), "");
  assert.equal(quizProblem(quizWith(25), 'Lesson "Welcome" quiz'), "");
});

test("a lesson quiz outside 10 to 25 questions says how many it has", () => {
  assert.equal(quizProblem(quizWith(9), 'Lesson "Welcome" quiz'), 'Lesson "Welcome" quiz needs 10 to 25 questions. It has 9.');
  assert.match(quizProblem(quizWith(26), 'Lesson "Welcome" quiz'), /It has 26\.$/);
});

test("a final exam needs exactly 50 questions", () => {
  assert.equal(quizProblem(quizWith(50), "The final exam", "final"), "");
  assert.equal(quizProblem(quizWith(49), "The final exam", "final"), "The final exam needs 50 questions. It has 49.");
  assert.match(quizProblem(quizWith(51), "The final exam", "final"), /It has 51\.$/);
});

test("a pass mark must be a whole number from 1 to 100", () => {
  for (const good of ["1", "70", " 100 "]) assert.equal(passMarkProblem(good), "", good);
  for (const bad of ["", "0", "101", "72.5", "-5", "seventy"]) {
    assert.match(passMarkProblem(bad), /pass mark/i, bad);
  }
});

test("choosing the correct answer clears any other correct answer", () => {
  const updated = markCorrect(question(), 2);

  assert.deepEqual(
    updated.choices.map((choice) => choice.isCorrect),
    [false, true],
  );
});

test("moving an item swaps it with its neighbour and stays put at either end", () => {
  assert.deepEqual(moveItem(["a", "b", "c"], 1, -1), ["b", "a", "c"]);
  assert.deepEqual(moveItem(["a", "b", "c"], 1, 1), ["a", "c", "b"]);
  assert.deepEqual(moveItem(["a", "b", "c"], 0, -1), ["a", "b", "c"]);
  assert.deepEqual(moveItem(["a", "b", "c"], 2, 1), ["a", "b", "c"]);
});

test("the learner course list keeps lessons but drops quizzes and the final exam", () => {
  const course = {
    title: "Flight Basics",
    finalExam: { ...saved, passMark: 70 },
    lessonContent: [{ title: "Welcome", section: "Setup", slides: [], quiz: saved }],
  };

  const publicCourse = withoutAssessments(course);

  assert.equal("finalExam" in publicCourse, false);
  assert.deepEqual(publicCourse.lessonContent, [{ title: "Welcome", section: "Setup", slides: [] }]);
  assert.equal(JSON.stringify(publicCourse).includes("isCorrect"), false);
});

test("a saved quiz's ids are copied onto the draft by position, keeping what was typed", async () => {
  const { withSavedIds } = await import("../features/staff/quizDrafts");
  const draft = {
    questions: [
      { key: 1, questionText: "Edited while saving", explanation: "", choices: [{ key: 2, text: "A", isCorrect: true }, { key: 3, text: "B", isCorrect: false }] },
      { key: 4, questionText: "Added while saving", explanation: "", choices: [{ key: 5, text: "C", isCorrect: true }] },
    ],
  };
  const saved = {
    id: "quiz-1",
    questions: [{ id: "q1", questionText: "Old text", explanation: "", choices: [{ id: "c1", text: "A", isCorrect: true }, { id: "c2", text: "B", isCorrect: false }] }],
  };
  const merged = withSavedIds(draft, saved);
  assert.equal(merged.id, "quiz-1");
  assert.equal(merged.questions[0].id, "q1");
  assert.equal(merged.questions[0].questionText, "Edited while saving");
  assert.deepEqual(merged.questions[0].choices.map((choice) => choice.id), ["c1", "c2"]);
  assert.equal(merged.questions[1].id, undefined);
  assert.equal(withSavedIds(draft, null), draft);
});

test("a pasted list of '-' lines becomes answers, and plain text does not", () => {
  assert.deepEqual(parseChoiceList("- Ailerons\n- Rudder\n\n-   Elevator  "), [
    { text: "Ailerons", isCorrect: false },
    { text: "Rudder", isCorrect: false },
    { text: "Elevator", isCorrect: false },
  ]);
  assert.equal(parseChoiceList("- just one"), null);
  assert.equal(parseChoiceList("Ailerons\nRudder"), null);
  assert.equal(parseChoiceList("-5 volts"), null);
  assert.equal(parseChoiceList("- Ailerons\nnot a bullet"), null);
  assert.deepEqual(parseChoiceList("* Right\n- Wrong").map((c) => c.isCorrect), [true, false]);
});

test("pasting answers fills from the box pasted into and adds boxes as needed", () => {
  const question = emptyQuestion();
  question.choices[0].text = "Kept";
  question.choices[0].isCorrect = true;
  const pasted = pasteChoices(question, question.choices[1].key, [
    { text: "B", isCorrect: false },
    { text: "C", isCorrect: false },
    { text: "D", isCorrect: false },
  ]);
  assert.deepEqual(pasted.choices.map((c) => c.text), ["Kept", "B", "C", "D"]);
  assert.deepEqual(pasted.choices.map((c) => c.isCorrect), [true, false, false, false]);
  assert.equal(pasted.choices[1].key, question.choices[1].key);
  assert.equal(new Set(pasted.choices.map((c) => c.key)).size, 4);

  const marked = pasteChoices(question, question.choices[0].key, [
    { text: "X", isCorrect: false },
    { text: "Y", isCorrect: true },
  ]);
  assert.deepEqual(marked.choices.map((c) => [c.text, c.isCorrect]), [["X", false], ["Y", true]]);
});

test("whole questions parse from the Q. format, with or without explanations", () => {
  const questions = parseQuizText(`Q. this is the question
- possible answer 1
- possible answer 2
- possibel answer 3
+ Optional Explanation which will sometimes be there

Q: Second one
that carries on
* right
- wrong
- * also wrong`);
  assert.ok(questions);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].questionText, "this is the question");
  assert.deepEqual(questions[0].choices.map((c) => c.text), ["possible answer 1", "possible answer 2", "possibel answer 3"]);
  assert.equal(questions[0].explanation, "Optional Explanation which will sometimes be there");
  assert.ok(questions[0].choices.every((c) => !c.isCorrect));
  assert.equal(questions[1].questionText, "Second one\nthat carries on");
  assert.equal(questions[1].explanation, "");
  assert.deepEqual(questions[1].choices.map((c) => [c.text, c.isCorrect]), [["right", true], ["wrong", false], ["* also wrong", false]]);
  assert.equal(parseQuizText("no questions here\n- a\n- b"), null);
  // A question with too few answers still gets two boxes to fill in.
  assert.equal(parseQuizText("Q. Lonely")?.[0].choices.length, 2);
});

test("pasted questions replace blank ones and keep a replaced question's id", () => {
  const quiz = { id: "quiz-1", questions: [emptyQuestion()] };
  const pasted = parseQuizText("Q. A\n- 1\n- 2\nQ. B\n- 1\n- 2")!;
  assert.deepEqual(addPastedQuestions(quiz, pasted).questions.map((q) => q.questionText), ["A", "B"]);

  const saved = { ...emptyQuestion(), id: "saved-question", questionText: "Old" };
  const replaced = replaceWithPasted({ ...quiz, questions: [saved] }, saved.key, pasted);
  assert.deepEqual(replaced.questions.map((q) => q.questionText), ["A", "B"]);
  assert.equal(replaced.questions[0].id, "saved-question");
  assert.equal(replaced.questions[0].key, saved.key);
});

test("pasted questions keep code blocks and line breaks exactly as written", () => {
  const questions = parseQuizText(`Q. What does this sketch print?
\`\`\`cpp
void loop() {
  int speed = -1;
  - not an answer
  * not an answer either
  + nor an explanation

Q. nor a new question
}
\`\`\`
Pick one.
- Nothing
* -1
+ The value is printed once per loop:
+
\`\`\`
  Serial.println(speed);
- still the explanation
\`\`\`

Q. Next question
- a
- b`);
  assert.ok(questions);
  assert.equal(questions.length, 2);
  assert.equal(
    questions[0].questionText,
    [
      "What does this sketch print?",
      "```cpp",
      "void loop() {",
      "  int speed = -1;",
      "  - not an answer",
      "  * not an answer either",
      "  + nor an explanation",
      "",
      "Q. nor a new question",
      "}",
      "```",
      "Pick one.",
    ].join("\n"),
  );
  assert.deepEqual(questions[0].choices.map((c) => [c.text, c.isCorrect]), [["Nothing", false], ["-1", true]]);
  assert.equal(
    questions[0].explanation,
    ["The value is printed once per loop:", "", "```", "  Serial.println(speed);", "- still the explanation", "```"].join("\n"),
  );
  assert.equal(questions[1].questionText, "Next question");
  assert.deepEqual(questions[1].choices.map((c) => c.text), ["a", "b"]);
});

test("a quiz brought back from storage gets fresh keys but keeps its ids and text", () => {
  const quiz = parseQuizText("Q. A\n* yes\n- no")!.map((q) => ({ ...q, id: "saved-q" }));
  const draft = { id: "quiz-1", questions: quiz };
  const fresh = withFreshKeys(draft);
  assert.equal(fresh.id, "quiz-1");
  assert.equal(fresh.questions[0].id, "saved-q");
  assert.equal(fresh.questions[0].questionText, "A");
  assert.notEqual(fresh.questions[0].key, draft.questions[0].key);
  assert.notEqual(fresh.questions[0].choices[0].key, draft.questions[0].choices[0].key);
  assert.deepEqual(fresh.questions[0].choices.map((c) => [c.text, c.isCorrect]), [["yes", true], ["no", false]]);
});
