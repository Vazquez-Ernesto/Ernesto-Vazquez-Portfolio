import { describe, expect, it } from 'vitest';
import {
  createSuiteRun,
  formatDuration,
  formatSummary,
  markPassed,
  summarize,
} from '../src/features/suite-run/suiteRun';
import { getSuiteText } from '../src/features/suite-run/suiteText';

const ids = ['home', 'about', 'contact'];
const en = getSuiteText('en');
const es = getSuiteText('es');

describe('suite run', () => {
  it('starts with every scenario pending', () => {
    const run = createSuiteRun(ids);

    expect(summarize(run)).toEqual({ total: 3, passed: 0, pending: 3, complete: false });
  });

  it('marks a scenario as passed only once', () => {
    const run = createSuiteRun(ids);

    expect(markPassed(run, 'about')).toBe(true);
    expect(markPassed(run, 'about')).toBe(false);
    expect(summarize(run)).toEqual({ total: 3, passed: 1, pending: 2, complete: false });
  });

  it('ignores ids that are not part of the suite', () => {
    const run = createSuiteRun(ids);

    expect(markPassed(run, 'not-a-section')).toBe(false);
    expect(summarize(run).passed).toBe(0);
  });

  it('is complete when every scenario passed', () => {
    const run = createSuiteRun(ids);
    ids.forEach((id) => markPassed(run, id));

    expect(summarize(run)).toEqual({ total: 3, passed: 3, pending: 0, complete: true });
  });

  it('does not count duplicated ids twice', () => {
    const run = createSuiteRun(['home', 'home', 'about']);

    expect(summarize(run).total).toBe(2);
  });
});

describe('suite report formatting', () => {
  it('formats the duration like a Cucumber report', () => {
    expect(formatDuration(0)).toBe('0m0.000s');
    expect(formatDuration(42118)).toBe('0m42.118s');
    expect(formatDuration(125004)).toBe('2m5.004s');
  });

  it('never shows a negative duration', () => {
    expect(formatDuration(-50)).toBe('0m0.000s');
  });

  it('uses the partial template while scenarios are pending', () => {
    const summary = { total: 10, passed: 7, pending: 3, complete: false };

    expect(formatSummary(summary, en)).toBe('10 scenarios (7 passed, 3 pending)');
    expect(formatSummary(summary, es)).toBe('10 escenarios (pasaron: 7, pendientes: 3)');
  });

  it('reads correctly in Spanish when a count is exactly one', () => {
    const summary = { total: 10, passed: 1, pending: 9, complete: false };

    expect(formatSummary(summary, es)).toBe('10 escenarios (pasaron: 1, pendientes: 9)');
  });

  it('uses the complete template when everything passed', () => {
    const summary = { total: 10, passed: 10, pending: 0, complete: true };

    expect(formatSummary(summary, en)).toBe('10 scenarios (10 passed)');
    expect(formatSummary(summary, es)).toBe('10 escenarios (pasaron: 10)');
  });
});

describe('suite text', () => {
  it('lists one scenario per home section, in page order', () => {
    const pageOrder = ['home', 'about', 'experience', 'skills', 'certifications', 'evidence', 'projects', 'knowledge', 'agents', 'contact'];

    expect(en.scenarios.map((s) => s.id)).toEqual(pageOrder);
    expect(es.scenarios.map((s) => s.id)).toEqual(pageOrder);
  });

  it('leaves no string empty in either locale', () => {
    for (const text of [en, es]) {
      const { scenarios, ...labels } = text;
      const values = [...Object.values(labels), ...scenarios.map((s) => s.name)];

      for (const value of values) expect(value.trim().length).toBeGreaterThan(0);
    }
  });

  it('actually translates the scenario names', () => {
    expect(es.scenarios[0]?.name).not.toBe(en.scenarios[0]?.name);
    expect(es.scenarioKeyword).toBe('Escenario');
  });
});
