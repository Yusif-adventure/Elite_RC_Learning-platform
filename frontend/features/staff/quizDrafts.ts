// Lesson quizzes and the final exam as the course builder edits them, and the
// checks they must pass before a course is saved. The backend applies the same
// rules, so these only give instructors clearer messages sooner.

export const DEFAULT_PASS_MARK = 80;

// The agreed assessment design. The backend refuses anything outside it.
export type QuizKind = "lesson" | "final";
export const QUESTION_LIMITS: Record<QuizKind, { min: number; max: number }> = {
  lesson: { min: 10, max: 25 },
  final: { min: 50, max: 50 },
};

export function questionRange(kind: QuizKind) {
  const { min, max } = QUESTION_LIMITS[kind];
  return min === max ? `${min}` : `${min} to ${max}`;
}

// As the backend sends and receives them. Staff reads include the answer key.
export type SavedChoice = { id?: string; text: string; isCorrect: boolean };
export type SavedQuestion = {
  id?: string;
  questionText: string;
  explanation?: string | null;
  choices: SavedChoice[];
};
export type SavedQuiz = { id?: string; title?: string; questions: SavedQuestion[] };
export type SavedFinalExam = SavedQuiz & { passMark: number };

// Each question and choice has a key so the page can keep track of it while
// it moves; ids only exist once the server has saved it.
export type ChoiceDraft = { key: number; id?: string; text: string; isCorrect: boolean };
export type QuestionDraft = {
  key: number;
  id?: string;
  questionText: string;
  explanation: string;
  choices: ChoiceDraft[];
};
export type QuizDraft = { id?: string; title?: string; questions: QuestionDraft[] };
// The pass mark is kept as typed, so a half-typed number is not lost.
export type FinalExamDraft = QuizDraft & { passMark: string };

let lastKey = 0;
const nextKey = () => {
  lastKey += 1;
  return lastKey;
};

export function emptyChoice(): ChoiceDraft {
  return { key: nextKey(), text: "", isCorrect: false };
}

export function emptyQuestion(): QuestionDraft {
  return { key: nextKey(), questionText: "", explanation: "", choices: [emptyChoice(), emptyChoice()] };
}

export function emptyQuiz(): QuizDraft {
  return { questions: [emptyQuestion()] };
}

export function emptyFinalExam(): FinalExamDraft {
  return { ...emptyQuiz(), passMark: String(DEFAULT_PASS_MARK) };
}

export function quizDraftFrom(saved: SavedQuiz): QuizDraft {
  return {
    id: saved.id,
    title: saved.title,
    questions: saved.questions.map((question) => ({
      key: nextKey(),
      id: question.id,
      questionText: question.questionText,
      explanation: question.explanation ?? "",
      choices: question.choices.map((choice) => ({
        key: nextKey(),
        id: choice.id,
        text: choice.text,
        isCorrect: choice.isCorrect,
      })),
    })),
  };
}

export function finalExamDraftFrom(saved: SavedFinalExam): FinalExamDraft {
  return { ...quizDraftFrom(saved), passMark: String(saved.passMark) };
}

export function quizFromDraft(draft: QuizDraft): SavedQuiz {
  return {
    id: draft.id,
    title: draft.title,
    questions: draft.questions.map((question) => ({
      id: question.id,
      questionText: question.questionText.trim(),
      explanation: question.explanation.trim(),
      choices: question.choices.map((choice) => ({
        id: choice.id,
        text: choice.text.trim(),
        isCorrect: choice.isCorrect,
      })),
    })),
  };
}

export function finalExamFromDraft(draft: FinalExamDraft): SavedFinalExam {
  return { ...quizFromDraft(draft), passMark: Number(draft.passMark.trim()) };
}

// What is wrong with one question, in words for the instructor, or "".
export function questionProblem(question: QuestionDraft) {
  if (!question.questionText.trim()) return "Write the question.";
  if (question.choices.length < 2) return "Add at least two answer choices.";
  if (question.choices.some((choice) => !choice.text.trim())) {
    return "Fill in every answer choice, or remove the empty ones.";
  }
  if (!question.choices.some((choice) => choice.isCorrect)) return "Choose the correct answer.";
  return "";
}

// The first problem in a quiz, naming it, e.g. 'Lesson "Welcome" quiz'.
export function quizProblem(draft: QuizDraft, name: string, kind: QuizKind = "lesson") {
  if (!draft.questions.length) return `${name} needs at least one question. Add a question or remove it.`;
  for (const [index, question] of draft.questions.entries()) {
    const problem = questionProblem(question);
    if (problem) return `${name}, question ${index + 1}: ${problem}`;
  }
  const { min, max } = QUESTION_LIMITS[kind];
  const count = draft.questions.length;
  if (count < min || count > max) {
    return `${name} needs ${questionRange(kind)} questions. It has ${count}.`;
  }
  return "";
}

// A pass mark of 0 would let everyone pass.
export function passMarkProblem(passMark: string) {
  const value = passMark.trim();
  return /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100
    ? ""
    : "Set the final exam pass mark to a whole number from 1 to 100.";
}

// Each question has exactly one correct answer.
export function markCorrect(question: QuestionDraft, choiceKey: number): QuestionDraft {
  return {
    ...question,
    choices: question.choices.map((choice) => ({ ...choice, isCorrect: choice.key === choiceKey })),
  };
}

export function moveItem<T>(items: T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset;
  if (target < 0 || target >= items.length) return items;
  const moved = [...items];
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
}

type WithAssessments = {
  finalExam?: unknown;
  lessonContent?: ({ quiz?: unknown } & Record<string, unknown>)[];
};

// Staff reads carry answer keys; learner pages get the course without them.
export function withoutAssessments<T extends WithAssessments>(course: T): Omit<T, "finalExam"> {
  const { finalExam: _finalExam, ...rest } = course;
  if (!course.lessonContent) return rest;
  return {
    ...rest,
    lessonContent: course.lessonContent.map(({ quiz: _quiz, ...lesson }) => lesson),
  };
}

// After a save, gives a draft the ids the server assigned, matching
// questions and choices by position, so the next save updates them instead
// of creating them again. Text typed during the save is kept.
export function withSavedIds<Draft extends QuizDraft>(draft: Draft, saved?: SavedQuiz | null): Draft {
  if (!saved) return draft;
  return {
    ...draft,
    id: draft.id ?? saved.id,
    questions: draft.questions.map((question, questionIndex) => {
      const savedQuestion = saved.questions[questionIndex];
      if (!savedQuestion) return question;
      return {
        ...question,
        id: question.id ?? savedQuestion.id,
        choices: question.choices.map((choice, choiceIndex) => ({
          ...choice,
          id: choice.id ?? savedQuestion.choices[choiceIndex]?.id,
        })),
      };
    }),
  };
}

// ---- Pasting questions and answers ----------------------------------------
//
// Instructors can paste a list of answers into one answer box, or whole
// questions written like this:
//
//   Q. Which control rolls the aircraft?
//   * Ailerons          <- "*" marks the correct answer (optional)
//   - Rudder
//   - Elevator
//   + Ailerons move in opposite directions to bank the wings.   (optional)
//
// "-" lines are answers, "*" lines are the correct answer and "+" lines are
// the explanation. Each "Q." starts a new question.

const BULLET = /^\s*([-*•])\s+(.*\S)\s*$/;

export type PastedChoice = { text: string; isCorrect: boolean };

// The answers in a pasted list of at least two "-" (or "*") lines, or null
// when the text is not such a list, so it pastes as plain text.
export function parseChoiceList(text: string): PastedChoice[] | null {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return null;
  const choices: PastedChoice[] = [];
  for (const line of lines) {
    const match = BULLET.exec(line);
    if (!match) return null;
    choices.push({ text: match[2], isCorrect: match[1] === "*" });
  }
  return choices;
}

// Puts pasted answers into a question from the answer box at `fromKey`
// onwards, adding answer boxes as needed. Answers before it stay.
export function pasteChoices(question: QuestionDraft, fromKey: number, pasted: PastedChoice[]): QuestionDraft {
  const at = Math.max(0, question.choices.findIndex((choice) => choice.key === fromKey));
  const kept = question.choices.slice(0, at);
  const reused = question.choices.slice(at);
  const filled: ChoiceDraft[] = pasted.map((item, index) => ({
    ...(reused[index] ?? emptyChoice()),
    text: item.text,
    isCorrect: item.isCorrect,
  }));
  // A "*" in the paste picks the correct answer. Otherwise a correct answer
  // chosen before the pasted ones stays; one that was pasted over does not.
  const markedInPaste = filled.find((choice) => choice.isCorrect);
  const keptCorrect = kept.find((choice) => choice.isCorrect);
  const correct = markedInPaste ?? keptCorrect;
  return {
    ...question,
    choices: [...kept, ...filled].map((choice) => ({ ...choice, isCorrect: choice === correct })),
  };
}

// Whole questions in the "Q." format, or null when the text has none.
//
// A question or explanation can run over several lines. Those lines are kept
// as written, line breaks, blank lines and indentation included, so code
// reads the same once pasted. Inside a ``` code block every line is part of
// the text, even one that starts with "-", "*", "+" or "Q.".
export function parseQuizText(text: string): QuestionDraft[] | null {
  const questions: QuestionDraft[] = [];
  let current: QuestionDraft | null = null;
  let questionLines: string[] = [];
  let explanationLines: string[] = [];
  // Where text that is not an answer goes: the question until the first
  // answer, the explanation once a "+" line starts it.
  let writing: "question" | "answers" | "explanation" = "question";
  let inCode = false;

  const joined = (lines: string[]) => lines.join("\n").replace(/^\s*\n|\n\s*$/g, "").trimEnd();
  const togglesCode = (line: string) => (line.match(/```/g)?.length ?? 0) % 2 === 1;
  const addText = (line: string) => {
    if (writing === "explanation") explanationLines.push(line);
    else if (writing === "question") questionLines.push(line);
    // Stray text between answers has nowhere to go, so it is left out.
    if (writing !== "answers" && togglesCode(line)) inCode = !inCode;
  };

  const finish = () => {
    if (!current) return;
    current.questionText = joined(questionLines);
    current.explanation = joined(explanationLines);
    // Only the first "*" counts, as a question has one correct answer.
    let seenCorrect = false;
    current.choices = current.choices.map((choice) => {
      const isCorrect = choice.isCorrect && !seenCorrect;
      if (isCorrect) seenCorrect = true;
      return { ...choice, isCorrect };
    });
    while (current.choices.length < 2) current.choices.push(emptyChoice());
    questions.push(current);
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (inCode) {
      addText(line);
      continue;
    }
    const start = /^\s*Q\s*[.:)]\s*(.*)$/i.exec(line);
    if (start) {
      finish();
      current = { key: nextKey(), questionText: "", explanation: "", choices: [] };
      questionLines = [];
      explanationLines = [];
      writing = "question";
      addText(start[1]);
      continue;
    }
    if (!current) continue;
    const bullet = BULLET.exec(line);
    if (bullet) {
      current.choices.push({ ...emptyChoice(), text: bullet[2], isCorrect: bullet[1] === "*" });
      if (writing === "question") writing = "answers";
    } else if (/^\s*\+/.test(line)) {
      writing = "explanation";
      addText(line.replace(/^\s*\+\s?/, ""));
    } else {
      addText(line);
    }
  }
  finish();
  return questions.length ? questions : null;
}

function questionIsBlank(question: QuestionDraft) {
  return (
    !question.id &&
    !question.questionText.trim() &&
    !question.explanation.trim() &&
    question.choices.every((choice) => !choice.text.trim())
  );
}

// Adds pasted questions to the end of a quiz. Blank questions, like the one a
// new quiz starts with, make way for them.
export function addPastedQuestions(quiz: QuizDraft, pasted: QuestionDraft[]): QuizDraft {
  return { ...quiz, questions: [...quiz.questions.filter((question) => !questionIsBlank(question)), ...pasted] };
}

// Questions pasted into one question's box: the first takes that question's
// place (keeping its id, so saved results still match) and the rest follow it.
export function replaceWithPasted(quiz: QuizDraft, key: number, pasted: QuestionDraft[]): QuizDraft {
  const at = quiz.questions.findIndex((question) => question.key === key);
  if (at < 0 || !pasted.length) return quiz;
  const [first, ...rest] = pasted;
  const replaced = { ...first, key: quiz.questions[at].key, id: quiz.questions[at].id };
  return {
    ...quiz,
    questions: [...quiz.questions.slice(0, at), replaced, ...rest, ...quiz.questions.slice(at + 1)],
  };
}

// A copy of a quiz with new keys for every question and answer, for a quiz
// brought back from storage, so its keys never clash with ones handed out
// since the page loaded. Saved ids are kept.
export function withFreshKeys<Quiz extends QuizDraft>(quiz: Quiz): Quiz {
  return {
    ...quiz,
    questions: quiz.questions.map((question) => ({
      ...question,
      key: nextKey(),
      choices: question.choices.map((choice) => ({ ...choice, key: nextKey() })),
    })),
  };
}
