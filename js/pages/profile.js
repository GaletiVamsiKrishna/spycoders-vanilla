import { confirmDialog } from '../components/dialog.js';
import { logOutAndLeave, startPage } from '../components/layout.js';
import { toast } from '../components/toast.js';
import { $, html, render } from '../lib/dom.js';
import { matches, maxLength, minLength, required, setupForm } from '../lib/forms.js';
import { requireUser, updateProfile } from '../services/auth.js';
import { CURRENCIES, preferences } from '../state/preferences.js';

/** defaultValue is the "saved" value of a field, the one form.reset() goes back to. */
function fillIn(form, user) {
  for (const name of ['name', 'phone', 'address']) form.elements[name].defaultValue = user[name] ?? '';
}

startPage(() => {
  const user = requireUser();
  if (!user) return;
  $('#account').hidden = false;
  $('[data-user-name]').textContent = user.name;
  $('#user-email').textContent = user.email;

  const form = $('#profile-form');
  fillIn(form, user);
  const profileForm = setupForm(form, {
    rules: {
      name: [required('Name is required'), minLength(2, 'Name is too short')],
      phone: [matches(/^\+?[0-9\s-]{10,15}$/, 'Enter 10–15 digits')],
      address: [maxLength(200, 'Keep it under 200 characters')],
    },
    async onSubmit({ name, phone, address }) {
      const updated = await updateProfile({ name, phone, address });
      fillIn(form, updated);
      profileForm.reset();
      $('[data-user-name]').textContent = updated.name;
      toast.success('Profile updated');
    },
  });
  $('#discard').addEventListener('click', profileForm.reset);

  const currency = $('#currency');
  render(currency, Object.entries(CURRENCIES).map(([code, { label }]) => html`<option value="${code}">${code} (${label})</option>`));
  currency.value = preferences.get().currency;
  currency.addEventListener('change', () => preferences.set({ currency: currency.value }));

  $('#log-out').addEventListener('click', async () => {
    const isConfirmed = await confirmDialog({
      title: 'Log out of SpyCoders?',
      message: "You'll need to log in again to check out or see your orders.",
      confirmLabel: 'Log out',
    });
    if (isConfirmed) logOutAndLeave();
  });
});
