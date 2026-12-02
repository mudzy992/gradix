import type { Scope } from "@gradix/domain";

/**
 * Projektni scope za M06. `scope` i `projectIds` dolaze samo iz autentifikovane sesije.
 *
 * Ovaj pomoćnik primjenjuje doneseno pravilo za `PROJECTS`; `COMPANY` i ostali opsezi ostaju
 * nepromijenjeni. Posebno se ne zaključuje ništa o PM `COMPANY` finansijama niti `WORKDAY` iznosima.
 */
export type ProjectScopeActor = {
  scope?: Scope;
  projectIds?: readonly string[] | null;
};

export type ProjectScopeFailure = {
  code: "FORBIDDEN";
  message: string;
};

/** Jedan ID iz putanje/tijela nije grant — samo sesijski `projectIds` odlučuje za PROJECTS. */
export function isProjectInScope(actor: ProjectScopeActor, projectId: string | null | undefined): boolean {
  if (actor.scope !== "PROJECTS") return true;
  return Boolean(projectId) && (actor.projectIds ?? []).includes(projectId!);
}

/** Projektna pisanja zadržavaju postojeće odbijanje `SELF`; COMPANY i PROJECTS su izričiti. */
export function canWriteInProjectScope(actor: ProjectScopeActor, projectId: string | null | undefined): boolean {
  if (actor.scope === undefined || actor.scope === "COMPANY") return true;
  return actor.scope === "PROJECTS" && isProjectInScope(actor, projectId);
}

/** `null` znači bez novog M06 project filtera; prazan niz znači da PROJECTS nema nijedan projekat. */
export function scopedProjectIds(actor: ProjectScopeActor): readonly string[] | null {
  return actor.scope === "PROJECTS" ? actor.projectIds ?? [] : null;
}

/** SQL uslov za liste/agregate; parametar ostaje vezan uz sesiju, nikad uz zahtjev. */
export function projectScopePredicate(
  actor: ProjectScopeActor,
  params: unknown[],
  qualifiedProjectId: string,
): string {
  const ids = scopedProjectIds(actor);
  if (ids === null) return "TRUE";
  if (ids.length === 0) return "FALSE";
  params.push([...ids]);
  return `${qualifiedProjectId} = ANY($${params.length}::text[])`;
}

export function projectScopeFailure(message = "Projekat nije u vašem opsegu."): ProjectScopeFailure {
  return { code: "FORBIDDEN", message };
}
