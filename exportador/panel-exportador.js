// ------ panel del exportador (usa ../compartido/cuentas.js y datos-exportador.js) ------
const pagina = document.body.dataset.pagina;
const parametros = new URLSearchParams(location.search);
const cuenta = cuentaActual();

const $ = (selector, base = document) => base.querySelector(selector);
const $$ = (selector, base = document) => [...base.querySelectorAll(selector)];
const normal = (texto) => String(texto).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

// cada página define qué se vuelve a dibujar cuando cambian los datos
let refrescar = () => {};

// página -> función; panel-pedidos.js y panel-consorcio.js agregan las suyas
const PAGINAS = {};
// tareas de la demostración que se revisan cada 3 s (aprobaciones, respuestas...)
const REVISIONES = [];

function arrancar() {
  inyectarIconos();
  prepararCabecera();
  prepararBarra();
  prepararAvisos();
  prepararAyuda();
  prepararNotificaciones();
  prepararDialogos();
  prepararBuscar();
  prepararSubir();

  Object.assign(PAGINAS, {
    inicio: paginaInicio,
    'primeros-pasos': paginaPrimerosPasos,
    inventario: paginaInventario,
    lote: paginaLote,
    'registrar-lote': paginaRegistrar,
    documentos: paginaDocumentos,
    perfil: paginaPerfil
  });
  PAGINAS[pagina]?.();

  pintarCabecera();

  // demostración: los documentos enviados se aprueban solos al rato, y el consorcio responde
  const revisarTodo = () => {
    revisarAprobaciones();
    REVISIONES.forEach((revisar) => revisar());
  };
  revisarTodo();
  setInterval(revisarTodo, 3000);
}

// guarda, vuelve a dibujar la página y actualiza lo común
function cambio() {
  const guardado = guardarEstado();
  refrescar();
  pintarCabecera();
  pintarEstadoDatos();
  return guardado;
}

// deshacer: se guarda una copia antes del cambio
function conDeshacer(texto, hacer, despues = () => {}) {
  const copia = JSON.stringify(estado);
  hacer();
  cambio();
  despues();
  avisar(texto, {
    texto: 'Deshacer',
    hacer: () => {
      estado = JSON.parse(copia);
      cambio();
      despues();
      avisar('Listo, lo dejamos como estaba.');
    }
  });
}


// =================== ICONOS (relleno sólido, como en figma) ===================
const ICONOS = {
  flecha: ['l', 'M5 12h14 M13 6l6 6-6 6'],
  volver: ['l', 'M19 12H5 M11 18l-6-6 6-6'],
  mas: ['l', 'M12 5v14 M5 12h14'],
  check: ['l', 'M5 12l5 5L20 7'],
  cerrar: ['l', 'M6 6l12 12 M18 6L6 18'],
  descargar: ['l', 'M12 4v11 M7 10l5 5 5-5 M5 20h14'],
  subir: ['l', 'M12 16V4 M7 9l5-5 5 5 M5 20h14'],
  lapiz: ['l', 'M4 20h4L19 9l-4-4L4 16z M13 7l4 4'],
  basura: ['l', 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13'],
  tabla: ['l', 'M4 5h16v14H4z M4 10h16 M4 15h16 M10 5v14'],
  ojo: ['l', 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  buscar: ['f', 'M10.5 3a7.5 7.5 0 0 1 5.9 12.1l5 5-1.4 1.4-5-5A7.5 7.5 0 1 1 10.5 3z M10.5 5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z'],
  campana: ['f', 'M12 2a6 6 0 0 0-6 6c0 6-3 8-3 9.5h18C21 16 18 14 18 8a6 6 0 0 0-6-6z M9.5 19.5a2.5 2.5 0 0 0 5 0z'],
  chat: ['f', 'M5 3h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z'],
  cotizar: ['f', 'M5 3h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M7 7.5v1.8h10V7.5z M7 11.5v1.8h6v-1.8z'],
  caja: ['f', 'M12 2l9 4.5-9 4.5-9-4.5z M3 8.5l8 4v9l-8-4z M21 8.5l-8 4v9l8-4z'],
  documento: ['f', 'M6 2h8l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 1-2z M8 12h8v1.8H8z M8 16h6v1.8H8z'],
  escudo: ['f', 'M12 2l8 3v6c0 5.5-3.5 9.5-8 11-4.5-1.5-8-5.5-8-11V5z M7.5 12l3 3 6-6-1.4-1.4-4.6 4.6-1.6-1.6z'],
  reloj: ['f', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z M11 6v7l5 3 1-1.7-4-2.3V6z'],
  alerta: ['f', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z M11 6.5h2v7h-2z M11 15.5h2v2h-2z'],
  ayuda: ['f', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z M11 16h2v2h-2z M9 9.5a3 3 0 1 1 4 2.8v2.2h-2v-3.7c1 0 2-.5 2-1.3a1 1 0 0 0-2 0z'],
  hoja: ['f', 'M21 3c0 12-6 16-12 16-1.5 0-2.5-.3-3.5-.8L3.5 21 2 20l2.5-3C3 9 9 3 21 3z'],
  globo: ['f', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z M4 11h4c.2-2.5.8-4.5 1.7-6A8 8 0 0 0 4 11z M20 11a8 8 0 0 0-5.7-6c.9 1.5 1.5 3.5 1.7 6z M4 13a8 8 0 0 0 5.7 6c-.9-1.5-1.5-3.5-1.7-6z M16 13c-.2 2.5-.8 4.5-1.7 6a8 8 0 0 0 5.7-6z M10 11h4c-.2-2.4-.9-4.3-2-5.6-1.1 1.3-1.8 3.2-2 5.6z M10 13c.2 2.4.9 4.3 2 5.6 1.1-1.3 1.8-3.2 2-5.6z'],
  personas: ['f', 'M9 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8z M1.5 20c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5z M17.5 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6z M18 13.5c3 .3 5 2.7 5 6.5h-5c0-2.6-.7-4.8-2-6.2z'],
  usuario: ['f', 'M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z M3.5 21c0-4.5 3.8-7 8.5-7s8.5 2.5 8.5 7z'],
  empresa: ['f', 'M4 3h11v18H4z M7 6v2h2V6z M11 6v2h2V6z M7 10v2h2v-2z M11 10v2h2v-2z M7 14v2h2v-2z M11 14v2h2v-2z M16 9h5v12h-5z'],
  candado: ['f', 'M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10z M9 10h6V7a3 3 0 0 0-6 0z'],
  estrella: ['f', 'M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6l-6.2 3.5 1.4-7L2 9.3l7-.8z'],
  requisitos: ['f', 'M9 2h6v2h4v18H5V4h4z M10.5 16.5l-3-3 1.4-1.4 1.6 1.6 4.6-4.6 1.4 1.4z'],
  camara: ['f', 'M8 4h8l2 3h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2z M12 9.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
  salir: ['f', 'M4 3h8v2H6v14h6v2H4z M14 7l6 5-6 5v-4H9v-2h5z'],
  enviar: ['f', 'M22 2L2 10l8 3.5 3.5 8.5z'],
  ubicacion: ['f', 'M12 2a8 8 0 0 1 8 8c0 5.5-8 12-8 12s-8-6.5-8-12a8 8 0 0 1 8-8z M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  telefono: ['f', 'M5 3h4l2 5-2.5 2a12 12 0 0 0 5.5 5.5l2-2.5 5 2v4a2 2 0 0 1-2 2C10.5 21 3 13.5 3 5a2 2 0 0 1 2-2z'],
  play: ['f', 'M7 4l13 8-13 8z'],
  camion: ['f', 'M2 5h12v10H2z M14 8h4.5l3.5 4.5V15h-8z M6 15.5a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5z M17.5 15.5a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5z'],
  calendario: ['f', 'M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2z M5 9v11h14V9z M7 11h3v3H7z'],
  etiqueta: ['f', 'M3 3h8l10 10-8 8L3 11z M7.5 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z'],
  imagen: ['f', 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z M5 6v11.5l4.5-5 3 3 2.5-2.5 4 4.5V6z M15.5 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z'],
  inicio: ['f', 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z'],
  monedas: ['f', 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z M4 8.5c1.6 1.3 4.6 2 8 2s6.4-.7 8-2V11c0 1.7-3.6 3-8 3s-8-1.3-8-3z M4 13.5c1.6 1.3 4.6 2 8 2s6.4-.7 8-2V16c0 1.7-3.6 3-8 3s-8-1.3-8-3z'],
  barco: ['f', 'M11 2h2v3h4v5l3 1-2.5 7.5c-1.7 0-3.2-.7-4.5-1.7-1.3 1-2.8 1.7-4.5 1.7S5.3 17.8 4 16.8l-.5.4L2 11l3-1V5h6z M7 7v2.3l5-1.6 5 1.6V7z M2 20c1.7 0 3.2-.6 4.5-1.6 1.3 1 2.8 1.6 4.5 1.6s3.2-.6 4.5-1.6c1.3 1 2.8 1.6 4.5 1.6v2c-1.6 0-3.2-.5-4.5-1.3-1.3.8-2.9 1.3-4.5 1.3s-3.2-.5-4.5-1.3C5.2 21.5 3.6 22 2 22z'],
  termometro: ['f', 'M10 2h4v11.3a4.5 4.5 0 1 1-4 0z M11.5 9v5.3a2.5 2.5 0 1 0 1 0V9z'],
  correo: ['f', 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M4 7.4V17h16V7.4l-8 5.3z M5.6 7l6.4 4.2L18.4 7z'],
  enlace: ['l', 'M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7L12 6.3 M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.6-1.6'],
  grafico: ['f', 'M3 3h2v16h16v2H3z M7 12h3v5H7z M12 7h3v10h-3z M17 10h3v7h-3z'],
  mapa: ['f', 'M9 3l6 2 6-2v16l-6 2-6-2-6 2V5z M10 5.4v12.2l4 1.3V6.7z']
};

// los símbolos van dentro de la página para poder usar <use href="#i-...">
function inyectarIconos() {
  const simbolos = Object.entries(ICONOS).map(([nombre, [tipo, d]]) => tipo === 'l'
    ? `<symbol id="i-${nombre}" viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>`
    : `<symbol id="i-${nombre}" viewBox="0 0 24 24"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></symbol>`).join('');
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${simbolos}</svg>`);
}

const icono = (nombre, clase = '') => `<svg class="icono ${clase}" aria-hidden="true"><use href="#i-${nombre}"></use></svg>`;


// =================== PIEZAS QUE SE REPITEN ===================
const iniciales = (texto) => String(texto || 'N').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const primerNombre = () => (cuenta.nombre || cuenta.empresa || 'productor').split(' ')[0];
const chipEstado = (texto, tono, clase = '') => `<span class="estado estado-${tono} ${clase}">${esc(texto)}</span>`;

function barra(valor, total, clase = '') {
  const pct = total ? Math.min(100, Math.round((valor / total) * 100)) : 0;
  return `<span class="barra ${clase}" role="img" aria-label="${pct} %"><span class="barra-relleno" style="width:${pct}%"></span></span>`;
}

// botón para resolver un pendiente (subir, ir a otra sección o enlace)
function botonPendiente(p, clase = 'btn-blanco') {
  const extra = `${p.lote ? ` data-lote="${p.lote}"` : ''}${p.documento ? ` data-documento="${p.documento}"` : ''} data-leer="${p.id}"`;
  if (p.subir) return `<button type="button" class="btn ${clase} btn-chico" data-subir="${p.subir}"${extra}>${esc(p.accion)}</button>`;
  if (p.enlace) return `<a class="btn ${clase} btn-chico" href="${p.enlace}"${extra}>${esc(p.accion)}</a>`;
  return `<a class="btn ${clase} btn-chico" href="${p.pagina ?? 'pedidos'}.html"${extra}>${esc(p.accion)}</a>`;
}

function descargarTexto(nombre, texto) {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([texto], { type: 'text/plain' }));
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

function descargarEjemplo(archivo, detalle) {
  descargarTexto(`${archivo.replace(/\.[a-z]+$/i, '')}.txt`,
    `NEXO EXPORT · Copia de ejemplo\n\nArchivo: ${archivo}\n${detalle}\n\nEste archivo es una demostración; el original queda guardado cuando exista el servidor.`);
}

// valida un archivo adjunto; devuelve el mensaje de error o ''
function revisarArchivo(archivo) {
  if (!archivo) return 'No elegiste ningún archivo.';
  if (!/\.(pdf|jpe?g|png)$/i.test(archivo.name)) return 'Ese formato no sirve. Sube un PDF, JPG o PNG.';
  if (archivo.size > 10 * 1024 * 1024) return 'El archivo pesa más de 10 MB. Prueba con una foto o un PDF más liviano.';
  if (!archivo.size) return 'El archivo está vacío. Elige otro.';
  return '';
}

const pesoArchivo = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`);

// reduce una foto para que entre en el navegador (máx. 720 px)
function reducirFoto(archivo, lado = 720) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const imagen = new Image();
    imagen.onload = () => {
      const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.round(imagen.width * escala);
      lienzo.height = Math.round(imagen.height * escala);
      lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
      URL.revokeObjectURL(url);
      resolver(lienzo.toDataURL('image/jpeg', 0.72));
    };
    imagen.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('imagen')); };
    imagen.src = url;
  });
}

function revisarFoto(archivo) {
  if (!/^image\/(jpeg|png)$/.test(archivo.type) && !/\.(jpe?g|png)$/i.test(archivo.name)) return `“${archivo.name}” no es una foto JPG o PNG.`;
  if (archivo.size > 10 * 1024 * 1024) return `“${archivo.name}” pesa más de 10 MB.`;
  return '';
}

// pasos para recibir el primer pedido (Inicio, Primeros pasos y el menú)
const PASOS = [
  { id: 'cuenta', titulo: 'Cuenta verificada', texto: 'Tu correo y tus datos están confirmados.', hecho: () => true },
  {
    id: 'senasa', titulo: 'Sube tu registro SENASA', texto: 'Es el requisito mínimo para entrar a un consorcio.',
    hecho: () => documento('senasa')?.estado !== 'pendiente',
    etiqueta: () => (documento('senasa')?.estado === 'revision' ? ['En revisión', 'info'] : ['Hecho', 'ok']),
    accion: (clase) => `<button type="button" class="btn ${clase}" data-subir="certificado" data-tipo="senasa">Subir documento ${icono('flecha')}</button>`
  },
  {
    id: 'lote', titulo: 'Registra tu primer lote', texto: 'Parcela, producto, fecha y peso.', hecho: () => estado.lotes.length > 0,
    accion: (clase) => `<a class="btn ${clase}" href="registrar-lote.html">Registrar lote ${icono('flecha')}</a>`
  },
  {
    id: 'consorcio', titulo: 'Elige cómo exportar', texto: 'Únete a un consorcio o forma el tuyo.', hecho: () => Boolean(estado.consorcio),
    etiqueta: () => ['Hecho', 'ok'],
    accion: (clase) => (estado.solicitudes.some((s) => s.estado === 'curso') || estado.formacion?.estado === 'formacion'
      ? `<a class="btn ${clase}" href="invitaciones.html">Ver mis trámites ${icono('flecha')}</a>`
      : `<a class="btn ${clase}" href="explorar.html">Explorar consorcios ${icono('flecha')}</a>`)
  }
];
const pasosHechos = () => PASOS.filter((p) => p.hecho()).length;

// cargar la campaña de ejemplo (Primeros pasos y Perfil)
async function cargarEjemplo(despues) {
  const tieneDatos = estado.lotes.length || estado.documentos.some((d) => d.estado !== 'pendiente');
  if (tieneDatos && !await confirmar({
    titulo: '¿Cargar la campaña de ejemplo?',
    texto: 'Reemplaza los lotes y documentos que registraste. Podrás deshacerlo justo después.',
    si: 'Sí, cargar ejemplo', no: 'Volver'
  })) return;
  conDeshacer('Cargamos una campaña de ejemplo.', () => {
    const avisos = estado.avisos;
    estado = { ...estadoEjemplo(cuenta), avisos };
  }, despues);
}


// =================== CABECERA Y MENÚS ===================
const CAMPOS_PERFIL = [
  ['nombre', 'tu nombre', () => cuenta.nombre], ['correo', 'tu correo', () => cuenta.correo], ['celular', 'tu celular', () => cuenta.celular],
  ['empresa', 'la razón social', () => cuenta.empresa], ['rubro', 'tu rubro', () => cuenta.rubro],
  ['producto', 'tu producto principal', () => estado.produccion.producto], ['capacidad', 'tu capacidad mensual', () => estado.produccion.capacidad],
  ['parcelas', 'tus parcelas', () => estado.produccion.parcelas.length], ['distrito', 'tu distrito', () => estado.produccion.distrito],
  ['temporada', 'tu temporada de cosecha', () => estado.produccion.temporada]
];

function completitud() {
  const llenos = CAMPOS_PERFIL.filter(([, , valor]) => String(valor() ?? '').trim() && String(valor()) !== '0').length;
  return Math.round((llenos / CAMPOS_PERFIL.length) * 100);
}

function prepararCabecera() {
  const toggle = $('.nav-toggle');
  const menu = $('#menu-panel');
  const botonPerfil = $('.avatar-boton');
  const menuPerfil = $('#menu-perfil');

  function setMenu(abierto) {
    toggle.setAttribute('aria-expanded', String(abierto));
    toggle.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    menu.classList.toggle('is-open', abierto);
  }

  function setPerfil(abierto) {
    botonPerfil.setAttribute('aria-expanded', String(abierto));
    menuPerfil.hidden = !abierto;
  }

  toggle.addEventListener('click', () => {
    setPerfil(false);
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });

  botonPerfil.addEventListener('click', () => {
    setMenu(false);
    setPerfil(menuPerfil.hidden);
    if (!menuPerfil.hidden) $('a, button', menuPerfil).focus();
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.panel-header')) { setMenu(false); setPerfil(false); }
    if (e.target.closest('#menu-perfil a, #menu-perfil button')) setPerfil(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!menuPerfil.hidden) { setPerfil(false); botonPerfil.focus(); }
    if (menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });

  $('#cerrar-sesion').addEventListener('click', () => {
    cerrarSesion();
    location.href = '../index.html';
  });
}

function pintarCabecera() {
  $$('[data-inicial]').forEach((el) => { el.textContent = iniciales(cuenta.nombre || cuenta.empresa)[0]; });
  $('.menu-perfil-nombre').textContent = cuenta.nombre || cuenta.empresa;
  $('.menu-perfil-detalle').textContent = `Exportador · Perfil al ${completitud()} %`;
  $('.menu-perfil .barra-relleno').style.width = `${completitud()}%`;
  const faltan = PASOS.length - pasosHechos();
  $('.menu-pasos').textContent = faltan ? `Te ${faltan === 1 ? 'falta 1 paso' : `faltan ${faltan} pasos`} para tu primer pedido` : 'Completaste todos los pasos';

  const sinLeer = notificaciones().filter((n) => !estado.leidas.includes(n.id)).length;
  const insignia = $('.insignia');
  insignia.hidden = !sinLeer;
  insignia.textContent = sinLeer;
  $('.btn-notificaciones').setAttribute('aria-label', sinLeer ? `Notificaciones, ${sinLeer} sin leer` : 'Notificaciones');
}


// =================== BARRA DE CONTEXTO ===================
function tiempoDesde(fechaMs) {
  const minutos = Math.floor((Date.now() - fechaMs) / 60000);
  if (minutos < 1) return 'hace un momento';
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  return horas < 24 ? `hace ${horas} h` : `hace ${Math.floor(horas / 24)} d`;
}

function pintarEstadoDatos() {
  $('.estado-datos-texto').textContent = `Datos actualizados ${tiempoDesde(estado.actualizado)}`;
}

function prepararBarra() {
  pintarEstadoDatos();
  setInterval(pintarEstadoDatos, 30000);

  // volver a la pantalla anterior del panel, nunca al login
  $('.btn-volver')?.addEventListener('click', () => {
    const anterior = document.referrer;
    const vieneDelPanel = anterior && /\/exportador\//.test(anterior) && new URL(anterior).origin === location.origin;
    if (vieneDelPanel && history.length > 1) history.back();
    else location.href = 'inicio.html';
  });
}


// =================== AVISOS (toast con acción opcional) ===================
let ocultarAviso = null;

function avisar(texto, accion = null) {
  const aviso = $('.aviso');
  const boton = $('.aviso-accion');
  $('.aviso-texto').textContent = texto;
  boton.hidden = !accion;
  boton.onclick = null;
  if (accion) {
    boton.textContent = accion.texto;
    boton.onclick = () => {
      aviso.classList.remove('is-visible');
      accion.hacer();
    };
  }
  aviso.classList.add('is-visible');
  clearTimeout(ocultarAviso);
  ocultarAviso = setTimeout(() => aviso.classList.remove('is-visible'), accion ? 7000 : 3500);
}

function prepararAvisos() {
  document.addEventListener('click', (e) => {
    const pendiente = e.target.closest('[data-aviso]');
    if (!pendiente) return;
    e.preventDefault();
    avisar(pendiente.dataset.aviso);
  });

  // marcar como leída la notificación que se atendió
  document.addEventListener('click', (e) => {
    const leer = e.target.closest('[data-leer]');
    if (!leer || estado.leidas.includes(leer.dataset.leer)) return;
    estado.leidas.push(leer.dataset.leer);
    guardarEstado(false);
    pintarCabecera();
  });
}


// =================== DIÁLOGOS ===================
function prepararDialogos() {
  $$('dialog').forEach((dialogo) => {
    dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  });

  document.addEventListener('click', (e) => {
    const cerrar = e.target.closest('[data-cerrar]');
    if (cerrar) cerrar.closest('dialog').close();
  });
}

function confirmar({ titulo, texto, si = 'Sí, continuar', no = 'Volver' }) {
  const dialogo = $('#dlg-confirmar');
  $('.confirmar-titulo', dialogo).textContent = titulo;
  $('.confirmar-texto', dialogo).textContent = texto;
  $('.confirmar-si', dialogo).textContent = si;
  $('.confirmar-no', dialogo).textContent = no;
  dialogo.returnValue = '';
  dialogo.showModal();
  return new Promise((resolver) => {
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'si'), { once: true });
  });
}


// =================== CAMPOS Y ERRORES ===================
function marcar(input, mensaje) {
  const campo = input.closest('.campo');
  const ayuda = $('.campo-ayuda', campo);
  if (ayuda.dataset.original === undefined) ayuda.dataset.original = ayuda.textContent;
  campo.classList.toggle('is-error', Boolean(mensaje));
  input.setAttribute('aria-invalid', String(Boolean(mensaje)));
  ayuda.textContent = mensaje || ayuda.dataset.original;
}

// lista de [input, mensaje]; marca todo y enfoca el primer error
function revisar(pares) {
  pares.forEach(([input, mensaje]) => marcar(input, mensaje));
  const malo = pares.find(([, mensaje]) => mensaje);
  malo?.[0].focus();
  return !malo;
}

// cambia el texto de ayuda "normal" de un campo (no el de error)
function ayudaCampo(input, texto) {
  const ayuda = $('.campo-ayuda', input.closest('.campo'));
  ayuda.dataset.original = texto;
  if (!input.closest('.campo').classList.contains('is-error')) ayuda.textContent = texto;
}


// =================== AYUDA ===================
function prepararAyuda() {
  const dialogo = $('#dlg-ayuda');
  const buscador = $('#buscar-ayuda');
  let tema = '';

  function filtrar() {
    const texto = normal(buscador.value.trim());
    let visibles = 0;
    $$('.ayuda-pregunta', dialogo).forEach((item) => {
      const coincide = (!tema || item.dataset.tema === tema) && (!texto || normal(item.textContent).includes(texto));
      item.hidden = !coincide;
      if (coincide) visibles += 1;
    });
    $('.ayuda-vacia', dialogo).hidden = visibles > 0;
  }

  document.addEventListener('click', (e) => {
    const disparador = e.target.closest('.btn-ayuda, [data-abrir-ayuda]');
    if (!disparador) return;
    e.preventDefault();
    if (disparador.dataset.tema) {
      tema = disparador.dataset.tema;
      $$('.ayuda-tema', dialogo).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tema === tema)));
      filtrar();
    }
    dialogo.showModal();
    buscador.focus();
  });

  buscador.addEventListener('input', filtrar);
  $$('.ayuda-tema', dialogo).forEach((boton) => boton.addEventListener('click', () => {
    tema = tema === boton.dataset.tema ? '' : boton.dataset.tema;
    $$('.ayuda-tema', dialogo).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tema === tema)));
    filtrar();
  }));
}


// =================== NOTIFICACIONES ===================
function prepararNotificaciones() {
  const dialogo = $('#dlg-notificaciones');

  function pintar() {
    const lista = notificaciones();
    const sinLeer = lista.filter((n) => !estado.leidas.includes(n.id));
    $('.notif-resumen', dialogo).textContent = sinLeer.length ? `${sinLeer.length} esperan por ti` : 'Estás al día';
    const grupo = (nombre, titulo) => {
      const items = lista.filter((n) => n.grupo === nombre);
      if (!items.length) return '';
      return `<h3 class="notif-grupo">${titulo}</h3><ul class="notif-lista">${items.map((n) => `
        <li class="notif vidrio-foto ${estado.leidas.includes(n.id) ? 'is-leida' : ''}">
          <span class="notif-icono notif-${n.tono}">${icono(n.icono)}</span>
          <div class="notif-texto"><strong>${esc(n.titulo)}</strong><span>${esc(n.texto)}</span></div>
          ${n.accion ? botonPendiente(n, n.tono === 'error' ? 'btn-exportador' : 'btn-blanco') : ''}
        </li>`).join('')}</ul>`;
    };
    $('.notif-contenido', dialogo).innerHTML = (grupo('hacer', 'Por hacer') + grupo('novedad', 'Novedades'))
      || '<p class="vacio-texto">No tienes notificaciones. Te avisaremos cuando algo cambie.</p>';
  }

  $('.btn-notificaciones').addEventListener('click', () => {
    pintar();
    dialogo.showModal();
  });

  $('#leer-todo').addEventListener('click', () => {
    estado.leidas = [...new Set([...estado.leidas, ...notificaciones().map((n) => n.id)])];
    guardarEstado(false);
    pintar();
    pintarCabecera();
  });
}


// =================== BUSCAR (Ctrl K) ===================
const SECCIONES = [
  ['Inicio', 'inicio.html', 'inicio', 'Tu próxima entrega y pendientes'],
  ['Inventario', 'inventario.html', 'caja', 'Tus lotes y capacidad'],
  ['Registrar lote', 'registrar-lote.html', 'mas', 'Nueva cosecha o cosecha estimada'],
  ['Documentos', 'documentos.html', 'escudo', 'Certificados y declaraciones'],
  ['Mi perfil', 'perfil.html', 'usuario', 'Producción, contacto y avisos'],
  ['Primeros pasos', 'primeros-pasos.html', 'requisitos', 'Lo que falta para tu primer pedido'],
  ['Pedidos', 'pedidos.html', 'cotizar', 'Pedidos de importadores por responder'],
  ['Entregas', 'entregas.html', 'camion', 'Citas en el centro de acopio'],
  ['Pagos', 'pagos.html', 'monedas', 'Cuánto cobraste y cuánto falta'],
  ['Lo que ve el importador', 'vista-importador.html', 'ojo', 'Elige qué lotes publicar'],
  ['Mi consorcio', 'consorcio.html', 'personas', 'Tu grupo y quién aporta qué'],
  ['Explorar consorcios', 'explorar.html', 'buscar', 'Únete a otro grupo'],
  ['Formar mi consorcio', 'crear-consorcio.html', 'mas', 'Reúne productores y llenen un contenedor'],
  ['Invitaciones y solicitudes', 'invitaciones.html', 'correo', 'Lo que está por decidirse'],
  ['Contenedor compartido', 'contenedor.html', 'caja', 'Cuánto espacio es tuyo y cuánto cuesta'],
  ['Envíos en consorcio', 'envios.html', 'grafico', 'Gráficos de tus envíos y del grupo'],
  ['Mensajes', 'mensajes.html', 'chat', 'Conversaciones con tu consorcio']
];

function prepararBuscar() {
  const dialogo = $('#dlg-buscar');
  const input = $('#buscar-panel');
  const lista = $('#resultados-busqueda');

  const fuentes = () => [
    ...estado.lotes.map((l) => ({ titulo: `Lote ${l.id}`, texto: `${l.producto} · ${l.parcela} · ${peso(l.kg)} · ${estadoLote(l)[0]}`, enlace: `lote.html?id=${encodeURIComponent(l.id)}`, icono: 'caja' })),
    ...estado.documentos.map((d) => ({ titulo: d.nombre, texto: `${d.detalle} · ${estadoDocumento(d)[0]}`, enlace: `documentos.html#doc-${d.id}`, icono: 'escudo' })),
    ...estado.pedidos.map((p) => ({ titulo: `Pedido ${p.id}`, texto: `${p.importador} · ${peso(p.total)} · tu parte ${peso(p.parte)}`, enlace: `pedido.html?id=${encodeURIComponent(p.id)}`, icono: 'cotizar' })),
    ...CONSORCIOS.map((c) => ({ titulo: c.nombre, texto: `Consorcio · ${c.lugar} · ${c.empresas} empresas`, enlace: `consorcio-detalle.html?id=${c.id}`, icono: 'personas' })),
    ...SECCIONES.map(([titulo, enlace, ic, texto]) => ({ titulo, texto, enlace, icono: ic }))
  ];

  function pintar() {
    const q = normal(input.value.trim());
    const encontrados = fuentes().filter((f) => !q || normal(`${f.titulo} ${f.texto}`).includes(q)).slice(0, 8);
    lista.innerHTML = encontrados.length
      ? encontrados.map((f) => `<li><a class="resultado" href="${f.enlace}">${icono(f.icono)}<span><strong>${esc(f.titulo)}</strong><small>${esc(f.texto)}</small></span>${icono('flecha')}</a></li>`).join('')
      : `<li class="resultado-vacio">No encontramos “${esc(input.value.trim())}”. Prueba con el código del lote, por ejemplo ${esc(estado.lotes[0]?.id ?? 'FDS-014')}.</li>`;
  }

  function abrir() {
    input.value = '';
    pintar();
    dialogo.showModal();
    input.focus();
  }

  $('.atajo-buscar').addEventListener('click', abrir);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!dialogo.open) abrir();
    }
  });
  input.addEventListener('input', pintar);
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    $('.resultado', lista)?.click();
  });
  // si el enlace es de esta misma página (ancla), cerrar la ventana
  lista.addEventListener('click', (e) => {
    const enlace = e.target.closest('a');
    if (!enlace) return;
    const destino = new URL(enlace.href);
    if (destino.pathname === location.pathname && destino.search === location.search) {
      dialogo.close();
      setTimeout(() => $(destino.hash)?.scrollIntoView({ block: 'center' }), 50);
    }
  });
}


// =================== SUBIR DOCUMENTOS ===================
let subida = null;

function prepararSubir() {
  const dialogo = $('#dlg-subir');
  const form = $('#form-subir');
  const c = form.elements;
  const zona = $('#zona-subir');
  const error = $('.doc-error', form);

  document.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-subir]');
    if (!boton) return;
    e.preventDefault();
    const abierto = boton.closest('dialog');
    if (abierto && abierto !== dialogo) abierto.close();
    abrirSubir({ modo: boton.dataset.subir, lote: boton.dataset.lote, documento: boton.dataset.documento, tipo: boton.dataset.tipo });
  });

  function elegir(archivo) {
    const problema = revisarArchivo(archivo);
    error.textContent = problema ? `${problema} Vuelve a intentarlo con “Elegir archivo”.` : '';
    subida.archivo = problema ? null : archivo;
    pintarArchivo();
  }

  ['#subir-foto', '#subir-archivo'].forEach((sel) => $(sel).addEventListener('change', (e) => {
    if (e.target.files[0]) elegir(e.target.files[0]);
    e.target.value = '';
  }));

  zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('is-encima'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('is-encima'));
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    zona.classList.remove('is-encima');
    if (e.dataTransfer.files[0]) elegir(e.dataTransfer.files[0]);
  });

  $('#quitar-archivo').addEventListener('click', () => {
    subida.archivo = null;
    pintarArchivo();
    $('#subir-archivo').click();
  });

  c.tipo.addEventListener('change', () => {
    $('.solo-otro', form).hidden = c.tipo.value !== 'otro';
    c.entidad.value = TIPOS_DOCUMENTO[c.tipo.value]?.entidad ?? '';
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const conFechas = !$('.solo-fechas', form).hidden;
    const hoy = aInput(new Date().toISOString());
    const pares = [];
    if (!$('.solo-otro', form).hidden) pares.push([c.nombre, c.nombre.value.trim().length >= 3 ? '' : 'Escribe el nombre del documento.']);
    if (conFechas) {
      pares.push(
        [c.entidad, c.entidad.value.trim().length >= 2 ? '' : 'Escribe quién lo emitió.'],
        [c.desde, !c.desde.value ? 'Indica cuándo lo emitieron.' : c.desde.value > hoy ? 'La fecha de emisión no puede ser futura.' : ''],
        [c.hasta, !c.hasta.value ? 'Indica cuándo vence.' : c.hasta.value <= hoy ? 'Este certificado ya venció. Sube uno vigente.'
          : c.desde.value && c.hasta.value <= c.desde.value ? 'Debe vencer después de la fecha de emisión.' : '']
      );
    }
    if (!revisar(pares)) return;
    if (!subida.archivo) {
      error.textContent = 'Falta el archivo. Usa “Elegir archivo” o arrastra el PDF aquí.';
      $('#subir-archivo').closest('label').focus();
      return;
    }
    guardarSubida({ entidad: c.entidad.value.trim(), desde: deInput(c.desde.value), hasta: deInput(c.hasta.value), nombre: c.nombre.value.trim(), tipo: c.tipo.value });
    dialogo.close();
  });
}

function abrirSubir({ modo, lote: idLote, documento: idDoc, tipo }) {
  const dialogo = $('#dlg-subir');
  const form = $('#form-subir');
  const c = form.elements;
  form.reset();
  $$('.campo', form).forEach((campo) => { const input = $('input, select', campo); if (input) marcar(input, ''); });
  $('.doc-error', form).textContent = '';

  let d = idDoc && (modo === 'envio' ? estado.envio?.documentos.find((x) => x.id === idDoc) : documento(idDoc));
  // un certificado que ya existe y está aprobado se renueva
  if (modo === 'certificado' && tipo && documento(tipo) && documento(tipo).estado !== 'pendiente') { modo = 'renovar'; d = documento(tipo); }
  subida = { modo, lote: idLote, documento: d?.id, archivo: null };

  let titulo = 'Subir certificado';
  let sub = 'PDF o foto legible del documento completo';
  if (modo === 'declaracion') {
    titulo = `Declaración del lote ${idLote}`;
    sub = 'Origen y cosecha · la firma debe verse completa';
  } else if (modo === 'renovar') {
    titulo = `Renovar ${d.nombre}`;
    sub = `El actual vence el ${fechaMedia(d.hasta)}`;
    c.entidad.value = d.entidad;
    c.desde.value = aInput(new Date().toISOString());
  } else if (modo === 'envio') {
    titulo = d.nombre;
    sub = `Envío ${estado.envio.pedido} · la necesitas para el ${fechaMedia(d.para)}`;
  } else {
    const libres = Object.keys(TIPOS_DOCUMENTO).filter((t) => t === 'otro' || !documento(t) || documento(t).estado === 'pendiente');
    c.tipo.innerHTML = libres.map((t) => `<option value="${t}">${TIPOS_DOCUMENTO[t].nombre}${TIPOS_DOCUMENTO[t].obligatorio ? ' (obligatorio)' : ''}</option>`).join('');
    c.tipo.value = libres.includes(tipo) ? tipo : libres[0];
    c.entidad.value = TIPOS_DOCUMENTO[c.tipo.value].entidad;
  }

  $('#subir-titulo').textContent = titulo;
  $('.subir-sub', form).textContent = sub;
  $('.solo-certificado', form).hidden = modo !== 'certificado';
  $('.solo-otro', form).hidden = !(modo === 'certificado' && c.tipo.value === 'otro');
  $$('.solo-fechas', form).forEach((el) => { el.hidden = !['certificado', 'renovar'].includes(modo); });
  pintarArchivo();
  dialogo.showModal();
}

function pintarArchivo() {
  const form = $('#form-subir');
  const elegido = $('.archivo-elegido', form);
  elegido.hidden = !subida.archivo;
  $('#zona-subir').hidden = Boolean(subida.archivo);
  $('.botones-carga', form).hidden = Boolean(subida.archivo);
  if (subida.archivo) $('.archivo-elegido-nombre', form).textContent = `${subida.archivo.name} · ${pesoArchivo(subida.archivo.size)}`;
}

function guardarSubida(datos) {
  const ahora = new Date().toISOString();
  const archivo = { nombre: subida.archivo.name, peso: pesoArchivo(subida.archivo.size) };
  const { modo } = subida;
  let nombre = '';

  conDeshacer('Enviamos tu documento a revisión. Te avisamos al aprobarlo.', () => {
    if (modo === 'declaracion') {
      const l = lote(subida.lote);
      l.declaracion = { estado: 'revision', archivo, enviado: Date.now() };
      l.historial.unshift({ fecha: ahora, texto: 'Declaración enviada a revisión', detalle: archivo.nombre });
      nombre = `la declaración del lote ${l.id}`;
    } else if (modo === 'renovar') {
      const d = documento(subida.documento);
      d.renovacion = { archivo, entidad: datos.entidad, desde: datos.desde, hasta: datos.hasta, enviado: Date.now() };
      d.historial.unshift({ fecha: ahora, texto: 'Renovación enviada a revisión' });
      nombre = d.nombre;
    } else if (modo === 'envio') {
      const d = estado.envio.documentos.find((x) => x.id === subida.documento);
      Object.assign(d, { estado: 'revision', archivo, enviado: Date.now() });
      nombre = d.nombre;
    } else {
      const tipo = datos.tipo;
      let d = tipo !== 'otro' && documento(tipo);
      if (!d) {
        d = { id: tipo === 'otro' ? `otro-${Date.now()}` : tipo, tipo, nombre: tipo === 'otro' ? datos.nombre : TIPOS_DOCUMENTO[tipo].nombre, detalle: TIPOS_DOCUMENTO[tipo].detalle, historial: [] };
        estado.documentos.push(d);
      }
      Object.assign(d, { estado: 'revision', entidad: datos.entidad, desde: datos.desde, hasta: datos.hasta, archivo, enviado: Date.now() });
      d.historial.unshift({ fecha: ahora, texto: 'Documento subido' });
      nombre = d.nombre;
    }
  });
  return nombre;
}

// demostración: lo enviado se aprueba solo después de unos segundos
function revisarAprobaciones() {
  const listo = (t) => t && Date.now() - t >= REGLAS.revisionSegundos * 1000;
  const ahora = new Date().toISOString();
  const aprobados = [];

  estado.lotes.forEach((l) => {
    if (l.declaracion.estado !== 'revision' || !listo(l.declaracion.enviado)) return;
    l.declaracion.estado = 'aprobada';
    delete l.declaracion.enviado;
    l.historial.unshift({ fecha: ahora, texto: 'Declaración de origen aprobada', detalle: 'Revisada por Nexo Export' });
    aprobados.push(`la declaración del lote ${l.id}`);
  });

  estado.documentos.forEach((d) => {
    if (d.estado === 'revision' && listo(d.enviado)) {
      d.estado = 'aprobado';
      delete d.enviado;
      d.historial.unshift({ fecha: ahora, texto: 'Aprobado por Nexo Export' });
      aprobados.push(`tu ${d.nombre}`);
    }
    if (d.renovacion && listo(d.renovacion.enviado)) {
      const { archivo, entidad, desde, hasta } = d.renovacion;
      Object.assign(d, { archivo, entidad, desde, hasta, estado: 'aprobado' });
      delete d.renovacion;
      d.historial.unshift({ fecha: ahora, texto: 'Renovación aprobada' });
      aprobados.push(`la renovación de tu ${d.nombre}`);
    }
  });

  estado.envio?.documentos.forEach((d) => {
    if (d.estado !== 'revision' || !listo(d.enviado)) return;
    d.estado = 'listo';
    delete d.enviado;
    aprobados.push(`la ${d.nombre.toLowerCase()}`);
  });

  if (!aprobados.length) return;
  estado.novedades = [
    ...aprobados.map((n, i) => ({ id: `apr-${Date.now()}-${i}`, titulo: `Aprobamos ${n}`, texto: 'Ya cuenta para tus entregas.' })),
    ...(estado.novedades ?? [])
  ].slice(0, 10);
  cambio();
  avisar(`Aprobamos ${aprobados.join(' y ')}.`);
}


// =================== INICIO ===================
function paginaInicio() {
  refrescar = () => {
    const region = estado.produccion.distrito.split(',').pop().trim();
    $('#saludo-titulo').textContent = `¡Hola, ${primerNombre()}!`;
    $('#saludo-detalle').textContent = [cuenta.empresa, region, capitalizar(new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }))]
      .filter(Boolean).join(' · ');
    pintarBanner();
    pintarHero();
    pintarAporte();
    pintarIndicadores();
    pintarPendientes();
    pintarCalendario();
  };

  function pintarBanner() {
    const banner = $('#banner-pasos');
    const hechos = pasosHechos();
    banner.hidden = hechos === PASOS.length;
    if (banner.hidden) return;
    const siguiente = PASOS.find((p) => !p.hecho());
    banner.innerHTML = `
      <div class="banner-texto">
        <h2 id="banner-titulo">Te ${PASOS.length - hechos === 1 ? 'falta 1 paso' : `faltan ${PASOS.length - hechos} pasos`} para tu primer pedido</h2>
        <p>Siguiente: ${esc(siguiente.titulo.toLowerCase())}.</p>
      </div>
      <div class="banner-avance"><span>${hechos} de ${PASOS.length}</span>${barra(hechos, PASOS.length)}</div>
      <a class="btn btn-exportador" href="primeros-pasos.html">Continuar ${icono('flecha')}</a>`;
  }

  function pintarHero() {
    const hero = $('#hero-entrega');
    const e = proximaEntrega();
    if (!e) {
      hero.innerHTML = `
        <p class="hero-etiqueta">Tu próxima entrega</p>
        <h2 class="hero-titulo">Aún no tienes entregas programadas</h2>
        <p class="hero-texto">Cuando confirmes tu parte en un pedido, aquí verás el día, el lugar y lo que debes llevar.</p>
        <div class="hero-acciones">
          <a class="btn btn-celeste" href="registrar-lote.html">Registrar un lote ${icono('mas')}</a>
          <a class="btn btn-blanco" href="primeros-pasos.html">Ver primeros pasos ${icono('flecha')}</a>
        </div>`;
      return;
    }
    const lotes = e.lotes.map(lote).filter(Boolean);
    const checks = revisarEntrega(e);
    const listos = checks.filter((x) => x.ok).length;
    const falta = checks.find((x) => !x.ok && x.lote && !x.revision);
    const f = fecha(e.fecha);
    hero.innerHTML = `
      <div class="hero-fila">
        <p class="hero-etiqueta">Tu próxima entrega · Pedido ${esc(e.pedido)}</p>
        ${chipEstado(`${capitalizar(cuandoFalta(e.fecha))}, ${horaDe(e.fecha)} h`, 'aviso', 'pastilla')}
      </div>
      <div class="hero-principal">
        <p class="dia-caja"><small>${f.toLocaleDateString('es-PE', { weekday: 'short' }).replace('.', '')}</small><strong>${f.getDate()}</strong><small>${f.toLocaleDateString('es-PE', { month: 'long' })}</small></p>
        <div>
          <h2 class="hero-titulo">${esc(e.lugar)}</h2>
          <p class="hero-texto">${peso(lotes.reduce((s, l) => s + l.kg, 0))} de ${esc(lotes[0]?.producto ?? 'fruta')} · ${lotes.length === 1 ? 'lote' : 'lotes'} ${lotes.map((l) => esc(l.id)).join(' y ')}</p>
          <p class="hero-texto hero-direccion">${icono('ubicacion')} ${esc(e.direccion)} · Recibe ${esc(e.recibe)}</p>
        </div>
      </div>
      <div class="antes-salir">
        <div class="antes-cabecera"><h3>Antes de salir</h3><span>${listos} de ${checks.length} listo${listos === 1 ? '' : 's'}</span></div>
        <ul class="checks">${checks.map((x) => `
          <li class="${x.ok ? 'is-ok' : x.revision ? 'is-revision' : 'is-falta'}">${icono(x.ok ? 'check' : x.revision ? 'reloj' : 'alerta')}<span>${esc(x.texto)}</span><span class="visualmente-oculto">${x.ok ? ': listo' : x.revision ? ': en revisión' : ': falta'}</span></li>`).join('')}
        </ul>
      </div>
      <div class="hero-acciones">
        ${falta ? `<button type="button" class="btn btn-celeste" data-subir="declaracion" data-lote="${falta.lote}">Adjuntar declaración ${icono('subir')}</button>` : ''}
        <a class="btn btn-blanco" href="entregas.html">Ver detalle de entrega ${icono('flecha')}</a>
      </div>`;
  }

  function pintarAporte() {
    const caja = $('#aporte');
    const e = proximaEntrega();
    const p = e && pedido(e.pedido);
    if (!p || !estado.consorcio) {
      caja.innerHTML = `
        <h2 id="aporte-titulo">Mi aporte</h2>
        <p class="tenue">Aún no aportas a un pedido. Cuando te unas a un consorcio verás aquí cuánto pones tú y cuánto el resto.</p>
        <a class="btn btn-exportador btn-completo" href="${estado.consorcio ? 'consorcio.html' : 'explorar.html'}">${estado.consorcio ? 'Ver mi consorcio' : 'Explorar consorcios'} ${icono('flecha')}</a>`;
      return;
    }
    const lotes = e.lotes.map(lote).filter(Boolean);
    const mio = lotes.reduce((s, l) => s + l.kg, 0);
    const otros = Math.max(0, p.total - mio);
    caja.innerHTML = `
      <h2 id="aporte-titulo">Mi aporte al pedido</h2>
      <p class="aporte-cifra"><strong>${porcentaje(mio, p.total)} %</strong><span>${peso(mio)} de ${peso(p.total)}</span></p>
      <div class="barra-apilada" role="img" aria-label="Tu aporte: ${peso(mio)} de ${peso(p.total)}">
        ${lotes.map((l, i) => `<span class="seg-${i % 2}" style="width:${(l.kg / p.total) * 100}%"></span>`).join('')}
      </div>
      <ul class="aporte-lista">
        ${lotes.map((l, i) => `<li><span class="punto seg-${i % 2}"></span><span><strong>${esc(l.id)}</strong><small>${esc(l.parcela)}</small></span><b>${peso(l.kg)}</b></li>`).join('')}
        <li><span class="punto punto-otros"></span><span><strong>Otras ${estado.consorcio.empresas - 1} empresas</strong><small>${esc(estado.consorcio.nombre)}</small></span><b>${peso(otros)}</b></li>
      </ul>
      <a class="btn btn-exportador btn-completo" href="consorcio.html">Ver mi consorcio ${icono('flecha')}</a>`;
  }

  function pintarIndicadores() {
    const cap = estado.produccion.capacidad;
    const nuevos = pedidosPorResponder();
    const docs = pendientes().filter((p) => p.subir);
    const porVencer = estado.documentos.filter((d) => estadoDocumento(d)[1] === 'aviso');
    const cosecha = proximaCosecha();
    const items = [
      ['caja', peso(kgComprometidos()), 'Comprometidos', cap ? `de ${peso(cap)} de capacidad mensual` : 'Indica tu capacidad en tu perfil'],
      ['cotizar', nuevos.length, 'Pedidos nuevos', nuevos[0] ? `${nuevos[0].id} vence ${cuandoFalta(nuevos[0].vence)}` : 'Sin pedidos por responder'],
      ['documento', docs.length, 'Documentos por atender', porVencer[0] ? `1 vence ${cuandoFalta(porVencer[0].hasta)}` : docs.length ? 'Revísalos en Pendientes' : 'Todo en regla'],
      ['hoja', cosecha ? fechaCorta(cosecha.cosecha) : '—', 'Próxima cosecha', cosecha ? `${cosecha.id} · ${cosecha.parcela}` : 'Registra una cosecha estimada']
    ];
    $('#indicadores').innerHTML = items.map(([ic, valor, titulo, detalle]) => `
      <div class="indicador vidrio">${icono(ic)}<div><strong>${esc(String(valor))}</strong><span>${titulo}</span><small>${esc(detalle)}</small></div></div>`).join('');
  }

  function pintarPendientes() {
    const lista = pendientes();
    $('#pendientes').innerHTML = lista.length
      ? lista.map((p) => `
        <li class="pendiente-item">
          <span class="pendiente-icono">${icono(p.icono)}</span>
          <span class="pendiente-texto"><strong>${esc(p.titulo)}</strong><small>${esc(p.texto)}</small></span>
          ${chipEstado(capitalizar(p.etiqueta), p.tono)}
          ${botonPendiente(p, p.tono === 'error' ? 'btn-exportador' : 'btn-blanco')}
        </li>`).join('')
      : `<li class="vacio-linea">${icono('check')} Estás al día. No tienes pendientes.</li>`;
  }

  function pintarCalendario() {
    const eventos = [
      ...estado.entregas.map((e) => ({ fecha: e.fecha, titulo: `Entrega ${e.pedido}`, texto: `${e.lugar.replace('Centro de acopio', 'Acopio')} · ${horaDe(e.fecha)} h` })),
      ...estado.lotes.filter((l) => l.estimado).map((l) => ({ fecha: l.cosecha, titulo: `Cosecha ${l.id}`, texto: `Parcela ${l.parcela}` })),
      ...estado.documentos.filter((d) => d.hasta && diasHasta(d.hasta) <= 60).map((d) => ({ fecha: d.hasta, titulo: `Vence ${d.nombre.toLowerCase()}`, texto: 'Renueva antes de esta fecha' })),
      ...pedidosPorResponder().map((p) => ({ fecha: p.vence, titulo: `Responder ${p.id}`, texto: `${p.importador} · hasta las ${horaDe(p.vence)} h` }))
    ].filter((x) => diasHasta(x.fecha) >= 0).sort((a, b) => fecha(a.fecha) - fecha(b.fecha)).slice(0, 4);
    $('#calendario').innerHTML = eventos.length
      ? eventos.map((x) => `<li><p class="fecha-caja"><strong>${fecha(x.fecha).getDate()}</strong><small>${fecha(x.fecha).toLocaleDateString('es-PE', { month: 'short' }).replace('.', '')}</small></p><span><strong>${esc(x.titulo)}</strong><small>${esc(x.texto)}</small></span></li>`).join('')
      : '<li class="vacio-linea">Aún no hay fechas en tu campaña. Registra una cosecha estimada para verla aquí.</li>';
  }

  refrescar();
}


// =================== PRIMEROS PASOS ===================
function paginaPrimerosPasos() {
  refrescar = () => {
    const hechos = pasosHechos();
    $('#bienvenida-titulo').textContent = `¡Bienvenido, ${primerNombre()}!`;
    $('.bienvenida .barra-relleno').style.width = `${(hechos / PASOS.length) * 100}%`;
    $('#avance-pasos').textContent = hechos === PASOS.length
      ? '¡Completaste todo! Ya puedes recibir pedidos.'
      : `${hechos} de ${PASOS.length} pasos completados · unos ${(PASOS.length - hechos) * 3} minutos`;

    const actual = PASOS.find((p) => !p.hecho());
    $('#pasos').innerHTML = PASOS.map((p, i) => {
      const hecho = p.hecho();
      const [etiqueta, tono] = p.etiqueta?.() ?? ['Hecho', 'ok'];
      return `<li class="paso ${p === actual ? 'vidrio-celeste is-actual' : 'vidrio'} ${hecho ? 'is-hecho' : ''}"${p === actual ? ' aria-current="step"' : ''}>
        <span class="paso-marca">${hecho ? icono('check') : i + 1}<span class="visualmente-oculto">${hecho ? 'Completado' : 'Pendiente'}</span></span>
        <div><h3>${p.titulo}</h3><p>${p.texto}</p></div>
        ${hecho ? chipEstado(etiqueta, tono, 'pastilla') : p.accion(p === actual ? 'btn-exportador' : 'btn-blanco')}
      </li>`;
    }).join('');

    $('#ejemplo').hidden = estado.ejemplo || estado.lotes.length > 0;
  };

  $('#cargar-ejemplo').addEventListener('click', () => cargarEjemplo());
  refrescar();
}


// =================== INVENTARIO ===================
const FILTROS_LOTES = [
  ['todos', 'Todos', () => true],
  ['asignados', 'Asignados', (l) => l.pedido],
  ['produccion', 'En producción', (l) => l.estimado],
  ['sindeclaracion', 'Sin declaración', (l) => !l.estimado && l.declaracion.estado === 'pendiente'],
  ['disponibles', 'Disponibles', (l) => !l.pedido && !l.estimado]
];

// documentos que necesita un lote: registro SENASA vigente + su declaración
function docsLote(l) {
  const senasa = documento('senasa');
  return [senasa && documentoVigente(senasa), l.declaracion.estado === 'aprobada'].filter(Boolean).length;
}

function tarjetaLote(l) {
  const [texto, tono] = estadoLote(l);
  const enlace = `lote.html?id=${encodeURIComponent(l.id)}`;
  const destino = l.pedido ? `${estado.consorcio?.nombre ?? 'Consorcio'} · ${l.pedido}` : l.publicado ? 'Visible para tu consorcio' : 'Por asignar';
  const docs = docsLote(l);
  let accion = `<a class="btn btn-blanco btn-completo" href="${enlace}">Ver ficha del lote ${icono('flecha')}</a>`;
  if (l.estimado) accion = `<a class="btn btn-celeste btn-completo" href="${pedidosPorResponder().length ? 'pedidos.html' : 'vista-importador.html'}">${pedidosPorResponder().length ? 'Ofrecer a un pedido' : 'Mostrar a importadores'} ${icono('flecha')}</a>`;
  else if (l.declaracion.estado === 'pendiente') accion = `<button type="button" class="btn btn-exportador btn-completo" data-subir="declaracion" data-lote="${esc(l.id)}">Adjuntar declaración ${icono('subir')}</button>`;
  return `<article class="lote-tarjeta vidrio">
    <a class="lote-foto-enlace" href="${enlace}" tabindex="-1" aria-hidden="true">${l.fotos[0] ? `<img class="lote-foto" src="${fotoLote(l.fotos[0])}" alt="" width="320" height="150" loading="lazy">` : `<span class="lote-foto lote-sin-foto">${icono('imagen')}</span>`}</a>
    <div class="lote-cabecera"><h3><a href="${enlace}">${esc(l.id)}</a></h3>${chipEstado(texto, tono, 'pastilla')}</div>
    <p class="lote-sub"><strong>${esc(l.producto)} · Parcela ${esc(l.parcela)}</strong><span>${l.estimado ? 'Cosecha' : 'Cosechado'} ${fechaCorta(l.cosecha)}</span></p>
    <dl class="lote-datos">
      <div><dt>${icono('caja')} Volumen</dt><dd>${peso(l.kg)}${l.estimado ? ' est.' : ''}</dd></div>
      <div><dt>${icono('personas')} Destino</dt><dd>${esc(destino)}</dd></div>
    </dl>
    <div class="lote-docs">
      <p>${l.estimado ? 'Pendiente de cosecha' : `${docs} de 2 documentos`}</p>
      ${barra(l.estimado ? 0.15 : docs, l.estimado ? 1 : 2, l.estimado ? '' : docs === 2 ? 'barra-ok' : '')}
    </div>
    ${accion}
  </article>`;
}

function paginaInventario() {
  let filtro = 'todos';
  let verTabla = false;

  $('#filtros').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filtro]');
    if (!chip) return;
    filtro = chip.dataset.filtro;
    refrescar();
  });
  $('#buscar-lote').addEventListener('input', () => pintarLotes());
  $('#ver-tabla').addEventListener('click', () => {
    verTabla = !verTabla;
    pintarPrevision();
  });

  function pintarCapacidad() {
    const cap = estado.produccion.capacidad;
    const comp = kgComprometidos();
    const cosecha = proximaCosecha();
    const foto = estado.lotes.find((l) => l.fotos[0])?.fotos[0] ?? 'lote-arbol';
    $('#capacidad').innerHTML = `
      <img class="capacidad-foto" src="${fotoLote(foto)}" alt="" width="120" height="100">
      <div class="capacidad-centro">
        ${cap ? `<p class="capacidad-fila"><span>Capacidad mensual comprometida</span><strong>${peso(comp)} de ${peso(cap)}</strong></p>
        ${barra(comp, cap, 'barra-clara')}
        <p>${kgLibres() ? `Tienes ${peso(kgLibres())} libres para nuevos pedidos.` : 'Ya comprometiste toda tu capacidad de este mes.'}</p>`
        : `<p class="capacidad-fila"><span>Capacidad mensual</span></p>
        <p>Indica cuánto produces al mes para saber cuánto puedes comprometer. <a class="enlace enlace-claro" href="perfil.html#produccion">Completar en mi perfil</a></p>`}
      </div>
      <dl class="capacidad-cifras">
        <div><dt>en inventario</dt><dd>${peso(kgInventario())}</dd></div>
        <div><dt>próxima cosecha</dt><dd>${cosecha ? fechaCorta(cosecha.cosecha) : '—'}</dd></div>
      </dl>`;
  }

  function pintarLotes() {
    const [, , condicion] = FILTROS_LOTES.find(([id]) => id === filtro);
    const q = normal($('#buscar-lote').value.trim());
    const lista = estado.lotes.filter(condicion).filter((l) => !q || normal(`${l.id} ${l.parcela} ${l.producto}`).includes(q));
    $('#conteo-lotes').textContent = `${lista.length} ${lista.length === 1 ? 'lote' : 'lotes'}`;

    if (!estado.lotes.length) {
      $('#lotes').innerHTML = `<div class="vacio vidrio vacio-ancho">
        ${icono('caja', 'vacio-icono')}
        <h3>Aún no registras lotes</h3>
        <p>Registra tu primera cosecha, o una estimada, para que tu consorcio cuente con ella.</p>
        <a class="btn btn-exportador" href="registrar-lote.html">Registrar lote ${icono('mas')}</a>
      </div>`;
      return;
    }
    $('#lotes').innerHTML = lista.length ? lista.map(tarjetaLote).join('') : `<div class="vacio vidrio vacio-ancho">
      <h3>No hay lotes con este filtro${q ? ` ni con “${esc($('#buscar-lote').value.trim())}”` : ''}</h3>
      <button type="button" class="btn btn-blanco" id="limpiar-filtros">Ver todos los lotes</button>
    </div>`;
    $('#limpiar-filtros')?.addEventListener('click', () => {
      filtro = 'todos';
      $('#buscar-lote').value = '';
      refrescar();
    });
  }

  function pintarPrevision() {
    const hoy = new Date();
    const meses = [-2, -1, 0, 1, 2, 3].map((d) => new Date(hoy.getFullYear(), hoy.getMonth() + d, 1));
    const delMes = (m) => estado.lotes.filter((l) => fecha(l.cosecha).getMonth() === m.getMonth() && fecha(l.cosecha).getFullYear() === m.getFullYear()).reduce((s, l) => s + l.kg, 0);
    const valores = meses.map((m, i) => (i === 2 ? kgInventario() : estado.prevision.length ? (estado.prevision[i] ?? 0) : delMes(m)));
    const cap = estado.produccion.capacidad;
    const tope = Math.max(...valores, cap, 1) * 1.12;
    const nombreMes = (m) => capitalizar(m.toLocaleDateString('es-PE', { month: 'short' }).replace('.', ''));
    const tipo = (i) => (i < 2 ? 'Cosechado' : i === 2 ? 'Este mes' : 'Previsto');
    const boton = $('#ver-tabla');
    boton.setAttribute('aria-pressed', String(verTabla));
    boton.innerHTML = verTabla ? `${icono('cerrar')} Ver gráfico` : `${icono('tabla')} Ver como tabla`;

    if (valores.every((v) => !v)) {
      $('#grafico').innerHTML = '<p class="vacio-texto">Cuando registres tus cosechas, también las estimadas, verás aquí tu producción de los próximos meses.</p>';
      $('#tabla-prevision').hidden = true;
      boton.hidden = true;
      return;
    }
    boton.hidden = false;
    $('#grafico').hidden = verTabla;
    $('#tabla-prevision').hidden = !verTabla;

    $('#grafico').innerHTML = `
      <div class="grafico" role="img" aria-label="Producción por mes: ${meses.map((m, i) => `${nombreMes(m)} ${peso(valores[i])}`).join(', ')}${cap ? `. Tu capacidad es ${peso(cap)}` : ''}">
        <div class="grafico-columnas">
          ${cap ? `<span class="grafico-capacidad" style="bottom:${(cap / tope) * 100}%"><small>Tu capacidad · ${peso(cap)}</small></span>` : ''}
          ${valores.map((v, i) => `<div class="grafico-columna ${i === 2 ? 'is-actual' : i > 2 ? 'is-futuro' : ''}" title="${nombreMes(meses[i])}: ${peso(v)} (${tipo(i).toLowerCase()})">
            <span class="grafico-valor">${v ? peso(v) : '—'}</span>
            <span class="grafico-barra" style="height:${(v / tope) * 100}%"></span>
          </div>`).join('')}
        </div>
        <div class="grafico-meses" aria-hidden="true">${meses.map((m, i) => `<span${i === 2 ? ' class="is-actual"' : ''}>${nombreMes(m)}</span>`).join('')}</div>
      </div>
      <p class="grafico-leyenda" aria-hidden="true"><span><i class="ley-real"></i>Cosechado</span><span><i class="ley-actual"></i>Este mes</span><span><i class="ley-futuro"></i>Previsto</span>${cap ? '<span><i class="ley-capacidad"></i>Tu capacidad</span>' : ''}</p>`;

    $('#tabla-prevision').innerHTML = `<table class="tabla-exp">
      <caption class="visualmente-oculto">Producción prevista por mes</caption>
      <thead><tr><th scope="col">Mes</th><th scope="col">Volumen</th><th scope="col">Tipo</th><th scope="col">Frente a tu capacidad</th></tr></thead>
      <tbody>${meses.map((m, i) => `<tr><th scope="row">${capitalizar(m.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }))}</th><td>${peso(valores[i])}</td><td>${tipo(i)}</td><td>${cap ? `${porcentaje(valores[i], cap)} %` : '—'}</td></tr>`).join('')}</tbody>
    </table>`;
  }

  refrescar = () => {
    $('#filtros').innerHTML = FILTROS_LOTES.map(([id, nombre, condicion]) => `<button type="button" class="chip chip-chico" data-filtro="${id}" aria-pressed="${id === filtro}">${nombre} · ${estado.lotes.filter(condicion).length}</button>`).join('');
    pintarCapacidad();
    pintarLotes();
    pintarPrevision();
  };
  refrescar();
}


// =================== FICHA DEL LOTE ===================
function paginaLote() {
  const id = parametros.get('id');
  const ficha = $('#ficha');
  let fotoActual = 0;
  let eliminado = false;

  // lista de parcelas para el formulario de edición
  const parcelas = () => [...new Set([...estado.produccion.parcelas.map((p) => p.nombre), ...estado.lotes.map((l) => l.parcela)])];

  refrescar = () => {
    const l = lote(id);
    if (!l) {
      $('#ruta-actual').textContent = eliminado ? 'Lote eliminado' : 'Lote no encontrado';
      ficha.innerHTML = `<div class="vacio vidrio">
        ${icono(eliminado ? 'basura' : 'buscar', 'vacio-icono')}
        <h1 class="vacio-titulo">${eliminado ? `Eliminaste el lote ${esc(id)}` : 'No encontramos este lote'}</h1>
        <p>${eliminado ? 'Si fue un error, puedes recuperarlo con “Deshacer”.' : 'Puede que lo hayas eliminado o que el enlace esté incompleto.'}</p>
        <div class="botones-fila">
          ${eliminado ? `<button type="button" class="btn btn-blanco" id="recuperar-lote">${icono('volver')} Deshacer</button>` : ''}
          <a class="btn btn-exportador" href="inventario.html">Ir a mi inventario ${icono('flecha')}</a>
        </div>
      </div>`;
      $('#recuperar-lote')?.addEventListener('click', () => $('.aviso-accion').click());
      return;
    }

    document.title = `Lote ${l.id} | Nexo Export`;
    $('#ruta-actual').textContent = `Lote ${l.id}`;
    fotoActual = Math.min(fotoActual, Math.max(0, l.fotos.length - 1));
    const [texto, tono] = estadoLote(l);
    const entrega = estado.entregas.find((e) => e.lotes.includes(l.id));
    const parcela = estado.produccion.parcelas.find((p) => p.nombre === l.parcela);
    const senasa = documento('senasa');
    const gap = documento('globalgap');
    const lugar = estado.produccion.distrito.split(',')[0];

    let declaracion = '';
    if (l.estimado) {
      declaracion = `${icono('documento')}<span><strong>Declaración de origen</strong><small>Se adjunta después de cosechar.</small></span>${chipEstado('Tras la cosecha', 'neutro')}`;
    } else if (l.declaracion.estado === 'pendiente') {
      declaracion = `${icono('documento')}<span><strong>Declaración de origen por adjuntar</strong><small>PDF o foto legible, hasta 10 MB.</small></span>
        <button type="button" class="btn btn-exportador" data-subir="declaracion" data-lote="${esc(l.id)}">Adjuntar declaración ${icono('subir')}</button>`;
    } else if (l.declaracion.estado === 'revision') {
      declaracion = `${icono('reloj')}<span><strong>Declaración en revisión</strong><small>${esc(l.declaracion.archivo?.nombre ?? '')} · te avisamos al aprobarla</small></span>${chipEstado('En revisión', 'info')}`;
    } else {
      declaracion = `${icono('escudo')}<span><strong>Declaración de origen aprobada</strong><small>${esc(l.declaracion.archivo?.nombre ?? 'Declaración')} · ${esc(l.declaracion.archivo?.peso ?? '')}</small></span>
        <button type="button" class="btn btn-blanco" id="descargar-declaracion">${icono('descargar')} Descargar</button>`;
    }

    const historial = [
      ...(!l.estimado && l.declaracion.estado === 'pendiente'
        ? [{ fecha: 'Pendiente', texto: 'Declaración de origen', detalle: entrega ? `Adjúntala antes del ${fechaMedia(entrega.fecha)}` : 'Adjúntala antes de entregar', tono: ['Por hacer', 'error'] }]
        : []),
      ...l.historial.map((h) => ({ ...h, fecha: fechaCorta(h.fecha), tono: ['Hecho', 'ok'] }))
    ];

    const trazas = [
      ['Productor', cuenta.empresa],
      ['Parcela', parcela?.hectareas ? `${l.parcela} · ${numero(parcela.hectareas, 1)} ha` : l.parcela],
      ['Registro SENASA', senasa ? estadoDocumento(senasa)[0] : 'Sin subir'],
      ['GlobalGAP', gap && documentoVigente(gap) ? `Vigente hasta ${fecha(gap.hasta).getFullYear()}` : gap ? estadoDocumento(gap)[0] : 'Sin certificado'],
      ['Declaración', l.estimado ? 'Tras la cosecha' : { pendiente: 'Pendiente', revision: 'En revisión', aprobada: 'Aprobada' }[l.declaracion.estado]]
    ];

    ficha.innerHTML = `
      <div class="lote-portada">
        <section class="galeria vidrio" aria-label="Fotos del lote">
          ${l.fotos.length ? `<img class="galeria-principal" src="${fotoLote(l.fotos[fotoActual])}" alt="Foto ${fotoActual + 1} del lote ${esc(l.id)}" width="420" height="270">`
            : `<div class="galeria-principal galeria-vacia">${icono('imagen')}<span>Aún no hay fotos de este lote</span></div>`}
          <ul class="galeria-miniaturas">
            ${l.fotos.map((f, i) => `<li><button type="button" class="miniatura" data-foto="${i}" aria-pressed="${i === fotoActual}" aria-label="Ver foto ${i + 1}"><img src="${fotoLote(f)}" alt="" width="130" height="80" loading="lazy"></button></li>`).join('')}
            ${l.fotos.length < REGLAS.maxFotos ? `<li><button type="button" class="miniatura miniatura-agregar" id="boton-foto">${icono('mas')}<span>Agregar foto</span></button></li>` : ''}
          </ul>
        </section>

        <section class="lote-info vidrio" aria-labelledby="lote-titulo">
          <div class="lote-info-cabecera"><h1 id="lote-titulo">Lote ${esc(l.id)}</h1>${chipEstado(texto, tono, 'pastilla')}</div>
          <p class="lote-info-sub">${esc(l.producto)} de ${esc(l.calidad.toLowerCase())} · Parcela ${esc(l.parcela)}${lugar ? `, ${esc(lugar)}` : ''}</p>
          <dl class="datos-lote">
            <div>${icono('caja')}<dt>Peso neto</dt><dd>${peso(l.kg)}${l.estimado ? ' (estimado)' : ''}</dd></div>
            <div>${icono('calendario')}<dt>${l.estimado ? 'Cosecha prevista' : 'Cosecha'}</dt><dd>${fecha(l.cosecha).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '')}</dd></div>
            <div>${icono('hoja')}<dt>Calibre</dt><dd>${esc(l.calibre || 'Por definir')}</dd></div>
            <div>${icono('camion')}<dt>Destino</dt><dd>${l.pedido ? `${esc(l.pedido)}${entrega ? ` · ${fechaCorta(entrega.fecha)}` : ''}` : 'Por asignar'}</dd></div>
          </dl>
          <div class="declaracion-caja">${declaracion}</div>
          ${l.notas ? `<p class="tenue chico">Nota: ${esc(l.notas)}</p>` : ''}
          <div class="lote-acciones">
            <button type="button" class="btn btn-blanco" id="editar-lote">${icono('lapiz')} Editar lote</button>
            <button type="button" class="btn btn-blanco" id="etiqueta-lote">Descargar etiqueta de jabas ${icono('descargar')}</button>
          </div>
        </section>
      </div>

      <div class="lote-columnas">
        <section class="bloque-vidrio vidrio" aria-labelledby="historial-lote-titulo">
          <div><h2 class="bloque-titulo" id="historial-lote-titulo">Historial del lote</h2><p class="bloque-texto">Cada cambio queda registrado</p></div>
          <ol class="historial-lote">${historial.map((h) => `
            <li><span class="hist-fecha">${esc(h.fecha)}</span><span class="hist-texto"><strong>${esc(h.texto)}</strong><small>${esc(h.detalle ?? '')}</small></span>${chipEstado(...h.tono)}</li>`).join('')}
          </ol>
        </section>
        <section class="trazabilidad vidrio-celeste" aria-labelledby="traza-titulo">
          <h2 id="traza-titulo">Trazabilidad</h2>
          <p>Lo que verá el importador de este lote</p>
          <dl>${trazas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </section>
      </div>`;
  };

  // acciones de la ficha (los botones se vuelven a dibujar, por eso se delega)
  ficha.addEventListener('click', (e) => {
    const l = lote(id);
    const miniatura = e.target.closest('[data-foto]');
    if (miniatura) {
      fotoActual = Number(miniatura.dataset.foto);
      refrescar();
      $(`[data-foto="${fotoActual}"]`).focus();
    }
    if (e.target.closest('#boton-foto')) $('#agregar-foto').click();
    if (e.target.closest('#editar-lote')) abrirEditar(l);
    if (e.target.closest('#etiqueta-lote')) {
      descargarTexto(`Etiqueta_${l.id}.txt`, [
        'NEXO EXPORT · ETIQUETA DE JABAS', '',
        `Lote: ${l.id}`, `Producto: ${l.producto} (${l.calidad})`, `Parcela: ${l.parcela}`,
        `Cosecha: ${fechaMedia(l.cosecha)}`, `Peso neto: ${peso(l.kg)}`, `Productor: ${cuenta.empresa}`, cuenta.ruc ? `RUC: ${cuenta.ruc}` : '',
        l.pedido ? `Pedido: ${l.pedido}` : '', '', 'Imprime una por jaba y pégala en un lado visible.'
      ].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n'));
      avisar('Descargamos la etiqueta del lote.');
    }
    if (e.target.closest('#descargar-declaracion')) descargarEjemplo(l.declaracion.archivo?.nombre ?? `Declaracion_${l.id}.pdf`, `Declaración de origen del lote ${l.id}`);
  });

  $('#agregar-foto').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    const problema = revisarFoto(archivo);
    if (problema) return avisar(problema);
    try {
      const l = lote(id);
      l.fotos.push(await reducirFoto(archivo));
      if (!cambio()) {
        l.fotos.pop();
        cambio();
        return avisar('No queda espacio para más fotos en este navegador. Borra alguna e intenta de nuevo.');
      }
      fotoActual = l.fotos.length - 1;
      refrescar();
      avisar('Agregamos la foto al lote.');
    } catch {
      avisar('No pudimos leer esa foto. Prueba con otra.');
    }
  });

  // ------ editar ------
  const dialogo = $('#dlg-lote');
  const form = $('#form-editar');
  const c = form.elements;
  c.calidad.innerHTML = CALIDADES.map((q) => `<option>${q}</option>`).join('');

  function abrirEditar(l) {
    $('#parcelas', dialogo).innerHTML = parcelas().map((p) => `<option value="${esc(p)}"></option>`).join('');
    $('.editar-sub', dialogo).textContent = `${l.id} · ${l.producto}`;
    c.parcela.value = l.parcela;
    c.cosecha.value = aInput(l.cosecha);
    c.kg.value = l.kg;
    c.calidad.value = l.calidad;
    c.calibre.value = l.calibre;
    $$('input, select', form).forEach((input) => { if (input.closest('.campo')) marcar(input, ''); });
    dialogo.showModal();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const kg = Number(c.kg.value);
    if (!revisar([
      [c.parcela, c.parcela.value.trim() ? '' : 'Escribe el nombre de la parcela.'],
      [c.cosecha, c.cosecha.value ? '' : 'Elige la fecha de cosecha.'],
      [c.kg, !(kg > 0) ? 'Ingresa un peso mayor que 0 kg.' : kg > 50000 ? 'Revisa que el peso esté en kilos (máximo 50 000 kg).' : '']
    ])) return;
    const l = lote(id);
    conDeshacer('Guardamos los cambios del lote.', () => {
      const antes = l.kg;
      const cosecha = deInput(c.cosecha.value);
      const ahoraCosechado = l.estimado && diasHasta(cosecha) <= 0;
      Object.assign(l, { parcela: c.parcela.value.trim(), cosecha, kg, calidad: c.calidad.value, calibre: c.calibre.value.trim() });
      if (ahoraCosechado) l.estimado = false;
      const detalle = antes !== kg ? `Peso: ${peso(antes)} → ${peso(kg)}` : 'Datos de cosecha actualizados';
      l.historial.unshift({ fecha: new Date().toISOString(), texto: ahoraCosechado ? 'Cosecha confirmada' : 'Lote editado', detalle });
    });
    dialogo.close();
  });

  $('#eliminar-lote').addEventListener('click', async () => {
    const l = lote(id);
    dialogo.close();
    const ok = await confirmar({
      titulo: `¿Eliminar el lote ${l.id}?`,
      texto: l.pedido ? `Está asignado al pedido ${l.pedido}. Tu consorcio dejará de contar con estos ${peso(l.kg)}.` : 'Se borrará con su historial y sus fotos.',
      si: 'Sí, eliminar', no: 'Volver'
    });
    if (!ok) return;
    eliminado = true;
    conDeshacer(`Eliminaste el lote ${l.id}.`, () => {
      estado.lotes = estado.lotes.filter((x) => x.id !== l.id);
      estado.entregas.forEach((ent) => { ent.lotes = ent.lotes.filter((x) => x !== l.id); });
    });
  });

  refrescar();
}


// =================== REGISTRAR LOTE ===================
function paginaRegistrar() {
  const form = $('#form-lote');
  const c = form.elements;
  let fotos = [];
  let creado = null;
  let tocado = false;

  const siguienteCodigo = () => {
    let n = estado.siguienteLote;
    const prefijo = prefijoLotes(cuenta.empresa);
    while (lote(`${prefijo}-${String(n).padStart(3, '0')}`)) n += 1;
    return `${prefijo}-${String(n).padStart(3, '0')}`;
  };

  c.producto.innerHTML = PRODUCTOS_EXPORTADOR.map((p) => `<option>${p}</option>`).join('');
  c.calidad.innerHTML = CALIDADES.map((q) => `<option>${q}</option>`).join('');
  $('#parcelas').innerHTML = [...new Set([...estado.produccion.parcelas.map((p) => p.nombre), ...estado.lotes.map((l) => l.parcela)])]
    .map((p) => `<option value="${esc(p)}"></option>`).join('');

  function limpiar() {
    form.reset();
    fotos = [];
    tocado = false;
    c.codigo.value = siguienteCodigo();
    c.producto.value = estado.produccion.producto && PRODUCTOS_EXPORTADOR.includes(estado.produccion.producto) ? estado.produccion.producto : 'Mango Kent';
    c.cosecha.value = aInput(new Date().toISOString());
    $$('.campo', form).forEach((campo) => { const input = $('input, select', campo); if (input) marcar(input, ''); });
  }

  function leerFormulario() {
    return {
      codigo: c.codigo.value, producto: c.producto.value, parcela: c.parcela.value.trim().replace(/\s+/g, ' '),
      cosecha: c.cosecha.value, kg: c.kg.value, calidad: c.calidad.value, calibre: c.calibre.value.trim(),
      notas: c.notas.value.trim(), publicado: c.publicado.checked, fotos
    };
  }

  const datos = () => {
    const d = leerFormulario();
    return { ...d, kg: Number(d.kg) || 0, estimado: Boolean(d.cosecha) && diasHasta(deInput(d.cosecha)) > 0 };
  };

  function vista(nombre) {
    form.dataset.vista = nombre;
    $$('.registro-vista', form).forEach((v) => { v.hidden = v.dataset.vista !== nombre; });
    const orden = ['datos', 'volumen', 'confirmar'];
    const actual = nombre === 'listo' ? 3 : orden.indexOf(nombre);
    $$('#pasos-registro li').forEach((li, i) => {
      li.classList.toggle('is-hecho', i < actual);
      if (i === actual) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
      $('.paso-numero', li).innerHTML = i < actual ? icono('check') : i + 1;
    });
    $('#aviso-borrador').hidden = nombre !== 'datos' || !estado.borradorLote;
    const titulo = $(`.registro-vista[data-vista="${nombre}"] h2`, form);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function pintarVista() {
    const d = datos();
    const inv = kgInventario();
    const cap = estado.produccion.capacidad;
    $('#vista-lote').innerHTML = `
      <img class="vista-foto" src="${fotos[0] ?? fotoLote('lote-mangos')}" alt="" width="340" height="150">
      <h2>${esc(d.codigo)} · ${d.kg ? peso(d.kg) : '— kg'}</h2>
      <p class="tenue">${[d.producto, d.parcela || 'Parcela por definir', d.cosecha ? fechaCorta(deInput(d.cosecha)) : ''].filter(Boolean).map(esc).join(' · ')}${d.estimado ? ' · estimado' : ''}</p>
      <p class="vista-inventario">Con este lote: ${peso(inv + d.kg)} en inventario</p>
      ${barra(inv + d.kg, cap || inv + d.kg || 1, cap && inv + d.kg > cap ? 'barra-aviso' : '')}`;
    ayudaCampo(c.kg, cap ? (kgLibres() ? `Te quedan ${peso(kgLibres())} de capacidad mensual` : 'Ya comprometiste tu capacidad del mes') : 'Peso sin jabas, en kilos');
  }

  function pintarFotos() {
    $('#fotos-previas').innerHTML = fotos.map((f, i) => `<li><img src="${f}" alt="Foto ${i + 1} del lote" width="96" height="72"><button type="button" class="btn-circulo" data-quitar-foto="${i}" aria-label="Quitar foto ${i + 1}">${icono('cerrar')}</button></li>`).join('');
    $('#zona-fotos').hidden = fotos.length >= REGLAS.maxFotos;
    pintarVista();
  }

  async function agregarFotos(archivos) {
    const errores = [];
    for (const archivo of archivos) {
      if (fotos.length >= REGLAS.maxFotos) { errores.push(`Puedes subir hasta ${REGLAS.maxFotos} fotos.`); break; }
      const problema = revisarFoto(archivo);
      if (problema) { errores.push(problema); continue; }
      try { fotos.push(await reducirFoto(archivo)); } catch { errores.push(`No pudimos leer “${archivo.name}”.`); }
    }
    $('#fotos-error').textContent = errores.join(' ');
    tocado = true;
    pintarFotos();
  }

  function validarDatos() {
    const d = datos();
    const dias = d.cosecha ? diasHasta(deInput(d.cosecha)) : 0;
    return revisar([
      [c.parcela, d.parcela.length >= 2 ? '' : 'Escribe el nombre de la parcela.'],
      [c.cosecha, !d.cosecha ? 'Elige la fecha de cosecha.' : dias < -90 ? 'La cosecha no puede ser de hace más de 90 días.' : dias > 180 ? 'Usa una fecha dentro de los próximos 6 meses.' : ''],
      [c.kg, !(d.kg > 0) ? 'Ingresa un peso mayor que 0 kg.' : d.kg > 50000 ? 'Revisa que el peso esté en kilos (máximo 50 000 kg).' : '']
    ]);
  }

  function pintarVolumen() {
    const d = datos();
    const inv = kgInventario();
    const cap = estado.produccion.capacidad;
    const total = inv + d.kg;
    let mensaje = `<p class="nota nota-ok">${icono('check')} Tu volumen está dentro de tu capacidad mensual.</p>`;
    if (!cap) mensaje = `<p class="nota">${icono('alerta')} Aún no indicas tu capacidad mensual. <a class="enlace" href="perfil.html#produccion">Complétala en tu perfil</a> para que te avisemos si te pasas.</p>`;
    else if (total > cap) mensaje = `<p class="nota nota-aviso">${icono('alerta')} Con este lote tu inventario (${peso(total)}) supera tu capacidad mensual de ${peso(cap)}. No es un error: revisa que puedas entregarlo a tiempo o actualiza tu capacidad en tu perfil.</p>`;
    $('#resumen-volumen').innerHTML = `
      <div class="volumen-cifras">
        <div><span>Inventario ahora</span><strong>${peso(inv)}</strong></div>
        <div><span>Este lote</span><strong>${peso(d.kg)}${d.estimado ? ' est.' : ''}</strong></div>
        <div><span>Capacidad mensual</span><strong>${cap ? peso(cap) : 'Sin definir'}</strong></div>
      </div>
      ${barra(total, cap || total, cap && total > cap ? 'barra-aviso' : '')}
      ${mensaje}
      ${d.estimado ? `<p class="nota">${icono('reloj')} La fecha es futura: lo guardamos como cosecha estimada y te pediremos confirmar el peso al cosechar.</p>` : ''}`;
  }

  function pintarResumen() {
    const d = datos();
    const filas = [
      ['Código', d.codigo], ['Producto', `${d.producto} · ${d.calidad}`], ['Parcela', d.parcela],
      ['Cosecha', `${fechaMedia(deInput(d.cosecha))}${d.estimado ? ' (estimada)' : ''}`], ['Peso neto', `${peso(d.kg)}${d.estimado ? ' estimado' : ''}`],
      ['Calibre', d.calibre || 'Por definir'], ['Fotos', fotos.length ? `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}` : 'Sin fotos'],
      ['Tu consorcio lo ve', d.publicado ? 'Sí, como disponible' : 'No, solo tú']
    ];
    $('#resumen-lote').innerHTML = filas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  }

  function crear() {
    const d = datos();
    const nuevo = {
      id: d.codigo, producto: d.producto, parcela: d.parcela, cosecha: deInput(d.cosecha), kg: d.kg, estimado: d.estimado,
      calidad: d.calidad, calibre: d.calibre, pedido: null, fotos: [...fotos], publicado: d.publicado, notas: d.notas,
      declaracion: { estado: 'pendiente', archivo: null },
      historial: [{ fecha: new Date().toISOString(), texto: d.estimado ? 'Lote planificado' : 'Lote registrado', detalle: d.estimado ? 'Peso estimado, se confirma al cosechar' : `Cosecha en parcela ${d.parcela}` }]
    };
    estado.lotes.push(nuevo);
    estado.siguienteLote = Number(d.codigo.split('-').pop()) + 1;
    const borrador = estado.borradorLote;
    estado.borradorLote = null;
    if (!guardarEstado()) {
      // sin espacio: se guarda sin fotos
      nuevo.fotos = [];
      if (!guardarEstado()) {
        estado.lotes.pop();
        estado.borradorLote = borrador;
        avisar('No pudimos guardar el lote: el navegador no tiene espacio. Libera espacio e intenta de nuevo.');
        return;
      }
      avisar('Registramos el lote, pero sin fotos: no había espacio en el navegador.');
    }
    pintarCabecera();
    creado = nuevo;
    tocado = false;
    $('#listo-titulo').textContent = `¡Lote ${nuevo.id} registrado!`;
    $('#listo-texto').textContent = nuevo.estimado
      ? `${peso(nuevo.kg)} estimados de ${nuevo.producto} en ${nuevo.parcela}. Cuando coseches, confirma el peso y adjunta la declaración de origen.`
      : `${peso(nuevo.kg)} de ${nuevo.producto} en ${nuevo.parcela}. Ahora adjunta su declaración de origen para poder entregarlo.`;
    $('#ir-lote').href = `lote.html?id=${encodeURIComponent(nuevo.id)}`;
    vista('listo');
  }

  // ------ eventos ------
  form.addEventListener('input', () => { tocado = true; pintarVista(); });
  form.addEventListener('change', () => pintarVista());

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const actual = form.dataset.vista;
    if (actual === 'datos') {
      if (!validarDatos()) return;
      pintarVolumen();
      vista('volumen');
    } else if (actual === 'volumen') {
      pintarResumen();
      vista('confirmar');
    } else if (actual === 'confirmar') {
      crear();
    }
  });

  form.addEventListener('click', (e) => {
    const ir = e.target.closest('[data-ir]');
    if (ir) vista(ir.dataset.ir);
    const quitar = e.target.closest('[data-quitar-foto]');
    if (quitar) {
      fotos.splice(Number(quitar.dataset.quitarFoto), 1);
      $('#fotos-error').textContent = '';
      pintarFotos();
      $('#fotos-lote').closest('label').focus();
    }
  });

  $('#fotos-lote').addEventListener('change', (e) => {
    agregarFotos([...e.target.files]);
    e.target.value = '';
  });
  const zona = $('#zona-fotos');
  zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('is-encima'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('is-encima'));
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    zona.classList.remove('is-encima');
    agregarFotos([...e.dataTransfer.files]);
  });

  $('#guardar-borrador').addEventListener('click', () => {
    estado.borradorLote = leerFormulario();
    if (!cambio()) {
      estado.borradorLote = { ...leerFormulario(), fotos: [] };
      cambio();
      avisar('Guardamos tu borrador sin las fotos: no había espacio en el navegador.');
    } else {
      avisar('Guardamos tu borrador. Lo retomas cuando quieras.', { texto: 'Ir al inventario', hacer: () => { location.href = 'inventario.html'; } });
    }
    tocado = false;
  });

  $('#descartar-borrador').addEventListener('click', () => {
    const copia = estado.borradorLote;
    estado.borradorLote = null;
    cambio();
    limpiar();
    pintarFotos();
    $('#aviso-borrador').hidden = true;
    avisar('Descartamos el borrador.', {
      texto: 'Deshacer',
      hacer: () => { estado.borradorLote = copia; cambio(); recuperar(); }
    });
  });

  $('#cancelar-lote').addEventListener('click', async (e) => {
    if (!tocado) return;
    e.preventDefault();
    if (await confirmar({ titulo: '¿Salir sin registrar el lote?', texto: 'Perderás lo que escribiste. Si quieres terminar después, usa “Guardar borrador”.', si: 'Salir sin guardar', no: 'Seguir aquí' })) {
      location.href = 'inventario.html';
    }
  });

  $('#otro-lote').addEventListener('click', () => {
    creado = null;
    limpiar();
    pintarFotos();
    vista('datos');
  });

  function recuperar() {
    const b = estado.borradorLote;
    if (!b) return;
    ['producto', 'parcela', 'cosecha', 'kg', 'calidad', 'calibre', 'notas'].forEach((k) => { if (b[k] !== undefined) c[k].value = b[k]; });
    c.publicado.checked = b.publicado !== false;
    fotos = [...(b.fotos ?? [])];
    $('#aviso-borrador').hidden = false;
    pintarFotos();
  }

  window.addEventListener('beforeunload', (e) => {
    if (tocado && !creado) e.preventDefault();
  });

  refrescar = () => { if (form.dataset.vista === 'datos') pintarVista(); };
  limpiar();
  recuperar();
  pintarFotos();
}


// =================== DOCUMENTOS ===================
const FILTROS_DOCS = [
  ['todos', 'Todos', () => true],
  ['vigentes', 'Vigentes', (x) => x.tono === 'ok'],
  ['vencer', 'Por vencer', (x) => x.tono === 'aviso' || (x.tono === 'error' && x.tipo === 'cert' && x.doc.estado !== 'pendiente')],
  ['pendientes', 'Pendientes', (x) => x.pendiente]
];

const POR_QUE = {
  organico: 'Sin él no podrás sumar fruta a pedidos que piden producción orgánica, como algunos de Europa.',
  globalgap: 'Lo piden la mayoría de compradores de la Unión Europea.',
  senasa: 'Sin él no puedes entregar fruta para exportar ni entrar a un consorcio.',
  otro: 'Algunos compradores lo pueden pedir.'
};

function paginaDocumentos() {
  let filtro = 'todos';

  $('#filtros-docs').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filtro]');
    if (!chip) return;
    filtro = chip.dataset.filtro;
    refrescar();
  });

  // todas las tarjetas: certificados + declaraciones que faltan
  function tarjetas() {
    const certs = estado.documentos
      .filter((d) => d.estado !== 'pendiente' || TIPOS_DOCUMENTO[d.tipo]?.obligatorio || d.tipo === 'globalgap')
      .map((d) => {
        const [texto, tono, prioridad] = estadoDocumento(d);
        return { tipo: 'cert', doc: d, texto, tono, prioridad, pendiente: ['pendiente', 'revision'].includes(d.estado) || Boolean(d.renovacion) };
      });
    const decl = estado.lotes.filter((l) => !l.estimado && l.declaracion.estado !== 'aprobada').map((l) => {
      const [texto, tono] = l.declaracion.estado === 'revision' ? ['En revisión', 'info'] : ['Pendiente', 'error'];
      return { tipo: 'decl', lote: l, texto, tono, prioridad: tono === 'error' ? 0.5 : 3, pendiente: true };
    });
    return [...certs, ...decl].sort((a, b) => a.prioridad - b.prioridad);
  }

  function tarjetaCert({ doc: d, texto, tono }) {
    const tipo = TIPOS_DOCUMENTO[d.tipo] ?? TIPOS_DOCUMENTO.otro;
    const dias = d.hasta ? diasHasta(d.hasta) : null;
    let restante = 'Aún no lo subes';
    if (d.estado === 'revision') restante = 'Te avisamos al aprobarlo';
    else if (dias !== null) restante = dias < 0 ? `Venció hace ${-dias} días` : dias > 60 ? `${Math.round(dias / 30)} meses de vigencia restante` : `${dias} ${dias === 1 ? 'día restante' : 'días restantes'}`;
    const total = d.desde && d.hasta ? fecha(d.hasta) - fecha(d.desde) : 1;
    const queda = d.hasta ? Math.max(0, fecha(d.hasta) - Date.now()) : 0;
    const clase = { ok: 'barra-ok', aviso: 'barra-aviso', error: 'barra-error' }[tono] ?? '';

    let principal = `<button type="button" class="btn btn-blanco btn-chico" data-ver="${d.id}">Ver documento ${icono('flecha')}</button>`;
    if (d.estado === 'pendiente') principal = `<button type="button" class="btn btn-exportador btn-chico" data-subir="certificado" data-tipo="${d.tipo}">Subir ${icono('subir')}</button>`;
    else if (!d.renovacion && (tono === 'aviso' || tono === 'error')) principal = `<button type="button" class="btn btn-exportador btn-chico" data-subir="renovar" data-documento="${d.id}">Renovar ${icono('subir')}</button>`;

    return `<article class="doc-tarjeta vidrio" id="doc-${d.id}" tabindex="-1">
      <div class="doc-cabecera">${icono(tipo.icono)}<div><h3>${esc(d.nombre)}</h3><p>${esc(d.detalle)}${d.entidad ? ` · ${esc(d.entidad)}` : ''}</p></div>${chipEstado(texto, tono, 'pastilla')}</div>
      <p class="doc-fila"><strong>${d.hasta ? `Vence el ${fechaMedia(d.hasta)}` : TIPOS_DOCUMENTO[d.tipo]?.obligatorio ? 'Obligatorio para exportar' : 'Opcional'}</strong><span>${restante}</span></p>
      ${barra(queda, total, clase)}
      ${d.renovacion ? `<p class="tenue chico">${icono('reloj')} Renovación enviada: ${esc(d.renovacion.archivo.nombre)}</p>` : ''}
      <div class="doc-acciones">${principal}${d.historial.length ? `<button type="button" class="enlace" data-historial="${d.id}">Historial</button>` : ''}</div>
    </article>`;
  }

  function tarjetaDecl({ lote: l, texto, tono }) {
    const entrega = estado.entregas.find((e) => e.lotes.includes(l.id));
    return `<article class="doc-tarjeta vidrio" id="doc-decl-${esc(l.id)}">
      <div class="doc-cabecera">${icono('documento')}<div><h3>Declaración de lote ${esc(l.id)}</h3><p>Origen y cosecha · ${esc(l.parcela)}</p></div>${chipEstado(texto, tono, 'pastilla')}</div>
      <p class="doc-fila"><strong>${entrega ? `Requerida para el ${fechaMedia(entrega.fecha)}` : 'Requerida antes de entregar'}</strong><span>${l.declaracion.estado === 'revision' ? 'Te avisamos al aprobarla' : 'Aún no adjuntas el archivo'}</span></p>
      ${barra(l.declaracion.estado === 'revision' ? 1 : 0, 2, 'barra-error')}
      <div class="doc-acciones">
        ${l.declaracion.estado === 'pendiente' ? `<button type="button" class="btn btn-exportador btn-chico" data-subir="declaracion" data-lote="${esc(l.id)}">Adjuntar ${icono('subir')}</button>` : ''}
        <a class="enlace" href="lote.html?id=${encodeURIComponent(l.id)}">Ver lote</a>
      </div>
    </article>`;
  }

  function pintarHero() {
    const urgente = pendientes().find((p) => p.subir && p.subir !== 'envio');
    const hero = $('#docs-hero');
    if (!urgente) {
      hero.innerHTML = `
        ${chipEstado('Todo en regla', 'ok', 'pastilla')}
        <h2 class="hero-titulo">Tus documentos están al día</h2>
        <p class="hero-texto">Te avisaremos ${REGLAS.avisoVencimiento} días antes de que venza alguno.</p>
        <div class="hero-acciones"><button type="button" class="btn btn-celeste" data-subir="certificado">Subir otro certificado ${icono('subir')}</button></div>`;
      return;
    }
    const d = urgente.documento && documento(urgente.documento);
    let titulo = urgente.titulo;
    let texto = urgente.texto;
    let accion = 'Subir ahora';
    if (d && d.estado !== 'pendiente') {
      const vencido = diasHasta(d.hasta) < 0;
      titulo = vencido ? `Tu ${d.nombre.toLowerCase()} venció` : `Renueva tu ${d.nombre.toLowerCase()} antes del ${fecha(d.hasta).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' })}`;
      texto = POR_QUE[d.tipo] ?? POR_QUE.otro;
      accion = 'Renovar ahora';
    } else if (d) {
      texto = POR_QUE[d.tipo] ?? texto;
    } else if (urgente.lote) {
      titulo = `Adjunta la declaración del lote ${urgente.lote}`;
      accion = 'Adjuntar ahora';
    }
    hero.innerHTML = `
      ${chipEstado(urgente.etiqueta === 'Urgente' ? 'Urgente' : capitalizar(urgente.etiqueta), urgente.tono, 'pastilla')}
      <h2 class="hero-titulo">${esc(titulo)}</h2>
      <p class="hero-texto">${esc(texto)}</p>
      <div class="hero-acciones">
        ${botonPendiente({ ...urgente, accion }, 'btn-celeste').replace(' btn-chico', '').replace('</button>', ` ${icono('subir')}</button>`)}
        <button type="button" class="btn btn-blanco" data-abrir-ayuda data-tema="documentos">Ver requisitos ${icono('flecha')}</button>
      </div>`;
  }

  function pintarListo() {
    const certs = estado.documentos.filter((d) => d.estado !== 'pendiente' || TIPOS_DOCUMENTO[d.tipo]?.obligatorio);
    const lotes = estado.lotes.filter((l) => !l.estimado);
    const total = certs.length + lotes.length;
    const bien = certs.filter(documentoVigente).length + lotes.filter((l) => l.declaracion.estado === 'aprobada').length;
    const vigente = (t) => documento(t) && documentoVigente(documento(t));
    $('#listo-exportar').innerHTML = `
      <h2 id="listo-titulo">Listo para exportar</h2>
      <p class="aporte-cifra"><strong>${bien} de ${total}</strong><span>documentos en regla</span></p>
      ${barra(bien, total, bien === total ? 'barra-ok' : '')}
      <ul class="destinos">${DESTINOS.map((dest) => {
        const faltan = dest.piden.filter((t) => !vigente(t));
        return `<li>${icono('globo')}<span><strong>${dest.nombre}</strong><small>Pide ${dest.piden.map((t) => TIPOS_DOCUMENTO[t].nombre.replace('Certificado ', '')).join(' y ')}</small></span>${faltan.length ? chipEstado(`Te falta ${faltan.length}`, 'error') : chipEstado('Cumples', 'ok')}</li>`;
      }).join('')}</ul>`;
  }

  function pintarTablas() {
    const filas = estado.lotes.map((l) => {
      const entrega = estado.entregas.find((e) => e.lotes.includes(l.id));
      let estadoTexto = ['Por adjuntar', 'error'];
      let accion = `<button type="button" class="btn btn-blanco btn-chico" data-subir="declaracion" data-lote="${esc(l.id)}">Adjuntar</button>`;
      if (l.estimado) {
        estadoTexto = ['Tras la cosecha', 'neutro'];
        accion = `<button type="button" class="btn btn-blanco btn-chico" data-recordar="${esc(l.id)}" aria-pressed="${Boolean(l.recordar)}">${l.recordar ? `${icono('check')} Te avisaremos` : 'Recordarme'}</button>`;
      } else if (l.declaracion.estado === 'revision') {
        estadoTexto = ['En revisión', 'info'];
        accion = '<span class="tenue chico">Esperando</span>';
      } else if (l.declaracion.estado === 'aprobada') {
        estadoTexto = ['Aprobada', 'ok'];
        accion = `<button type="button" class="btn btn-blanco btn-chico" data-descargar-decl="${esc(l.id)}">Ver</button>`;
      }
      return `<tr><th scope="row"><a class="enlace" href="lote.html?id=${encodeURIComponent(l.id)}">${esc(l.id)}</a></th><td>${esc(l.parcela)} · ${peso(l.kg)}${l.estimado ? ' est.' : ''}</td><td>${entrega ? fechaCorta(entrega.fecha) : 'Por asignar'}</td><td>${chipEstado(...estadoTexto)}</td><td>${accion}</td></tr>`;
    });
    $('#tabla-declaraciones').innerHTML = filas.length
      ? `<table class="tabla-exp"><thead><tr><th scope="col">Lote</th><th scope="col">Parcela</th><th scope="col">Entrega</th><th scope="col">Estado</th><th scope="col">Acción</th></tr></thead><tbody>${filas.join('')}</tbody></table>`
      : '<p class="vacio-texto">Aún no tienes lotes. Cuando registres uno, aquí verás su declaración. <a class="enlace" href="registrar-lote.html">Registrar lote</a></p>';

    $('#bloque-envio').hidden = !estado.envio;
    if (!estado.envio) return;
    $('#envio-titulo').textContent = `Documentos del envío ${estado.envio.pedido}`;
    $('#tabla-envio').innerHTML = `<table class="tabla-exp"><thead><tr><th scope="col">Documento</th><th scope="col">Quién lo prepara</th><th scope="col">Para cuándo</th><th scope="col">Estado</th><th scope="col">Acción</th></tr></thead><tbody>
      ${estado.envio.documentos.map((d) => {
        const [texto, tono] = ESTADO_ENVIO_DOC[d.estado];
        const accion = d.quien === 'Tú' && d.estado === 'adjuntar' ? `<button type="button" class="btn btn-exportador btn-chico" data-subir="envio" data-documento="${d.id}">Adjuntar</button>`
          : d.estado === 'listo' ? `<button type="button" class="btn btn-blanco btn-chico" data-descargar-envio="${d.id}">Ver</button>` : '<span class="tenue chico">—</span>';
        return `<tr><th scope="row">${esc(d.nombre)}</th><td>${esc(d.quien)}</td><td>${fechaCorta(d.para)}</td><td>${chipEstado(texto, tono)}</td><td>${accion}</td></tr>`;
      }).join('')}</tbody></table>`;
  }

  document.addEventListener('click', (e) => {
    const ver = e.target.closest('[data-ver]');
    if (ver) {
      const d = documento(ver.dataset.ver);
      descargarEjemplo(d.archivo?.nombre ?? `${d.nombre}.pdf`, `${d.nombre} · ${d.entidad}\nVigente del ${fechaMedia(d.desde)} al ${fechaMedia(d.hasta)}`);
    }
    const decl = e.target.closest('[data-descargar-decl]');
    if (decl) {
      const l = lote(decl.dataset.descargarDecl);
      descargarEjemplo(l.declaracion.archivo?.nombre ?? `Declaracion_${l.id}.pdf`, `Declaración de origen del lote ${l.id}`);
    }
    const envio = e.target.closest('[data-descargar-envio]');
    if (envio) {
      const d = estado.envio.documentos.find((x) => x.id === envio.dataset.descargarEnvio);
      descargarEjemplo(`${d.nombre.replace(/\s+/g, '_')}_${estado.envio.pedido}.pdf`, `${d.nombre} del envío ${estado.envio.pedido}\nPreparado por: ${d.quien}`);
    }
    const recordar = e.target.closest('[data-recordar]');
    if (recordar) {
      const l = lote(recordar.dataset.recordar);
      l.recordar = !l.recordar;
      cambio();
      avisar(l.recordar ? `Te recordaremos la declaración de ${l.id} después de la cosecha.` : 'Quitamos el recordatorio.');
    }
    const hist = e.target.closest('[data-historial]');
    if (hist) {
      const d = documento(hist.dataset.historial);
      $('#historial-titulo').textContent = `Historial · ${d.nombre}`;
      $('.historial-sub').textContent = d.entidad ? `Emitido por ${d.entidad}` : d.detalle;
      $('#historial-lista').innerHTML = d.historial.map((h) => `<li class="etapa-hecho">${icono('check', 'hist-icono')}<div><strong>${esc(h.texto)}</strong><span>${fechaMedia(h.fecha)}</span></div></li>`).join('');
      $('#dlg-historial').showModal();
    }
  });

  refrescar = () => {
    const todas = tarjetas();
    $('#filtros-docs').innerHTML = FILTROS_DOCS.map(([id, nombre, condicion]) => `<button type="button" class="chip chip-chico" data-filtro="${id}" aria-pressed="${id === filtro}">${nombre} · ${todas.filter(condicion).length}</button>`).join('');
    const [, , condicion] = FILTROS_DOCS.find(([id]) => id === filtro);
    const visibles = todas.filter(condicion);
    $('#docs').innerHTML = visibles.length
      ? visibles.map((x) => (x.tipo === 'cert' ? tarjetaCert(x) : tarjetaDecl(x))).join('')
      : '<div class="vacio vidrio vacio-ancho"><p>No hay documentos con este filtro.</p></div>';
    pintarHero();
    pintarListo();
    pintarTablas();
  };
  refrescar();
  if (location.hash) setTimeout(() => $(location.hash)?.scrollIntoView({ block: 'center' }), 100);
}


// =================== PERFIL ===================
function paginaPerfil() {
  const formProd = $('#produccion');
  const formDatos = $('#datos');
  const formEmpresa = $('#empresa');
  const formClave = $('#seguridad');

  formProd.elements.producto.innerHTML = `<option value="">Elige tu producto</option>${PRODUCTOS_EXPORTADOR.map((p) => `<option>${p}</option>`).join('')}`;

  function llenar() {
    const p = estado.produccion;
    const c = formProd.elements;
    c.producto.value = p.producto;
    c.capacidad.value = p.capacidad ? p.capacidad / 1000 : '';
    c.parcelas.value = p.parcelas.map((x) => x.nombre).join(', ');
    c.temporada.value = p.temporada;
    c.distrito.value = p.distrito;
    ['nombre', 'correo', 'celular'].forEach((k) => { formDatos.elements[k].value = cuenta[k] ?? ''; });
    ['empresa', 'ruc', 'rubro'].forEach((k) => { formEmpresa.elements[k].value = cuenta[k] ?? ''; });
    $$('.campo input, .campo select').forEach((input) => marcar(input, ''));
  }

  function pintarResumen() {
    const region = estado.produccion.distrito.split(',').pop().trim();
    $('#perfil-nombre').textContent = cuenta.nombre || cuenta.empresa;
    $('#perfil-detalle').textContent = [cuenta.empresa, 'Productor exportador', region].filter(Boolean).join(' · ');
    $('#perfil-avance').textContent = `${completitud()} %`;
    $('.perfil-avance-exp .barra-relleno').style.width = `${completitud()}%`;
    const falta = CAMPOS_PERFIL.find(([, , valor]) => !String(valor() ?? '').trim() || String(valor()) === '0');
    $('#perfil-sugerencia').textContent = falta ? `Agrega ${falta[1]} para llegar al 100 %.` : '¡Tu perfil está completo!';
    $('#ejemplo-texto').textContent = estado.ejemplo
      ? 'Estás viendo una campaña de ejemplo. Puedes borrarla y empezar con tus propios datos.'
      : 'Carga una campaña de ejemplo para conocer el panel. Reemplaza los lotes y documentos que tengas.';
  }

  refrescar = pintarResumen;

  [formProd, formDatos, formEmpresa].forEach((form) => form.addEventListener('reset', (e) => {
    e.preventDefault();
    llenar();
    avisar('Descartamos los cambios.');
  }));

  formProd.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = formProd.elements;
    const t = c.capacidad.value === '' ? 0 : Number(c.capacidad.value);
    if (!revisar([
      [c.producto, c.producto.value ? '' : 'Elige tu producto principal.'],
      [c.capacidad, Number.isNaN(t) || t < 0 || t > 500 ? 'Escribe la capacidad en toneladas, por ejemplo 4.' : ''],
      [c.distrito, c.distrito.value.trim() && c.distrito.value.trim().length < 3 ? 'Escribe el distrito, por ejemplo Tambogrande, Piura.' : '']
    ])) return;
    const anteriores = estado.produccion.parcelas;
    const parcelas = [...new Set(c.parcelas.value.split(/[,;]/).map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean))]
      .map((nombre) => anteriores.find((p) => normal(p.nombre) === normal(nombre)) ?? { nombre, hectareas: 0 });
    conDeshacer('Guardamos tu producción.', () => {
      Object.assign(estado.produccion, {
        producto: c.producto.value, capacidad: Math.round(t * 1000), parcelas,
        temporada: c.temporada.value.trim(), distrito: c.distrito.value.trim()
      });
    }, llenar);
  });

  const repetido = (campo, valor) => valor && leerCuentas().some((x) => x.id !== cuenta.id && x.perfil === 'exportador' && x[campo] === valor);

  function guardarCuenta(cambios) {
    actualizarCuenta(cuenta.id, cambios);
    Object.assign(cuenta, cambios);
    pintarResumen();
    pintarCabecera();
    avisar('Guardamos tus cambios.');
  }

  formDatos.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = formDatos.elements;
    const correo = c.correo.value.trim() ? limpiarCorreo(c.correo.value) : '';
    const celular = c.celular.value.trim() ? limpiarCelular(c.celular.value) : '';
    if (!revisar([
      [c.nombre, validadores.nombre(c.nombre.value)],
      [c.correo, !correo && !celular ? 'Deja al menos un correo o un celular.'
        : correo ? (validadores.correo(c.correo.value) || (repetido('correo', correo) ? 'Ese correo ya lo usa otra cuenta.' : '')) : ''],
      [c.celular, celular ? (validadores.celular(c.celular.value) || (repetido('celular', celular) ? 'Ese celular ya lo usa otra cuenta.' : '')) : '']
    ])) return;
    guardarCuenta({ nombre: c.nombre.value.trim().replace(/\s+/g, ' '), correo, celular });
  });

  formEmpresa.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = formEmpresa.elements;
    if (!revisar([
      [c.empresa, validadores.empresa(c.empresa.value)],
      [c.rubro, validadores.rubro(c.rubro.value)]
    ])) return;
    guardarCuenta({ empresa: c.empresa.value.trim(), rubro: c.rubro.value.trim() });
  });

  // avisos: se guardan al momento
  $$('#avisos input[type="checkbox"]').forEach((casilla) => {
    casilla.checked = Boolean(estado.avisos[casilla.name]);
    casilla.addEventListener('change', () => {
      estado.avisos[casilla.name] = casilla.checked;
      cambio();
      avisar(casilla.checked ? 'Te avisaremos de esto.' : 'Ya no te avisaremos de esto.');
    });
  });

  // cambiar contraseña
  formClave.addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = formClave.elements;
    const boton = $('[type="submit"]', formClave);
    if (!revisar([
      [c.actual, c.actual.value ? '' : 'Escribe tu contraseña actual.'],
      [c.nueva, validadores.clave(c.nueva.value) || (c.nueva.value && c.nueva.value === c.actual.value ? 'La nueva debe ser distinta a la actual.' : '')],
      [c.repetir, !c.repetir.value ? 'Repite la contraseña nueva.' : c.repetir.value !== c.nueva.value ? 'Las contraseñas no coinciden.' : '']
    ])) return;

    boton.disabled = true;
    try {
      if (await cifrar(c.actual.value, cuenta.sal) !== cuenta.clave) {
        revisar([[c.actual, 'La contraseña actual no es correcta.']]);
        return;
      }
      const sal = crearSal();
      const clave = await cifrar(c.nueva.value, sal);
      actualizarCuenta(cuenta.id, { sal, clave });
      Object.assign(cuenta, { sal, clave });
      formClave.reset();
      avisar('Cambiamos tu contraseña.');
    } finally {
      boton.disabled = false;
    }
  });

  formClave.addEventListener('click', (e) => {
    const boton = e.target.closest('.ver-clave');
    if (!boton) return;
    const input = $('input', boton.parentElement);
    const mostrar = input.type === 'password';
    input.type = mostrar ? 'text' : 'password';
    boton.setAttribute('aria-pressed', String(mostrar));
    boton.setAttribute('aria-label', mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });

  $('#salir-perfil').addEventListener('click', () => {
    cerrarSesion();
    location.href = '../index.html';
  });

  $('#cargar-ejemplo').addEventListener('click', () => cargarEjemplo(llenar));

  $('#vaciar-datos').addEventListener('click', async () => {
    if (!await confirmar({
      titulo: '¿Empezar de cero?',
      texto: 'Borramos tus lotes, documentos y datos de producción de este navegador. Podrás deshacerlo justo después.',
      si: 'Sí, borrar', no: 'Volver'
    })) return;
    conDeshacer('Dejamos tu panel vacío.', () => {
      const avisos = estado.avisos;
      estado = { ...estadoVacio(), avisos };
    }, llenar);
  });

  llenar();
  pintarResumen();
  if (location.hash) $(location.hash)?.scrollIntoView({ block: 'start' });
}


// ------ arranque: solo entra un exportador con sesión ------
if (!cuenta || cuenta.perfil !== 'exportador') {
  location.replace('../acceso/ingresar.html?perfil=exportador');
} else {
  cargarEstado(cuenta);
  // se espera a que carguen también panel-pedidos.js y panel-consorcio.js
  document.addEventListener('DOMContentLoaded', arrancar);
}
