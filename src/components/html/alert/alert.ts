/**
 * Dismiss behaviour for the plain-HTML alert. The Lit `felt-alert` removes
 * itself and dispatches `dismiss`; this mirrors that for `.alert`.
 */
for (const button of document.querySelectorAll<HTMLElement>('.alert-close-position > button')) {
  const alert = button.closest<HTMLElement>('.alert');
  if (!alert) continue;

  button.addEventListener('click', () => {
    alert.dispatchEvent(new CustomEvent('dismiss', { bubbles: true, composed: true }));
    alert.remove();
  });
}

export {};
