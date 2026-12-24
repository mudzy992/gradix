import type { Role } from "./permissions";
import type { TenderScopeActor } from "./tender-scope";

/** Shared actor shape for tender services; kept outside service modules to prevent cycles. */
export type TenderActor = TenderScopeActor & { roles: readonly Role[] };
