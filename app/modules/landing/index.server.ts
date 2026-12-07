import { db } from "~/db";
import { getLandingPage, type Db } from "./lib/landing-page";

export type { FeaturedCourse, LandingPage } from "./lib/landing-page";
export { FEATURED_COURSE_LIMIT } from "./lib/landing-page";

/**
 * The landing page (`/`) bound to a database. The app uses `landingPage`,
 * which reads the app database; tests build their own against a test
 * database.
 */
export function createLandingPage(database: Db) {
  return {
    /**
     * What the landing page shows: the newest published courses, each with
     * its lesson count, and catalogue totals. Drafts and archived courses
     * are never featured or counted.
     */
    get() {
      return getLandingPage(database);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const landingPage = /* @__PURE__ */ createLandingPage(db);
