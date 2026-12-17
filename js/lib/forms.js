import { $, $$, setBusy } from './dom.js';

/**
 * Validation rules. A rule gets (value, allValues) and returns an error message, or nothing if
 * the value is fine. Except for `required`, rules ignore empty values so optional fields work.
 */
export const required = (message) => (value) => (value ? undefined : message);
export const minLength = (length, message) => (value) => (value && value.length < length ? message : undefined);
export const maxLength = (length, message) => (value) => (value && value.length > length ? message : undefined);
export const matches = (pattern, message) => (value) => (value && !pattern.test(value) ? message : undefined);
export const email = matches(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address');

/** Reads a form with FormData. Text is trimmed (passwords are not); a checkbox becomes true/false. */
export function readForm(form) {
  const values = Object.fromEntries(new FormData(form));
  for (const field of form.elements) {
    if (!field.name) continue;
    if (field.type === 'checkbox') values[field.name] = field.checked;
    else if (field.type !== 'password' && typeof values[field.name] === 'string') values[field.name] = values[field.name].trim();
  }
  return values;
}

/** Returns { fieldName: message } with the first broken rule of every field. */
export function validate(values, rules) {
  const errors = {};
  for (const [name, fieldRules] of Object.entries(rules)) {
    for (const rule of fieldRules) {
      const message = rule(values[name], values);
      if (message) {
        errors[name] = message;
        break;
      }
    }
  }
  return errors;
}

/**
 * Connects a <form> to its rules.
 *  - nothing is shown until the form is submitted (or until a field is left, with touched: true)
 *  - after that, errors update while the user types
 *  - the submit button is busy while the async onSubmit runs
 *  - an error thrown by onSubmit is shown in [data-form-error], or under error.field
 * Markup: <input name="email" id="x"> … <p class="field-error" data-error-for="email"></p>
 */
export function setupForm(form, { rules, onSubmit, touched = false }) {
  form.noValidate = true; // our messages replace the browser's pop-up bubbles
  const visible = new Set(); // names of the fields whose errors may be shown
  const formError = $('[data-form-error]', form);

  function showError(name, message = '') {
    const field = $(`[name="${name}"]`, form);
    const output = $(`[data-error-for="${name}"]`, form);
    output.id ||= `${field.id}-error`;
    output.textContent = message;
    field.setAttribute('aria-invalid', Boolean(message));
    if (message) field.setAttribute('aria-describedby', output.id);
    else field.removeAttribute('aria-describedby');
    const hint = $(`[data-hint-for="${name}"]`, form);
    if (hint) hint.hidden = Boolean(message);
  }

  function refresh() {
    const errors = validate(readForm(form), rules);
    visible.forEach((name) => showError(name, errors[name]));
    return errors;
  }

  form.addEventListener('input', refresh);
  if (touched) {
    form.addEventListener('focusout', ({ target }) => {
      if (!(target.name in rules)) return;
      visible.add(target.name);
      refresh();
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault(); // stop the browser from loading a new page
    const button = event.submitter ?? $('button:not([type="button"])', form);
    Object.keys(rules).forEach((name) => visible.add(name));
    const errors = refresh();
    if (formError) formError.textContent = '';
    if (Object.keys(errors).length > 0) {
      $$('[aria-invalid="true"]', form)[0].focus();
      return;
    }
    setBusy(button, true);
    try {
      await onSubmit(readForm(form), form);
    } catch (error) {
      if (error.field) showError(error.field, error.message);
      else if (formError) formError.textContent = error.message;
      else throw error;
    } finally {
      setBusy(button, false);
    }
  });

  return {
    /** Puts every field back to its starting value and hides the errors. */
    reset() {
      visible.clear();
      Object.keys(rules).forEach((name) => showError(name));
      form.reset();
    },
  };
}
