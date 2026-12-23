/**
 * AI Institute — Student Data Store
 *
 * All persistence goes through repository interfaces.
 * No direct database access.
 */

import { initDatabase } from "./db";
import { getStudentRepository, getProgressRepository } from "./repositories";

export interface StudentProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  role:
    | "student"
    | "researcher"
    | "builder"
    | "mentor"
    | "volunteer"
    | "donor"
    | "educator";
  interests: string[];
  currentCourse: string;
  currentLessonIndex: number;
  lessonsCompleted: string[];
  assessmentScore: number;
  assessmentCompleted: boolean;
  labTasksCompleted: string[];
  labScore: number;
  knowledgeCheckAnswers: Record<string, string | number>;
  knowledgeCheckScore: number;
  projectSubmitted: boolean;
  projectScore: number;
  badgeEarned: boolean;
  reflectionEntries: { lessonId: string; content: string; date: string }[];
  streak: number;
  lastActiveDate: string;
  onboardingComplete: boolean;
  enrolledCourses: string[];
  enrolledAt: string;
  updatedAt: string;
  moduleQuizScores: Record<
    string,
    { quizId: string; score: number; submittedAt: string }
  >;
}

async function ensureDb(): Promise<void> {
  await initDatabase();
}

export async function getStudentByUserId(
  userId: string,
): Promise<StudentProfile | null> {
  await ensureDb();
  const repo = getStudentRepository();
  return repo.findByUserId(userId) as unknown as StudentProfile | null;
}

export async function createStudent(data: {
  userId: string;
  name: string;
  email: string;
  role: StudentProfile["role"];
  interests: string[];
}): Promise<StudentProfile> {
  await ensureDb();
  const repo = getStudentRepository();
  return repo.create(data) as unknown as StudentProfile;
}

export async function updateStudent(
  userId: string,
  data: Partial<StudentProfile>,
): Promise<StudentProfile | null> {
  await ensureDb();
  const repo = getStudentRepository();
  return repo.update(userId, data) as unknown as StudentProfile | null;
}

export async function completeLesson(
  userId: string,
  lessonId: string,
): Promise<StudentProfile | null> {
  await ensureDb();
  const progressRepo = getProgressRepository();
  return progressRepo.completeLesson(
    userId,
    lessonId,
  ) as unknown as StudentProfile | null;
}

/**
 * Make sure an authenticated user is enrolled in a course, creating the
 * learner profile if needed. Any role may learn: founder/admin, builder
 * and researcher accounts were previously unable to enrol at all (the
 * progress API rejected every non-student role), so every academy lesson
 * tap bounced silently back to the course page (founder feedback
 * 2026-12-23). Enrolment is progress tracking, not a paywall — opening a
 * listed lesson enrols the learner and renders the lesson.
 */
export async function ensureEnrolledInCourse(
  user: { id: string; email: string; name?: string },
  courseId: string,
): Promise<StudentProfile> {
  await ensureDb();
  const repo = getStudentRepository();
  let profile = (await repo.findByUserId(user.id)) as unknown as
    | StudentProfile
    | null;
  if (!profile) {
    profile = (await repo.create({
      userId: user.id,
      name: user.name || user.email,
      email: user.email,
      role: "student",
      interests: [],
    })) as unknown as StudentProfile;
  }
  if (!profile.enrolledCourses.includes(courseId)) {
    const updated = (await repo.update(user.id, {
      enrolledCourses: [...profile.enrolledCourses, courseId],
    })) as unknown as StudentProfile | null;
    if (updated) profile = updated;
  }
  return profile;
}
