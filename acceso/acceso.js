// ------ comportamiento de las pantallas de acceso (usa cuentas.js) ------
const pagina = document.body.dataset.pagina;
const parametros = new URLSearchParams(location.search);
const perfil = parametros.get('perfil') === 'exportador' ? 'exportador' : 'importador';
const tienePerfil = pagina === 'ingresar' || pagina === 'registro';

const $ = (selector, base = document) => base.querySelector(selector);
const $$ = (selector, base = document) => [...base.querySelectorAll(selector)];

// ------ panel derecho según el perfil ------
const paneles = {
  importador: {
    titulo: 'Importa directo desde Perú',
    texto: 'Encuentra consorcios verificados, cotiza y sigue tu carga desde un solo lugar.',
    puntos: [['acceso/panel-escudo', 'Consorcios auditados'], ['acceso/panel-chat', 'Cotizaciones'], ['acceso/panel-globo', 'Seguimiento']]
  },
  exportador: {
    titulo: 'Lleva tu cosecha al mundo',
    texto: 'Muestra tu oferta, ordena tus documentos y recibe solicitudes de importadores.',
    puntos: [['acceso/panel-caja', 'Inventario'], ['iconos/documento-azul', 'Documentos'], ['acceso/panel-chat', 'Cotizaciones']]
  }
};

function pintarPanel(nombre) {
  const datos = paneles[nombre];
  $('.acceso-mensaje h2').textContent = datos.titulo;
  $('.acceso-mensaje p').textContent = datos.texto;
  $('.acceso-mensaje ul').replaceChildren(...datos.puntos.map(([icono, texto]) => {
    const li = document.createElement('li');
    const img = document.createElement('img');
    img.src = `../Imagenes/${icono}.svg`;
    img.alt = '';
    li.append(img, texto);
    return li;
  }));
  document.body.classList.toggle('perfil-exportador-activo', nombre === 'exportador');
}

// deja solo lo que corresponde al perfil y completa los textos
function aplicarPerfil(nombre) {
  $$('[data-solo]').forEach((el) => { if (el.dataset.solo !== nombre) el.remove(); });
  $$('[data-perfil-texto]').forEach((el) => { el.textContent = el.dataset.perfilTexto.replace('{perfil}', nombre); });
  $$('[data-perfil-href]').forEach((el) => { el.href = `${el.dataset.perfilHref}?perfil=${nombre}`; });
  $$('.btn-principal').forEach((el) => el.classList.add(nombre === 'exportador' ? 'btn-exportador' : 'btn-azul'));
  pintarPanel(nombre);
}

// ------ avisos ------
const aviso = $('.aviso');
let ocultarAviso = null;

function avisar(texto) {
  aviso.textContent = texto;
  aviso.classList.add('is-visible');
  clearTimeout(ocultarAviso);
  ocultarAviso = setTimeout(() => aviso.classList.remove('is-visible'), 3500);
}

document.addEventListener('click', (e) => {
  const pendiente = e.target.closest('[data-aviso]');
  if (!pendiente) return;
  e.preventDefault();
  avisar(pendiente.dataset.aviso);
});

// ------ ver / ocultar contraseña ------
document.addEventListener('click', (e) => {
  const boton = e.target.closest('.ver-clave');
  if (!boton) return;
  const input = $('input', boton.parentElement);
  const mostrar = input.type === 'password';
  input.type = mostrar ? 'text' : 'password';
  boton.setAttribute('aria-pressed', String(mostrar));
  boton.setAttribute('aria-label', mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
});

// ------ manejo de errores en los campos ------
function marcar(input, mensaje) {
  const campo = input.closest('.campo');
  const ayuda = $('.campo-ayuda', campo);
  if (ayuda.dataset.original === undefined) ayuda.dataset.original = ayuda.textContent;
  campo.classList.toggle('is-error', Boolean(mensaje));
  input.setAttribute('aria-invalid', String(Boolean(mensaje)));
  ayuda.textContent = mensaje || ayuda.dataset.original;
}

function validarCampo(input) {
  let mensaje = validadores[input.dataset.validar](input.value);
  if (input.dataset.igualA) {
    const otro = input.form.elements[input.dataset.igualA];
    mensaje = !input.value ? 'Repite tu contraseña.' : input.value !== otro.value ? 'Las contraseñas no coinciden.' : '';
  }
  marcar(input, mensaje);
  return !mensaje;
}

// valida todo y lleva el foco al primer error
function validarFormulario(form) {
  const campos = $$('[data-validar]', form).filter((i) => !i.closest('[hidden]'));
  const malos = campos.filter((i) => !validarCampo(i));
  if (malos.length) malos[0].focus();
  return !malos.length;
}

// se revisa al salir del campo, y mientras escribe solo si ya tenía error
document.addEventListener('focusout', (e) => {
  if (e.target.matches('[data-validar]') && e.target.value) validarCampo(e.target);
});

document.addEventListener('input', (e) => {
  if (e.target.matches('[data-validar]') && e.target.closest('.campo.is-error')) validarCampo(e.target);
  if (e.target.name === 'ruc') e.target.value = e.target.value.replace(/\D/g, '');
});

// evita el doble envío mientras se procesa
async function procesar(form, tarea) {
  const boton = $('[type="submit"]', form);
  if (boton.disabled) return;
  boton.disabled = true;
  try {
    await tarea();
  } catch (error) {
    console.error(error);
    avisar('No se pudo completar la acción. Revisa que el navegador permita guardar datos.');
  } finally {
    boton.disabled = false;
  }
}

// ------ casillas del código de 6 dígitos ------
function prepararCodigo(contenedor) {
  const casillas = $$('.codigo-casilla', contenedor);

  function repartir(desde, texto) {
    const digitos = texto.replace(/\D/g, '').split('');
    if (!digitos.length) return;
    casillas.slice(desde).forEach((c) => { if (digitos.length) c.value = digitos.shift(); });
    const vacia = casillas.find((c) => !c.value);
    (vacia ?? casillas.at(-1)).focus();
  }

  casillas.forEach((casilla, i) => {
    casilla.addEventListener('input', () => {
      const texto = casilla.value;
      casilla.value = '';
      repartir(i, texto);
    });
    casilla.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !casilla.value && i > 0) {
        casillas[i - 1].value = '';
        casillas[i - 1].focus();
        e.preventDefault();
      }
    });
    casilla.addEventListener('paste', (e) => {
      e.preventDefault();
      repartir(0, e.clipboardData.getData('text'));
    });
  });

  return {
    valor: () => casillas.map((c) => c.value).join(''),
    limpiar: () => casillas.forEach((c) => { c.value = ''; }),
    enfocar: () => casillas[0].focus()
  };
}

// cuenta regresiva para volver a pedir el código
function prepararReenvio(obtenerCodigo, alReenviar) {
  const boton = $('.reenviar');

  function actualizar() {
    const codigo = obtenerCodigo();
    if (!codigo) return;
    const faltan = Math.max(0, Math.ceil((codigo.reenviarDesde - Date.now()) / 1000));
    boton.disabled = faltan > 0;
    boton.textContent = faltan > 0 ? `Puedes pedir un nuevo código en 00:${String(faltan).padStart(2, '0')}` : 'Reenviar código';
    $('.demo strong').textContent = codigo.valor;
  }

  boton.addEventListener('click', () => {
    alReenviar();
    actualizar();
    avisar('Generamos un código nuevo.');
  });

  setInterval(actualizar, 1000);
  return actualizar;
}


// =================== INGRESAR ===================
function paginaIngresar() {
  const form = $('#form-ingresar');
  const tarjeta = $('.acceso-tarjeta');
  const identificador = form.elements.identificador;
  const error = $('.mensaje-error', form);
  const boton = $('[type="submit"]', form);
  const titulo = $('.acceso-titulo');
  const subtitulo = $('.acceso-subtitulo');
  let fallos = 0;

  $(`.pestana[data-pestana="${perfil}"]`).setAttribute('aria-current', 'page');

  if (sessionStorage.getItem('nexo.aviso')) {
    avisar(sessionStorage.getItem('nexo.aviso'));
    sessionStorage.removeItem('nexo.aviso');
  }

  // estado "no encontramos tu cuenta" del figma
  function noEncontrada(activo) {
    $$('[data-vista="normal"]', tarjeta).forEach((el) => { el.hidden = activo; });
    $$('[data-vista="sin-cuenta"]', tarjeta).forEach((el) => { el.hidden = !activo; });
    titulo.textContent = activo ? 'No encontramos tu cuenta' : 'Hola de nuevo';
    subtitulo.textContent = activo
      ? `Revisa el dato o crea tu cuenta de ${perfil}.`
      : `Ingresa a tu cuenta de ${perfil}.`;

    if (!activo) {
      marcar(identificador, '');
      return;
    }
    const otro = perfil === 'importador' ? 'exportador' : 'importador';
    marcar(identificador, buscarCuenta(otro, identificador.value)
      ? `No es una cuenta de ${perfil}, pero sí existe como ${otro}. Cambia de pestaña.`
      : `No hay una cuenta de ${perfil} con este dato.`);
  }

  noEncontrada(false);

  $('#otro-correo').addEventListener('click', () => {
    noEncontrada(false);
    identificador.value = '';
    identificador.focus();
  });

  identificador.addEventListener('input', () => {
    if (!$('[data-vista="sin-cuenta"]').hidden) noEncontrada(false);
    error.textContent = '';
  });

  // despues de 5 fallos se bloquea 30 segundos
  function bloquear() {
    let segundos = 30;
    boton.dataset.bloqueado = 'si';
    const reloj = setInterval(() => {
      segundos -= 1;
      error.textContent = `Demasiados intentos. Espera ${segundos} s.`;
      if (segundos <= 0) {
        clearInterval(reloj);
        delete boton.dataset.bloqueado;
        boton.disabled = false;
        error.textContent = '';
        fallos = 0;
      }
    }, 1000);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (boton.dataset.bloqueado) return;
    error.textContent = '';

    // si la cuenta no existe, no hace falta pedir la contraseña
    if (!validarCampo(identificador)) return identificador.focus();
    const cuenta = buscarCuenta(perfil, identificador.value);
    if (!cuenta) return noEncontrada(true);
    if (!validarFormulario(form)) return;

    procesar(form, async () => {
      if (await cifrar(form.elements.clave.value, cuenta.sal) !== cuenta.clave) {
        fallos += 1;
        marcar(form.elements.clave, 'La contraseña no es correcta.');
        form.elements.clave.select();
        if (fallos >= 5) bloquear();
        return;
      }
      iniciarSesion(cuenta, form.elements.recordar.checked);
      location.href = perfil === 'exportador' ? '../exportador/inicio.html' : 'panel.html';
    }).then(() => { if (boton.dataset.bloqueado) boton.disabled = true; });
  });
}


// =================== REGISTRO (datos -> acceso -> código -> listo) ===================
function paginaRegistro() {
  const BORRADOR = `nexo.registro.${perfil}`;
  let registro = leer(sessionStorage, BORRADOR, {});
  let creada = false;

  const formDatos = $('#form-datos');
  const formAcceso = $('#form-acceso');
  const formCodigo = $('#form-codigo');
  const casillas = prepararCodigo($('.codigo'));
  const guardarBorrador = () => guardar(sessionStorage, BORRADOR, registro);

  const textos = {
    datos: perfil === 'exportador'
      ? ['Registra tu empresa', 'Perfil de exportador para productores y MYPEs.']
      : ['Crea tu cuenta', 'Perfil de importador. Primero, cuéntanos quién eres.'],
    acceso: perfil === 'exportador'
      ? ['Protege tu cuenta', 'Datos de contacto de quien administrará la cuenta.']
      : ['Protege tu cuenta', 'Estos datos te servirán para ingresar.'],
    codigo: ['Verifica tu cuenta', ''],
    listo: ['¡Tu cuenta está lista!', perfil === 'exportador'
      ? 'Estamos validando tu RUC. Te avisaremos cuando puedas publicar.'
      : 'Ya puedes explorar productos y pedir tu primera cotización.']
  };

  // no se puede saltar pasos escribiendo la dirección
  function pasoPermitido(pedido) {
    if (creada) return 'listo';
    if (pedido === 'codigo' && registro.codigo) return 'codigo';
    if ((pedido === 'acceso' || pedido === 'codigo') && registro.datos) return 'acceso';
    return 'datos';
  }

  function mostrarPaso(enfocar = true) {
    const paso = pasoPermitido(location.hash.slice(1));
    $$('[data-paso]').forEach((el) => { el.hidden = el.dataset.paso !== paso; });
    $('.confirmacion').hidden = paso !== 'listo';
    $('.pasos').hidden = paso === 'listo';

    const orden = ['datos', 'acceso', 'codigo'];
    $$('.pasos li').forEach((li, i) => {
      li.classList.toggle('is-hecho', i <= orden.indexOf(paso));
      if (i === orden.indexOf(paso)) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });

    const [titulo, subtitulo] = textos[paso];
    $('.acceso-titulo').textContent = titulo;
    $('.acceso-subtitulo').textContent = paso === 'codigo'
      ? `Escribe el código de 6 dígitos para ${registro.acceso.destino}.`
      : subtitulo;

    if (paso === 'codigo') actualizarReenvio();
    if (enfocar) {
      if (paso === 'codigo') casillas.enfocar();
      else $(`[data-paso="${paso}"] input`)?.focus();
    }
  }

  const irA = (paso) => {
    if (location.hash === `#${paso}`) mostrarPaso();
    else location.hash = paso;
  };

  const actualizarReenvio = prepararReenvio(() => registro.codigo, () => {
    registro.codigo = nuevoCodigo();
    guardarBorrador();
    casillas.limpiar();
    $('.mensaje-error', formCodigo).textContent = '';
  });

  // recupera lo que ya había escrito
  Object.entries(registro.datos ?? {}).forEach(([nombre, valor]) => {
    if (formDatos.elements[nombre]) formDatos.elements[nombre].value = valor;
  });

  formDatos.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validarFormulario(formDatos)) return;
    registro.datos = Object.fromEntries(new FormData(formDatos));
    guardarBorrador();
    irA('acceso');
  });

  $('#atras').addEventListener('click', () => irA('datos'));
  $('#cambiar-dato').addEventListener('click', () => irA('acceso'));

  formAcceso.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validarFormulario(formAcceso)) return;
    const campos = formAcceso.elements;

    const correo = campos.correo ? limpiarCorreo(campos.correo.value) : '';
    const celular = campos.celular ? limpiarCelular(campos.celular.value) : '';
    const contacto = campos.contacto ? limpiarIdentificador(campos.contacto.value) : '';
    const identificadores = [correo, celular, contacto].filter(Boolean);

    const repetido = identificadores.find((id) => buscarCuenta(perfil, id));
    if (repetido) {
      const input = repetido === celular ? campos.celular : campos.correo ?? campos.contacto;
      marcar(input, `Ya existe una cuenta de ${perfil} con este dato. Ingresa o usa otro.`);
      return input.focus();
    }

    procesar(formAcceso, async () => {
      const sal = crearSal();
      registro.acceso = {
        nombre: campos.nombreContacto?.value.trim() ?? registro.datos.nombre,
        correo: correo || (contacto.includes('@') ? contacto : ''),
        celular: celular || (contacto.includes('@') ? '' : contacto),
        destino: correo || contacto,
        sal,
        clave: await cifrar(campos.clave.value, sal)
      };
      registro.codigo = nuevoCodigo();
      guardarBorrador();
      casillas.limpiar();
      irA('codigo');
    });
  });

  formCodigo.addEventListener('submit', (e) => {
    e.preventDefault();
    const error = $('.mensaje-error', formCodigo);
    error.textContent = revisarCodigo(registro.codigo, casillas.valor());
    guardarBorrador();
    if (error.textContent) return casillas.enfocar();

    const { destino, ...acceso } = registro.acceso;
    const { nombre, ...datos } = registro.datos;
    const cuenta = { id: crearSal(), perfil, ...datos, ...acceso, creada: new Date().toISOString() };
    agregarCuenta(cuenta);
    iniciarSesion(cuenta, false);

    sessionStorage.removeItem(BORRADOR);
    registro = {};
    creada = true;
    irA('listo');
  });

  window.addEventListener('hashchange', () => mostrarPaso());
  mostrarPaso(false);
}


// =================== RECUPERAR CONTRASEÑA ===================
function paginaRecuperar() {
  const formBuscar = $('#form-buscar');
  const formNueva = $('#form-nueva');
  const casillas = prepararCodigo($('.codigo'));
  let cuenta = null;
  let codigo = null;

  $$('[data-volver-ingreso]').forEach((a) => { a.href = `ingresar.html?perfil=${perfil}`; });

  const actualizarReenvio = prepararReenvio(() => codigo, () => {
    codigo = nuevoCodigo();
    casillas.limpiar();
  });

  formBuscar.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validarFormulario(formBuscar)) return;
    const input = formBuscar.elements.identificador;
    // busca primero en el perfil desde el que vino
    const otro = perfil === 'importador' ? 'exportador' : 'importador';
    cuenta = buscarCuenta(perfil, input.value) ?? buscarCuenta(otro, input.value);
    if (!cuenta) {
      marcar(input, 'No encontramos una cuenta con este dato.');
      return input.focus();
    }
    codigo = nuevoCodigo();
    formBuscar.hidden = true;
    formNueva.hidden = false;
    $('.acceso-titulo').textContent = 'Crea una contraseña nueva';
    $('.acceso-subtitulo').textContent = `Escribe el código de verificación para ${limpiarIdentificador(input.value)}.`;
    actualizarReenvio();
    casillas.enfocar();
  });

  formNueva.addEventListener('submit', (e) => {
    e.preventDefault();
    const error = $('.mensaje-error', formNueva);
    const camposOk = validarFormulario(formNueva);
    error.textContent = camposOk ? revisarCodigo(codigo, casillas.valor()) : '';
    if (!camposOk) return;
    if (error.textContent) return casillas.enfocar();

    procesar(formNueva, async () => {
      const sal = crearSal();
      actualizarCuenta(cuenta.id, { sal, clave: await cifrar(formNueva.elements.clave.value, sal) });
      cerrarSesion();
      sessionStorage.setItem('nexo.aviso', 'Contraseña actualizada. Ya puedes ingresar.');
      location.href = `ingresar.html?perfil=${cuenta.perfil}`;
    });
  });
}


// =================== PANEL (temporal hasta la tercera etapa) ===================
function paginaPanel() {
  const cuenta = cuentaActual();
  if (!cuenta) {
    location.replace('acceso.html');
    return;
  }
  // el importador ya tiene su panel completo
  if (cuenta.perfil === 'importador') {
    location.replace('../importador/inicio.html');
    return;
  }
  if (cuenta.perfil === 'exportador') {
    location.replace('../exportador/inicio.html');
    return;
  }
  pintarPanel(cuenta.perfil);
  const nombre = (cuenta.nombre ?? cuenta.empresa ?? '').split(' ')[0];
  $('.acceso-titulo').textContent = `¡Hola, ${nombre}!`;
  $('.acceso-subtitulo').textContent =
    `Iniciaste sesión como ${cuenta.perfil} con ${cuenta.correo || cuenta.celular}.`;
  $('#cerrar-sesion').addEventListener('click', () => {
    cerrarSesion();
    location.href = '../index.html';
  });
}


// ------ arranque ------
if (tienePerfil) aplicarPerfil(perfil);

({
  ingresar: paginaIngresar,
  registro: paginaRegistro,
  recuperar: paginaRecuperar,
  panel: paginaPanel
})[pagina]?.();
