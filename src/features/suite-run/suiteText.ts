import type { Locale } from '../../i18n/locale';

/**
 * Strings for the suite bar and report. Unlike src/i18n/ui.ts, each entry keeps
 * English and Spanish side by side: one line per string, so a new string can't
 * be added in one language and forgotten in the other.
 */
type Localized = Record<Locale, string>;

const labels = {
  barLabel: { en: 'Suite progress: one scenario per section', es: 'Progreso de la suite: un escenario por sección' },
  fileName: { en: 'portfolio.feature', es: 'portfolio.feature' },
  feature: { en: 'Feature: Get to know Ernesto in one scroll', es: 'Característica: Conocer a Ernesto en un scroll' },
  scenarioKeyword: { en: 'Scenario', es: 'Escenario' },
  passedLabel: { en: 'passed', es: 'pasó' },
  pendingLabel: { en: 'pending', es: 'pendiente' },
  reportTitle: { en: 'Suite Report', es: 'Reporte de la suite' },
  reportSubtitle: { en: 'This visit, as a test run', es: 'Esta visita, como una corrida de tests' },
  reportNote: {
    en: 'A scenario passes once you have seen its section. Pending ones take you to what you skipped.',
    es: 'Un escenario pasa cuando viste su sección. Los pendientes te llevan a lo que te salteaste.',
  },
  summaryPartial: {
    en: '{total} scenarios ({passed} passed, {pending} pending)',
    // Label before the number, so Spanish needs no singular/plural agreement.
    es: '{total} escenarios (pasaron: {passed}, pendientes: {pending})',
  },
  summaryComplete: { en: '{total} scenarios ({passed} passed)', es: '{total} escenarios (pasaron: {passed})' },
} satisfies Record<string, Localized>;

/** Keyed by section id, in page order. */
const scenarioNames = {
  home: { en: 'A visitor lands on the portfolio', es: 'Un visitante llega al portfolio' },
  about: { en: 'The profile explains what I do and how', es: 'El perfil explica qué hago y cómo' },
  experience: { en: 'The career path is on record', es: 'La trayectoria queda registrada' },
  skills: { en: 'The toolbox is declared', es: 'Las herramientas están declaradas' },
  certifications: { en: 'The learning continues', es: 'El aprendizaje continúa' },
  evidence: { en: 'Every skill traces back to proof', es: 'Cada skill se traza a una prueba' },
  projects: { en: 'The work is public', es: 'El trabajo es público' },
  knowledge: { en: 'Answers come with their sources', es: 'Las respuestas traen sus fuentes' },
  agents: { en: 'The QA agents run live', es: 'Los agentes de QA corren en vivo' },
  contact: { en: 'The visitor knows how to reach me', es: 'El visitante sabe cómo contactarme' },
} satisfies Record<string, Localized>;

export type SuiteText = Record<keyof typeof labels, string> & {
  scenarios: { id: string; name: string }[];
};

export function getSuiteText(locale: Locale): SuiteText {
  const text = Object.fromEntries(
    Object.entries(labels).map(([key, value]) => [key, value[locale]]),
  ) as Record<keyof typeof labels, string>;
  const scenarios = Object.entries(scenarioNames).map(([id, name]) => ({ id, name: name[locale] }));
  return { ...text, scenarios };
}
