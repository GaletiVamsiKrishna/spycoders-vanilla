import { startPage } from '../components/layout.js';
import { $ } from '../lib/dom.js';

startPage(() => {
  $('#path').textContent = location.pathname; // textContent never runs HTML, so this is safe
  $('#go-back').addEventListener('click', () => history.back());
});
