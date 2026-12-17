import { startPage } from '../components/layout.js';
import { toast } from '../components/toast.js';
import { $, $$ } from '../lib/dom.js';
import { email, matches, maxLength, minLength, required, setupForm } from '../lib/forms.js';
import { getNextPage, getUser, register } from '../services/auth.js';

const STRENGTH = [
  { label: 'Too weak', color: 'bg-red-500' },
  { label: 'Weak', color: 'bg-red-500' },
  { label: 'Fair', color: 'bg-amber-500' },
  { label: 'Good', color: 'bg-lime-500' },
  { label: 'Strong', color: 'bg-emerald-500' },
];

function showStrength(password) {
  const checks = [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)];
  const score = checks.filter(Boolean).length;
  const { label, color } = STRENGTH[score];
  $('#strength').hidden = password === '';
  $('#strength-label').textContent = label;
  $$('#strength .flex span').forEach((bar, i) => {
    bar.className = `h-1 flex-1 rounded-full ${i < score ? color : 'bg-slate-200 dark:bg-slate-700'}`;
  });
}

startPage(() => {
  const nextPage = getNextPage();
  if (getUser()) {
    location.replace(nextPage || 'index.html');
    return;
  }
  if (nextPage) $('[data-keep-next]').href += `?next=${nextPage}`;

  const form = $('#register-form');
  form.elements.password.addEventListener('input', (event) => showStrength(event.target.value));

  setupForm(form, {
    touched: true, // check each field as soon as the user leaves it
    rules: {
      name: [required('Please enter your full name'), minLength(2, 'Please enter your full name'), maxLength(50, 'Name must be 50 characters or fewer')],
      email: [required('Email is required'), email],
      password: [
        required('Password is required'),
        minLength(8, 'Use at least 8 characters'),
        matches(/[A-Z]/, 'Add at least one uppercase letter'),
        matches(/[0-9]/, 'Add at least one number'),
        matches(/[^A-Za-z0-9]/, 'Add at least one symbol (e.g. ! @ #)'),
      ],
      confirmPassword: [
        required('Please confirm your password'),
        (value, values) => (value === values.password ? undefined : 'Passwords do not match'),
      ],
      acceptTerms: [required('You must accept the terms to continue')],
    },
    async onSubmit(values) {
      const user = await register(values);
      toast.onNextPage('success', 'Account created', `Welcome to SpyCoders, ${user.name.split(' ')[0]}!`);
      location.replace(nextPage || 'index.html');
    },
  });
});
