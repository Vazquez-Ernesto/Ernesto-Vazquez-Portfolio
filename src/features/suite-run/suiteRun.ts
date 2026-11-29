/**
 * The portfolio reads as a test suite: every page section is a scenario that
 * "passes" once the visitor has actually seen it. This module only holds the
 * state and the formatting, so it can be tested without a browser.
 */

export interface SuiteRun {
  readonly ids: readonly string[];
  readonly passed: Set<string>;
}

export interface SuiteSummary {
  total: number;
  passed: number;
  pending: number;
  complete: boolean;
}

export interface SummaryTemplates {
  summaryPartial: string;
  summaryComplete: string;
}

export function createSuiteRun(ids: readonly string[]): SuiteRun {
  return { ids: [...new Set(ids)], passed: new Set() };
}

/** Returns true only when the scenario changed from pending to passed. */
export function markPassed(run: SuiteRun, id: string): boolean {
  if (!run.ids.includes(id) || run.passed.has(id)) return false;
  run.passed.add(id);
  return true;
}

export function summarize(run: SuiteRun): SuiteSummary {
  const total = run.ids.length;
  const passed = run.passed.size;
  return { total, passed, pending: total - passed, complete: total > 0 && passed === total };
}

/** Cucumber-style duration, e.g. 0m42.118s. */
export function formatDuration(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const minutes = Math.floor(safe / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const millis = String(safe % 1000).padStart(3, '0');
  return `${minutes}m${seconds}.${millis}s`;
}

export function formatSummary(summary: SuiteSummary, templates: SummaryTemplates): string {
  const template = summary.complete ? templates.summaryComplete : templates.summaryPartial;
  return template
    .replace('{total}', String(summary.total))
    .replace('{passed}', String(summary.passed))
    .replace('{pending}', String(summary.pending));
}
