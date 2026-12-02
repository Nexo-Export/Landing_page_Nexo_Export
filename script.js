// ------ menu en movil y tablet ------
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

// Tocar fuera del header también lo cierra
document.addEventListener('click', (e) => {
  if (!e.target.closest('.main-header')) setMenu(false);
});

// Con Escape también se cierra
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('is-open')) {
    setMenu(false);
    toggle.focus();
  }
});


// ------ carrusel del hero ------
const hero = document.querySelector('.hero');
const slides = document.querySelectorAll('.hero-slide');
const puntos = document.querySelectorAll('.hero-punto');
const leyendaTitulo = document.querySelector('.hero-leyenda-titulo');
const leyendaDetalle = document.querySelector('.hero-leyenda-detalle');
const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

const TIEMPO = 5000;
let actual = 0;
let temporizador = null;

function mostrarSlide(indice) {
  // el modulo permite dar la vuelta en ambos sentidos
  actual = (indice + slides.length) % slides.length;

  slides.forEach((slide, i) => {
    slide.classList.toggle('is-activo', i === actual);
    slide.setAttribute('aria-hidden', String(i !== actual));
  });

  puntos.forEach((punto, i) => {
    punto.classList.toggle('is-activo', i === actual);
    punto.setAttribute('aria-current', String(i === actual));
  });

  leyendaTitulo.textContent = slides[actual].dataset.titulo;
  leyendaDetalle.textContent = slides[actual].dataset.texto;
}

function detener() {
  clearInterval(temporizador);
  temporizador = null;
}

function iniciar() {
  detener();
  const enUso = hero.matches(':hover') || hero.contains(document.activeElement);
  if (sinMovimiento.matches || document.hidden || enUso) return;
  temporizador = setInterval(() => mostrarSlide(actual + 1), TIEMPO);
}

document.querySelector('.hero-anterior').addEventListener('click', () => mostrarSlide(actual - 1));
document.querySelector('.hero-siguiente').addEventListener('click', () => mostrarSlide(actual + 1));
puntos.forEach((punto, i) => punto.addEventListener('click', () => mostrarSlide(i)));

// se pausa mientras el usuario está interactuando
hero.addEventListener('mouseenter', detener);
hero.addEventListener('mouseleave', iniciar);
hero.addEventListener('focusin', detener);
hero.addEventListener('focusout', () => setTimeout(iniciar, 0));
document.addEventListener('visibilitychange', iniciar);
sinMovimiento.addEventListener('change', iniciar);

// deslizar con el dedo en celulares
let inicioX = null;
const visual = document.querySelector('.hero-visual');

visual.addEventListener('touchstart', (e) => {
  inicioX = e.touches[0].clientX;
  detener();
}, { passive: true });

visual.addEventListener('touchend', (e) => {
  if (inicioX === null) return;
  const distancia = e.changedTouches[0].clientX - inicioX;
  if (Math.abs(distancia) > 50) mostrarSlide(actual + (distancia < 0 ? 1 : -1));
  inicioX = null;
  iniciar();
});

iniciar();


// ------ aviso para las pantallas pendientes ------
const aviso = document.querySelector('.aviso');
let ocultarAviso = null;

document.addEventListener('click', (e) => {
  const enlace = e.target.closest('[data-pendiente]');
  if (!enlace) return;
  e.preventDefault();

  aviso.textContent = `${enlace.dataset.pendiente}: disponible en la siguiente etapa.`;
  aviso.classList.add('is-visible');
  clearTimeout(ocultarAviso);
  ocultarAviso = setTimeout(() => aviso.classList.remove('is-visible'), 2800);
});
