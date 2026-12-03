// ------ panel del importador (usa cuentas.js y datos.js) ------
const pagina = document.body.dataset.pagina;
const parametros = new URLSearchParams(location.search);
const cuenta = cuentaActual();

const $ = (selector, base = document) => base.querySelector(selector);
const $$ = (selector, base = document) => [...base.querySelectorAll(selector)];
const normal = (texto) => String(texto).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

// cada página define qué se vuelve a dibujar cuando cambian los datos
let refrescar = () => {};

function arrancar() {
  inyectarIconos();
  prepararCabecera();
  prepararBarra();
  prepararAvisos();
  prepararFavoritos();
  prepararCotizar();
  prepararAyuda();
  prepararNotificaciones();
  prepararDialogos();

  ({
    inicio: paginaInicio,
    explorar: paginaExplorar,
    cotizaciones: paginaCotizaciones,
    envios: paginaEnvios,
    favoritos: paginaFavoritos,
    perfil: paginaPerfil,
    mired: paginaMiRed,
    mensajes: paginaMensajes,
    consorcio: paginaConsorcio
  })[pagina]?.();

  pintarCabecera();
}

// guarda, vuelve a dibujar la página y actualiza lo común
function cambio() {
  guardarEstado();
  refrescar();
  pintarCabecera();
  pintarFavoritos();
  pintarEstadoDatos();
}


// =================== ICONOS (relleno sólido, como en figma) ===================
const ICONOS = {
  flecha: ['l', 'M5 12h14 M13 6l6 6-6 6'],
  volver: ['l', 'M19 12H5 M11 18l-6-6 6-6'],
  mas: ['l', 'M12 5v14 M5 12h14'],
  menos: ['l', 'M5 12h14'],
  check: ['l', 'M5 12l5 5L20 7'],
  cerrar: ['l', 'M6 6l12 12 M18 6L6 18'],
  abajo: ['l', 'M6 9l6 6 6-6'],
  menu: ['l', 'M4 7h16 M4 12h16 M4 17h16'],
  descargar: ['l', 'M12 4v11 M7 10l5 5 5-5 M5 20h14'],
  subir: ['l', 'M12 16V4 M7 9l5-5 5 5 M5 20h14'],
  deshacer: ['l', 'M9 7L4 12l5 5 M4 12h11a5 5 0 0 1 0 10'],
  comparar: ['l', 'M8 4v16 M4 8l4-4 4 4 M16 20V4 M12 16l4 4 4-4'],
  buscar: ['f', 'M10.5 3a7.5 7.5 0 0 1 5.9 12.1l5 5-1.4 1.4-5-5A7.5 7.5 0 1 1 10.5 3z M10.5 5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z'],
  mic: ['f', 'M12 2a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-7 0v-6A3.5 3.5 0 0 1 12 2z M5 11h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V22h-2v-4.1A7 7 0 0 1 5 11z'],
  campana: ['f', 'M12 2a6 6 0 0 0-6 6c0 6-3 8-3 9.5h18C21 16 18 14 18 8a6 6 0 0 0-6-6z M9.5 19.5a2.5 2.5 0 0 0 5 0z'],
  chat: ['f', 'M5 3h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z'],
  cotizar: ['f', 'M5 3h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M7 7.5v1.8h10V7.5z M7 11.5v1.8h6v-1.8z'],
  barco: ['f', 'M11 2h2v3h5v7l3 1-2.5 6h-13L3 13l3-1V5h5z M8 7v4l4-1.3 4 1.3V7z M3 20.5h18V22H3z'],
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
  guardar: ['f', 'M6 2h12a1 1 0 0 1 1 1v19l-7-4.5L5 22V3a1 1 0 0 1 1-1z'],
  guardarLinea: ['l', 'M6 3h12v18l-6-4-6 4z'],
  estrella: ['f', 'M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6l-6.2 3.5 1.4-7L2 9.3l7-.8z'],
  filtro: ['f', 'M3 4h18l-7 8.5V19l-4 2v-8.5z'],
  monedas: ['f', 'M9 3c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3z M2 8.5c1.5 1.2 4 2 7 2s5.5-.8 7-2V11c0 1.7-3 3-7 3s-7-1.3-7-3z M8 16c1.5.8 3.5 1.2 6 1.2 3.5 0 6.5-.8 8-2V18c0 1.7-3.5 3.5-8 3.5-3.5 0-6-1.5-6-3.5z'],
  requisitos: ['f', 'M9 2h6v2h4v18H5V4h4z M10.5 16.5l-3-3 1.4-1.4 1.6 1.6 4.6-4.6 1.4 1.4z'],
  camara: ['f', 'M8 4h8l2 3h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2z M12 9.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
  salir: ['f', 'M4 3h8v2H6v14h6v2H4z M14 7l6 5-6 5v-4H9v-2h5z'],
  enviar: ['f', 'M22 2L2 10l8 3.5 3.5 8.5z'],
  ubicacion: ['f', 'M12 2a8 8 0 0 1 8 8c0 5.5-8 12-8 12s-8-6.5-8-12a8 8 0 0 1 8-8z M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  telefono: ['f', 'M5 3h4l2 5-2.5 2a12 12 0 0 0 5.5 5.5l2-2.5 5 2v4a2 2 0 0 1-2 2C10.5 21 3 13.5 3 5a2 2 0 0 1 2-2z'],
  video: ['f', 'M4 6h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M16.5 10.5L22 7v10l-5.5-3.5z'],
  play: ['f', 'M7 4l13 8-13 8z'],
  clip: ['l', 'M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7']
};

// los simbolos van dentro de la pagina para poder usar <use href="#i-...">
function inyectarIconos() {
  const simbolos = Object.entries(ICONOS).map(([nombre, [tipo, d]]) => tipo === 'l'
    ? `<symbol id="i-${nombre}" viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>`
    : `<symbol id="i-${nombre}" viewBox="0 0 24 24"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></symbol>`).join('');
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${simbolos}</svg>`);
}

const icono = (nombre, clase = '') => `<svg class="icono ${clase}" aria-hidden="true"><use href="#i-${nombre}"></use></svg>`;


// =================== CABECERA Y MENÚS ===================
const iniciales = (texto) => String(texto || 'N').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const primerNombre = () => (cuenta.nombre || cuenta.empresa || 'importador').split(' ')[0];

const CAMPOS_PERFIL = [['nombre', 'tu nombre'], ['cargo', 'tu cargo'], ['correo', 'tu correo'], ['celular', 'tu celular'],
  ['empresa', 'la razón social'], ['pais', 'tu país'], ['puerto', 'tu puerto habitual'], ['moneda', 'la moneda de pago']];

function completitud() {
  const llenos = CAMPOS_PERFIL.filter(([campo]) => String(cuenta[campo] ?? '').trim()).length;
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

  // tocar fuera o Escape cierran los menús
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
  $$('[data-inicial]').forEach((el) => { el.textContent = iniciales(cuenta.nombre)[0]; });
  $('.menu-perfil-nombre').textContent = cuenta.nombre || cuenta.empresa;
  $('.menu-perfil-detalle').textContent = `Importador · Perfil al ${completitud()} %`;
  $('.menu-perfil .barra-relleno').style.width = `${completitud()}%`;

  const sinLeer = notificaciones().filter((n) => !estado.leidas.includes(n.id)).length;
  const insignia = $('.insignia');
  insignia.hidden = !sinLeer;
  insignia.textContent = sinLeer;
  $('.btn-notificaciones').setAttribute('aria-label', sinLeer ? `Notificaciones, ${sinLeer} sin leer` : 'Notificaciones');
}


// =================== BARRA DE CONTEXTO ===================
function tiempoDesde(fecha) {
  const minutos = Math.floor((Date.now() - fecha) / 60000);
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

  // volver a la pantalla anterior, sin regresar al login
  $('.btn-volver')?.addEventListener('click', () => {
    const anterior = document.referrer;
    const vieneDelPanel = anterior && !/ingresar|registro|acceso|recuperar/.test(anterior)
      && new URL(anterior).origin === location.origin;
    if (vieneDelPanel && history.length > 1) history.back();
    else location.href = 'inicio.html';
  });

  // atajo Ctrl K para buscar
  const irABuscar = () => {
    if (pagina === 'explorar') $('#q').focus();
    else location.href = 'explorar.html?buscar=1';
  };

  $('.atajo-buscar').addEventListener('click', irABuscar);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      irABuscar();
    }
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
  ocultarAviso = setTimeout(() => aviso.classList.remove('is-visible'), accion ? 6000 : 3200);
}

function prepararAvisos() {
  document.addEventListener('click', (e) => {
    const pendiente = e.target.closest('[data-aviso]');
    if (!pendiente) return;
    e.preventDefault();
    avisar(pendiente.dataset.aviso);
  });
}


// =================== DIÁLOGOS ===================
function prepararDialogos() {
  $$('dialog').forEach((dialogo) => {
    // clic en el fondo oscuro cierra
    dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  });

  document.addEventListener('click', (e) => {
    const cerrar = e.target.closest('[data-cerrar]');
    if (cerrar) cerrar.closest('dialog').close();
  });
}

// confirmación genérica, devuelve una promesa con true / false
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


// =================== PIEZAS QUE SE REPITEN ===================
const ESTADO_ENVIO = {
  preparacion: ['En preparación', 'info'],
  transito: ['En tránsito', 'info'],
  aduana: ['En aduana', 'aviso'],
  observado: ['Observado en aduana', 'error'],
  entregado: ['Entregado', 'ok']
};
const ESTADO_DOCUMENTO = {
  aprobado: ['Aprobado', 'ok'],
  revision: ['En revisión', 'aviso'],
  observado: ['Observado', 'error'],
  pendiente: ['Pendiente', 'info']
};
const TONO_COTIZACION = { solicitada: 'info', propuesta: 'aviso', negociacion: 'info', aceptada: 'ok', cerrada: 'neutro' };

const chipEstado = (texto, tono) => `<span class="estado estado-${tono}">${esc(texto)}</span>`;

function tarjetaProducto(p, dato = 'precio') {
  const guardado = esFavorito('productos', p.id);
  return `<article class="producto vidrio">
    <img class="producto-foto" src="${fotoProducto(p)}" alt="${esc(p.nombre)}" width="290" height="180" loading="lazy">
    <div class="producto-info">
      <div class="producto-fila">
        <h3 class="producto-nombre">${esc(p.nombre)}</h3>
        <button type="button" class="btn-guardar" data-favorito="productos" data-id="${p.id}"
          aria-pressed="${guardado}" aria-label="${guardado ? 'Quitar de' : 'Guardar en'} favoritos: ${esc(p.nombre)}">
          ${icono('guardarLinea', 'si-vacio')}${icono('guardar', 'si-lleno')}
        </button>
      </div>
      <p class="producto-proveedor">por ${esc(p.proveedor)}</p>
    </div>
    <div class="producto-pie">
      <span class="producto-dato">${dato === 'precio'
        ? esc(precioUnidad(p))
        : `${icono('estrella', 'estrella')} ${p.valoracion} <span class="tenue">(${p.resenas})</span>`}</span>
      <button type="button" class="btn btn-azul btn-chico" data-cotizar data-producto="${p.id}">
        Cotizar ${icono('flecha')}
      </button>
    </div>
  </article>`;
}

function avatarConsorcio(c, clase = '') {
  return `<span class="avatar avatar-${c.color} ${clase}" aria-hidden="true">${esc(c.siglas)}</span>`;
}

function barra(valor, total, clase = '') {
  const porcentaje = total ? Math.min(100, Math.round((valor / total) * 100)) : 0;
  return `<span class="barra ${clase}" role="img" aria-label="${porcentaje} %"><span class="barra-relleno" style="width:${porcentaje}%"></span></span>`;
}

function tarjetaConsorcio(c, { comparar = true } = {}) {
  const enComparador = estado.comparar.includes(c.id);
  return `<article class="consorcio vidrio">
    <div class="consorcio-cabecera">
      ${avatarConsorcio(c)}
      <div class="consorcio-nombre">
        <h3>${esc(c.nombre)}</h3>
        <p>${c.empresas} empresas · ${esc(c.region)}</p>
      </div>
      ${c.auditado ? chipEstado('Auditado', 'ok') : chipEstado('En auditoría', 'info')}
    </div>
    <div class="consorcio-capacidad">
      <p><span>Capacidad comprometida</span><strong>${c.comprometido} de ${c.capacidad} t</strong></p>
      ${barra(c.comprometido, c.capacidad)}
      <p class="tenue">${libres(c) ? `${libres(c)} t libres para nuevos pedidos` : 'Sin capacidad libre por ahora'}</p>
    </div>
    <div class="consorcio-pie">
      <a class="btn btn-azul btn-chico" href="consorcio.html?id=${c.id}">Ver perfil</a>
      ${comparar ? `<label class="casilla">
        <input type="checkbox" data-comparar="${c.id}" ${enComparador ? 'checked' : ''}> Comparar
      </label>` : ''}
    </div>
  </article>`;
}

function listaEtapas(etapas, compacta = false) {
  const marca = { hecho: 'check', actual: 'reloj', error: 'alerta', pendiente: 'check' };
  return `<ol class="etapas ${compacta ? 'etapas-compactas' : ''}">${etapas.map((et) => `
    <li class="etapa etapa-${et.estado}">
      <span class="etapa-punto">${icono(marca[et.estado])}</span>
      <span class="etapa-nombre">${esc(et.nombre)}</span>
      <span class="etapa-fecha">${esc(et.fecha)}</span>
      <span class="visualmente-oculto">${{ hecho: 'completada', actual: 'en curso', error: 'con observación', pendiente: 'pendiente' }[et.estado]}</span>
    </li>`).join('')}
  </ol>`;
}

const fotoCotizacion = (c) => c.foto ? `../Imagenes/productos/${c.foto}.jpg` : '../Imagenes/productos/cat-agro.jpg';
const nombreProveedor = (c) => (c.consorcio ? consorcio(c.consorcio).nombre : c.proveedor) || 'Por asignar';


// =================== FAVORITOS (botón guardar en cualquier tarjeta) ===================
function pintarFavoritos() {
  $$('[data-favorito]').forEach((boton) => {
    const guardado = esFavorito(boton.dataset.favorito, boton.dataset.id);
    boton.setAttribute('aria-pressed', String(guardado));
    boton.setAttribute('aria-label', boton.getAttribute('aria-label').replace(/^(Quitar de|Guardar en)/, guardado ? 'Quitar de' : 'Guardar en'));
  });
  $$('[data-comparar]').forEach((casilla) => { casilla.checked = estado.comparar.includes(casilla.dataset.comparar); });
}

function alternarFavorito(tipo, id) {
  const lista = estado.favoritos[tipo];
  const nombre = tipo === 'productos' ? producto(id).nombre : consorcio(id).nombre;
  const posicion = lista.indexOf(id);

  if (posicion === -1) {
    lista.push(id);
    cambio();
    avisar(`${nombre} se guardó en favoritos.`, pagina === 'favoritos' ? null : { texto: 'Ver', hacer: () => { location.href = 'favoritos.html'; } });
    return;
  }

  const comparabaAntes = [...estado.comparar];
  lista.splice(posicion, 1);
  estado.comparar = estado.comparar.filter((x) => x !== id);
  cambio();
  avisar(`Quitaste ${nombre} de favoritos.`, {
    texto: 'Deshacer',
    hacer: () => {
      lista.splice(posicion, 0, id);
      estado.comparar = comparabaAntes;
      cambio();
    }
  });
}

// se pueden comparar hasta 2 consorcios
function alternarComparar(id, casilla) {
  if (!casilla.checked) {
    estado.comparar = estado.comparar.filter((x) => x !== id);
    cambio();
    return;
  }
  if (estado.comparar.length >= 2) {
    casilla.checked = false;
    avisar('Puedes comparar hasta 2 consorcios. Desmarca uno para elegir otro.');
    return;
  }
  estado.comparar.push(id);
  const nuevo = !esFavorito('consorcios', id);
  if (nuevo) estado.favoritos.consorcios.push(id);
  cambio();
  if (pagina !== 'favoritos') {
    avisar(nuevo ? `${consorcio(id).nombre} se guardó para comparar.` : 'Listo para comparar.',
      { texto: 'Ver comparador', hacer: () => { location.href = 'favoritos.html#comparador'; } });
  }
}

function prepararFavoritos() {
  document.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-favorito]');
    if (!boton) return;
    e.preventDefault();
    alternarFavorito(boton.dataset.favorito, boton.dataset.id);
  });

  document.addEventListener('change', (e) => {
    if (e.target.matches('[data-comparar]')) alternarComparar(e.target.dataset.comparar, e.target);
  });
}


// =================== NUEVA COTIZACIÓN ===================
function prepararCotizar() {
  const dialogo = $('#dlg-cotizar');
  const form = $('#form-cotizar');
  const campos = form.elements;

  // productos ordenados y la opción "otro"
  campos.producto.insertAdjacentHTML('beforeend', [...PRODUCTOS]
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('')
    + '<option value="otro">Otro producto…</option>');

  $('.puertos', form).innerHTML = [...PUERTOS, 'otro'].map((puerto) => `
    <label class="chip chip-radio">
      <input type="radio" name="puerto" value="${puerto}">
      ${puerto === 'otro' ? `${icono('mas')} Otro puerto` : `${icono('barco')} ${puerto}`}
    </label>`).join('');

  document.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-cotizar]');
    if (!boton) return;
    e.preventDefault();
    abrirCotizar({ producto: boton.dataset.producto, nombre: boton.dataset.nombre, nota: boton.dataset.nota, volumen: boton.dataset.volumen, puerto: boton.dataset.puerto });
  });

  form.addEventListener('input', () => pintarCotizar());
  form.addEventListener('change', () => pintarCotizar());

  $('.paso-volumen', form).addEventListener('click', (e) => {
    const boton = e.target.closest('[data-paso]');
    if (!boton) return;
    const p = producto(campos.producto.value);
    const paso = p?.unidad === 'unidad' ? 100 : 1;
    const valor = Math.max(0, (Number(campos.volumen.value) || 0) + Number(boton.dataset.paso) * paso);
    campos.volumen.value = valor || '';
    pintarCotizar();
  });

  $('.usar-libre', form).addEventListener('click', () => {
    campos.volumen.value = producto(campos.producto.value).disponible;
    pintarCotizar();
    marcar(campos.volumen, '');
  });

  $('#cot-guardar').addEventListener('click', () => {
    estado.borrador = leerFormularioCotizar();
    cambio();
    dialogo.close();
    avisar('Guardamos tu solicitud. La retomas cuando quieras.');
  });

  $('#cot-editar').addEventListener('click', () => verPasoCotizar('editar'));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.dataset.vista === 'editar') {
      if (validarCotizar()) verPasoCotizar('revisar');
      return;
    }
    enviarCotizacion();
  });
}

function leerFormularioCotizar() {
  const c = $('#form-cotizar').elements;
  return {
    producto: c.producto.value,
    otro: c.otro.value.trim(),
    volumen: c.volumen.value,
    puerto: c.puerto.value,
    puertoOtro: c.puertoOtro.value.trim(),
    notas: c.notas.value.trim()
  };
}

function abrirCotizar({ producto: idProducto, nombre, nota, volumen, puerto } = {}) {
  const dialogo = $('#dlg-cotizar');
  const form = $('#form-cotizar');
  const c = form.elements;
  form.reset();
  $$('.campo', form).forEach((campo) => { const input = $('input, select, textarea', campo); if (input) marcar(input, ''); });

  let recuperado = false;
  if (idProducto) {
    c.producto.value = idProducto;
    if (nombre) c.otro.value = nombre;
    if (nota) c.notas.value = nota;
    if (volumen) c.volumen.value = volumen;
    const radio = puerto && form.querySelector(`[name="puerto"][value="${CSS.escape(puerto)}"]`);
    if (radio) radio.checked = true;
  } else if (estado.borrador) {
    const b = estado.borrador;
    c.producto.value = b.producto;
    c.otro.value = b.otro;
    c.volumen.value = b.volumen;
    if (b.puerto) form.querySelector(`[name="puerto"][value="${CSS.escape(b.puerto)}"]`).checked = true;
    c.puertoOtro.value = b.puertoOtro;
    c.notas.value = b.notas;
    recuperado = true;
  }
  $('.cot-recuperado', form).hidden = !recuperado;
  verPasoCotizar('editar');
  pintarCotizar();
  dialogo.showModal();
  (c.producto.value ? c.volumen : c.producto).focus();
}

function verPasoCotizar(vista) {
  const form = $('#form-cotizar');
  form.dataset.vista = vista;
  $$('[data-vista]', form).forEach((el) => { el.hidden = el.dataset.vista !== vista; });
  if (vista === 'revisar') {
    const d = leerFormularioCotizar();
    const p = producto(d.producto);
    const puerto = d.puerto === 'otro' ? d.puertoOtro : d.puerto;
    const filas = [
      ['Producto', p ? p.nombre : d.otro],
      ['Proveedor', p ? p.proveedor : 'Nexo Export te propone un consorcio'],
      ['Volumen', cantidad(Number(d.volumen), p?.unidad ?? 't')],
      ['Puerto de destino', puerto],
      ['Total referencial', p ? soles(Number(d.volumen) * p.precio) : 'Lo define el consorcio']
    ];
    $('.cot-revision', form).innerHTML = filas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')
      + (d.notas ? `<div><dt>Nota</dt><dd>${esc(d.notas)}</dd></div>` : '');
    $('#cot-enviar').focus();
  }
}

// actualiza la cabecera, unidades y avisos mientras se escribe
function pintarCotizar() {
  const form = $('#form-cotizar');
  const c = form.elements;
  const p = producto(c.producto.value);
  const otro = c.producto.value === 'otro';

  $('.cot-foto', form).src = p ? fotoProducto(p) : '../Imagenes/logo_solo.svg';
  $('.cot-nombre', form).textContent = p ? p.nombre : otro ? (c.otro.value.trim() || 'Producto a medida') : 'Nueva cotización';
  $('.cot-dlg-detalle', form).textContent = p ? `${p.proveedor} · ${precioUnidad(p)}` : 'Elige un producto para ver su precio';
  $('.campo-otro', form).hidden = !otro;
  $('.campo-puerto-otro', form).hidden = c.puerto.value !== 'otro';
  $('.volumen-pregunta', form).textContent = p?.unidad === 'unidad' ? '¿Cuántas unidades necesitas?' : '¿Cuántas toneladas necesitas?';
  $('.volumen-unidad', form).textContent = p?.unidad === 'unidad' ? 'unid.' : 't';
  c.volumen.step = p?.unidad === 'unidad' ? '1' : '0.5';

  // aviso de capacidad sin esperar a enviar
  const v = Number(c.volumen.value);
  const excede = p && v > p.disponible;
  $('.volumen-libre', form).hidden = !excede;
  if (excede) {
    $('.volumen-libre-texto', form).textContent = `Solo quedan ${cantidad(p.disponible, p.unidad)} libres`;
    $('.usar-libre', form).textContent = `Usar ${cantidad(p.disponible, p.unidad)}`;
  }
  c.volumen.closest('.volumen').classList.toggle('is-excede', Boolean(excede));
  form.classList.toggle('is-incompleto', !cotizarCompleto());
}

function erroresCotizar() {
  const c = $('#form-cotizar').elements;
  const p = producto(c.producto.value);
  const v = Number(c.volumen.value);
  return [
    [c.producto, c.producto.value ? '' : 'Elige un producto.'],
    [c.otro, c.producto.value === 'otro' && c.otro.value.trim().length < 3 ? 'Escribe qué producto buscas.' : ''],
    [c.volumen, !c.volumen.value || !(v > 0) ? 'Indica la cantidad que necesitas.'
      : p && v > p.disponible ? `Solo hay ${cantidad(p.disponible, p.unidad)} disponibles. Usa esa cantidad o elige otro producto.` : ''],
    [c.puertoOtro, c.puerto.value === 'otro' && c.puertoOtro.value.trim().length < 3 ? 'Escribe el puerto de destino.' : ''],
    [$('.puertos input', $('#form-cotizar')), c.puerto.value ? '' : 'Elige a qué puerto lo enviamos.']
  ];
}

const cotizarCompleto = () => erroresCotizar().every(([, m]) => !m);

function validarCotizar() {
  return revisar(erroresCotizar().filter(([input]) => !input.closest('[hidden]')));
}

function enviarCotizacion() {
  const d = leerFormularioCotizar();
  const p = producto(d.producto);
  const nueva = {
    id: `c-${Date.now()}`,
    producto: p?.id ?? null,
    titulo: p ? p.nombre : d.otro,
    foto: p ? (p.foto ?? p.id) : null,
    consorcio: p?.consorcio ?? null,
    proveedor: p?.proveedor ?? null,
    volumen: Number(d.volumen),
    unidad: p?.unidad ?? 't',
    precio: null,
    puerto: d.puerto === 'otro' ? d.puertoOtro : d.puerto,
    estado: 'solicitada',
    cosecha: null,
    socios: p?.consorcio ? consorcio(p.consorcio).empresas : null,
    sinLeer: 0,
    requisitos: (p?.certificados.length ? p.certificados : ['SENASA']).map((nombre) => ({ nombre: `Certificado ${nombre}`, listo: false })),
    mensajes: d.notas ? [{ de: 'yo', texto: d.notas, hora: horaActual() }] : []
  };
  estado.cotizaciones.unshift(nueva);
  estado.borrador = null;
  cambio();
  $('#dlg-cotizar').close();
  avisar(`Enviamos tu solicitud de ${nueva.titulo}.`, { texto: 'Ver', hacer: () => { location.href = `cotizaciones.html?id=${nueva.id}`; } });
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

  $$('.btn-ayuda, [data-abrir-ayuda]').forEach((b) => b.addEventListener('click', () => {
    dialogo.showModal();
    buscador.focus();
  }));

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
          <span class="notif-icono notif-${n.tipo}">${icono(n.icono)}</span>
          <div class="notif-texto">
            <strong>${esc(n.titulo)}</strong>
            <span>${esc(n.texto)}</span>
          </div>
          ${n.enlace ? `<a class="btn ${n.tipo === 'error' ? 'btn-rojo' : 'btn-azul'} btn-chico" href="${n.enlace}" data-leer="${n.id}">${esc(n.accion)} ${icono('flecha')}</a>` : ''}
        </li>`).join('')}</ul>`;
    };
    $('.notif-contenido', dialogo).innerHTML = (grupo('hacer', 'Por hacer') + grupo('novedad', 'Novedades'))
      || '<p class="vacio-texto">No tienes notificaciones. Te avisaremos cuando algo cambie.</p>';
  }

  $('.btn-notificaciones').addEventListener('click', () => {
    pintar();
    dialogo.showModal();
  });

  dialogo.addEventListener('click', (e) => {
    const enlace = e.target.closest('[data-leer]');
    if (!enlace) return;
    estado.leidas.push(enlace.dataset.leer);
    guardarEstado(false);
  });

  $('#leer-todo').addEventListener('click', () => {
    estado.leidas = [...new Set([...estado.leidas, ...notificaciones().map((n) => n.id)])];
    guardarEstado(false);
    pintar();
    pintarCabecera();
  });
}


// =================== BÚSQUEDA POR VOZ (si el navegador la permite) ===================
function prepararVoz(boton, alOir, alCambiarEstado = () => {}) {
  const Reconocedor = window.SpeechRecognition || window.webkitSpeechRecognition;
  boton.addEventListener('click', () => {
    if (!Reconocedor) {
      avisar('Tu navegador no permite buscar por voz. Escribe lo que buscas.');
      return alOir('');
    }
    const oyente = new Reconocedor();
    oyente.lang = 'es-PE';
    oyente.interimResults = false;
    oyente.addEventListener('start', () => alCambiarEstado('escuchando'));
    oyente.addEventListener('end', () => alCambiarEstado(''));
    oyente.addEventListener('error', (e) => {
      alCambiarEstado('');
      avisar(e.error === 'not-allowed' ? 'Necesitamos permiso para usar el micrófono.' : 'No te escuchamos bien, intenta de nuevo.');
    });
    oyente.addEventListener('result', (e) => alOir(e.results[0][0].transcript.trim()));
    oyente.start();
  });
}


// =================== INICIO ===================
function paginaInicio() {
  $('#saludo-titulo').textContent = `¡Hola, ${primerNombre()}!`;

  const selector = $('#envio-elegido');
  selector.addEventListener('change', () => pintarAvance());

  function pintarAvance() {
    const e = envio(selector.value);
    if (!e) return;
    const hechas = e.etapas.filter((et) => et.estado === 'hecho').length;
    $('#avance-numero').textContent = `${e.avance}%`;
    $('#avance-texto').textContent = `Avance del envío · ${hechas} de ${e.etapas.length} etapas`;
  }

  refrescar = () => {
    const enCurso = cotizacionesEnCurso();
    const activos = enviosActivos();
    const porRevisar = estado.envios.filter((e) => e.estado === 'observado').length
      + estado.cotizaciones.filter((c) => c.estado === 'propuesta').length;

    $('#resumen-hoy').textContent = `${activos.length} envíos en seguimiento · ${enCurso.length} cotizaciones en curso`;

    // consorcios guardados
    const guardados = estado.favoritos.consorcios.map(consorcio);
    $('#avatares-guardados').innerHTML = guardados.slice(0, 3).map((c) => avatarConsorcio(c, 'avatar-chico')).join('')
      + (guardados.length > 3 ? `<span class="avatar avatar-chico avatar-blanco">+${guardados.length - 3}</span>` : '')
      + (guardados.length ? '' : '<span class="tenue">Ninguno aún</span>');
    $('#avatares-guardados').setAttribute('aria-label', `Ver ${guardados.length} consorcios guardados`);

    // selector del envío destacado
    const elegido = selector.value || activos[0]?.id || estado.envios[0]?.id;
    selector.innerHTML = estado.envios.map((e) => `<option value="${e.id}">${esc(e.nombre)} · ${esc(e.destino.replace('Puerto de ', ''))}</option>`).join('');
    selector.value = elegido;
    pintarAvance();

    $('#actividad').innerHTML = [[enCurso.length, 'Cotizaciones'], [activos.length, 'Envíos'], [porRevisar, 'Por revisar']]
      .map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('');

    // envíos
    $('#lista-envios-inicio').innerHTML = estado.envios.map((e) => {
      const [texto, tono] = ESTADO_ENVIO[e.estado];
      return `<article class="envio-tarjeta vidrio">
        <div class="envio-cabecera">
          <h3><a href="envios.html?id=${e.id}">${esc(e.nombre)}</a></h3>
          ${chipEstado(texto, tono)}
        </div>
        <dl class="envio-datos">
          <div><dt>Destino</dt><dd>${esc(e.destino.replace('Puerto de ', ''))}</dd></div>
          <div><dt>Contenedor</dt><dd>${esc(e.contenedor)}</dd></div>
          <div><dt>Liberación estimada</dt><dd>${esc(e.liberacion)}</dd></div>
        </dl>
        ${listaEtapas(e.etapas, true)}
        ${e.estado === 'observado' ? `<div class="envio-alerta">
          <p>Requiere revisar la documentación</p>
          <a class="btn btn-rojo btn-chico" href="envios.html?id=${e.id}&revisar=1">Revisar documentos</a>
        </div>` : ''}
      </article>`;
    }).join('');

    // cotizaciones en curso
    const accion = { solicitada: 'Ver solicitud', propuesta: 'Revisar propuesta', negociacion: 'Seguir negociando' };
    $('#cotizaciones-inicio').innerHTML = enCurso.length ? enCurso.slice(0, 3).map((c) => {
      const listos = c.requisitos.filter((r) => r.listo).length;
      const datos = [
        ['requisitos', 'Requisitos', listos ? `${listos} de ${c.requisitos.length} listos` : 'Por solicitar'],
        ['personas', 'Socios', c.socios ? `${c.socios} empresas` : 'Por confirmar'],
        ['monedas', 'Presupuesto', c.precio ? `${soles(c.precio)} / t` : 'En cálculo'],
        ['chat', 'Mensajes', c.sinLeer ? `${c.sinLeer} sin leer` : 'Sin novedades']
      ];
      return `<article class="cot-tarjeta vidrio">
        <div class="cot-portada" style="background-image: url('${fotoCotizacion(c)}')">
          <div class="cot-portada-fila">${chipEstado(NOMBRE_ESTADO[c.estado], TONO_COTIZACION[c.estado])}<span class="pastilla">${cantidad(c.volumen, c.unidad ?? 't')}</span></div>
          <div><h3>${esc(c.titulo)}</h3><p>${esc(nombreProveedor(c))}</p></div>
        </div>
        <div class="cot-avance">
          <p><span>${c.cosecha ? `${icono('hoja')} Cosecha al ${c.cosecha} %` : `${icono('reloj')} Esperando propuesta`}</span>
          <strong>${c.precio ? soles(c.precio * c.volumen) : 'Por definir'}</strong></p>
          ${barra(c.cosecha ?? 0, 100)}
        </div>
        <dl class="cot-datos">${datos.map(([ic, k, v]) => `<div>${icono(ic)}<dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <a class="btn btn-azul btn-completo" href="cotizaciones.html?id=${c.id}">${accion[c.estado]} ${icono('flecha')}</a>
      </article>`;
    }).join('') : `<div class="vacio vidrio"><p>No tienes cotizaciones en curso.</p>
      <button type="button" class="btn btn-azul btn-chico" data-cotizar>Pedir una cotización</button></div>`;
  };

  $('#recomendados').innerHTML = ['palta-hass', 'mango-kent', 'cafe-altura', 'papa'].map((id) => tarjetaProducto(producto(id), 'valoracion')).join('');
  $('#nuevos').innerHTML = ['kion', 'cebolla', 'pina', 'cacao-fino'].map((id) => tarjetaProducto(producto(id), 'valoracion')).join('');

  // búsqueda por voz: lleva el texto a Explorar
  const voz = $('.voz');
  prepararVoz($('.voz-boton'), (texto) => {
    location.href = texto ? `explorar.html?q=${encodeURIComponent(texto)}` : 'explorar.html?buscar=1';
  }, (fase) => {
    voz.classList.toggle('is-escuchando', fase === 'escuchando');
    $('.voz-estado').textContent = fase === 'escuchando' ? 'Te escuchamos…' : '';
  });

  refrescar();
}


// =================== EXPLORAR ===================
function paginaExplorar() {
  const filtros = {
    q: parametros.get('q') ?? '',
    cat: categoria(parametros.get('cat')) ? parametros.get('cat') : '',
    senasa: parametros.get('filtro') === 'senasa',
    valorados: false,
    guardados: false,
    orden: ''
  };
  const buscador = $('#q');
  buscador.value = filtros.q;

  const hayFiltros = () => Boolean(filtros.q || filtros.cat || filtros.senasa || filtros.valorados || filtros.guardados || filtros.orden);

  function resultados() {
    const texto = normal(filtros.q);
    let lista = PRODUCTOS.filter((p) => {
      const busca = normal([p.nombre, p.proveedor, categoria(p.categoria).nombre, p.consorcio ? consorcio(p.consorcio).nombre : ''].join(' '));
      return (!texto || texto.split(/\s+/).every((palabra) => busca.includes(palabra)))
        && (!filtros.cat || p.categoria === filtros.cat)
        && (!filtros.senasa || p.certificados.includes('SENASA'))
        && (!filtros.valorados || p.valoracion >= 4.7)
        && (!filtros.guardados || esFavorito('productos', p.id));
    });
    if (filtros.valorados) lista = lista.sort((a, b) => b.valoracion - a.valoracion);
    if (filtros.orden === 'menor') lista = lista.sort((a, b) => a.precio - b.precio);
    if (filtros.orden === 'mayor') lista = lista.sort((a, b) => b.precio - a.precio);
    return lista;
  }

  // la dirección guarda la búsqueda para poder compartirla o volver
  function actualizarDireccion() {
    const p = new URLSearchParams();
    if (filtros.q) p.set('q', filtros.q);
    if (filtros.cat) p.set('cat', filtros.cat);
    if (filtros.senasa) p.set('filtro', 'senasa');
    const consulta = p.toString();
    history.replaceState(null, '', `explorar.html${consulta ? `?${consulta}` : ''}`);
  }

  const etiquetasActivas = () => [
    filtros.q && ['q', `“${filtros.q}”`],
    filtros.cat && ['cat', categoria(filtros.cat).nombre],
    filtros.senasa && ['senasa', 'Certificado SENASA'],
    filtros.valorados && ['valorados', 'Mejor valorados'],
    filtros.guardados && ['guardados', 'Guardados'],
    filtros.orden && ['orden', filtros.orden === 'menor' ? 'Precio: menor a mayor' : 'Precio: mayor a menor']
  ].filter(Boolean);

  function quitar(clave) {
    if (clave === 'q') { filtros.q = ''; buscador.value = ''; } else if (clave === 'orden') { filtros.orden = ''; $('#orden').value = ''; } else filtros[clave] = clave === 'cat' ? '' : false;
  }

  refrescar = () => {
    $$('[data-filtro]').forEach((chip) => {
      const clave = chip.dataset.filtro;
      chip.setAttribute('aria-pressed', String(clave === 'todas' ? !filtros.cat : filtros[clave]));
    });
    $$('.categoria').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === filtros.cat)));

    // filtros activos y búsquedas recientes
    const activos = etiquetasActivas();
    $('#filtros-activos').innerHTML = `
      ${activos.length ? `<div class="activos"><span class="tenue">Filtros activos:</span>
        ${activos.map(([clave, texto]) => `<button type="button" class="chip chip-activo" data-quitar="${clave}" aria-label="Quitar filtro ${esc(texto)}">${esc(texto)} ${icono('cerrar')}</button>`).join('')}
        <button type="button" class="enlace" data-quitar="todo">Limpiar todo</button></div>` : '<span></span>'}
      ${estado.busquedas.length ? `<div class="recientes"><span class="tenue">Búsquedas recientes:</span>
        ${estado.busquedas.map((b) => `<button type="button" class="chip chip-chico" data-reciente="${esc(b)}">${icono('reloj')} ${esc(b)}</button>`).join('')}</div>` : ''}`;

    const mostrar = hayFiltros();
    $('#resultados').hidden = !mostrar;
    $('#destacados').hidden = mostrar;
    $('#recomendaciones').hidden = mostrar;
    if (!mostrar) return;

    const lista = resultados();
    $('#resultados-titulo').textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'producto encontrado' : 'productos encontrados'}` : 'Sin resultados';
    $('#grilla-resultados').innerHTML = lista.map((p) => tarjetaProducto(p)).join('');
    $('#sin-resultados').hidden = lista.length > 0;
    if (!lista.length) pintarVacio(activos);
  };

  function pintarVacio(activos) {
    const parecidos = PRODUCTOS.filter((p) => !filtros.cat || p.categoria === filtros.cat).sort((a, b) => b.valoracion - a.valoracion).slice(0, 2);
    const sugeridos = parecidos.length ? parecidos : [...PRODUCTOS].sort((a, b) => b.valoracion - a.valoracion).slice(0, 2);
    const nombre = filtros.q || (filtros.cat ? categoria(filtros.cat).nombre.toLowerCase() : 'este producto');
    $('#sin-resultados').innerHTML = `
      ${icono('buscar', 'vacio-icono')}
      <h3>Aún no hay ${esc(filtros.q ? `“${filtros.q}”` : nombre)}${filtros.q && filtros.cat ? ` en ${esc(categoria(filtros.cat).nombre)}` : ''}</h3>
      <div class="vacio-fila"><span class="tenue">Prueba sin:</span>
        ${activos.map(([clave, texto]) => `<button type="button" class="chip" data-quitar="${clave}">${icono('cerrar')} ${esc(texto)}</button>`).join('')}</div>
      <p class="vacio-sub">O mira algo parecido</p>
      <div class="parecidos">${sugeridos.map((p) => `<a class="parecido vidrio-foto" href="explorar.html?q=${encodeURIComponent(p.nombre)}">
        <img src="${fotoProducto(p)}" alt="" width="56" height="56"><span><strong>${esc(p.nombre)}</strong><small>${esc(p.proveedor)}</small></span>${icono('flecha')}</a>`).join('')}</div>
      <button type="button" class="btn btn-azul btn-completo" data-cotizar data-producto="otro" data-nombre="${esc(filtros.q)}"
        data-nota="${esc(`Busco ${nombre}${filtros.senasa ? ' con certificado SENASA' : ''}.`)}">${icono('mas')} Pedir ${esc(nombre)} a medida</button>`;
  }

  function buscar() {
    filtros.q = buscador.value.trim();
    if (filtros.q) estado.busquedas = [filtros.q.toLowerCase(), ...estado.busquedas.filter((b) => b !== filtros.q.toLowerCase())].slice(0, 5);
    guardarEstado(false);
    actualizarDireccion();
    refrescar();
    $('#resultados').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('#form-buscar').addEventListener('submit', (e) => { e.preventDefault(); buscar(); });

  document.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filtro]');
    const quita = e.target.closest('[data-quitar]');
    const reciente = e.target.closest('[data-reciente]');
    const cat = e.target.closest('.categoria');
    const ver = e.target.closest('[data-ver-todo]');

    if (chip) {
      const clave = chip.dataset.filtro;
      if (clave === 'todas') filtros.cat = '';
      else filtros[clave] = !filtros[clave];
    } else if (quita) {
      if (quita.dataset.quitar === 'todo') ['q', 'cat', 'senasa', 'valorados', 'guardados', 'orden'].forEach(quitar);
      else quitar(quita.dataset.quitar);
    } else if (reciente) {
      buscador.value = reciente.dataset.reciente;
      return buscar();
    } else if (cat) {
      filtros.cat = filtros.cat === cat.dataset.cat ? '' : cat.dataset.cat;
    } else if (ver) {
      if (ver.dataset.verTodo === 'valorados') filtros.valorados = true;
      else filtros.orden = filtros.orden || 'menor';
    } else return;

    actualizarDireccion();
    refrescar();
    if (hayFiltros() && (cat || ver)) $('#resultados').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#orden').addEventListener('change', (e) => {
    filtros.orden = e.target.value;
    refrescar();
  });

  // secciones fijas
  $('#grilla-categorias').innerHTML = CATEGORIAS.map((c) => `
    <button type="button" class="categoria vidrio" data-cat="${c.id}" aria-pressed="false">
      <img src="../Imagenes/productos/${c.foto}.jpg" alt="" width="290" height="150" loading="lazy">
      <span class="categoria-pie">
        <span><strong>${esc(c.nombre)}</strong><small>${c.consorcios} consorcios</small></span>
        <span class="circulo-flecha">${icono('flecha')}</span>
      </span>
    </button>`).join('');
  $('#grilla-destacados').innerHTML = ['palta-hass', 'cacao', 'mango-kent', 'jeans'].map((id) => tarjetaProducto(producto(id))).join('');
  $('#grilla-consorcios').innerHTML = ['mango-peru', 'cacao-andino', 'maca-junin'].map((id) => tarjetaConsorcio(consorcio(id))).join('');
  $('#grilla-recomendaciones').innerHTML = ['quinua', 'uva', 'cafe-altura'].map((id) => {
    const p = producto(id);
    return `<article class="recomendado vidrio">
      <img src="${fotoProducto(p)}" alt="${esc(p.nombre)}" width="124" height="136" loading="lazy">
      <div><h3>${esc(p.nombre)}</h3><p>${esc(precioUnidad(p))}</p>
      <button type="button" class="btn btn-azul btn-chico" data-cotizar data-producto="${p.id}">Cotizar ${icono('flecha')}</button></div>
    </article>`;
  }).join('');

  prepararVoz($('.buscador-voz'), (texto) => {
    if (!texto) return buscador.focus();
    buscador.value = texto;
    buscar();
  }, (fase) => $('.buscador-voz').classList.toggle('is-escuchando', fase === 'escuchando'));

  refrescar();
  if (parametros.has('buscar')) buscador.focus();
  if (hayFiltros() && (filtros.q || filtros.cat)) setTimeout(() => $('#resultados').scrollIntoView({ block: 'start' }), 100);
}


// =================== COTIZACIONES ===================
function paginaCotizaciones() {
  let filtro = 'todas';
  let elegida = cotizacion(parametros.get('id')) ? parametros.get('id') : null;
  const grupos = {
    todas: () => true,
    curso: (c) => ['solicitada', 'propuesta', 'negociacion'].includes(c.estado),
    aceptadas: (c) => c.estado === 'aceptada',
    cerradas: (c) => c.estado === 'cerrada'
  };

  function elegir(id, desplazar = false) {
    elegida = id;
    const c = cotizacion(id);
    if (c?.sinLeer) { c.sinLeer = 0; guardarEstado(false); }
    history.replaceState(null, '', `cotizaciones.html?id=${id}`);
    refrescar();
    if (desplazar && matchMedia('(max-width: 1099px)').matches) $('#detalle').scrollIntoView({ behavior: 'smooth' });
  }

  refrescar = () => {
    const enCurso = cotizacionesEnCurso();
    $('#num-curso').textContent = enCurso.length;
    $('#por-estado').innerHTML = [['propuesta', 'Esperan tu respuesta'], ['negociacion', 'En negociación'], ['solicitada', 'Esperan al consorcio']]
      .map(([e, t]) => `<div><dt>${t}</dt><dd>${estado.cotizaciones.filter((c) => c.estado === e).length}</dd></div>`).join('');

    $$('[data-grupo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.grupo === filtro)));
    const lista = estado.cotizaciones.filter(grupos[filtro]);
    if (!lista.some((c) => c.id === elegida)) elegida = lista[0]?.id ?? null;

    $('#lista-cotizaciones').innerHTML = lista.length ? lista.map((c) => {
      const etapa = ETAPAS_COTIZACION.indexOf(c.estado);
      return `<article class="cot-fila vidrio ${c.id === elegida ? 'is-elegida' : ''}">
        <img src="${fotoCotizacion(c)}" alt="" width="112" height="96">
        <div class="cot-fila-cabecera">
          <h3><button type="button" class="cot-elegir" data-elegir="${c.id}" aria-current="${c.id === elegida}">${esc(c.titulo)}</button></h3>
          <p>${esc(nombreProveedor(c))}</p>
          ${chipEstado(NOMBRE_ESTADO[c.estado], TONO_COTIZACION[c.estado])}${c.sinLeer ? `<span class="pastilla pastilla-oscura">${c.sinLeer} sin leer</span>` : ''}
        </div>
        <dl class="cot-fila-datos">
          <div><dt>Volumen</dt><dd>${cantidad(c.volumen, c.unidad ?? 't')}</dd></div>
          <div><dt>Precio propuesto</dt><dd>${c.precio ? `${soles(c.precio)} / t` : 'Por definir'}</dd></div>
          <div><dt>Destino</dt><dd>${esc(c.puerto)}</dd></div>
        </dl>
        ${c.estado === 'cerrada' ? '' : `<ol class="pasos-cot" aria-label="Etapa: ${NOMBRE_ESTADO[c.estado]}">${['Solicitada', 'Propuesta', 'Negociación', 'Aceptada']
          .map((n, i) => `<li class="${i <= etapa ? 'is-hecho' : ''}" ${i === etapa ? 'aria-current="step"' : ''}>${n}</li>`).join('')}</ol>`}
      </article>`;
    }).join('') : `<div class="vacio vidrio"><p>No hay cotizaciones en este grupo.</p>
      <button type="button" class="btn btn-azul btn-chico" data-cotizar>Nueva cotización</button></div>`;

    pintarDetalle(cotizacion(elegida));
  };

  function pintarDetalle(c) {
    const detalle = $('#detalle');
    if (!c) {
      detalle.innerHTML = '<p class="vacio-texto">Elige una cotización para ver su detalle.</p>';
      return;
    }
    const pendiente = c.requisitos.find((r) => !r.listo);
    const decide = ['propuesta', 'negociacion'].includes(c.estado) && c.precio;
    detalle.innerHTML = `
      <div class="detalle-cabecera"><h2>${esc(c.titulo)}</h2>${chipEstado(NOMBRE_ESTADO[c.estado], TONO_COTIZACION[c.estado])}</div>
      ${c.consorcio ? `<p class="detalle-enlaces"><a class="enlace" href="consorcio.html?id=${c.consorcio}">Ver perfil del consorcio</a> · <a class="enlace" href="mensajes.html?c=${c.consorcio}">Abrir chat</a></p>` : ''}
      <div class="presupuesto">
        <span>Presupuesto conjunto</span>
        <strong>${c.precio ? soles(c.precio * c.volumen) : 'Por definir'}</strong>
        <small>${c.precio ? `${cantidad(c.volumen, c.unidad ?? 't')} × ${soles(c.precio)}` : 'El consorcio enviará su propuesta'}${c.contraoferta ? ` · Tu contraoferta: ${soles(c.contraoferta)} / t` : ''}</small>
      </div>
      <h3 class="detalle-subtitulo">Requisitos documentales</h3>
      <ul class="requisitos">${c.requisitos.map((r) => `<li>${icono(r.listo ? 'check' : 'reloj', r.listo ? 'ok' : 'espera')}<span>${esc(r.nombre)}</span><small>${r.listo ? 'Listo' : 'Pendiente'}</small></li>`).join('')}</ul>
      <h3 class="detalle-subtitulo">Mensajes del equipo</h3>
      <ul class="mensajes" aria-live="polite">${c.mensajes.map((m) => `<li class="mensaje mensaje-${m.de}"><strong>${m.de === 'yo' ? 'Tú' : esc(nombreProveedor(c))}</strong>${esc(m.texto)}<small>${esc(m.hora)}</small></li>`).join('') || '<li class="tenue">Aún no hay mensajes.</li>'}</ul>
      ${c.estado === 'cerrada' ? '' : `<form class="escribir" id="form-mensaje">
        <label class="visualmente-oculto" for="mensaje">Escribe un mensaje</label>
        <input id="mensaje" name="mensaje" type="text" autocomplete="off" maxlength="400" placeholder="Escribe un mensaje…">
        <button type="submit" class="btn-circulo btn-circulo-oscuro" aria-label="Enviar mensaje">${icono('enviar')}</button>
      </form>`}
      ${decide && pendiente ? `<div class="aviso-linea">${icono('alerta')}<div><strong>Falta 1 documento</strong>
        <span>${esc(pendiente.nombre)} sigue pendiente. Te pediremos confirmación antes de aceptar.</span></div></div>` : ''}
      <div class="detalle-acciones">
        ${decide ? `<button type="button" class="btn btn-azul btn-completo" id="aceptar">Aceptar propuesta ${icono('check')}</button>
          <button type="button" class="btn btn-vidrio btn-completo" id="contraoferta">Enviar contraoferta</button>` : ''}
        ${c.estado === 'solicitada' ? '<p class="tenue">El consorcio aún prepara su propuesta. Te avisaremos cuando llegue.</p>' : ''}
        ${c.estado === 'aceptada' ? `<a class="btn btn-azul btn-completo" href="envios.html">Seguir mi pedido ${icono('flecha')}</a>` : ''}
        ${['solicitada', 'propuesta', 'negociacion'].includes(c.estado) ? '<button type="button" class="enlace enlace-peligro" id="cancelar">Cancelar solicitud</button>' : ''}
        ${c.estado === 'cerrada' ? `<button type="button" class="btn btn-vidrio btn-completo" data-cotizar data-producto="${c.producto ?? 'otro'}" data-nombre="${esc(c.titulo)}">Volver a cotizar</button>` : ''}
      </div>`;

    $('#form-mensaje')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = e.target.elements.mensaje;
      const texto = input.value.trim();
      if (!texto) return input.focus();
      c.mensajes.push({ de: 'yo', texto, hora: horaActual() });
      cambio();
      $('#mensaje').focus();
    });
    $('#aceptar')?.addEventListener('click', () => abrirAceptar(c));
    $('#contraoferta')?.addEventListener('click', () => abrirContraoferta(c));
    $('#cancelar')?.addEventListener('click', async () => {
      const si = await confirmar({ titulo: '¿Cancelar esta solicitud?', texto: `${c.titulo} pasará a cerradas y el consorcio recibirá el aviso.`, si: 'Sí, cancelar', no: 'Mantenerla' });
      if (!si) return;
      const antes = c.estado;
      c.estado = 'cerrada';
      cambio();
      avisar('Cancelaste la solicitud.', { texto: 'Deshacer', hacer: () => { c.estado = antes; cambio(); } });
    });
  }

  // --- aceptar propuesta: confirmar, éxito con deshacer ---
  function abrirAceptar(c) {
    const dialogo = $('#dlg-aceptar');
    const pendiente = c.requisitos.find((r) => !r.listo);
    $('.aceptar-foto', dialogo).src = fotoCotizacion(c);
    $('.aceptar-sub', dialogo).textContent = `${c.titulo} · ${nombreProveedor(c)}`;
    $('.aceptar-total', dialogo).textContent = soles(c.precio * c.volumen);
    $('.aceptar-calculo', dialogo).textContent = `${cantidad(c.volumen, c.unidad ?? 't')} × ${soles(c.precio)}`;
    $('.aceptar-pendiente', dialogo).hidden = !pendiente;
    if (pendiente) $('.aceptar-pendiente-texto', dialogo).textContent = `Falta: ${pendiente.nombre.toLowerCase()}`;

    $('#pedir-doc').onclick = () => {
      c.mensajes.push({ de: 'yo', texto: `¿Nos pueden enviar ${pendiente.nombre.toLowerCase()}?`, hora: horaActual() });
      cambio();
      avisar(`Pedimos ${pendiente.nombre.toLowerCase()} al consorcio.`);
    };
    $('#confirmar-aceptar').onclick = () => {
      const antes = c.estado;
      c.estado = 'aceptada';
      const nuevo = crearEnvio(c);
      cambio();
      dialogo.close();
      abrirExito(c, () => {
        c.estado = antes;
        estado.envios = estado.envios.filter((e) => e.id !== nuevo.id);
        cambio();
        avisar('Deshiciste la aceptación. La propuesta sigue abierta.');
      });
    };
    dialogo.showModal();
  }

  function abrirExito(c, deshacer) {
    const dialogo = $('#dlg-exito');
    const boton = $('#deshacer-aceptar');
    let segundos = 30;
    $('.exito-texto', dialogo).textContent = `${nombreProveedor(c)} ya recibió tu confirmación.`;
    $('.exito-nombre', dialogo).textContent = `¡Trato hecho, ${primerNombre()}!`;
    boton.hidden = false;
    boton.lastChild.textContent = ` Deshacer · quedan ${segundos} s`;
    const reloj = setInterval(() => {
      segundos -= 1;
      boton.lastChild.textContent = ` Deshacer · quedan ${segundos} s`;
      if (segundos <= 0) { clearInterval(reloj); boton.hidden = true; }
    }, 1000);
    boton.onclick = () => { clearInterval(reloj); dialogo.close(); deshacer(); };
    dialogo.addEventListener('close', () => clearInterval(reloj), { once: true });
    dialogo.showModal();
  }

  function crearEnvio(c) {
    const numero = Math.max(0, ...estado.envios.map((e) => Number(e.id.slice(1)))) + 1;
    const nuevo = {
      id: `e${String(numero).padStart(3, '0')}`,
      nombre: `Envío ${String(numero).padStart(3, '0')}`,
      producto: c.titulo,
      contenedor: `#NX-${1000 + Math.floor(Math.random() * 9000)}`,
      origen: 'Puerto del Callao, PE',
      destino: `Puerto de ${c.puerto}`,
      liberacion: 'Por programar',
      estado: 'preparacion',
      avance: 10,
      etapas: [
        { nombre: 'Preparación', fecha: 'En curso', detalle: 'El consorcio prepara la carga', estado: 'actual' },
        { nombre: 'Tránsito', fecha: 'Pendiente', detalle: 'Ruta marítima', estado: 'pendiente' },
        { nombre: 'En aduana', fecha: 'Pendiente', detalle: 'Revisión en destino', estado: 'pendiente' },
        { nombre: 'Entregado', fecha: 'Pendiente', detalle: 'Entrega al importador', estado: 'pendiente' }
      ],
      documentos: ['Factura comercial', 'Conocimiento de embarque', 'Certificado fitosanitario', 'Certificado de origen']
        .map((nombre) => ({ nombre, tipo: nombre, estado: 'pendiente' }))
    };
    estado.envios.unshift(nuevo);
    return nuevo;
  }

  // --- contraoferta ---
  function abrirContraoferta(c) {
    const dialogo = $('#dlg-contraoferta');
    const form = $('#form-contraoferta');
    form.reset();
    marcar(form.elements.precio, '');
    $('.contra-actual', dialogo).textContent = `Propuesta actual: ${soles(c.precio)} por tonelada · ${cantidad(c.volumen, c.unidad ?? 't')}`;
    form.onsubmit = (e) => {
      e.preventDefault();
      const valor = Number(form.elements.precio.value);
      const mensaje = !form.elements.precio.value || !(valor > 0) ? 'Escribe el precio por tonelada que propones.'
        : valor === c.precio ? 'Es el mismo precio de la propuesta; si te parece bien, acéptala.'
          : valor > c.precio * 2 ? 'Revisa el monto, parece demasiado alto.' : '';
      if (!revisar([[form.elements.precio, mensaje]])) return;
      c.contraoferta = valor;
      c.estado = 'negociacion';
      const nota = form.elements.nota.value.trim();
      c.mensajes.push({ de: 'yo', texto: `Contraoferta: ${soles(valor)} por tonelada.${nota ? ` ${nota}` : ''}`, hora: horaActual() });
      cambio();
      dialogo.close();
      avisar('Enviamos tu contraoferta al consorcio.');
    };
    dialogo.showModal();
    form.elements.precio.focus();
  }

  $$('[data-grupo]').forEach((b) => b.addEventListener('click', () => { filtro = b.dataset.grupo; refrescar(); }));
  $('#lista-cotizaciones').addEventListener('click', (e) => {
    const boton = e.target.closest('[data-elegir]');
    const fila = e.target.closest('.cot-fila');
    if (boton || (fila && !e.target.closest('a, button'))) elegir((boton ?? $('[data-elegir]', fila)).dataset.elegir, true);
  });

  if (elegida && cotizacion(elegida).sinLeer) { cotizacion(elegida).sinLeer = 0; guardarEstado(false); }
  refrescar();
}


// =================== ENVÍOS ===================
function paginaEnvios() {
  let filtro = 'todos';
  let elegido = envio(parametros.get('id')) ? parametros.get('id') : estado.envios[0]?.id;
  const grupos = { todos: () => true, activos: (e) => e.estado !== 'entregado', entregados: (e) => e.estado === 'entregado' };

  refrescar = () => {
    // alerta si algún envío está detenido
    const observado = estado.envios.find((e) => e.estado === 'observado');
    $('#alerta-envios').innerHTML = observado ? `<div class="alerta vidrio">
      ${icono('alerta', 'alerta-icono')}
      <div><strong>${esc(observado.nombre)} observado en aduana</strong><span>Revisa la documentación para que la carga pueda continuar.</span></div>
      <button type="button" class="btn btn-rojo btn-chico" data-revisar="${observado.id}">Revisar documentos</button>
    </div>` : '';

    $$('[data-grupo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.grupo === filtro)));
    const lista = estado.envios.filter(grupos[filtro]);
    if (!lista.some((e) => e.id === elegido)) elegido = lista[0]?.id;

    $('#lista-envios').innerHTML = lista.map((e) => {
      const [texto, tono] = ESTADO_ENVIO[e.estado];
      return `<article class="envio-fila vidrio ${e.id === elegido ? 'is-elegida' : ''}">
        <div class="envio-cabecera">
          <h3><button type="button" data-elegir="${e.id}" aria-current="${e.id === elegido}">${esc(e.nombre)}</button></h3>
          ${chipEstado(texto, tono)}
        </div>
        <p class="tenue">${esc(e.producto)} · ${esc(e.destino.replace('Puerto de ', ''))}</p>
        ${barra(e.avance, 100, `barra-${tono}`)}
        <p class="tenue chico">${e.avance}% del recorrido por etapas</p>
      </article>`;
    }).join('') || '<p class="vacio-texto">No hay envíos en este grupo.</p>';

    pintarDetalle(envio(elegido));
  };

  function pintarDetalle(e) {
    const detalle = $('#detalle-envio');
    if (!e) { detalle.innerHTML = ''; return; }
    const [texto, tono] = ESTADO_ENVIO[e.estado];
    detalle.innerHTML = `
      <section class="ruta vidrio-oscuro" aria-labelledby="ruta-titulo">
        <div class="ruta-cabecera">
          <div><h2 id="ruta-titulo">${esc(e.nombre)}</h2><p>${esc(e.producto)} · Contenedor ${esc(e.contenedor)}</p></div>
          ${chipEstado(texto, tono)}
        </div>
        <svg class="ruta-mapa" viewBox="0 0 860 170" role="img" aria-label="Recorrido al ${e.avance} %">
          <path class="ruta-linea" d="M40 130 C220 0 520 0 820 70"/>
          <circle cx="40" cy="130" r="10" class="ruta-origen"/>
          <circle cx="820" cy="70" r="10" class="ruta-destino"/>
          <circle r="26" class="ruta-halo"/><circle r="12" class="ruta-carga"/>
        </svg>
        <dl class="ruta-datos">
          <div><dt>Origen</dt><dd>${esc(e.origen)}</dd></div>
          <div><dt>Liberación estimada</dt><dd>${esc(e.liberacion)}</dd></div>
          <div><dt>Destino</dt><dd>${esc(e.destino)}</dd></div>
        </dl>
      </section>
      <div class="env-columnas">
        <section class="historial vidrio" aria-labelledby="historial-titulo">
          <h2 id="historial-titulo">Historial</h2>
          <ol class="linea-tiempo">${e.etapas.map((et) => `<li class="etapa-${et.estado}">
            <span class="etapa-punto">${icono({ hecho: 'check', actual: 'reloj', error: 'alerta', pendiente: 'check' }[et.estado])}</span>
            <div><strong>${esc(et.nombre)}</strong><span>${esc(et.fecha)} · ${esc(et.detalle)}</span></div></li>`).join('')}</ol>
        </section>
        <section class="documentos vidrio" aria-labelledby="docs-titulo">
          <h2 id="docs-titulo">Documentos del envío</h2>
          <ul>${e.documentos.map((d, i) => {
            const [t, tn] = ESTADO_DOCUMENTO[d.estado];
            return `<li class="documento">
              <div class="documento-fila">${icono('documento')}<strong>${esc(d.nombre)}</strong>
                ${d.estado === 'pendiente' ? '' : `<button type="button" class="btn-circulo" data-descargar="${i}" aria-label="Descargar ${esc(d.nombre)}">${icono('descargar')}</button>`}</div>
              <div class="documento-fila">${chipEstado(t, tn)}${d.archivo ? `<small class="tenue">${esc(d.archivo)}</small>` : ''}
                ${d.estado === 'observado' ? `<button type="button" class="enlace" data-corregir="${i}">Corregir</button>` : ''}</div>
              ${d.motivo && d.estado === 'observado' ? `<p class="documento-motivo">${esc(d.motivo)}</p>` : ''}
            </li>`;
          }).join('')}</ul>
        </section>
      </div>`;

    // punto de la carga sobre la ruta según el avance
    const linea = $('.ruta-linea', detalle);
    const punto = linea.getPointAtLength(linea.getTotalLength() * (e.avance / 100));
    $$('.ruta-halo, .ruta-carga', detalle).forEach((c) => { c.setAttribute('cx', punto.x); c.setAttribute('cy', punto.y); });
  }

  // --- subir documento corregido ---
  let enRevision = null;

  function abrirDocumento(e, indice) {
    enRevision = { envio: e, doc: e.documentos[indice] };
    const dialogo = $('#dlg-documento');
    $('.doc-sub', dialogo).textContent = `${enRevision.doc.nombre} · ${e.nombre}`;
    $('.doc-motivo', dialogo).textContent = enRevision.doc.motivo ?? 'El documento necesita una versión legible.';
    $('.doc-error', dialogo).textContent = '';
    $$('input[type="file"]', dialogo).forEach((i) => { i.value = ''; });
    dialogo.showModal();
  }

  function recibirArchivo(archivo) {
    const error = $('#dlg-documento .doc-error');
    const tipos = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!archivo) return;
    if (!tipos.includes(archivo.type) && !/\.(pdf|jpe?g|png)$/i.test(archivo.name)) {
      error.textContent = 'Ese formato no sirve. Sube un PDF, JPG o PNG.';
      return;
    }
    if (archivo.size > 10 * 1024 * 1024) {
      error.textContent = 'El archivo pesa más de 10 MB. Prueba con un PDF o una foto más liviana.';
      return;
    }
    if (!archivo.size) {
      error.textContent = 'El archivo está vacío.';
      return;
    }
    $('#dlg-documento').close();
    validar(archivo);
  }

  function validar(archivo) {
    const dialogo = $('#dlg-validando');
    const relleno = $('.barra-relleno', dialogo);
    const porcentaje = $('.validando-porcentaje', dialogo);
    $('.validando-archivo', dialogo).textContent = archivo.name;
    $$('.validando-pasos li', dialogo).forEach((li, i) => li.classList.toggle('is-hecho', i === 0));
    let avance = 0;
    relleno.style.width = '0%';
    dialogo.showModal();

    const reloj = setInterval(() => {
      avance = Math.min(100, avance + 10);
      relleno.style.width = `${avance}%`;
      porcentaje.textContent = `${avance}%`;
      if (avance < 100) return;
      clearInterval(reloj);
      $$('.validando-pasos li', dialogo)[1].classList.add('is-hecho');
      const { envio: e, doc } = enRevision;
      doc.estado = 'revision';
      doc.archivo = archivo.name;
      if (e.estado === 'observado') {
        e.estado = 'aduana';
        e.etapas.forEach((et) => { if (et.estado === 'error') { et.estado = 'actual'; et.fecha = 'Actual'; et.detalle = 'Documento en revisión'; } });
      }
      cambio();
    }, 200);
    dialogo.addEventListener('close', () => clearInterval(reloj), { once: true });
  }

  $('#elegir-archivo').addEventListener('change', (e) => recibirArchivo(e.target.files[0]));
  $('#tomar-foto').addEventListener('change', (e) => recibirArchivo(e.target.files[0]));
  $('#cambiar-archivo').addEventListener('click', () => {
    $('#dlg-validando').close();
    abrirDocumento(enRevision.envio, enRevision.envio.documentos.indexOf(enRevision.doc));
  });

  // arrastrar y soltar en la zona de carga
  const zona = $('.zona-carga');
  zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('is-encima'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('is-encima'));
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    zona.classList.remove('is-encima');
    recibirArchivo(e.dataTransfer.files[0]);
  });

  // copia de ejemplo del documento
  function descargar(e, d) {
    const texto = `NEXO EXPORT · Copia de ejemplo\n\nDocumento: ${d.nombre}\nEnvío: ${e.nombre} (${e.contenedor})\nRuta: ${e.origen} → ${e.destino}\nEstado: ${ESTADO_DOCUMENTO[d.estado][0]}\n\nEste archivo es una demostración; el documento real lo emite el consorcio.`;
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([texto], { type: 'text/plain' }));
    enlace.download = `${e.nombre}-${d.nombre}.txt`.replace(/\s+/g, '-').toLowerCase();
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  }

  document.addEventListener('click', (ev) => {
    const elegir = ev.target.closest('[data-elegir]');
    const fila = ev.target.closest('.envio-fila');
    const revisarDoc = ev.target.closest('[data-revisar]');
    const corregir = ev.target.closest('[data-corregir]');
    const bajar = ev.target.closest('[data-descargar]');
    const grupo = ev.target.closest('[data-grupo]');
    if (grupo) { filtro = grupo.dataset.grupo; refrescar(); }
    if (elegir || (fila && !ev.target.closest('button, a'))) {
      elegido = (elegir ?? $('[data-elegir]', fila)).dataset.elegir;
      history.replaceState(null, '', `envios.html?id=${elegido}`);
      refrescar();
      if (matchMedia('(max-width: 999px)').matches) $('#detalle-envio').scrollIntoView({ behavior: 'smooth' });
    }
    if (revisarDoc) {
      const e = envio(revisarDoc.dataset.revisar);
      abrirDocumento(e, e.documentos.findIndex((d) => d.estado === 'observado'));
    }
    if (corregir) abrirDocumento(envio(elegido), Number(corregir.dataset.corregir));
    if (bajar) descargar(envio(elegido), envio(elegido).documentos[Number(bajar.dataset.descargar)]);
  });

  refrescar();

  // llegar desde una notificación abre directamente la corrección
  if (parametros.get('revisar')) {
    const e = envio(elegido);
    const i = e?.documentos.findIndex((d) => d.estado === 'observado') ?? -1;
    if (i >= 0) abrirDocumento(e, i);
  }
}


// =================== FAVORITOS ===================
function paginaFavoritos() {
  let vista = 'todos';
  const buscador = $('#buscar-fav');

  refrescar = () => {
    const texto = normal(buscador.value.trim());
    const coincide = (nombre) => !texto || normal(nombre).includes(texto);
    const productos = estado.favoritos.productos.map(producto).filter((p) => coincide(`${p.nombre} ${p.proveedor}`));
    const consorcios = estado.favoritos.consorcios.map(consorcio).filter((c) => coincide(c.nombre));

    $$('[data-mostrar]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.mostrar === vista));
      const total = { todos: estado.favoritos.productos.length + estado.favoritos.consorcios.length, productos: estado.favoritos.productos.length, consorcios: estado.favoritos.consorcios.length }[b.dataset.mostrar];
      $('.cuenta', b).textContent = total;
    });
    $('#fav-productos').hidden = vista === 'consorcios';
    $('#fav-consorcios').hidden = vista === 'productos';

    $('#grilla-fav').innerHTML = productos.map((p) => tarjetaProducto(p)).join('')
      || `<div class="vacio vidrio"><p>${texto ? 'Ningún producto guardado coincide.' : 'Aún no guardas productos. Toca el marcador de una tarjeta para tenerla aquí.'}</p>
        <a class="btn btn-azul btn-chico" href="explorar.html">Explorar productos</a></div>`;

    $('#lista-cons').innerHTML = consorcios.map((c) => `
      <article class="cons-fila vidrio ${estado.comparar.includes(c.id) ? 'is-elegida' : ''}">
        <label class="casilla casilla-sola"><input type="checkbox" data-comparar="${c.id}" ${estado.comparar.includes(c.id) ? 'checked' : ''}>
          <span class="visualmente-oculto">Comparar ${esc(c.nombre)}</span></label>
        ${avatarConsorcio(c)}
        <div class="cons-fila-nombre"><h3><a href="consorcio.html?id=${c.id}">${esc(c.nombre)}</a></h3><p>${c.empresas} empresas</p></div>
        <div class="cons-fila-capacidad"><p>Capacidad: ${c.comprometido} de ${c.capacidad} t</p>${barra(c.comprometido, c.capacidad)}</div>
        ${c.auditado ? chipEstado('Auditado', 'ok') : chipEstado('En auditoría', 'info')}
        <div class="cons-fila-acciones">
          ${cotizarConsorcio(c, 'Cotizar')}
          <button type="button" class="btn-circulo" data-favorito="consorcios" data-id="${c.id}" aria-pressed="true" aria-label="Quitar de favoritos: ${esc(c.nombre)}">${icono('guardar')}</button>
        </div>
      </article>`).join('')
      || `<div class="vacio vidrio"><p>${texto ? 'Ningún consorcio guardado coincide.' : 'Aún no guardas consorcios. Márcalos para comparar desde Explorar.'}</p>
        <a class="btn btn-azul btn-chico" href="explorar.html#consorcios">Ver consorcios</a></div>`;

    pintarComparador();
  };

  // abre la cotización con un producto de ese consorcio, si lo hay
  function cotizarConsorcio(c, texto, clase = 'btn-chico') {
    const p = PRODUCTOS.find((x) => x.consorcio === c.id);
    return p
      ? `<button type="button" class="btn btn-azul ${clase}" data-cotizar data-producto="${p.id}">${esc(texto)} ${icono('flecha')}</button>`
      : `<button type="button" class="btn btn-azul ${clase}" data-cotizar data-producto="otro" data-nota="${esc(`Quiero cotizar con ${c.nombre}.`)}">${esc(texto)} ${icono('flecha')}</button>`;
  }

  function pintarComparador() {
    const elegidos = estado.comparar.map(consorcio).filter(Boolean);
    const caja = $('#comparador');
    if (elegidos.length < 2) {
      caja.innerHTML = `<h2>Comparador</h2><p>Marca ${elegidos.length ? 'un consorcio más' : 'dos consorcios'} de tu lista para verlos lado a lado.</p>`;
      return;
    }
    const filas = [
      ['Empresas', (c) => c.empresas],
      ['Región', (c) => c.region],
      ['Capacidad total', (c) => `${c.capacidad} t`],
      ['Comprometido', (c) => `${c.comprometido} t`],
      ['Disponible', (c) => `${libres(c)} t`],
      ['Auditado', (c) => (c.auditado ? 'Sí' : 'En proceso')]
    ];
    const mejor = [...elegidos].sort((a, b) => libres(b) - libres(a))[0];
    caja.innerHTML = `<h2>Comparador</h2>
      <p class="chico">Puedes comparar hasta 2 consorcios. Desmarca uno para elegir otro.</p>
      <table class="tabla-comparar">
        <thead><tr><td></td>${elegidos.map((c) => `<th scope="col">${esc(c.nombre)}</th>`).join('')}</tr></thead>
        <tbody>${filas.map(([nombre, valor]) => `<tr><th scope="row">${nombre}</th>${elegidos.map((c) => `<td>${esc(valor(c))}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      ${libres(mejor) ? `<p><strong>${esc(mejor.nombre)}</strong> tiene más capacidad disponible para nuevos pedidos.</p>${cotizarConsorcio(mejor, `Cotizar con ${mejor.nombre}`, 'btn-completo')}`
        : '<p>Ninguno tiene capacidad libre por ahora. Prueba con otro consorcio.</p>'}`;
  }

  $$('[data-mostrar]').forEach((b) => b.addEventListener('click', () => { vista = b.dataset.mostrar; refrescar(); }));
  buscador.addEventListener('input', refrescar);
  refrescar();
  if (location.hash === '#comparador') setTimeout(() => $('#comparador').scrollIntoView({ block: 'center' }), 100);
}


// =================== MI PERFIL ===================
function paginaPerfil() {
  const formDatos = $('#datos');
  const formEmpresa = $('#empresa');
  const formAvisos = $('#notificaciones');
  const formClave = $('#seguridad');

  function pintarResumen() {
    $('#perfil-nombre').textContent = cuenta.nombre || cuenta.empresa;
    $('#perfil-avance').textContent = `${completitud()} %`;
    $('.perfil-resumen .barra-relleno').style.width = `${completitud()}%`;
    const falta = CAMPOS_PERFIL.find(([campo]) => !String(cuenta[campo] ?? '').trim());
    $('#perfil-sugerencia').textContent = falta ? `Agrega ${falta[1]} para llegar al 100 %.` : '¡Tu perfil está completo!';
  }

  function llenar(form) {
    $$('input:not([type="checkbox"]), select', form).forEach((campo) => {
      campo.value = cuenta[campo.name] ?? '';
      marcar(campo, '');
    });
  }

  // cada tarjeta pasa de "ver" a "editar"
  function modoEditar(form, activo) {
    $('fieldset', form).disabled = !activo;
    $('.btn-editar', form).hidden = activo;
    $('.form-acciones', form).hidden = !activo;
    if (activo) $('input, select', form).focus();
    else llenar(form);
  }

  [formDatos, formEmpresa].forEach((form) => {
    llenar(form);
    $('.btn-editar', form).addEventListener('click', () => modoEditar(form, true));
    $('.btn-cancelar', form).addEventListener('click', () => modoEditar(form, false));
  });

  const repetido = (campo, valor) => valor && leerCuentas().some((c) => c.id !== cuenta.id && c.perfil === 'importador' && (c.correo === valor || c.celular === valor));

  formDatos.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = formDatos.elements;
    const correo = limpiarCorreo(c.correo.value);
    const celular = c.celular.value.trim() ? limpiarCelular(c.celular.value) : '';
    const ok = revisar([
      [c.nombre, validadores.nombre(c.nombre.value)],
      [c.cargo, c.cargo.value.trim().length > 60 ? 'Usa como máximo 60 caracteres.' : ''],
      [c.correo, validadores.correo(c.correo.value) || (repetido('correo', correo) ? 'Ese correo ya lo usa otra cuenta.' : '')],
      [c.celular, c.celular.value.trim() ? (validadores.celular(c.celular.value) || (repetido('celular', celular) ? 'Ese celular ya lo usa otra cuenta.' : '')) : '']
    ]);
    if (!ok) return;
    guardarPerfil({ nombre: c.nombre.value.trim().replace(/\s+/g, ' '), cargo: c.cargo.value.trim(), correo, celular }, formDatos);
  });

  formEmpresa.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = formEmpresa.elements;
    const ok = revisar([
      [c.empresa, validadores.empresa(c.empresa.value)],
      [c.pais, validadores.pais(c.pais.value)],
      [c.puerto, c.puerto.value.trim() && c.puerto.value.trim().length < 3 ? 'Escribe el nombre del puerto.' : '']
    ]);
    if (!ok) return;
    guardarPerfil({ empresa: c.empresa.value.trim(), pais: c.pais.value, puerto: c.puerto.value.trim(), moneda: c.moneda.value }, formEmpresa);
  });

  function guardarPerfil(cambios, form) {
    actualizarCuenta(cuenta.id, cambios);
    Object.assign(cuenta, cambios);
    modoEditar(form, false);
    pintarResumen();
    pintarCabecera();
    avisar('Guardamos tus cambios.');
  }

  // avisos: se guardan al momento
  $$('input[type="checkbox"]', formAvisos).forEach((casilla) => {
    casilla.checked = estado.avisos[casilla.name];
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

  // ver / ocultar contraseña (mismo botón que en el acceso)
  formClave.addEventListener('click', (e) => {
    const boton = e.target.closest('.ver-clave');
    if (!boton) return;
    const input = $('input', boton.parentElement);
    const mostrar = input.type === 'password';
    input.type = mostrar ? 'text' : 'password';
    boton.setAttribute('aria-pressed', String(mostrar));
    boton.setAttribute('aria-label', mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });

  pintarResumen();
  if (location.hash) $(location.hash)?.scrollIntoView({ block: 'start' });
}


// =================== MÓDULO CONSORCIOS: piezas comunes ===================
const enLinea = (contacto) => contacto.estado === 'En línea';
const contactoPrincipal = (id) => ficha(id).contactos[0];

function avatarContacto(contacto, color = 'celeste', clase = '') {
  return `<span class="avatar avatar-${color} ${clase}" aria-hidden="true">${esc(/\s/.test(contacto.nombre) ? iniciales(contacto.nombre) : contacto.nombre)}${enLinea(contacto) ? '<span class="punto-linea"></span>' : ''}</span>`;
}

function fechaReunion(iso) {
  return new Date(iso).toLocaleString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
}

// vista previa del último mensaje de una conversación
function resumenMensaje(m) {
  if (!m) return 'Inicia la conversación';
  const quien = m.de === 'yo' ? 'Tú: ' : `${m.autor ?? 'Consorcio'}: `;
  const texto = { propuesta: 'Te envió una propuesta', archivo: m.nombre, voz: 'Nota de voz' }[m.tipo] ?? m.texto;
  return quien + texto;
}

// la cotización abierta más reciente con ese consorcio
const pedidoCon = (id) => estado.cotizaciones.find((c) => c.consorcio === id && c.estado !== 'cerrada');

function descargarEjemplo(nombre, detalle) {
  const texto = `NEXO EXPORT · Copia de ejemplo\n\nArchivo: ${nombre}\n${detalle}\n\nEste archivo es una demostración; el original lo comparte el consorcio.`;
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([texto], { type: 'text/plain' }));
  enlace.download = `${nombre.replace(/\.[a-z]+$/i, '')}.txt`;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

// valida un archivo adjunto; devuelve el mensaje de error o ''
function revisarArchivo(archivo) {
  if (!archivo) return 'No elegiste ningún archivo.';
  if (!/\.(pdf|jpe?g|png)$/i.test(archivo.name)) return 'Ese formato no sirve. Sube un PDF, JPG o PNG.';
  if (archivo.size > 10 * 1024 * 1024) return 'El archivo pesa más de 10 MB.';
  if (!archivo.size) return 'El archivo está vacío.';
  return '';
}

const pesoArchivo = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

// reprogramar o agendar una reunión (se usa en Mi red y en el perfil del consorcio)
function prepararReunion() {
  const dialogo = $('#dlg-reunion');
  if (!dialogo) return () => {};
  const form = $('#form-reunion');
  const c = form.elements;

  function abrir(idConsorcio) {
    form.reset();
    $$('.campo', form).forEach((campo) => marcar($('input, select', campo), ''));
    c.consorcio.innerHTML = estado.favoritos.consorcios.map((id) => `<option value="${id}">${esc(consorcio(id).nombre)}</option>`).join('')
      || CONSORCIOS.slice(0, 3).map((x) => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('');
    c.consorcio.value = idConsorcio ?? estado.reunion?.consorcio ?? c.consorcio.options[0].value;
    const hoy = new Date();
    c.fecha.min = hoy.toISOString().slice(0, 10);
    if (estado.reunion && new Date(estado.reunion.fecha) > hoy) {
      const actual = new Date(estado.reunion.fecha);
      c.fecha.value = actual.toLocaleDateString('en-CA');
      c.hora.value = actual.toTimeString().slice(0, 5);
    }
    dialogo.showModal();
    c.fecha.focus();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fecha = c.fecha.value && c.hora.value ? new Date(`${c.fecha.value}T${c.hora.value}`) : null;
    const hora = c.hora.value ? Number(c.hora.value.slice(0, 2)) : null;
    const ok = revisar([
      [c.fecha, c.fecha.value ? '' : 'Elige el día de la reunión.'],
      [c.hora, !c.hora.value ? 'Elige la hora.' : fecha <= new Date() ? 'Elige una fecha y hora que aún no pasen.'
        : hora < 8 || hora >= 19 ? 'El consorcio atiende de 8:00 a 19:00 (hora de Lima).' : '']
    ]);
    if (!ok) return;
    const cons = consorcio(c.consorcio.value);
    estado.reunion = { consorcio: cons.id, titulo: c.tema.value.trim() || `Reunión con ${cons.nombre}`, fecha: fecha.toISOString() };
    conversacion(cons.id).mensajes.push({ de: 'yo', tipo: 'texto', texto: `Propongo reunirnos el ${fechaReunion(fecha)} (hora de Lima).`, hora: horaActual() });
    cambio();
    dialogo.close();
    avisar(`Agendamos la reunión con ${cons.nombre} y le avisamos por el chat.`);
  });

  return abrir;
}


// =================== MI RED ===================
function paginaMiRed() {
  const abrirReunion = prepararReunion();

  refrescar = () => {
    const red = estado.favoritos.consorcios.map(consorcio);
    const fichas = red.map((c) => [c, ficha(c.id)]);
    const compras = fichas.flatMap(([, f]) => f.historial);
    const aceptadas = estado.cotizaciones.filter((c) => c.estado === 'aceptada' && c.precio);
    const volumen = compras.reduce((t, h) => t + h.total, 0) + aceptadas.reduce((t, c) => t + c.precio * c.volumen, 0);
    const cumplimiento = fichas.length ? Math.round(fichas.reduce((t, [, f]) => t + f.cumplimiento, 0) / fichas.length) : 0;

    $('#indicadores').innerHTML = [
      ['personas', red.length, 'Consorcios en tu red', `${red.reduce((t, c) => t + c.empresas, 0)} empresas en total`],
      ['caja', compras.length + aceptadas.length, 'Compras este año', `${cotizacionesEnCurso().length} cotizaciones en curso`],
      ['monedas', soles(volumen), 'Volumen comprado', 'Enero a la fecha'],
      ['reloj', `${cumplimiento} %`, 'Entregas a tiempo', 'Promedio de tu red']
    ].map(([ic, valor, titulo, detalle]) => `<div class="indicador vidrio">${icono(ic)}<div><strong>${valor}</strong><span>${titulo}</span><small>${detalle}</small></div></div>`).join('');

    $('#proveedores').innerHTML = fichas.map(([c, f]) => {
      const ultima = f.historial[0];
      const contacto = f.contactos[0];
      const p = PRODUCTOS.find((x) => x.consorcio === c.id);
      const disponible = p ? `${p.nombre} · ${cantidad(p.disponible, p.unidad)} libres` : f.proximos[0]?.detalle ?? `${libres(c)} t libres`;
      return `<article class="proveedor vidrio">
        <img class="proveedor-foto" src="../Imagenes/productos/${f.foto}.jpg" alt="" width="170" height="206" loading="lazy">
        <div class="proveedor-cuerpo">
          <div class="proveedor-cabecera">
            ${avatarContacto({ nombre: c.siglas, estado: contacto.estado }, c.color)}
            <div><h3><a href="consorcio.html?id=${c.id}">${esc(c.nombre)}</a></h3><p>${esc(contacto.nombre)} · ${esc(contacto.cargo)} · ${esc(contacto.estado)}</p></div>
            <span class="pastilla">${esc(f.etiqueta)}</span>
          </div>
          <dl class="proveedor-datos">
            <div><dt>Última compra</dt><dd>${ultima ? `${ultima.fecha} · ${ultima.cantidad} t` : 'Aún sin compras'}</dd></div>
            <div><dt>Historial</dt><dd>${f.historial.length} ${f.historial.length === 1 ? 'compra' : 'compras'}</dd></div>
            <div><dt>Disponibilidad</dt><dd>${esc(disponible)}</dd></div>
          </dl>
          <div class="proveedor-cumple"><p><span>Cumplimiento contigo</span><strong>${f.cumplimiento} %</strong></p>${barra(f.cumplimiento, 100, 'barra-ok')}</div>
          <div class="proveedor-acciones">
            <a class="btn btn-azul btn-chico" href="mensajes.html?c=${c.id}">${icono('chat')} Enviar mensaje</a>
            ${ultima
              ? `<button type="button" class="btn btn-celeste btn-chico" data-cotizar data-producto="${ultima.producto}" data-volumen="${ultima.cantidad}">${icono('deshacer')} Repetir pedido</button>`
              : `<button type="button" class="btn btn-celeste btn-chico" data-cotizar data-producto="${p?.id ?? 'otro'}">${icono('cotizar')} Pedir cotización</button>`}
            <a class="enlace" href="consorcio.html?id=${c.id}">Ver perfil ${icono('flecha')}</a>
          </div>
        </div>
      </article>`;
    }).join('') || `<div class="vacio vidrio"><p>Tu red está vacía. Guarda consorcios desde Explorar para tenerlos aquí.</p>
      <a class="btn btn-azul btn-chico" href="explorar.html#consorcios">Buscar consorcios</a></div>`;

    // próxima reunión
    const r = estado.reunion;
    const vigente = r && new Date(r.fecha) > new Date();
    $('#reunion').innerHTML = vigente
      ? `<p class="reunion-etiqueta">Próxima reunión</p><h2>${esc(r.titulo)}</h2>
        <p class="reunion-fecha">${icono('reloj')} ${esc(fechaReunion(r.fecha))} (hora de Lima)</p>
        <div class="reunion-acciones"><button type="button" class="btn btn-azul btn-chico" data-aviso="La videollamada se abrirá aquí cuando el servicio esté conectado.">Unirme</button>
        <button type="button" class="btn btn-blanco btn-chico" data-reunion>Reprogramar</button></div>`
      : `<p class="reunion-etiqueta">Reuniones</p><h2>${r ? 'Tu última reunión ya pasó' : 'No tienes reuniones agendadas'}</h2>
        <p class="reunion-fecha">Coordina una revisión de lote o de precios.</p>
        <div class="reunion-acciones"><button type="button" class="btn btn-azul btn-chico" data-reunion>Agendar reunión</button></div>`;

    $('#contactos').innerHTML = fichas.map(([c, f]) => `<li>
      ${avatarContacto(f.contactos[0], c.color, 'avatar-chico')}
      <div><strong>${esc(f.contactos[0].nombre)}</strong><span>${esc(c.nombre)}</span></div>
      <a class="btn-circulo" href="mensajes.html?c=${c.id}" aria-label="Escribir a ${esc(f.contactos[0].nombre)}">${icono('chat')}</a>
    </li>`).join('') || '<li class="tenue">Agrega consorcios a tu red para ver sus contactos.</li>';

    // actividad: último mensaje de cada conversación de la red
    const actividad = red.map((c) => [c, conversacion(c.id).mensajes.filter((m) => m.de !== 'yo').at(-1)]).filter(([, m]) => m);
    $('#actividad-red').innerHTML = actividad.slice(0, 4).map(([c, m]) => `<li>
      ${icono({ archivo: 'documento', propuesta: 'monedas', voz: 'mic' }[m.tipo] ?? 'chat')}
      <div><a href="mensajes.html?c=${c.id}">${esc(resumenMensaje(m).replace(/^[^:]+: /, `${m.autor ?? c.siglas} · `))}</a><span>${esc(c.nombre)} · ${esc(m.hora)}</span></div>
    </li>`).join('') || '<li class="tenue">Aún no hay actividad.</li>';
  };

  document.addEventListener('click', (e) => { if (e.target.closest('[data-reunion]')) abrirReunion(); });
  refrescar();
}


// =================== MENSAJES ===================
function paginaMensajes() {
  const layout = $('.msj-layout');
  let filtro = 'todos';
  const ids = () => [...new Set([...Object.keys(estado.conversaciones), ...estado.favoritos.consorcios])];
  let elegido = consorcio(parametros.get('c')) ? parametros.get('c') : ids()[0];
  if (parametros.get('c')) layout.classList.add('is-hilo');

  function elegir(id) {
    elegido = id;
    conversacion(id).sinLeer = 0;
    history.replaceState(null, '', `mensajes.html?c=${id}`);
    layout.classList.add('is-hilo');
    cambio();
    $('#escribir-texto')?.focus();
  }

  function enviar(mensaje) {
    conversacion(elegido).mensajes.push({ de: 'yo', hora: horaActual(), ...mensaje });
    cambio();
    const flujo = $('.hilo-mensajes');
    flujo.scrollTop = flujo.scrollHeight;
  }

  refrescar = () => {
    const texto = normal($('#buscar-chat').value.trim());
    $$('[data-chats]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.chats === filtro)));
    const lista = ids().filter((id) => {
      const conv = conversacion(id);
      return (!texto || normal(consorcio(id).nombre + ' ' + contactoPrincipal(id).nombre).includes(texto))
        && (filtro !== 'sinleer' || conv.sinLeer)
        && (filtro !== 'pedidos' || pedidoCon(id));
    });
    $('.cuenta-sinleer').textContent = ids().filter((id) => conversacion(id).sinLeer).length;

    $('#chats').innerHTML = lista.map((id) => {
      const c = consorcio(id);
      const conv = conversacion(id);
      const ultimo = conv.mensajes.at(-1);
      return `<li><button type="button" class="chat ${id === elegido ? 'is-elegido' : ''}" data-chat="${id}" aria-current="${id === elegido}">
        ${avatarContacto({ nombre: c.siglas, estado: contactoPrincipal(id).estado }, c.color)}
        <span class="chat-texto"><span class="chat-fila"><strong>${esc(c.nombre)}</strong><small>${esc(ultimo?.hora ?? '')}</small></span>
        <span class="chat-fila"><span class="chat-previa">${esc(resumenMensaje(ultimo))}</span>${conv.sinLeer ? `<span class="chat-contador" aria-label="${conv.sinLeer} sin leer">${conv.sinLeer}</span>` : ''}</span></span>
      </button></li>`;
    }).join('') || '<li class="tenue">No hay conversaciones con ese filtro.</li>';

    pintarHilo();
    pintarLateral();
  };

  function pintarHilo() {
    const c = consorcio(elegido);
    const contacto = contactoPrincipal(elegido);
    const conv = conversacion(elegido);
    $('#hilo-cabecera').innerHTML = `
      <button type="button" class="btn-circulo hilo-volver" aria-label="Volver a las conversaciones">${icono('volver')}</button>
      ${avatarContacto({ nombre: c.siglas, estado: contacto.estado }, c.color)}
      <div><h2>${esc(contacto.nombre)} · ${esc(c.nombre)}</h2><p class="${enLinea(contacto) ? 'en-linea' : ''}">${enLinea(contacto) ? 'En línea ahora' : esc(contacto.estado)}</p></div>
      <button type="button" class="btn-circulo" data-aviso="Las llamadas se habilitarán cuando el servicio esté conectado." aria-label="Llamar">${icono('telefono')}</button>
      <button type="button" class="btn-circulo" data-aviso="Las videollamadas se habilitarán cuando el servicio esté conectado." aria-label="Videollamada">${icono('video')}</button>`;

    const flujo = $('.hilo-mensajes');
    flujo.innerHTML = conv.mensajes.map((m, i) => {
      let cuerpo = esc(m.texto);
      if (m.tipo === 'propuesta') {
        const cot = cotizacion(m.cotizacion);
        cuerpo = cot ? `<div class="propuesta-chat">
          <span class="propuesta-etiqueta">Propuesta compartida</span>
          <strong>${esc(cot.titulo)} · ${cantidad(cot.volumen, cot.unidad ?? 't')}</strong>
          <span>${soles(cot.precio)} por tonelada · Total ${soles(cot.precio * cot.volumen)}</span>
          ${chipEstado(NOMBRE_ESTADO[cot.estado], TONO_COTIZACION[cot.estado])}
          <a class="btn btn-azul btn-chico" href="cotizaciones.html?id=${cot.id}">${['propuesta', 'negociacion'].includes(cot.estado) ? 'Revisar y responder' : 'Ver cotización'} ${icono('flecha')}</a>
        </div>` : 'Propuesta no disponible';
      }
      if (m.tipo === 'archivo') {
        cuerpo = `<div class="archivo-chat">${icono('documento')}<span><strong>${esc(m.nombre)}</strong><small>${esc(m.detalle)}</small></span>
          ${m.de === 'yo' ? '' : `<button type="button" class="btn-circulo" data-bajar="${i}" aria-label="Descargar ${esc(m.nombre)}">${icono('descargar')}</button>`}</div>`;
      }
      if (m.tipo === 'voz') {
        cuerpo = `<div class="voz-chat"><button type="button" class="btn-circulo" data-escuchar="${i}" aria-label="Escuchar nota de voz">${icono('play')}</button>
          <span class="voz-chat-ondas" aria-hidden="true">${'<i></i>'.repeat(18)}</span><small>${esc(m.duracion)}</small></div>
          <p class="voz-chat-texto">Transcripción: “${esc(m.texto)}”</p>`;
      }
      return `<li class="burbuja burbuja-${m.de === 'yo' ? 'yo' : 'ellos'}">${cuerpo}<small class="burbuja-hora">${esc(m.hora)}${m.de === 'yo' && i === conv.mensajes.length - 1 ? ' · Enviado' : ''}</small></li>`;
    }).join('') || `<li class="hilo-vacio">${icono('chat')}<p>Escribe tu primer mensaje a ${esc(c.nombre)}.</p></li>`;
    flujo.scrollTop = flujo.scrollHeight;
  }

  function pintarLateral() {
    const c = consorcio(elegido);
    const cot = pedidoCon(elegido);
    const etapa = cot ? ETAPAS_COTIZACION.indexOf(cot.estado) : -1;
    $('#pedido-chat').innerHTML = cot
      ? `<h2>Pedido en conversación</h2><p><strong>${esc(cot.titulo)}</strong> · ${cantidad(cot.volumen, cot.unidad ?? 't')}${cot.precio ? ` · ${soles(cot.precio * cot.volumen)}` : ''}</p>
        ${barra(etapa + 1, 4)}<p class="chico">Paso ${etapa + 1} de 4: ${NOMBRE_ESTADO[cot.estado].toLowerCase()}</p>
        <a class="enlace" href="cotizaciones.html?id=${cot.id}">Abrir cotización</a>`
      : `<h2>Sin pedidos abiertos</h2><p class="chico">Pide una cotización y la seguirás desde aquí.</p>
        <button type="button" class="btn btn-azul btn-chico" data-cotizar data-producto="${PRODUCTOS.find((p) => p.consorcio === elegido)?.id ?? 'otro'}">Pedir cotización</button>`;

    $('#pendientes-chat').innerHTML = cot?.requisitos.length
      ? cot.requisitos.map((r) => `<li>${icono(r.listo ? 'escudo' : 'reloj', r.listo ? 'ok' : 'espera')}<span>${esc(r.nombre)}</span></li>`).join('')
      : '<li class="tenue">Nada pendiente.</li>';

    const archivos = conversacion(elegido).mensajes.map((m, i) => [m, i]).filter(([m]) => m.tipo === 'archivo');
    $('#archivos-chat').innerHTML = archivos.length
      ? archivos.map(([m, i]) => `<li>${icono('documento')}<span>${esc(m.nombre)}</span>${m.de === 'yo' ? '<small>Enviado</small>' : `<button type="button" class="btn-circulo" data-bajar="${i}" aria-label="Descargar ${esc(m.nombre)}">${icono('descargar')}</button>`}</li>`).join('')
      : '<li class="tenue">Aún no hay archivos.</li>';
    $('#perfil-chat').href = `consorcio.html?id=${c.id}`;
  }

  // escribir y enviar
  $('#form-escribir').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#escribir-texto');
    const texto = input.value.trim();
    if (!texto) return input.focus();
    input.value = '';
    enviar({ tipo: 'texto', texto });
  });

  $('#adjuntar').addEventListener('change', (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    const error = revisarArchivo(archivo);
    if (error) return avisar(error);
    enviar({ tipo: 'archivo', nombre: archivo.name, detalle: pesoArchivo(archivo.size) });
    avisar(`Enviamos ${archivo.name}.`);
  });

  prepararVoz($('#dictar'), (texto) => {
    if (texto) $('#escribir-texto').value = texto;
    $('#escribir-texto').focus();
  }, (fase) => $('#dictar').classList.toggle('is-escuchando', fase === 'escuchando'));

  document.addEventListener('click', (e) => {
    const chat = e.target.closest('[data-chat]');
    const rapida = e.target.closest('[data-rapida]');
    const bajar = e.target.closest('[data-bajar]');
    const escuchar = e.target.closest('[data-escuchar]');
    const chats = e.target.closest('[data-chats]');
    if (chat) elegir(chat.dataset.chat);
    if (rapida) enviar({ tipo: 'texto', texto: rapida.dataset.rapida });
    if (chats) { filtro = chats.dataset.chats; refrescar(); }
    if (e.target.closest('.hilo-volver')) layout.classList.remove('is-hilo');
    if (bajar) {
      const m = conversacion(elegido).mensajes[Number(bajar.dataset.bajar)];
      descargarEjemplo(m.nombre, `${consorcio(elegido).nombre} · ${m.detalle}`);
    }
    // la nota de voz se lee en voz alta con la transcripción
    if (escuchar) {
      const m = conversacion(elegido).mensajes[Number(escuchar.dataset.escuchar)];
      if (!window.speechSynthesis) return avisar(`Transcripción: “${m.texto}”`);
      speechSynthesis.cancel();
      const voz = new SpeechSynthesisUtterance(m.texto);
      voz.lang = 'es-PE';
      speechSynthesis.speak(voz);
    }
  });

  $('#buscar-chat').addEventListener('input', refrescar);
  if (elegido) conversacion(elegido).sinLeer = 0;
  guardarEstado(false);
  refrescar();
}


// =================== PERFIL DEL CONSORCIO ===================
function paginaConsorcio() {
  const pedido = parametros.get('id');
  const id = consorcio(pedido) ? pedido : consorcio(estado.ultimoConsorcio) ? estado.ultimoConsorcio : (estado.favoritos.consorcios[0] ?? 'mango-peru');
  const c = consorcio(id);
  const f = ficha(id);
  estado.ultimoConsorcio = id;
  guardarEstado(false);
  document.title = `${c.nombre} | Nexo Export`;
  $('.ruta li:last-child').textContent = c.nombre;
  history.replaceState(null, '', `consorcio.html?id=${id}`);

  const productos = PRODUCTOS.filter((p) => p.consorcio === id);

  refrescar = () => {
    const guardado = esFavorito('consorcios', id);
    $('#portada').style.backgroundImage = `linear-gradient(105deg, rgba(3, 43, 61, 0.9), rgba(3, 43, 61, 0.25) 75%), url('../Imagenes/productos/${f.foto}.jpg')`;
    $('#portada').innerHTML = `
      <div class="portada-identidad">
        ${avatarContacto({ nombre: c.siglas, estado: f.contactos[0].estado }, c.color, 'avatar-grande')}
        <div>
          <h1>${esc(c.nombre)}</h1>
          <p>${icono('ubicacion')} ${esc(c.region)}, Perú · ${c.empresas} empresas asociadas</p>
          <p class="portada-chips">${c.auditado ? '<span class="pastilla">Auditado</span>' : '<span class="pastilla">En auditoría</span>'}<span class="pastilla">${esc(f.etiqueta)}</span></p>
        </div>
      </div>
      <div class="portada-acciones">
        <a class="btn btn-blanco" href="mensajes.html?c=${id}">${icono('chat')} Mensaje</a>
        <button type="button" class="btn btn-celeste" data-cotizar data-producto="${productos[0]?.id ?? 'otro'}" ${productos[0] ? '' : `data-nota="${esc(`Quiero cotizar con ${c.nombre}.`)}"`}>${icono('mas')} Pedir cotización</button>
        <button type="button" class="btn-circulo btn-guardar-portada" data-favorito="consorcios" data-id="${id}" aria-pressed="${guardado}" aria-label="${guardado ? 'Quitar de' : 'Guardar en'} favoritos: ${esc(c.nombre)}">${icono('guardarLinea', 'si-vacio')}${icono('guardar', 'si-lleno')}</button>
      </div>`;

    $('#cifras').innerHTML = [[f.historial.length, f.historial.length === 1 ? 'compra contigo' : 'compras contigo'], [`${f.cumplimiento} %`, 'cumplimiento'], [`${c.capacidad} t`, 'capacidad por campaña'], [`${libres(c)} t`, 'disponibles ahora']]
      .map(([v, t]) => `<div class="cifra vidrio"><strong>${v}</strong><span>${t}</span></div>`).join('');

    $('#disponibilidad').innerHTML = productos.map((p) => `<li>
        <img src="${fotoProducto(p)}" alt="" width="84" height="72">
        <div class="disp-texto"><strong>${esc(p.nombre)}</strong><small>${cantidad(p.disponible, p.unidad)} libres de ${c.capacidad} t</small>${barra(c.comprometido, c.capacidad)}</div>
        <span class="disp-precio">${esc(precioUnidad(p))}</span>
        <button type="button" class="btn btn-azul btn-chico" data-cotizar data-producto="${p.id}">Cotizar</button>
      </li>`).join('') + f.proximos.map((x) => {
        const activo = estado.alertas.includes(x.id);
        return `<li>
        <img src="../Imagenes/productos/${f.foto}.jpg" alt="" width="84" height="72">
        <div class="disp-texto"><strong>${esc(x.nombre)}</strong><small>${esc(x.detalle)}</small></div>
        <span class="disp-precio">Por definir</span>
        <button type="button" class="btn ${activo ? 'btn-celeste' : 'btn-azul'} btn-chico" data-alerta="${x.id}" aria-pressed="${activo}">${activo ? `${icono('check')} Te avisaremos` : 'Avisarme'}</button>
      </li>`;
      }).join('') || '<li class="tenue">Este consorcio aún no publica productos.</li>';

    $('#historial-compras').innerHTML = f.historial.length ? `<table class="tabla-historial">
        <thead><tr><th scope="col">Fecha</th><th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Total</th><th scope="col">Estado</th><th scope="col"><span class="visualmente-oculto">Acción</span></th></tr></thead>
        <tbody>${f.historial.map((h) => `<tr>
          <td>${h.fecha}</td><td>${esc(producto(h.producto).nombre)}</td><td>${h.cantidad} t</td><td>${soles(h.total)}</td><td>${chipEstado('Entregado', 'ok')}</td>
          <td><button type="button" class="enlace" data-cotizar data-producto="${h.producto}" data-volumen="${h.cantidad}">${icono('deshacer')} Repetir</button></td></tr>`).join('')}</tbody>
      </table>` : '<p class="tenue">Aún no compras a este consorcio. Tu primera cotización aparecerá aquí.</p>';

    $('#certificaciones').innerHTML = f.certificados.map(([n, v, ok]) => `<li>${icono('escudo', ok ? 'ok' : 'espera')}<div><strong>${esc(n)}</strong><span>${esc(v)}</span></div></li>`).join('');
    $('#equipo').innerHTML = f.contactos.map((k) => `<li>
      ${avatarContacto(k, 'blanco', 'avatar-chico')}
      <div><strong>${esc(k.nombre)}</strong><span>${esc(k.cargo)}</span></div>
      <a class="btn-circulo" href="mensajes.html?c=${id}" aria-label="Escribir a ${esc(k.nombre)}">${icono('chat')}</a>
    </li>`).join('');
  };

  document.addEventListener('click', (e) => {
    const alerta = e.target.closest('[data-alerta]');
    if (!alerta) return;
    const nombre = f.proximos.find((x) => x.id === alerta.dataset.alerta).nombre;
    const i = estado.alertas.indexOf(alerta.dataset.alerta);
    if (i === -1) estado.alertas.push(alerta.dataset.alerta);
    else estado.alertas.splice(i, 1);
    cambio();
    avisar(i === -1 ? `Te avisaremos cuando ${nombre} esté disponible.` : `Ya no te avisaremos de ${nombre}.`);
  });

  refrescar();
}


// ------ arranque: solo entra un importador con sesión ------
if (!cuenta || cuenta.perfil !== 'importador') {
  location.replace('../acceso/ingresar.html?perfil=importador');
} else {
  cargarEstado(cuenta);
  arrancar();
}
