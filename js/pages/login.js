import { startPage } from '../components/layout.js';
import { toast } from '../components/toast.js';
import { $ } from '../lib/dom.js';
import { email, required, setupForm } from '../lib/forms.js';
import { DEMO_CREDENTIALS, getNextPage, getUser, login } from '../services/auth.js';

startPage(() => {
  const nextPage = getNextPage();
  if (getUser()) {
    location.replace(nextPage || 'index.html');
    return;
  }
  if (nextPage) {
    $('#next-notice').hidden = false;
    $('[data-keep-next]').href += `?next=${nextPage}`;
  }

  const form = $('#login-form');
  setupForm(form, {
    rules: {
      email: [required('Email is required'), email],
      password: [required('Password is required')],
    },
    async onSubmit(values) {
      const user = await login(values); // a wrong password throws, and setupForm shows the message
      toast.onNextPage('success', `Welcome back, ${user.name.split(' ')[0]}!`);
      location.replace(nextPage || 'index.html');
    },
  });

  $('#demo-account').textContent = `${DEMO_CREDENTIALS.email} / ${DEMO_CREDENTIALS.password}`;
  $('#fill-demo').addEventListener('click', () => {
    form.elements.email.value = DEMO_CREDENTIALS.email;
    form.elements.password.value = DEMO_CREDENTIALS.password;
    form.dispatchEvent(new Event('input')); // setting .value in code doesn't fire "input" by itself
  });
});
