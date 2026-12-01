/**
 * Demo wiring for the button page: disclosure toggles and the native form
 * demo. Kept separate from felt-button so the component stays generic.
 */

for (const toggle of document.querySelectorAll<HTMLElement>(
  '[aria-controls^="button-demo-region"]',
)) {
  const panel = document.getElementById(toggle.getAttribute('aria-controls') ?? '');
  if (!panel) continue;

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    panel.hidden = expanded;
  });
}

const form = document.querySelector<HTMLFormElement>('#button-demo-form');
const output = document.querySelector<HTMLOutputElement>('#button-demo-output');

if (form && output) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const submitter = event.submitter;
    const data = new FormData(form, submitter);
    const entries =
      [...data].map(([key, value]) => `${key}=${value}`).join(', ') || '(no fields)';
    const name = submitter?.getAttribute('name') ?? 'none';
    const value = submitter?.getAttribute('value');
    output.value = `submitter: ${name}${value ? `=${value}` : ''} | ${entries}`;
  });

}

export {};
