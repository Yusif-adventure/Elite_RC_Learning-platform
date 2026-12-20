import { useState, type ClipboardEvent } from "react";
import { Field, FormIcon, RemoveButton } from "./formParts";
import {
  addPastedQuestions,
  emptyChoice,
  emptyQuestion,
  markCorrect,
  moveItem,
  parseChoiceList,
  parseQuizText,
  pasteChoices,
  QUESTION_LIMITS,
  questionProblem,
  questionRange,
  replaceWithPasted,
  type QuizKind,
  type ChoiceDraft,
  type QuestionDraft,
  type QuizDraft,
} from "./quizDrafts";

// Changes are passed up as updates to the latest quiz, so quick edits in a row
// never undo each other.
export type QuizChange = (quiz: QuizDraft) => QuizDraft;

const letter = (index: number) => String.fromCharCode(65 + index);

function MoveButtons({
  label,
  isFirst,
  isLast,
  onMove,
}: {
  label: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (offset: -1 | 1) => void;
}) {
  return (
    <span className="quiz-move">
      <button
        type="button"
        aria-label={`Move ${label} up`}
        title="Move up"
        disabled={isFirst}
        onClick={() => onMove(-1)}
      >
        <FormIcon name="up" size={16} />
      </button>
      <button
        type="button"
        aria-label={`Move ${label} down`}
        title="Move down"
        disabled={isLast}
        onClick={() => onMove(1)}
      >
        <FormIcon name="down" size={16} />
      </button>
    </span>
  );
}

function ChoiceRow({
  choice,
  index,
  count,
  question,
  questionNumber,
  showProblems,
  onChange,
}: {
  choice: ChoiceDraft;
  index: number;
  count: number;
  question: QuestionDraft;
  questionNumber: number;
  showProblems: boolean;
  onChange: (update: (question: QuestionDraft) => QuestionDraft) => void;
}) {
  const name = `answer ${letter(index)} of question ${questionNumber}`;
  const noCorrectAnswer = !question.choices.some((item) => item.isCorrect);
  const updateChoice = (update: Partial<ChoiceDraft>) =>
    onChange((current) => ({
      ...current,
      choices: current.choices.map((item) =>
        item.key === choice.key ? { ...item, ...update } : item,
      ),
    }));

  return (
    <div className={`quiz-choice${choice.isCorrect ? " correct" : ""}`}>
      <input
        type="radio"
        name={`correct-answer-${question.key}`}
        aria-label={`Mark answer ${letter(index)} as correct`}
        className={showProblems && noCorrectAnswer ? "invalid" : undefined}
        checked={choice.isCorrect}
        onChange={() => onChange((current) => markCorrect(current, choice.key))}
      />
      <span className="quiz-choice-letter" aria-hidden="true">
        {letter(index)}
      </span>
      <input
        aria-label={`Answer ${letter(index)}`}
        className={showProblems && !choice.text.trim() ? "invalid" : undefined}
        value={choice.text}
        onChange={(event) => updateChoice({ text: event.target.value })}
        onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
          const pasted = parseChoiceList(event.clipboardData.getData("text"));
          if (!pasted) return;
          event.preventDefault();
          onChange((current) => pasteChoices(current, choice.key, pasted));
        }}
        placeholder={`Answer ${letter(index)}`}
      />
      <MoveButtons
        label={name}
        isFirst={index === 0}
        isLast={index === count - 1}
        onMove={(offset) =>
          onChange((current) => {
            const at = current.choices.findIndex((item) => item.key === choice.key);
            return { ...current, choices: moveItem(current.choices, at, offset) };
          })
        }
      />
      <RemoveButton
        label={`Remove ${name}`}
        onClick={() =>
          onChange((current) => ({
            ...current,
            choices: current.choices.filter((item) => item.key !== choice.key),
          }))
        }
      >
        <FormIcon name="close" size={16} />
      </RemoveButton>
    </div>
  );
}

function QuestionCard({
  question,
  number,
  count,
  showProblems,
  onChange,
  onMove,
  onRemove,
  onPasteQuestions,
}: {
  question: QuestionDraft;
  number: number;
  count: number;
  showProblems: boolean;
  onChange: (update: (question: QuestionDraft) => QuestionDraft) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
  onPasteQuestions: (pasted: QuestionDraft[]) => void;
}) {
  const problem = showProblems ? questionProblem(question) : "";

  return (
    <section
      className={`quiz-question${problem ? " has-problem" : ""}`}
      aria-label={`Question ${number}`}
    >
      <div className="form-group-head">
        <b>Question {number}</b>
        <span className="quiz-question-actions">
          <MoveButtons
            label={`question ${number}`}
            isFirst={number === 1}
            isLast={number === count}
            onMove={onMove}
          />
          <RemoveButton onClick={onRemove}>Remove question</RemoveButton>
        </span>
      </div>
      <Field
        label="Question"
        required
        hint="For code, put it between lines of three backticks (```), or wrap a short piece in single backticks: `digitalWrite`."
      >
        <textarea
          className={showProblems && !question.questionText.trim() ? "invalid" : undefined}
          rows={question.questionText.includes("\n") ? 6 : 2}
          value={question.questionText}
          onChange={(event) => {
            const value = event.target.value;
            onChange((current) => ({ ...current, questionText: value }));
          }}
          onPaste={(event: ClipboardEvent<HTMLTextAreaElement>) => {
            const pasted = parseQuizText(event.clipboardData.getData("text"));
            if (!pasted) return;
            event.preventDefault();
            onPasteQuestions(pasted);
          }}
          placeholder="e.g. Which control surface makes the aircraft roll?"
        />
      </Field>
      <div className="quiz-choices" role="group" aria-label={`Answer choices for question ${number}`}>
        <span className="field-name">
          Answer choices<i aria-hidden="true"> *</i>
        </span>
        <small className="quiz-hint">
          Select the circle next to the correct answer. Paste a list of lines starting with "-" into a box to
          fill several answers at once.
        </small>
        {question.choices.map((choice, index) => (
          <ChoiceRow
            key={choice.key}
            choice={choice}
            index={index}
            count={question.choices.length}
            question={question}
            questionNumber={number}
            showProblems={showProblems}
            onChange={onChange}
          />
        ))}
        <button
          type="button"
          className="form-add"
          onClick={() =>
            onChange((current) => ({ ...current, choices: [...current.choices, emptyChoice()] }))
          }
        >
          + Add answer choice
        </button>
      </div>
      <Field
        label="Explanation (optional)"
        hint="Learners see this after they submit, next to the correct answer."
      >
        <textarea
          rows={2}
          value={question.explanation}
          onChange={(event) => {
            const value = event.target.value;
            onChange((current) => ({ ...current, explanation: value }));
          }}
          placeholder="e.g. The ailerons tilt the wings, which rolls the aircraft."
        />
      </Field>
      {problem && <p className="quiz-problem">{problem}</p>}
    </section>
  );
}

export function QuizEditor({
  quiz,
  kind,
  showProblems,
  onChange,
}: {
  quiz: QuizDraft;
  kind: QuizKind;
  showProblems: boolean;
  onChange: (change: QuizChange) => void;
}) {
  const { min, max } = QUESTION_LIMITS[kind];
  const count = quiz.questions.length;
  const countOff = count < min || count > max;
  const updateQuestion = (key: number, update: (question: QuestionDraft) => QuestionDraft) =>
    onChange((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.key === key ? update(question) : question,
      ),
    }));

  return (
    <div className="quiz-editor">
      {quiz.questions.map((question, index) => (
        <QuestionCard
          key={question.key}
          question={question}
          number={index + 1}
          count={quiz.questions.length}
          showProblems={showProblems}
          onChange={(update) => updateQuestion(question.key, update)}
          onMove={(offset) =>
            onChange((current) => {
              const at = current.questions.findIndex((item) => item.key === question.key);
              return { ...current, questions: moveItem(current.questions, at, offset) };
            })
          }
          onRemove={() =>
            onChange((current) => ({
              ...current,
              questions: current.questions.filter((item) => item.key !== question.key),
            }))
          }
          onPasteQuestions={(pasted) => onChange((current) => replaceWithPasted(current, question.key, pasted))}
        />
      ))}
      {showProblems && !quiz.questions.length && (
        <p className="quiz-problem">Add at least one question, or remove this quiz.</p>
      )}
      <p className={`quiz-count${showProblems && countOff ? " quiz-problem" : ""}`} aria-live="polite">
        {count} {count === 1 ? "question" : "questions"} · needs {questionRange(kind)}
      </p>
      {count < max && (
        <button
          type="button"
          className="form-add"
          onClick={() =>
            onChange((current) => ({ ...current, questions: [...current.questions, emptyQuestion()] }))
          }
        >
          + Add question
        </button>
      )}
      <PasteQuestions onAdd={(pasted) => onChange((current) => addPastedQuestions(current, pasted))} />
    </div>
  );
}

const PASTE_EXAMPLE = `Q. Which control surface rolls the aircraft?
* Ailerons
- Rudder
- Elevator
+ Ailerons move in opposite directions to bank the wings.

Q. What does an ESC do?
* Drives the motor
- Stores power`;

// Many questions at once, typed or pasted in the "Q." format.
function PasteQuestions({ onAdd }: { onAdd: (pasted: QuestionDraft[]) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const pasted = text.trim() ? parseQuizText(text) : null;

  if (!open) {
    return (
      <button type="button" className="form-add" onClick={() => setOpen(true)}>
        Paste several questions
      </button>
    );
  }

  return (
    <div className="quiz-paste">
      <div className="form-group-head">
        <b>Paste questions</b>
        <RemoveButton label="Close paste questions" onClick={() => setOpen(false)}>
          <FormIcon name="close" size={16} />
        </RemoveButton>
      </div>
      <p className="quiz-paste-help">
        Start each question with <code>Q.</code>, each answer with <code>-</code>, and the correct answer with{" "}
        <code>*</code> instead of <code>-</code>. A line starting with <code>+</code> is the explanation, and can
        be left out. A question or explanation can run over several lines, and code between lines of{" "}
        <code>```</code> is kept exactly as written. You can also paste this straight into a question box.
      </p>
      <textarea
        aria-label="Questions to paste"
        rows={9}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setNote("");
        }}
        placeholder={PASTE_EXAMPLE}
        spellCheck={false}
      />
      <div className="quiz-paste-actions">
        <small aria-live="polite">
          {note ||
            (text.trim()
              ? pasted
                ? `${pasted.length} ${pasted.length === 1 ? "question" : "questions"} found`
                : 'No questions found yet. Start each one with "Q."'
              : "")}
        </small>
        <button
          type="button"
          className="btn primary"
          disabled={!pasted}
          onClick={() => {
            if (!pasted) return;
            onAdd(pasted);
            setText("");
            setNote(`Added ${pasted.length} ${pasted.length === 1 ? "question" : "questions"}.`);
          }}
        >
          <span>Add questions</span>
        </button>
      </div>
    </div>
  );
}
