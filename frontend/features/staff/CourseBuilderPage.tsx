import { Arrow } from "../../Arrow";
import { useContext, useEffect, useRef, useState } from "react";
import { CATEGORY_NAMES } from "../../categories";
import { descriptionText } from "../../courseText";
import "../../courseText.css";
import { splitOutcomes } from "./outcomes";
import {
  deleteBlockTemplate,
  fetchBlockTemplates,
  saveBlockTemplate,
  uploadFile,
  type TemplateInput,
  type UploadKind,
} from "./courseApi";
import { Field, FileField, FileRow, FormIcon, ImageLinkField, RemoveButton } from "./formParts";
import { QuizEditor, type QuizChange } from "./QuizEditor";
import { LessonBlocksEditor, type TemplateLibrary } from "./BlockEditor";
import { LessonFullPage } from "./LessonFullPage";
import { LessonPreview } from "./LessonPreview";
import { blockProblem, type BlockTemplate, type LessonBlock } from "../lesson/blocks";
import {
  emptyFinalExam,
  emptyQuiz,
  finalExamDraftFrom,
  finalExamFromDraft,
  passMarkProblem,
  quizDraftFrom,
  withSavedIds,
  quizFromDraft,
  quizProblem,
  withFreshKeys,
  type FinalExamDraft,
  type QuizDraft,
} from "./quizDrafts";
import {
  browserStorage,
  clearLocalEdits,
  localEditsKey,
  readLocalEdits,
  writeLocalEdits,
  type LocalEdits,
} from "./localEdits";
import { StaffAccountContext, StaffButton, StaffShell } from "./StaffPages";
import type {
  CourseResource,
  StaffCourse,
  StaffPagesProps,
} from "./StaffPages";
import "./courseBuilder.css";

const MEGABYTE = 1024 * 1024;
const MAX_IMAGE_BYTES = 10 * MEGABYTE;
const MAX_VIDEO_BYTES = 50 * MEGABYTE;
const MAX_SLIDE_BYTES = 20 * MEGABYTE;
const IMAGE_TYPES = ".png,.jpg,.jpeg,.webp,.gif";
const IMAGE_HINT = "PNG, JPG, WEBP or GIF, up to 10 MB";
const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];
const DEFAULT_INSTRUCTOR = "ELITE RC Instructor";
const YOUTUBE_LINK =
  /^(https?:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+$/i;

type LessonDraft = {
  id: number;
  // The saved lesson this draft edits. Sent back so the lesson keeps its id,
  // and everything linked to it, when it is renamed or moved.
  savedId?: string;
  title: string;
  slides: CourseResource[];
  video?: CourseResource;
  youtubeUrl: string;
  blocks: LessonBlock[];
  quiz: QuizDraft | null;
};

type SectionDraft = {
  id: number;
  title: string;
  lessons: LessonDraft[];
};

let lastDraftId = 0;
function newDraftId() {
  lastDraftId += 1;
  return lastDraftId;
}

function emptyLesson(): LessonDraft {
  return {
    id: newDraftId(),
    title: "",
    slides: [],
    video: undefined,
    youtubeUrl: "",
    blocks: [],
    quiz: null,
  };
}

function emptySection(): SectionDraft {
  return { id: newDraftId(), title: "", lessons: [emptyLesson()] };
}

function draftsFromCourse(course: StaffCourse): SectionDraft[] {
  if (!course.sections.length) return [emptySection()];
  const savedLessons = course.lessonContent ?? [];
  return course.sections.map((section) => ({
    id: newDraftId(),
    title: section,
    lessons: savedLessons
      .filter((lesson) => lesson.section === section)
      .map((lesson) => ({
        id: newDraftId(),
        savedId: lesson.id,
        title: lesson.title,
        slides: lesson.slides,
        video: lesson.video,
        youtubeUrl: lesson.youtubeUrl ?? "",
        blocks: lesson.blocks ?? [],
        quiz: lesson.quiz ? quizDraftFrom(lesson.quiz) : null,
      })),
  }));
}

// Sections and lessons brought back from storage get new draft ids (and
// their quizzes new keys), so they never clash with ones made since.
function withFreshDraftIds(sections: SectionDraft[]): SectionDraft[] {
  return sections.map((section) => ({
    ...section,
    id: newDraftId(),
    lessons: section.lessons.map((lesson) => ({
      ...lesson,
      id: newDraftId(),
      quiz: lesson.quiz && withFreshKeys(lesson.quiz),
    })),
  }));
}

function normalizeLink(value: string) {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^https?\/\//i.test(trimmed))
    return trimmed.replace(/^https?/i, "https:");
  return `https://${trimmed}`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function lessonHasContent(lesson: LessonDraft) {
  return Boolean(
    lesson.title.trim() ||
    lesson.slides.length ||
    lesson.video ||
    lesson.youtubeUrl.trim() ||
    lesson.blocks.length ||
    lesson.quiz,
  );
}

// Removing a quiz that has anything in it asks first, since saving the course
// then deletes it along with learners' results.
function quizHasContent(quiz: QuizDraft) {
  return Boolean(
    quiz.id ||
    quiz.questions.some(
      (question) =>
        question.questionText.trim() ||
        question.explanation.trim() ||
        question.choices.some((choice) => choice.text.trim()),
    ),
  );
}

const lessonQuizName = (lesson: LessonDraft) => `Lesson "${lesson.title.trim()}" quiz`;

function lessonHasBadLink(lesson: LessonDraft) {
  const link = lesson.youtubeUrl.trim();
  return Boolean(link) && !YOUTUBE_LINK.test(link);
}

// The first thing in one lesson that stops the course saving, or "".
function lessonProblem(lesson: LessonDraft) {
  if (!lesson.title.trim() && lessonHasContent(lesson)) {
    return "Give every lesson that has content, files, a video or a quiz a title before saving.";
  }
  if (lessonHasBadLink(lesson)) {
    return "Use a full YouTube link for each lesson video, like https://www.youtube.com/watch?v=...";
  }
  for (const block of lesson.blocks) {
    const problem = blockProblem(block);
    if (problem) return `Lesson "${lesson.title.trim()}": ${problem}`;
  }
  return (lesson.quiz && quizProblem(lesson.quiz, lessonQuizName(lesson))) || "";
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

// What a lesson holds, for its row in the lesson list.
function lessonSummary(lesson: LessonDraft) {
  const parts: string[] = [];
  if (lesson.blocks.length) parts.push(plural(lesson.blocks.length, "block"));
  const files = lesson.slides.length + (lesson.video ? 1 : 0);
  if (files) parts.push(plural(files, "file"));
  if (lesson.youtubeUrl.trim()) parts.push("YouTube video");
  if (lesson.quiz) parts.push(`Quiz, ${plural(lesson.quiz.questions.length, "question")}`);
  return parts.length ? parts.join(" · ") : "No content yet";
}

function FormStep({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <div className="form-step">
      <span className="form-step-number">{number}</span>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}

function CoursePreview({
  title,
  description,
  difficulty,
  category,
  instructor,
  image,
  usesSampleImage,
  sectionCount,
  lessonCount,
  fileCount,
}: {
  title: string;
  description: string;
  difficulty: string;
  category: string;
  instructor: string;
  image: string;
  usesSampleImage: boolean;
  sectionCount: number;
  lessonCount: number;
  fileCount: number;
}) {
  return (
    <section className="form-preview">
      <span className="eyebrow">LEARNER PREVIEW</span>
      <article className="course-card">
        <div className="course-image">
          {image ? (
            <img src={image} alt="" />
          ) : (
            <div className="form-cover-empty">Course image</div>
          )}
          <span className="badge">{difficulty}</span>
        </div>
        <div className="course-body">
          <span className="category">{category || "Category"}</span>
          <h3>{title.trim() || "Your course title"}</h3>
          <p className="course-description">
            {descriptionText(description).trim() ||
              "A short description of what learners will achieve."}
          </p>
          <div className="course-meta">
            <span>
              <FormIcon name="user" size={15} />
              {instructor.trim() || DEFAULT_INSTRUCTOR}
            </span>
            <span>
              <FormIcon name="book" size={15} />
              {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"}
            </span>
          </div>
        </div>
      </article>
      {usesSampleImage && (
        <small className="form-preview-note">
          This picture is used until you add a course image.
        </small>
      )}
      <div className="form-summary">
        <span>
          <b>{sectionCount}</b> {sectionCount === 1 ? "section" : "sections"}
        </span>
        <span>
          <b>{lessonCount}</b> {lessonCount === 1 ? "lesson" : "lessons"}
        </span>
        <span>
          <b>{fileCount}</b> {fileCount === 1 ? "file" : "files"}
        </span>
      </div>
    </section>
  );
}

export function CourseBuilderPage({
  courses,
  onNavigate,
  onSaveCourse,
  onSaveDraft,
  editingCourse,
}: StaffPagesProps) {
  const [title, setTitle] = useState(editingCourse?.title ?? "");
  const [description, setDescription] = useState(editingCourse?.desc ?? "");
  const [difficulty, setDifficulty] = useState(
    editingCourse?.level ?? "Beginner",
  );
  const [category, setCategory] = useState(editingCourse?.category ?? "");
  const [duration, setDuration] = useState(editingCourse?.duration ?? "");
  const account = useContext(StaffAccountContext);
  // A new course starts with the signed-in instructor's name and photo.
  const [instructor, setInstructor] = useState(
    editingCourse ? editingCourse.instructor : account?.name ?? "",
  );
  const [instructorImage, setInstructorImage] = useState(
    editingCourse ? editingCourse.instructorImage ?? "" : account?.photo ?? "",
  );
  const [courseImage, setCourseImage] = useState(editingCourse?.image ?? "");
  const [learningPoints, setLearningPoints] = useState<string[]>(
    editingCourse?.objectives.length ? editingCourse.objectives : [""],
  );
  const [sections, setSections] = useState<SectionDraft[]>(() =>
    editingCourse ? draftsFromCourse(editingCourse) : [emptySection()],
  );
  const [finalExam, setFinalExam] = useState<FinalExamDraft | null>(() =>
    editingCourse?.finalExam ? finalExamDraftFrom(editingCourse.finalExam) : null,
  );
  const [saving, setSaving] = useState<false | "draft" | "published">(false);
  const [uploadsInProgress, setUploadsInProgress] = useState(0);
  const [error, setError] = useState("");
  const [showProblems, setShowProblems] = useState(false);
  const [templateList, setTemplateList] = useState<BlockTemplate[]>([]);
  // The lesson open in the full-page editor, if any.
  const [fullPageLessonId, setFullPageLessonId] = useState<number | null>(null);
  const [templateError, setTemplateError] = useState("");

  // The shared block templates, loaded once for every lesson in the form.
  useEffect(() => {
    let active = true;
    fetchBlockTemplates()
      .then((list) => active && setTemplateList(list))
      .catch((loadError: unknown) => active && setTemplateError(getErrorMessage(loadError)));
    return () => {
      active = false;
    };
  }, []);

  const templates: TemplateLibrary = {
    list: templateList,
    error: templateError,
    save: async (template: TemplateInput, id?: string) => {
      const saved = await saveBlockTemplate(template, id);
      setTemplateList((current) =>
        [...current.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)),
      );
      return saved;
    },
    remove: async (template: BlockTemplate) => {
      await deleteBlockTemplate(template.id);
      setTemplateList((current) => current.filter((item) => item.id !== template.id));
    },
  };

  const allLessons = sections.flatMap((section) => section.lessons);
  const titledLessons = allLessons.filter((lesson) => lesson.title.trim());
  const fileCount =
    allLessons.reduce(
      (count, lesson) => count + lesson.slides.length + (lesson.video ? 1 : 0),
      0,
    ) +
    (courseImage ? 1 : 0) +
    (instructorImage ? 1 : 0);
  const categories = [
    ...new Set([
      ...CATEGORY_NAMES,
      ...(editingCourse?.category ? [editingCourse.category] : []),
    ]),
  ];
  const sampleImage =
    courses.find((course) => course.image && course.id !== editingCourse?.id)
      ?.image ?? "";
  const coverImage = courseImage || sampleImage;

  const findProblem = () => {
    if (!title.trim()) return "Add a course title before saving.";
    if (!category) return "Choose a category before saving.";
    if (
      sections.some(
        (section) =>
          !section.title.trim() && section.lessons.some(lessonHasContent),
      )
    ) {
      return "Give every section that has lessons a title before saving.";
    }
    for (const lesson of allLessons) {
      const problem = lessonProblem(lesson);
      if (problem) return problem;
    }
    if (finalExam) {
      return passMarkProblem(finalExam.passMark) || quizProblem(finalExam, "The final exam", "final");
    }
    return "";
  };
  const message = error || (showProblems ? findProblem() : "");

  const uploadFiles = async (
    files: File[],
    kind: UploadKind,
    maxBytes: number,
    label: string,
  ) => {
    if (files.some((file) => file.size > maxBytes)) {
      setError(
        `${label} is too large. Choose a file up to ${maxBytes / MEGABYTE} MB.`,
      );
      return null;
    }
    setError("");
    setUploadsInProgress((count) => count + 1);
    try {
      return await Promise.all(files.map((file) => uploadFile(file, kind)));
    } catch (uploadError) {
      setError(getErrorMessage(uploadError));
      return null;
    } finally {
      setUploadsInProgress((count) => count - 1);
    }
  };

  const updateSection = (sectionId: number, update: Partial<SectionDraft>) =>
    setSections((current) =>
      current.map((section) =>
        section.id === sectionId ? { ...section, ...update } : section,
      ),
    );
  const updateLesson = (
    lessonId: number,
    update: (lesson: LessonDraft) => Partial<LessonDraft>,
  ) =>
    setSections((current) =>
      current.map((section) => ({
        ...section,
        lessons: section.lessons.map((lesson) =>
          lesson.id === lessonId ? { ...lesson, ...update(lesson) } : lesson,
        ),
      })),
    );
  const addLesson = (sectionId: number) => {
    const lesson = emptyLesson();
    setSections((current) =>
      current.map((section) =>
        section.id === sectionId
          ? { ...section, lessons: [...section.lessons, lesson] }
          : section,
      ),
    );
    setFullPageLessonId(lesson.id);
  };
  const removeLesson = (lesson: LessonDraft) => {
    if (
      lessonHasContent(lesson) &&
      !window.confirm(
        lesson.quiz
          ? "Remove this lesson, its files and its quiz from the course? Learners' results for the quiz are deleted when you save the course."
          : "Remove this lesson and its files from the course?",
      )
    ) {
      return;
    }
    setSections((current) =>
      current.map((section) => ({
        ...section,
        lessons: section.lessons.filter((item) => item.id !== lesson.id),
      })),
    );
  };
  const confirmQuizRemoval = (quiz: QuizDraft, what: string) =>
    !quizHasContent(quiz) ||
    window.confirm(
      `Remove ${what}? Its questions, and learners' results for it, are deleted when you save the course.`,
    );
  const changeLessonQuiz = (lessonId: number, change: QuizChange) =>
    updateLesson(lessonId, (lesson) => ({
      quiz: lesson.quiz && change(lesson.quiz),
    }));
  const removeLessonQuiz = (lesson: LessonDraft) => {
    if (lesson.quiz && confirmQuizRemoval(lesson.quiz, "this lesson's quiz")) {
      updateLesson(lesson.id, () => ({ quiz: null }));
    }
  };
  const removeFinalExam = () => {
    if (finalExam && confirmQuizRemoval(finalExam, "the final exam")) setFinalExam(null);
  };
  const removeSection = (section: SectionDraft) => {
    const hasContent =
      section.title.trim() || section.lessons.some(lessonHasContent);
    if (
      hasContent &&
      !window.confirm(
        "Remove this section and all of its lessons from the course?",
      )
    ) {
      return;
    }
    setSections((current) => current.filter((item) => item.id !== section.id));
  };

  // A lesson's fields, shown in its full-page editor.
  const renderLessonFields = (lesson: LessonDraft, lessonIndex: number) => (
    <>
          <Field label={`Lesson ${lessonIndex + 1} title`} required>
            <input
              className={
                showProblems &&
                !lesson.title.trim() &&
                lessonHasContent(lesson)
                  ? "invalid"
                  : undefined
              }
              value={lesson.title}
              onChange={(event) => {
                const value = event.target.value;
                updateLesson(lesson.id, () => ({ title: value }));
              }}
              placeholder="e.g. Binding your transmitter"
            />
          </Field>
          <div className="form-row two">
            <FileField
              label="Slides"
              hint="PDF, PPT, PPTX or Keynote, up to 20 MB each"
              accept=".pdf,.ppt,.pptx,.key"
              multiple
              onFiles={async (files) => {
                const uploaded = await uploadFiles(
                  files,
                  "slide",
                  MAX_SLIDE_BYTES,
                  "Slide file",
                );
                if (uploaded) {
                  updateLesson(lesson.id, (current) => ({
                    slides: [...current.slides, ...uploaded],
                  }));
                }
              }}
            >
              {lesson.slides.map((slide, slideIndex) => (
                <FileRow
                  key={slide.url}
                  file={slide}
                  onRemove={() =>
                    updateLesson(lesson.id, (current) => ({
                      slides: current.slides.filter(
                        (_, index) => index !== slideIndex,
                      ),
                    }))
                  }
                />
              ))}
            </FileField>
            <FileField
              label="Short video preview"
              hint="MP4 plays best, up to 50 MB"
              accept=".mp4,.webm,.mov"
              replacing={Boolean(lesson.video)}
              onFiles={async (files) => {
                const uploaded = await uploadFiles(
                  files,
                  "video",
                  MAX_VIDEO_BYTES,
                  "Video preview",
                );
                if (uploaded)
                  updateLesson(lesson.id, () => ({
                    video: uploaded[0],
                  }));
              }}
            >
              {lesson.video && (
                <>
                  <video
                    className="form-video"
                    controls
                    preload="metadata"
                    src={lesson.video.url}
                  />
                  <FileRow
                    file={lesson.video}
                    onRemove={() =>
                      updateLesson(lesson.id, () => ({
                        video: undefined,
                      }))
                    }
                  />
                </>
              )}
            </FileField>
          </div>
          <Field
            label="Full video on YouTube"
            hint="Learners watch the short preview first, then open this link for the full lesson."
          >
            <input
              className={
                showProblems && lessonHasBadLink(lesson)
                  ? "invalid"
                  : undefined
              }
              type="url"
              value={lesson.youtubeUrl}
              onChange={(event) => {
                const value = event.target.value;
                updateLesson(lesson.id, () => ({
                  youtubeUrl: value,
                }));
              }}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </Field>
          <LessonBlocksEditor
            blocks={lesson.blocks}
            showProblems={showProblems}
            uploadFiles={uploadFiles}
            templates={templates}
            onChange={(change) =>
              updateLesson(lesson.id, (current) => ({ blocks: change(current.blocks) }))
            }
          />
          {lesson.quiz ? (
            <div className="lesson-quiz">
              <div className="form-group-head">
                <b>Lesson quiz</b>
                <RemoveButton onClick={() => removeLessonQuiz(lesson)}>
                  Remove quiz
                </RemoveButton>
              </div>
              <small className="quiz-hint">
                Learners take it after this lesson and can retake it as
                often as they like.
              </small>
              <QuizEditor
                quiz={lesson.quiz}
                kind="lesson"
                showProblems={showProblems}
                onChange={(change) => changeLessonQuiz(lesson.id, change)}
              />
            </div>
          ) : (
            <button
              type="button"
              className="form-add"
              onClick={() =>
                updateLesson(lesson.id, () => ({ quiz: emptyQuiz() }))
              }
            >
              + Add a quiz to this lesson
            </button>
          )}
    </>
  );


  const buildCourse = (): StaffCourse => {
    const lessonTitles = titledLessons.map((lesson) => lesson.title.trim());
    return {
      title: title.trim(),
      desc: description.trim(),
      level: difficulty,
      lessons: lessonTitles.length,
      duration: duration.trim() || "Self-paced",
      instructor: instructor.trim() || DEFAULT_INSTRUCTOR,
      instructorImage: instructorImage || undefined,
      image: coverImage,
      category,
      objectives: learningPoints.map((point) => point.trim()).filter(Boolean),
      sections: sections.map((section) => section.title.trim()).filter(Boolean),
      sampleLessons: lessonTitles.slice(0, 3),
      ...(courseId ? { id: courseId } : {}),
      lessonContent: sections.flatMap((section) =>
        section.lessons
          .filter((lesson) => lesson.title.trim())
          .map((lesson) => ({
            id: lesson.savedId,
            title: lesson.title.trim(),
            section: section.title.trim(),
            slides: lesson.slides,
            video: lesson.video,
            youtubeUrl: lesson.youtubeUrl.trim()
              ? normalizeLink(lesson.youtubeUrl)
              : undefined,
            blocks: lesson.blocks,
            // null removes a quiz the lesson had before.
            quiz: lesson.quiz ? quizFromDraft(lesson.quiz) : null,
          })),
      ),
      finalExam: finalExam ? finalExamFromDraft(finalExam) : null,
    };
  };

  const isLive = editingCourse?.status === "published";

  // Saving without leaving: the Save button in the full-page editor and
  // autosave. A new course gets its id from the first save, so later saves
  // update it instead of creating another. Live courses are not autosaved,
  // so half-finished edits never reach learners.
  type SaveState =
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "saved"; at: Date }
    | { kind: "paused"; reason: string }
    | { kind: "failed"; reason: string };
  const AUTOSAVE_MS = 30_000;
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const [courseId, setCourseId] = useState(editingCourse?.id);
  // What was last saved, without ids, to tell whether anything changed.
  const contentKey = (course: StaffCourse) =>
    JSON.stringify(course, (key, value) => (key === "id" || key === "key" ? undefined : value));
  const lastSaved = useRef<string | null>(null);
  if (lastSaved.current === null) lastSaved.current = contentKey(buildCourse());
  const dirty = contentKey(buildCourse()) !== lastSaved.current;
  const savingRef = useRef(false);

  // Unsaved edits are also kept in this browser, every moment or so, so a
  // closed tab or crash does not lose them. This matters most for live
  // courses, which are never autosaved to the server.
  type BuilderState = {
    title: string;
    description: string;
    difficulty: string;
    category: string;
    duration: string;
    instructor: string;
    instructorImage: string;
    courseImage: string;
    learningPoints: string[];
    sections: SectionDraft[];
    finalExam: FinalExamDraft | null;
  };
  const builderState = (): BuilderState => ({
    title,
    description,
    difficulty,
    category,
    duration,
    instructor,
    instructorImage,
    courseImage,
    learningPoints,
    sections,
    finalExam,
  });
  const editsKey = localEditsKey(account?.id, courseId);
  // Edits kept from an earlier visit, waiting for Restore or Discard.
  const [keptEdits, setKeptEdits] = useState<LocalEdits<BuilderState> | null>(() => {
    const storage = browserStorage();
    const key = localEditsKey(account?.id, editingCourse?.id);
    const kept = readLocalEdits<BuilderState>(storage, key);
    // Nothing to offer if they match what is saved now.
    if (kept && kept.content === lastSaved.current) {
      clearLocalEdits(storage, key);
      return null;
    }
    return kept;
  });
  const [keepFailed, setKeepFailed] = useState(false);
  const keptState = dirty && !keptEdits ? JSON.stringify(builderState()) : "";
  const editsKeyRef = useRef(editsKey);
  useEffect(() => {
    const storage = browserStorage();
    // A new course moves to its own slot once its first save gives it an id.
    if (editsKeyRef.current !== editsKey) {
      clearLocalEdits(storage, editsKeyRef.current);
      editsKeyRef.current = editsKey;
    }
    // Leave an earlier visit's edits alone until the instructor decides.
    if (keptEdits) return;
    if (!keptState) {
      clearLocalEdits(storage, editsKey);
      return;
    }
    const timer = window.setTimeout(() => {
      const kept = writeLocalEdits<BuilderState>(storage, editsKey, {
        version: 1,
        savedAt: Date.now(),
        base: lastSaved.current ?? "",
        content: contentKey(buildCourse()),
        state: JSON.parse(keptState) as BuilderState,
      });
      setKeepFailed(!kept);
    }, 800);
    return () => window.clearTimeout(timer);
    // buildCourse reads the same state that keptState is made from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keptState, keptEdits, editsKey]);

  const restoreKeptEdits = () => {
    if (!keptEdits) return;
    const kept = keptEdits.state;
    setTitle(kept.title);
    setDescription(kept.description);
    setDifficulty(kept.difficulty);
    setCategory(kept.category);
    setDuration(kept.duration);
    setInstructor(kept.instructor);
    setInstructorImage(kept.instructorImage);
    setCourseImage(kept.courseImage);
    setLearningPoints(kept.learningPoints.length ? kept.learningPoints : [""]);
    setSections(kept.sections.length ? withFreshDraftIds(kept.sections) : [emptySection()]);
    setFinalExam(kept.finalExam && withFreshKeys(kept.finalExam));
    setFullPageLessonId(null);
    setKeptEdits(null);
  };
  const discardKeptEdits = () => {
    clearLocalEdits(browserStorage(), localEditsKey(account?.id, editingCourse?.id));
    setKeptEdits(null);
  };

  const saveInPlace = async (trigger: "button" | "auto") => {
    if (!onSaveDraft || savingRef.current) return;
    const problem = findProblem();
    if (problem) {
      if (trigger === "button") setShowProblems(true);
      setSaveState({ kind: "paused", reason: problem });
      return;
    }
    if (uploadsInProgress > 0) {
      setSaveState({ kind: "paused", reason: "Waiting for uploads to finish." });
      return;
    }
    const built = buildCourse();
    const course = { ...built, status: isLive ? ("published" as const) : ("draft" as const) };
    savingRef.current = true;
    setSaveState({ kind: "saving" });
    try {
      const saved = await onSaveDraft(course);
      lastSaved.current = contentKey(built);
      setCourseId(saved.id);
      // Lessons and quizzes take the ids the server gave them.
      const savedLessons = saved.lessonContent ?? [];
      setSections((current) =>
        current.map((section) => ({
          ...section,
          lessons: section.lessons.map((lesson) => {
            const match = savedLessons.find(
              (item) => item.section === section.title.trim() && item.title === lesson.title.trim(),
            );
            if (!match) return lesson;
            return {
              ...lesson,
              savedId: match.id,
              quiz: lesson.quiz && withSavedIds(lesson.quiz, match.quiz),
            };
          }),
        })),
      );
      setFinalExam((current) => current && withSavedIds(current, saved.finalExam));
      setSaveState({ kind: "saved", at: new Date() });
    } catch (saveError) {
      setSaveState({ kind: "failed", reason: getErrorMessage(saveError) });
    } finally {
      savingRef.current = false;
    }
  };

  const autosave = useRef(() => {});
  autosave.current = () => {
    if (!isLive && dirty) void saveInPlace("auto");
  };
  useEffect(() => {
    if (!onSaveDraft) return;
    const timer = window.setInterval(() => autosave.current(), AUTOSAVE_MS);
    return () => window.clearInterval(timer);
  }, [onSaveDraft]);

  // Leaving the page with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const saveStatus =
    saveState.kind === "saving"
      ? "Saving..."
      : saveState.kind === "failed"
        ? `Not saved: ${saveState.reason}`
        : saveState.kind === "paused" && dirty
          ? `Not saved yet: ${saveState.reason}`
          : dirty
            ? isLive
              ? keepFailed
                ? "Unsaved changes. Live courses are not autosaved."
                : "Unsaved changes, kept on this device. Learners see them once you save."
              : "Unsaved changes. Autosaves every 30 seconds."
            : saveState.kind === "saved"
              ? `All changes saved at ${saveState.at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
              : "No changes yet";

  const saveControls = onSaveDraft ? (
    <div className="save-controls">
      <small className={saveState.kind === "failed" ? "save-status failed" : "save-status"} role="status">
        {saveStatus}
      </small>
      <StaffButton
        variant="outline"
        disabled={saveState.kind === "saving" || (!dirty && Boolean(courseId))}
        onClick={() => void saveInPlace("button")}
      >
        {saveState.kind === "saving" ? "Saving..." : isLive ? "Save changes" : "Save as draft"}
      </StaffButton>
    </div>
  ) : null;

  // A draft is visible to staff only; publishing puts the course in front of learners.
  const fullPage = (() => {
    if (fullPageLessonId === null) return null;
    const sectionIndex = sections.findIndex((section) =>
      section.lessons.some((lesson) => lesson.id === fullPageLessonId),
    );
    if (sectionIndex < 0) return null;
    const section = sections[sectionIndex];
    const lessonIndex = section.lessons.findIndex((lesson) => lesson.id === fullPageLessonId);
    const lesson = section.lessons[lessonIndex];
    return (
      <LessonFullPage
        label={`${section.title.trim() || `Section ${sectionIndex + 1}`} · Lesson ${lessonIndex + 1}`}
        title={lesson.title}
        onClose={() => setFullPageLessonId(null)}
        actions={saveControls}
        editor={<div className="lesson-builder-card lesson-fullpage-card">{renderLessonFields(lesson, lessonIndex)}</div>}
        preview={
          <LessonPreview
            courseTitle={title}
            section={section.title}
            lessonNumber={sections.slice(0, sectionIndex).reduce((count, item) => count + item.lessons.length, 0) + lessonIndex + 1}
            title={lesson.title}
            blocks={lesson.blocks}
            slides={lesson.slides}
            video={lesson.video}
            youtubeUrl={lesson.youtubeUrl}
            quiz={lesson.quiz}
          />
        }
      />
    );
  })();

  const saveCourse = async (status: "draft" | "published") => {
    setError("");
    const problem = findProblem();
    if (problem) {
      setShowProblems(true);
      // Lesson fields are only on the lesson's full page, so open it there.
      const lessonWithProblem = allLessons.find((lesson) => lessonProblem(lesson) === problem);
      if (lessonWithProblem) setFullPageLessonId(lessonWithProblem.id);
      setTimeout(() => {
        const invalid =
          document.querySelector<HTMLElement>(".lesson-fullpage .invalid") ??
          document.querySelector<HTMLElement>(".course-form .invalid");
        invalid?.focus();
      }, 0);
      return;
    }
    setSaving(status);
    try {
      await onSaveCourse({ ...buildCourse(), status });
      clearLocalEdits(browserStorage(), editsKey);
    } catch (saveError) {
      console.error("Unable to save course.", saveError);
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <StaffShell active="builder" onNavigate={onNavigate}>
      <div className="page-title">
        <div>
          <span className="eyebrow">COURSE BUILDER</span>
          <h1>{editingCourse ? "Edit course" : "Create a course"}</h1>
          <p>
            {!editingCourse
              ? "Save a draft to keep working privately, or publish when it is ready for learners."
              : isLive
                ? "This course is live. Saving changes updates what learners see."
                : "This course is a draft. Only staff can see it until you publish it."}
          </p>
        </div>
        <StaffButton variant="outline" onClick={() => onNavigate("admin")}>
          Back to courses
        </StaffButton>
      </div>

      {keptEdits && (
        <section className="kept-edits" aria-labelledby="kept-edits-title">
          <div>
            <h2 id="kept-edits-title">You have unsaved changes on this device</h2>
            <p>
              From{" "}
              {new Date(keptEdits.savedAt).toLocaleString([], {
                weekday: "short",
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
              })}
              .{" "}
              {keptEdits.base !== lastSaved.current
                ? "The course has been saved since then, so restoring replaces those changes in the form. "
                : ""}
              Nothing is saved until you save the course.
            </p>
          </div>
          <div className="kept-edits-actions">
            <StaffButton variant="outline" onClick={discardKeptEdits}>
              Discard them
            </StaffButton>
            <StaffButton onClick={restoreKeptEdits}>Restore changes</StaffButton>
          </div>
        </section>
      )}

      <div className="course-form">
        <div className="course-form-main">
          <section className="panel form-card">
            <FormStep
              number={1}
              title="Course details"
              description="This is how the course appears to learners."
            />
            <div className="form-fields">
              <Field label="Course title" required>
                <input
                  className={
                    showProblems && !title.trim() ? "invalid" : undefined
                  }
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Advanced Flight Tuning"
                  required
                />
              </Field>
              <Field
                label="Short description"
                hint="Press Enter for a new line, or type \n for a new line and \t for a tab."
              >
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="What practical outcome will learners achieve?"
                  rows={3}
                />
              </Field>
              <div className="form-row">
                <Field label="Category" required>
                  <select
                    className={
                      showProblems && !category ? "invalid" : undefined
                    }
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Choose a category
                    </option>
                    {categories.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Difficulty">
                  <select
                    value={difficulty}
                    onChange={(event) => setDifficulty(event.target.value)}
                  >
                    {DIFFICULTIES.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Duration" hint="Leave blank for Self-paced">
                  <input
                    value={duration}
                    onChange={(event) => setDuration(event.target.value)}
                    placeholder="e.g. 2h 45m"
                  />
                </Field>
              </div>
              <Field
                label="Course instructor"
                hint={`Leave blank to show ${DEFAULT_INSTRUCTOR}`}
              >
                <input
                  value={instructor}
                  onChange={(event) => setInstructor(event.target.value)}
                  placeholder="e.g. Daniel Mensah"
                />
              </Field>
              <div className="form-row two">
                <FileField
                  label="Course image"
                  hint={IMAGE_HINT}
                  accept={IMAGE_TYPES}
                  replacing={Boolean(courseImage)}
                  onFiles={async (files) => {
                    const uploaded = await uploadFiles(
                      files,
                      "course-image",
                      MAX_IMAGE_BYTES,
                      "Course image",
                    );
                    if (uploaded) setCourseImage(uploaded[0].url);
                  }}
                >
                  <ImageLinkField onUse={setCourseImage} />
                  {courseImage && (
                    <div className="image-preview">
                      <img src={courseImage} alt="Course image preview" />
                      <RemoveButton onClick={() => setCourseImage("")}>
                        Remove image
                      </RemoveButton>
                    </div>
                  )}
                </FileField>
                <FileField
                  label="Instructor photo"
                  hint={IMAGE_HINT}
                  accept={IMAGE_TYPES}
                  replacing={Boolean(instructorImage)}
                  onFiles={async (files) => {
                    const uploaded = await uploadFiles(
                      files,
                      "instructor-image",
                      MAX_IMAGE_BYTES,
                      "Instructor photo",
                    );
                    if (uploaded) setInstructorImage(uploaded[0].url);
                  }}
                >
                  <ImageLinkField onUse={setInstructorImage} />
                  {account?.photo && instructorImage !== account.photo && (
                    <button
                      type="button"
                      className="form-add"
                      onClick={() => setInstructorImage(account.photo ?? "")}
                    >
                      Use my profile photo
                    </button>
                  )}
                  {instructorImage && (
                    <div className="image-preview round">
                      <img
                        src={instructorImage}
                        alt="Instructor photo preview"
                      />
                      <RemoveButton onClick={() => setInstructorImage("")}>
                        Remove photo
                      </RemoveButton>
                    </div>
                  )}
                </FileField>
              </div>
            </div>
          </section>

          <section className="panel form-card">
            <FormStep
              number={2}
              title="What learners will achieve"
              description="List the practical outcomes as clear points. Pasting a list adds one outcome per line."
            />
            <div className="form-outcomes">
              {learningPoints.map((point, index) => (
                <div className="form-outcome" key={index}>
                  <span className="form-outcome-mark">
                    <FormIcon name="check" size={15} />
                  </span>
                  <input
                    aria-label={`Outcome ${index + 1}`}
                    value={point}
                    onChange={(event) =>
                      setLearningPoints((points) =>
                        points.map((item, itemIndex) =>
                          itemIndex === index ? event.target.value : item,
                        ),
                      )
                    }
                    onPaste={(event) => {
                      // A pasted list becomes one outcome per line.
                      const pasted = splitOutcomes(event.clipboardData.getData("text"));
                      if (pasted.length < 2) return;
                      event.preventDefault();
                      setLearningPoints((points) => [
                        ...points.slice(0, index),
                        ...(points[index].trim() ? [points[index]] : []),
                        ...pasted,
                        ...points.slice(index + 1),
                      ]);
                    }}
                    placeholder="e.g. Configure a safe RC aircraft power system"
                  />
                  {learningPoints.length > 1 && (
                    <RemoveButton
                      label={`Remove outcome ${index + 1}`}
                      onClick={() =>
                        setLearningPoints((points) =>
                          points.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                    >
                      <FormIcon name="close" size={16} />
                    </RemoveButton>
                  )}
                </div>
              ))}
              <button
                type="button"
                className="form-add"
                onClick={() => setLearningPoints((points) => [...points, ""])}
              >
                + Add outcome
              </button>
            </div>
          </section>

          <section className="panel form-card">
            <FormStep
              number={3}
              title="Sections and lessons"
              description="Organize the lessons and attach what learners need."
            />
            <div className="form-curriculum">
              {sections.map((section, sectionIndex) => (
                <div className="curriculum-builder-section" key={section.id}>
                  <div className="form-group-head">
                    <span className="badge">SECTION {sectionIndex + 1}</span>
                    <RemoveButton onClick={() => removeSection(section)}>
                      Remove section
                    </RemoveButton>
                  </div>
                  <Field label={`Section ${sectionIndex + 1} title`} required>
                    <input
                      className={
                        showProblems &&
                        !section.title.trim() &&
                        section.lessons.some(lessonHasContent)
                          ? "invalid"
                          : undefined
                      }
                      value={section.title}
                      onChange={(event) =>
                        updateSection(section.id, { title: event.target.value })
                      }
                      placeholder="e.g. Electronics and control systems"
                    />
                  </Field>
                  {section.lessons.length > 0 && (
                    <ol className="builder-lessons" aria-label={`Lessons in section ${sectionIndex + 1}`}>
                      {section.lessons.map((lesson, lessonIndex) => {
                        const needsAttention = showProblems && Boolean(lessonProblem(lesson));
                        return (
                          <li
                            key={lesson.id}
                            className={`builder-lesson${needsAttention ? " has-problem" : ""}`}
                          >
                            <button
                              type="button"
                              className="builder-lesson-open"
                              onClick={() => setFullPageLessonId(lesson.id)}
                            >
                              <span className="builder-lesson-number" aria-hidden="true">
                                {lessonIndex + 1}
                              </span>
                              <span className="builder-lesson-text">
                                <span className="visually-hidden">Edit lesson {lessonIndex + 1}: </span>
                                <b className={lesson.title.trim() ? undefined : "is-untitled"}>
                                  {lesson.title.trim() || "Untitled lesson"}
                                </b>
                                <small>{lessonSummary(lesson)}</small>
                                {needsAttention && <em>Needs attention. Open to fix it.</em>}
                              </span>
                              <span className="builder-lesson-go" aria-hidden="true">
                                Edit <Arrow />
                              </span>
                            </button>
                            <RemoveButton
                              label={`Remove lesson ${lessonIndex + 1}`}
                              onClick={() => removeLesson(lesson)}
                            >
                              <FormIcon name="close" size={16} />
                            </RemoveButton>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  <button
                    type="button"
                    className="form-add"
                    onClick={() => addLesson(section.id)}
                  >
                    + Add lesson
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="form-add strong"
                onClick={() =>
                  setSections((current) => [...current, emptySection()])
                }
              >
                + Add section
              </button>
            </div>
          </section>

          <section className="panel form-card">
            <FormStep
              number={4}
              title="Final exam"
              description="Learners take it at the end of the course. They get three attempts and must reach the pass mark to complete the course."
            />
            {finalExam ? (
              <div className="form-fields">
                <div className="final-exam-head">
                  <Field
                    label="Pass mark (%)"
                    required
                    hint="The lowest score that passes, from 1 to 100."
                  >
                    <input
                      className={
                        showProblems && passMarkProblem(finalExam.passMark)
                          ? "invalid"
                          : undefined
                      }
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={100}
                      step={1}
                      value={finalExam.passMark}
                      onChange={(event) => {
                        const value = event.target.value;
                        setFinalExam((current) => current && { ...current, passMark: value });
                      }}
                    />
                  </Field>
                  <RemoveButton onClick={removeFinalExam}>Remove final exam</RemoveButton>
                </div>
                <QuizEditor
                  quiz={finalExam}
                  kind="final"
                  showProblems={showProblems}
                  onChange={(change) =>
                    setFinalExam((current) => current && { ...current, ...change(current) })
                  }
                />
              </div>
            ) : (
              <div className="final-exam-empty">
                <p>This course has no final exam yet.</p>
                <button
                  type="button"
                  className="form-add strong"
                  onClick={() => setFinalExam(emptyFinalExam())}
                >
                  + Add a final exam
                </button>
              </div>
            )}
          </section>

          <div className="form-savebar">
            <div className="form-savebar-status">
              {message ? (
                <span className="form-error" role="alert">
                  {message}
                </span>
              ) : uploadsInProgress > 0 ? (
                <span role="status">
                  Uploading files. You can save when they finish.
                </span>
              ) : onSaveDraft && (dirty || saveState.kind !== "idle") ? (
                <span role="status">{saveStatus}</span>
              ) : (
                <span>
                  {title.trim() && category
                    ? "Ready to save"
                    : "Fields marked * are required"}
                </span>
              )}
            </div>
            <div className="form-savebar-actions">
              <StaffButton
                variant="outline"
                disabled={Boolean(saving) || uploadsInProgress > 0}
                onClick={() => void saveCourse("draft")}
              >
                {saving === "draft" ? "Saving..." : isLive ? "Move to drafts" : "Save as draft"}
              </StaffButton>
              <StaffButton
                disabled={Boolean(saving) || uploadsInProgress > 0}
                onClick={() => void saveCourse("published")}
              >
                {saving === "published"
                  ? isLive
                    ? "Saving..."
                    : "Publishing..."
                  : isLive
                    ? "Save changes"
                    : "Publish course"}
              </StaffButton>
            </div>
          </div>
        </div>

        <aside className="form-aside">
          <CoursePreview
            title={title}
            description={description}
            difficulty={difficulty}
            category={category}
            instructor={instructor}
            image={coverImage}
            usesSampleImage={!courseImage && Boolean(coverImage)}
            sectionCount={sections.length}
            lessonCount={titledLessons.length}
            fileCount={fileCount}
          />
          {!editingCourse && courses.length > 0 && (
            <section className="panel form-templates">
              <h3>Start from an existing course</h3>
              <p>Copies its title and description into this form.</p>
              {courses.slice(0, 3).map((course) => (
                <button
                  type="button"
                  className="form-template"
                  key={course.title}
                  onClick={() => {
                    setTitle(`${course.title} Workshop`);
                    setDescription(course.desc);
                  }}
                >
                  {course.image && <img src={course.image} alt="" />}
                  <span>
                    <b>{course.title}</b>
                    <small>Use as template</small>
                  </span>
                </button>
              ))}
            </section>
          )}
        </aside>
      </div>
      {fullPage}
    </StaffShell>
  );
}
