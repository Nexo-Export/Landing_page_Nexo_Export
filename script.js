const toggle = document.querySelector('.nav-toggle');
const menu = document.querySelector('#menu-principal');

function setMenu(abierto) {
  toggle.setAttribute('aria-expanded', String(abierto));
  toggle.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
  menu.classList.toggle('is-open', abierto);
}

toggle.addEventListener('click', () => {
  setMenu(toggle.getAttribute('aria-expanded') !== 'true');
});

// Al tocar un enlace, se cierra el menú
menu.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenu(false);
});

// Con Escape también se cierra
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setMenu(false);
});