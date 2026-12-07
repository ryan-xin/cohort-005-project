import { count, desc, eq, inArray } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

const { courses, categories, users, modules, lessons } = schema;

export const FEATURED_COURSE_LIMIT = 3;

export type FeaturedCourse = {
  id: number;
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  instructorName: string;
  categoryName: string;
  lessonCount: number;
};

export type LandingPage = {
  featuredCourses: FeaturedCourse[];
  totalCourses: number;
  totalLessons: number;
  totalCategories: number;
};

const isPublished = eq(courses.status, CourseStatus.Published);

function getFeaturedCourses(db: Db) {
  return (
    db
      .select({
        id: courses.id,
        title: courses.title,
        slug: courses.slug,
        description: courses.description,
        coverImageUrl: courses.coverImageUrl,
        instructorName: users.name,
        categoryName: categories.name,
      })
      .from(courses)
      .innerJoin(users, eq(courses.instructorId, users.id))
      .innerJoin(categories, eq(courses.categoryId, categories.id))
      .where(isPublished)
      // Seeded courses can share a timestamp; the id keeps the order stable.
      .orderBy(desc(courses.createdAt), desc(courses.id))
      .limit(FEATURED_COURSE_LIMIT)
      .all()
  );
}

function getLessonCounts(db: Db, courseIds: number[]) {
  const rows = db
    .select({ courseId: modules.courseId, lessonCount: count(lessons.id) })
    .from(modules)
    .innerJoin(lessons, eq(lessons.moduleId, modules.id))
    .where(inArray(modules.courseId, courseIds))
    .groupBy(modules.courseId)
    .all();
  return new Map(rows.map((row) => [row.courseId, row.lessonCount]));
}

// A count query always returns exactly one row.
function single(rows: { n: number }[]) {
  return rows[0].n;
}

function countPublishedCourses(db: Db) {
  return single(
    db.select({ n: count() }).from(courses).where(isPublished).all()
  );
}

function countPublishedLessons(db: Db) {
  return single(
    db
      .select({ n: count() })
      .from(lessons)
      .innerJoin(modules, eq(lessons.moduleId, modules.id))
      .innerJoin(courses, eq(modules.courseId, courses.id))
      .where(isPublished)
      .all()
  );
}

function countCategories(db: Db) {
  return single(db.select({ n: count() }).from(categories).all());
}

export function getLandingPage(db: Db): LandingPage {
  const featured = getFeaturedCourses(db);
  const lessonCounts = getLessonCounts(
    db,
    featured.map((course) => course.id)
  );
  return {
    featuredCourses: featured.map((course) => ({
      ...course,
      lessonCount: lessonCounts.get(course.id) ?? 0,
    })),
    totalCourses: countPublishedCourses(db),
    totalLessons: countPublishedLessons(db),
    totalCategories: countCategories(db),
  };
}
