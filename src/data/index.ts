import { APP_TYPES } from "./appTypes";
import { ACCOUNT_MODES, AUDIENCES } from "./audiences";
import { ENTITIES } from "./entities";
import { NOT_BUILD } from "./notBuild";
import { PAGES } from "./pages";
import { CUSTOM_STACK_ID, PICK_FOR_ME_ID, STACKS } from "./stacks";
import type { AppliesTo, AppType, EntityOption, Option, PageOption, StackOption } from "./types";

export type * from "./types";
export {
  ACCOUNT_MODES,
  APP_TYPES,
  AUDIENCES,
  CUSTOM_STACK_ID,
  ENTITIES,
  NOT_BUILD,
  PAGES,
  PICK_FOR_ME_ID,
  STACKS,
};

function byId<T extends { id: string }>(list: readonly T[]): ReadonlyMap<string, T> {
  return new Map(list.map((item) => [item.id, item]));
}

const appTypeMap = byId(APP_TYPES);
const pageMap = byId(PAGES);
const entityMap = byId(ENTITIES);
const stackMap = byId(STACKS);
const notBuildMap = byId(NOT_BUILD);
const audienceMap = byId(AUDIENCES);
const accountModeMap = byId(ACCOUNT_MODES);

export const getAppType = (id: string | null | undefined): AppType | undefined =>
  id ? appTypeMap.get(id) : undefined;
export const getPage = (id: string): PageOption | undefined => pageMap.get(id);
export const getEntity = (id: string): EntityOption | undefined => entityMap.get(id);
export const getStack = (id: string): StackOption | undefined => stackMap.get(id);
export const getNotBuild = (id: string): Option | undefined => notBuildMap.get(id);
export const getAudience = (id: string): Option | undefined => audienceMap.get(id);
export const getAccountMode = (id: string): Option | undefined => accountModeMap.get(id);

/** True when an option is relevant to the given app type (or when no app type is picked yet). */
export function appliesTo(target: { appliesTo: AppliesTo }, appTypeId: string | null | undefined): boolean {
  if (!appTypeId || target.appliesTo === "all") return true;
  return target.appliesTo.includes(appTypeId);
}

/**
 * Options to show for an app type: the ones that apply to it, plus anything already selected, so a
 * ticked item never disappears from the list when the app type changes. Catalogue order is kept.
 */
export function optionsFor<T extends { id: string; appliesTo: AppliesTo }>(
  list: readonly T[],
  appTypeId: string | null | undefined,
  selected: readonly string[] = [],
): T[] {
  return list.filter((item) => appliesTo(item, appTypeId) || selected.includes(item.id));
}

/**
 * Every option in a catalogue, in catalogue order, whatever the app type. Use this to let people tick
 * pages or data that aren't suggested for their app type (`optionsFor` hides those).
 */
export function allOptions<T>(list: readonly T[]): T[] {
  return [...list];
}
