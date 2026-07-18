/**
 * What this file does:
 * Exposes actor lookup functions behind a repository boundary even though this build uses mock data.
 * What calls it:
 * Session resolution and UI actor pickers use it.
 * What it calls:
 * It reads from the in-memory mock database.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Reach straight into seed arrays from every caller and then lose the option to swap in a database later.
 */

import { getMockDb } from "@/lib/data/mock-db";

export const userRepository = {
  list() {
    return structuredClone(getMockDb().actors);
  },

  getById(actorId: string) {
    const actor = getMockDb().actors.find((candidate) => candidate.id === actorId);
    return actor ? structuredClone(actor) : null;
  },
};
