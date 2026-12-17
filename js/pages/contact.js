import { startPage } from '../components/layout.js';
import { toast } from '../components/toast.js';
import { REMOTE_API, request } from '../lib/api.js';
import { $, setBusy } from '../lib/dom.js';
import { getUser } from '../services/auth.js';

startPage(() => {
  const form = $('#contact-form');
  const button = $('button', form);
  const errorText = $('#contact-error');
  const user = getUser();
  if (user) {
    form.elements.name.defaultValue = user.name;
    form.elements.email.defaultValue = user.email;
  }

  // The browser checks required, minlength and type="email" first. "submit" only fires if all is well.
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const { name, email, topic, message } = Object.fromEntries(new FormData(form));
    errorText.textContent = '';
    setBusy(button, true);
    try {
      const { id } = await request(`${REMOTE_API}/posts/add`, {
        method: 'POST',
        body: { userId: 1, title: `[${topic}] message from ${name} <${email}>`, body: message },
      });
      toast.success('Message sent', `Your ticket number is TKT-${id}. This is a demo, so nobody will reply.`);
      form.reset();
    } catch (error) {
      errorText.textContent = error.message;
    } finally {
      setBusy(button, false);
    }
  });
});
