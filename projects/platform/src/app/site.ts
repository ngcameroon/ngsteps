/** Also written in `index.html`. */
export const SITE_NAME = 'ngSteps';
export const SITE_URL = 'https://steps.ngcameroon.com';
/** For questions about the site and about people's data. Shown on the privacy page. */
export const CONTACT_EMAIL = 'angular.cameroon.dev@gmail.com';
export const SITE_DESCRIPTION =
  'Learn Angular by building, with free step-by-step codelabs written by Angular developers.';

/** The address of a step, counted from 0. The first one is the codelab itself. */
export function stepPath(id: string, step: number): string {
  const path = `/codelabs/${encodeURIComponent(id)}`;
  return step > 0 ? `${path}?step=${step + 1}` : path;
}
