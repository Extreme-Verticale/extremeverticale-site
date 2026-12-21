import { exigerEncadrant } from "#lib/server/encadrant.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  exigerEncadrant(locals.membre);
  return {};
};
