import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createLandingPage, FEATURED_COURSE_LIMIT } from "../index.server";

let db: TestDb;
let instructorId: number;
let categoryId: number;
let baseCourseId: number;

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  instructorId = base.instructor.id;
  categoryId = base.category.id;
  baseCourseId = base.course.id;
  slugCounter = 0;
});

function landing() {
  return createLandingPage(db).get();
}

// ─── Fixtures ───
// No module writes courses, modules or lessons yet, so rows go in directly.
// Kept in one place so a schema change touches only this block.

let slugCounter = 0;

function addCourse(
  title: string,
  createdAt: string,
  status = CourseStatus.Published
) {
  slugCounter += 1;
  return db
    .insert(schema.courses)
    .values({
      title,
      slug: `course-${slugCounter}`,
      description: `${title} description`,
      salesCopy: markdown(title),
      instructorId,
      categoryId,
      status,
      createdAt,
    })
    .returning()
    .get();
}

function addLessons(courseId: number, perModule: number[]) {
  perModule.forEach((lessonCount, moduleIndex) => {
    const mod = db
      .insert(schema.modules)
      .values({
        courseId,
        title: `Module ${moduleIndex}`,
        position: moduleIndex,
      })
      .returning()
      .get();
    for (let i = 0; i < lessonCount; i++) {
      db.insert(schema.lessons)
        .values({ moduleId: mod.id, title: `Lesson ${i}`, position: i })
        .run();
    }
  });
}

function addCategory(name: string) {
  db.insert(schema.categories).values({ name, slug: name.toLowerCase() }).run();
}

// ─── Tests ───

describe("featured courses", () => {
  it("features the newest published courses, newest first, up to the limit", () => {
    addCourse("Oldest", "2020-01-01T00:00:00.000Z");
    addCourse("Middle", "2030-01-01T00:00:00.000Z");
    addCourse("Newest", "2030-06-01T00:00:00.000Z");
    addCourse("Newer", "2030-03-01T00:00:00.000Z");

    const titles = landing().featuredCourses.map((c) => c.title);

    expect(FEATURED_COURSE_LIMIT).toBe(3);
    expect(titles).toEqual(["Newest", "Newer", "Middle"]);
  });

  it("never features a draft or archived course", () => {
    addCourse("Draft", "2031-01-01T00:00:00.000Z", CourseStatus.Draft);
    addCourse("Archived", "2031-01-01T00:00:00.000Z", CourseStatus.Archived);

    const titles = landing().featuredCourses.map((c) => c.title);

    expect(titles).toEqual(["Test Course"]);
  });

  it("breaks a createdAt tie by the most recently added course", () => {
    const at = "2030-01-01T00:00:00.000Z";
    addCourse("First", at);
    addCourse("Second", at);

    const titles = landing().featuredCourses.map((c) => c.title);

    expect(titles.slice(0, 2)).toEqual(["Second", "First"]);
  });

  it("shows the instructor, category and description of each course", () => {
    const [course] = landing().featuredCourses;

    expect(course).toMatchObject({
      id: baseCourseId,
      title: "Test Course",
      slug: "test-course",
      description: "A test course",
      coverImageUrl: null,
      instructorName: "Test Instructor",
      categoryName: "Programming",
    });
  });

  it("counts lessons across every module of each course", () => {
    const course = addCourse("With lessons", "2030-01-01T00:00:00.000Z");
    addLessons(course.id, [2, 3]);
    addLessons(baseCourseId, [1]);

    const counts = Object.fromEntries(
      landing().featuredCourses.map((c) => [c.title, c.lessonCount])
    );

    expect(counts).toEqual({ "With lessons": 5, "Test Course": 1 });
  });

  it("gives a course with no lessons a count of zero", () => {
    addLessons(baseCourseId, [0]);

    expect(landing().featuredCourses[0].lessonCount).toBe(0);
  });

  it("features nothing when no course is published", () => {
    db.delete(schema.courses).run();

    expect(landing().featuredCourses).toEqual([]);
  });
});

describe("totals", () => {
  it("counts published courses only, beyond the featured limit", () => {
    for (let i = 0; i < 4; i++)
      addCourse(`Course ${i}`, "2030-01-01T00:00:00.000Z");
    addCourse("Draft", "2030-01-01T00:00:00.000Z", CourseStatus.Draft);

    expect(landing().totalCourses).toBe(5);
  });

  it("counts lessons in published courses only", () => {
    addLessons(baseCourseId, [2, 1]);
    const draft = addCourse(
      "Draft",
      "2030-01-01T00:00:00.000Z",
      CourseStatus.Draft
    );
    addLessons(draft.id, [4]);

    expect(landing().totalLessons).toBe(3);
  });

  it("counts every category", () => {
    addCategory("Design");
    addCategory("Data");

    expect(landing().totalCategories).toBe(3);
  });

  it("reports zeros for an empty catalogue", () => {
    db.delete(schema.courses).run();
    db.delete(schema.categories).run();

    expect(landing()).toEqual({
      featuredCourses: [],
      totalCourses: 0,
      totalLessons: 0,
      totalCategories: 0,
    });
  });
});
