// ------ panel del exportador, parte 3: módulo Consorcio ------
// usa datos-exportador.js, panel-exportador.js y las piezas de panel-pedidos.js

// =================== PIEZAS DEL MÓDULO ===================
// "Frutos del Sur" -> "FS" (se saltan las palabras en minúscula)
const siglasDe = (nombre) => String(nombre || 'N').split(/\s+/).filter((p) => /^[A-ZÁÉÍÓÚÑ0-9]/.test(p)).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || 'N';
const avatarSiglas = (texto, clase = '') => `<span class="avatar avatar-siglas ${clase}" aria-hidden="true">${esc(texto)}</span>`;
const miNombre = () => nombreCorto(cuenta.empresa) || 'Tu empresa';
const porciento = (n) => `${Math.round(n * 100)} %`;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// los próximos meses de campaña, empezando por el actual
const proximosMeses = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + i); return d.toISOString(); });

// una fila de "lo que falta / ya está": [ok, título, detalle, html extra]
const filaCheck = (ok, titulo, detalle = '', extra = '', tono = '') => `<li class="${ok ? 'is-ok' : tono || 'is-aviso'}">${icono(ok ? 'check' : 'alerta')}
  <span><strong>${titulo}</strong>${detalle ? `<small>${detalle}</small>` : ''}</span>${extra}</li>`;

// pasos de un trámite: [{titulo, detalle, hecho, actual}]
const pasosTramite = (pasos, clase = '') => `<ol class="pasos-tramite ${clase}">${pasos.map((p, i) => `
  <li class="${p.hecho ? 'is-hecho' : ''} ${p.actual ? 'is-actual' : ''}"${p.actual ? ' aria-current="step"' : ''}>
    <span class="paso-numero">${p.hecho ? icono('check') : i + 1}</span>
    <strong>${esc(p.titulo)}</strong>${p.detalle ? `<small>${esc(p.detalle)}</small>` : ''}
  </li>`).join('')}</ol>`;

function copiarTexto(texto, mensaje) {
  const listo = () => avisar(mensaje);
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(texto).then(listo, () => avisar(`Copia este enlace: ${texto}`));
  else avisar(`Copia este enlace: ${texto}`);
}

const enlaceInvitacion = (grupo) => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}../acceso/registro.html?perfil=exportador&invita=${encodeURIComponent(grupo)}`;

function verReglas(titulo, reglas) {
  abrirInfo(titulo, 'Cada socio las acepta antes de entrar', `<ul class="acuerdos-lista">${reglas.map(([ic, t, d]) => `<li>${icono(ic)}<span><strong>${esc(t)}</strong>${d ? `<small>${esc(d)}</small>` : ''}</span></li>`).join('')}</ul>`);
}

// trámites abiertos: solicitudes, invitaciones y el grupo que formas
function tramitesHTML() {
  const items = [
    ...estado.solicitudes.filter((s) => ['curso', 'aceptada'].includes(s.estado)).map((s) => {
      const c = consorcioDe(s.consorcio);
      const paso = pasoSolicitud(s);
      return [s.estado === 'aceptada' ? 'check' : 'reloj', `Solicitud a ${c?.nombre ?? 'un consorcio'}`,
        s.estado === 'aceptada' ? 'Te aceptaron: firma los acuerdos' : ['', 'Enviada', 'En revisión de documentos', 'Votan los socios'][paso] ?? 'En curso', `solicitud.html?id=${s.consorcio}`];
    }),
    ...estado.invitaciones.filter((i) => i.estado === 'pendiente' && fecha(i.vence) > Date.now()).map((i) => ['personas', `Invitación a ${i.grupo}`, `${i.de} te invita · vence ${cuandoFalta(i.vence)}`, 'invitaciones.html']),
    ...(estado.formacion?.estado === 'formacion' ? [['mas', `Formando ${estado.formacion.nombre}`, `${estado.formacion.invitados.filter((x) => x.estado === 'acepto').length + 1} empresas dentro`, 'formacion.html']] : [])
  ];
  return items.length
    ? `<ul class="tramites-lista">${items.map(([ic, t, d, enlace]) => `<li><a href="${enlace}">${icono(ic)}<span><strong>${esc(t)}</strong><small>${esc(d)}</small></span>${icono('flecha')}</a></li>`).join('')}</ul>`
    : '<p class="vacio-linea">No tienes trámites abiertos.</p>';
}


// =================== MI CONSORCIO ===================
function paginaMiConsorcio() {
  function heroHTML(c) {
    if (!c) {
      return `<section class="consorcio-hero vidrio-petroleo" aria-labelledby="consorcio-titulo">
        <div class="consorcio-identidad">
          ${avatarSiglas('?', 'avatar-hero')}
          <div><h1 class="hero-titulo" id="consorcio-titulo">Aún no perteneces a un consorcio</h1>
          <p class="hero-texto">Un consorcio junta la fruta de varios productores para llenar un contenedor y vender a importadores.</p></div>
        </div>
        <div class="hero-acciones"><a class="btn btn-celeste" href="explorar.html">Explorar consorcios ${icono('flecha')}</a>
        <a class="btn btn-blanco" href="crear-consorcio.html">Formar mi consorcio ${icono('mas')}</a></div>
      </section>`;
    }
    const p = c.pedido && pedido(c.pedido);
    const mio = miAporte();
    const confirmado = mio.confirmado + c.miembros.reduce((s, m) => s + m.confirmado, 0);
    const cifras = p ? [[toneladas(p.total), `Pedido ${p.id} de ${p.importador}`], [toneladas(confirmado), `Ya confirmadas (${porcentaje(confirmado, p.total)} %)`],
      [toneladas(mio.meta), `Tu parte (${porcentaje(mio.meta, p.total)} %)`], [c.salida ? fechaCorta(c.salida) : '—', 'Salida del contenedor']]
      : [[String(c.empresas), 'Empresas en el grupo'], [String(estado.historial.length), 'Envíos realizados'], ['—', 'Sin pedido en curso'], ['—', 'Próxima salida']];
    return `<section class="consorcio-hero vidrio-petroleo" aria-labelledby="consorcio-titulo">
      <div class="consorcio-identidad">
        ${avatarSiglas(c.siglas || siglasDe(c.nombre), 'avatar-hero')}
        <div><h1 class="hero-titulo" id="consorcio-titulo">${esc(c.nombre)}</h1>
        <p class="hero-texto">${c.empresas} empresas${c.zona ? ` · ${esc(c.zona)}` : ''} · Eres socio desde ${fecha(c.desde).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })}${c.coordinadora ? ` · Coordina ${esc(c.coordinadora)}` : ''}</p></div>
        <div class="hero-acciones">
          <a class="btn btn-celeste" href="mensajes.html?con=grupo">Escribir al grupo ${icono('flecha')}</a>
          <a class="btn btn-blanco" href="#acuerdos-titulo">Ver acuerdos</a>
        </div>
      </div>
      <dl class="hero-cifras">${cifras.map(([v, t]) => `<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${p ? barra(confirmado, p.total, 'barra-clara barra-gruesa') : ''}
    </section>`;
  }

  function accionesHTML(c) {
    const libres = Math.max(0, kgLibres() - kgEnTramite());
    const cartas = [
      ['buscar', 'Unirme a otro consorcio', `Tienes ${peso(libres)} libres al mes para sumar a otro grupo.`, 'explorar.html', 'Explorar consorcios', 'btn-exportador'],
      estado.formacion?.estado === 'formacion'
        ? ['mas', 'Tu grupo en formación', `${estado.formacion.nombre}: ${estado.formacion.invitados.filter((x) => x.estado === 'acepto').length + 1} empresas dentro.`, 'formacion.html', 'Ver avance', 'btn-celeste']
        : ['mas', 'Formar mi consorcio', 'Reúne productores y llenen un contenedor juntos.', 'crear-consorcio.html', 'Crear consorcio', 'btn-celeste'],
      ...(c ? [['personas', 'Invitar productores', `${c.nombre} puede sumar socios si todos aprueban.`, '', 'Invitar', 'btn-celeste']] : []),
      ['caja', 'Entender el contenedor', 'Cuánto espacio es tuyo y qué pasa si no se llena.', 'contenedor.html', 'Ver contenedor', 'btn-celeste']
    ];
    return `<section class="bloque" aria-labelledby="hacer-titulo">
      <h2 class="bloque-titulo" id="hacer-titulo">¿Qué quieres hacer?</h2>
      <div class="acciones-grid">${cartas.map(([ic, t, d, enlace, boton, clase]) => `<article class="accion-tarjeta vidrio">
        ${icono(ic)}<h3>${t}</h3><p>${esc(d)}</p>
        ${enlace ? `<a class="btn ${clase} btn-chico" href="${enlace}">${boton} ${icono('flecha')}</a>` : `<button type="button" class="btn ${clase} btn-chico" id="invitar-socio">${boton} ${icono('flecha')}</button>`}
      </article>`).join('')}</div>
    </section>`;
  }

  function aportesHTML(c) {
    const p = c.pedido && pedido(c.pedido);
    if (!p) return `<section class="bloque-vidrio vidrio" aria-labelledby="aportes-titulo"><h2 class="bloque-titulo" id="aportes-titulo">Quién aporta qué</h2>
      <p class="vacio-texto">Cuando llegue un pedido verás aquí cuánto pone cada socio.</p></section>`;
    const mio = miAporte();
    const filas = [{ empresa: `${miNombre()} (tú)`, meta: mio.meta, confirmado: mio.confirmado, yo: true }, ...c.miembros];
    return `<section class="bloque-vidrio vidrio" aria-labelledby="aportes-titulo">
      <div><h2 class="bloque-titulo" id="aportes-titulo">Quién aporta qué</h2><p class="bloque-texto">Toneladas confirmadas del pedido ${esc(p.id)}</p></div>
      <ul class="aportes-lista">${filas.map((f) => `<li class="${f.yo ? 'is-yo' : ''}">
        ${avatarSiglas(siglasDe(f.empresa), f.yo ? 'avatar-oscuro' : '')}
        <strong>${esc(f.empresa)}</strong>
        ${barra(f.confirmado, f.meta, f.confirmado >= f.meta ? 'barra-ok' : '')}
        <span>${numero(f.confirmado / 1000)} de ${toneladas(f.meta)}</span>
      </li>`).join('')}</ul>
      ${mio.confirmado < mio.meta ? `<p class="nota">${icono('alerta')}<span>Te faltan ${peso(mio.meta - mio.confirmado)}: tus lotes cuentan cuando su declaración está aprobada. <a class="enlace" href="entregas.html">Ver mi entrega</a></span></p>` : ''}
    </section>`;
  }

  refrescar = () => {
    const c = estado.consorcio;
    $('#mi-consorcio').innerHTML = `
      ${heroHTML(c)}
      ${accionesHTML(c)}
      <div class="consorcio-columnas">
        ${c ? aportesHTML(c) : `<section class="bloque-vidrio vidrio" aria-labelledby="como-titulo">
          <h2 class="bloque-titulo" id="como-titulo">Cómo funciona</h2>
          <ol class="como-lista"><li><strong>Eliges un grupo</strong><span>Compara requisitos, comisión y calidad aceptada.</span></li>
          <li><strong>Envías tu solicitud</strong><span>Dices cuánto puedes aportar y en qué meses.</span></li>
          <li><strong>Los socios votan</strong><span>Revisan tus documentos y te dan la bienvenida.</span></li>
          <li><strong>Aportas a cada pedido</strong><span>Tú confirmas tu parte; nunca te comprometen sin preguntarte.</span></li></ol>
        </section>`}
        <div class="consorcio-lateral">
          ${c ? `<section class="acuerdos vidrio-celeste" aria-labelledby="acuerdos-titulo">
            <h2 id="acuerdos-titulo" tabindex="-1">Acuerdos en simple</h2>
            <ul class="acuerdos-lista">${c.acuerdos.map(([ic, t, d]) => `<li>${icono(ic)}<span><strong>${esc(t)}</strong><small>${esc(d)}</small></span></li>`).join('')}</ul>
          </section>` : ''}
          <section class="tramites vidrio" aria-labelledby="tramites-titulo">
            <h2 id="tramites-titulo">Tus trámites abiertos</h2>
            ${tramitesHTML()}
          </section>
          ${estado.otrosGrupos.length ? `<section class="tramites vidrio" aria-labelledby="otros-titulo">
            <h2 id="otros-titulo">También participas en</h2>
            <ul class="tramites-lista">${estado.otrosGrupos.map((g) => `<li><span class="tramite-fila">${avatarSiglas(g.siglas || siglasDe(g.nombre), 'avatar-chico')}<span><strong>${esc(g.nombre)}</strong><small>${esc(g.rol)} · ${g.empresas} empresas</small></span></span></li>`).join('')}</ul>
          </section>` : ''}
        </div>
      </div>`;
    $('#invitar-socio')?.addEventListener('click', () => copiarTexto(enlaceInvitacion(c.nombre), `Copiamos el enlace para invitar a ${c.nombre}. Los socios aprobarán la entrada.`));
  };
  refrescar();
}


// =================== EXPLORAR ===================
const FILTROS_EXPLORAR = [
  ['producto', () => estado.produccion.producto || 'Mango Kent', (c) => c.producto === (estado.produccion.producto || 'Mango Kent')],
  ['cerca', () => 'A menos de 60 km', (c) => c.km <= 60],
  ['requisitos', () => 'Cumplo requisitos', (c) => requisitosDe(c).every((r) => r.ok)],
  ['cupo', () => 'Con cupo', (c) => c.cupos > 0]
];

function tarjetaConsorcio(c) {
  const [compat, tono] = compatibilidad(c);
  const reqs = requisitosDe(c);
  const sol = solicitudDe(c.id);
  const enlace = `consorcio-detalle.html?id=${c.id}`;
  return `<article class="consorcio-tarjeta vidrio">
    <img src="${fotoLote(c.foto)}" alt="" width="400" height="160" loading="lazy">
    <div class="consorcio-tarjeta-cabecera">
      <h3><a href="${enlace}">${esc(c.nombre)}</a></h3>
      <p>${esc(c.lugar.split(',')[0])} · a ${c.km} km · ${c.empresas} empresas</p>
    </div>
    <div class="compat-fila">${sol ? chipEstado('Solicitud enviada', 'info', 'pastilla') : chipEstado(compat, tono, 'pastilla')}<strong>Cumples ${reqs.filter((r) => r.ok).length} de ${reqs.length}</strong></div>
    <dl class="mini-datos">
      <div><dt>${icono('personas')} Libres</dt><dd>${c.cupos} ${c.cupos === 1 ? 'cupo' : 'cupos'}</dd></div>
      <div><dt>${icono('caja')} Buscan</dt><dd>${numero(c.buscan / 1000, 1)} t / mes</dd></div>
      <div><dt>${icono('monedas')} Comisión</dt><dd>${porciento(c.comision)}</dd></div>
      <div><dt>${icono('estrella')} Calidad aceptada</dt><dd>${c.calidad} %</dd></div>
    </dl>
    <a class="btn btn-exportador btn-completo" href="${enlace}">Ver consorcio ${icono('flecha')}</a>
  </article>`;
}

function paginaExplorar() {
  const activos = new Set();
  const buscador = $('#buscar-consorcio');

  $('#filtros-explorar').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filtro]');
    if (!chip) return;
    if (activos.has(chip.dataset.filtro)) activos.delete(chip.dataset.filtro);
    else activos.add(chip.dataset.filtro);
    refrescar();
  });
  buscador.addEventListener('input', () => pintarLista());

  function pintarLista() {
    const q = normal(buscador.value.trim());
    const lista = CONSORCIOS.filter((c) => FILTROS_EXPLORAR.every(([id, , cond]) => !activos.has(id) || cond(c)))
      .filter((c) => !q || normal(`${c.nombre} ${c.lugar} ${c.producto} ${c.exporta}`).includes(q))
      .sort((a, b) => requisitosDe(b).filter((r) => r.ok).length - requisitosDe(a).filter((r) => r.ok).length || a.km - b.km);
    $('#conteo-consorcios').textContent = `${lista.length} ${lista.length === 1 ? 'consorcio' : 'consorcios'}`;
    $('#consorcios').innerHTML = lista.length ? lista.map(tarjetaConsorcio).join('') : `<div class="vacio vidrio vacio-ancho">
      <h3>No hay consorcios con estos filtros</h3><p>Quita algún filtro o forma tu propio grupo.</p>
      <div class="botones-fila"><button type="button" class="btn btn-blanco" id="limpiar-explorar">Quitar filtros</button>
      <a class="btn btn-exportador" href="crear-consorcio.html">Formar mi consorcio ${icono('mas')}</a></div></div>`;
    $('#limpiar-explorar')?.addEventListener('click', () => { activos.clear(); buscador.value = ''; refrescar(); });
  }

  refrescar = () => {
    $('#filtros-explorar').innerHTML = FILTROS_EXPLORAR.map(([id, nombre]) => `<button type="button" class="chip chip-chico" data-filtro="${id}" aria-pressed="${activos.has(id)}">${esc(nombre())}</button>`).join('');
    pintarLista();
    const sol = estado.solicitudes.find((s) => s.estado === 'curso' || s.estado === 'aceptada');
    const boton = $('#ver-solicitud');
    boton.hidden = !sol;
    if (sol) boton.href = `solicitud.html?id=${sol.consorcio}`;
  };
  refrescar();
}


// =================== DETALLE DE UN CONSORCIO ===================
function paginaConsorcioDetalle() {
  const c = consorcioDe(parametros.get('id')) ?? CONSORCIOS[0];
  $('#ruta-actual').textContent = c.nombre;
  document.title = `${c.nombre} | Nexo Export`;

  refrescar = () => {
    const sol = solicitudDe(c.id);
    const reqs = requisitosDe(c);
    const cumple = reqs.every((r) => r.ok);
    const yaSocio = estado.consorcio?.id === c.id || estado.otrosGrupos.some((g) => g.id === c.id);
    const principal = yaSocio ? '<span class="estado estado-ok pastilla">Ya eres socio</span>'
      : sol ? `<a class="btn btn-exportador" href="solicitud.html?id=${c.id}">Ver mi solicitud ${icono('flecha')}</a>`
        : `<a class="btn btn-exportador" href="solicitar.html?id=${c.id}">Solicitar unirme ${icono('flecha')}</a>`;
    $('#detalle-consorcio').innerHTML = `
      <section class="detalle-hero vidrio" aria-labelledby="detalle-titulo">
        <img src="${fotoLote(c.foto)}" alt="Productor de ${esc(c.nombre)} con su cosecha" width="420" height="230">
        <div class="detalle-identidad">
          ${chipEstado(`${c.cupos} ${c.cupos === 1 ? 'cupo libre' : 'cupos libres'}`, c.cupos ? 'ok' : 'neutro', 'pastilla')}
          <h1 id="detalle-titulo">${esc(c.nombre)}</h1>
          <p>${esc(c.lugar)} · ${c.empresas} empresas · Exporta a ${esc(c.exporta)}</p>
          <div class="hero-acciones">${principal}<a class="btn btn-blanco" href="mensajes.html?con=${c.id}">Preguntar al coordinador</a></div>
          ${!cumple && !sol && !yaSocio ? `<p class="nota nota-aviso">${icono('alerta')}<span>Puedes enviar tu solicitud, pero los socios verán que ${reqs.filter((r) => !r.ok).length === 1 ? 'te falta un requisito' : `te faltan ${reqs.filter((r) => !r.ok).length} requisitos`}.</span></p>` : ''}
        </div>
      </section>
      <dl class="cifras-fila">
        <div class="vidrio"><dt>${icono('caja')} Buscan sumar</dt><dd>${toneladas(c.buscan)} de ${esc(enFrase(c.producto))} al mes</dd></div>
        <div class="vidrio"><dt>${icono('monedas')} Comisión de gestión</dt><dd>${porciento(c.comision)} de cada venta</dd></div>
        <div class="vidrio"><dt>${icono('reloj')} Pago a socios</dt><dd>${REGLAS.pagoDias} días después de la entrega</dd></div>
        <div class="vidrio"><dt>${icono('estrella')} Historial ${new Date().getFullYear()}</dt><dd>${c.envios} envíos · ${c.calidad} % aceptado</dd></div>
      </dl>
      <div class="detalle-columnas">
        <section class="bloque-vidrio vidrio" aria-labelledby="req-titulo">
          <div><h2 class="bloque-titulo" id="req-titulo">¿Cumples los requisitos?</h2><p class="bloque-texto">Lo comparamos con tus documentos e inventario</p></div>
          <ul class="revision-lista">${reqs.map((r) => filaCheck(r.ok, esc(r.texto), esc(r.detalle), !r.ok && r.arreglo ? `<a class="enlace" href="${r.arreglo}">Resolver</a>` : '', r.ok ? '' : 'is-falta')).join('')}</ul>
        </section>
        <section class="reglas-grupo vidrio-celeste" aria-labelledby="reglas-titulo">
          <div><h2 id="reglas-titulo">Reglas del grupo</h2><p class="tenue chico">Léelas antes de pedir entrar</p></div>
          <ul class="acuerdos-lista">${c.reglas.map(([ic, t, d]) => `<li>${icono(ic)}<span><strong>${esc(t)}</strong>${d ? `<small>${esc(d)}</small>` : ''}</span></li>`).join('')}</ul>
        </section>
      </div>
      <section class="bloque-vidrio vidrio" aria-labelledby="integran-titulo">
        <h2 class="bloque-titulo" id="integran-titulo">Quiénes lo integran</h2>
        <ul class="integrantes">${c.miembros.map(([nombre, kg, rol], i) => `<li>${avatarSiglas(siglasDe(nombre), i === 0 ? 'avatar-oscuro' : '')}<strong>${esc(nombre)}</strong><small>${rol ? `${rol} · ` : ''}${toneladas(kg)}${rol ? '' : ' al mes'}</small></li>`).join('')}
          ${c.cupos ? `<li class="integrante-libre">${avatarSiglas('+')}<strong>${c.cupos} ${c.cupos === 1 ? 'cupo' : 'cupos'}</strong><small>Uno puede ser tuyo</small></li>` : ''}</ul>
      </section>`;
  };
  refrescar();
}


// =================== SOLICITAR UNIRME ===================
function paginaSolicitar() {
  const c = consorcioDe(parametros.get('id')) ?? CONSORCIOS[0];
  const meses = proximosMeses(4).map((m) => capitalizar(nombreMes(m, true)));
  let elegidos = new Set(meses.slice(0, 3));
  $('#ruta-consorcio').href = `consorcio-detalle.html?id=${c.id}`;
  $('#ruta-consorcio').textContent = c.nombre;
  $('#solicitar-sub').textContent = `${c.nombre} · toma 3 minutos`;

  const libres = kgLibres();
  const minimo = c.minimo;
  const maximo = Math.max(minimo, Math.floor(libres / 100) * 100);
  const senasa = documento('senasa');
  const docsOk = Boolean(senasa && documentoVigente(senasa));
  const fichaOk = Boolean(estado.produccion.producto && estado.produccion.capacidad);
  const puede = libres >= minimo && docsOk;
  const sol = solicitudDe(c.id);

  if (sol) {
    $('#solicitar').innerHTML = `<div class="vacio vidrio vacio-ancho">${icono('reloj', 'vacio-icono')}<h3>Ya enviaste una solicitud a ${esc(c.nombre)}</h3>
      <p>Puedes ver en qué paso va.</p><a class="btn btn-exportador" href="solicitud.html?id=${c.id}">Ver mi solicitud ${icono('flecha')}</a></div>`;
    return;
  }

  $('#solicitar').innerHTML = `
    <form class="solicitar-form vidrio" id="form-solicitar" novalidate>
      ${!puede ? `<p class="nota nota-aviso">${icono('alerta')}<span>${libres < minimo ? `Este grupo pide un aporte mínimo de ${peso(minimo)} y tienes ${peso(libres)} libres. <a class="enlace" href="perfil.html#produccion">Revisa tu capacidad</a>.` : 'Necesitas tu registro SENASA vigente. <a class="enlace" href="documentos.html">Súbelo en Mis documentos</a>.'}</span></p>` : ''}
      <fieldset class="solicitar-paso">
        <legend>1. ¿Cuánto puedes aportar al mes?</legend>
        <div class="aporte-caja">
          <p class="aporte-valor"><output id="aporte-salida" for="aporte">${toneladas(Math.min(1000, maximo))}</output><span>de ${peso(libres)} que tienes libres</span></p>
          <label class="visualmente-oculto" for="aporte">Toneladas al mes</label>
          <input type="range" id="aporte" name="aporte" min="${minimo}" max="${maximo}" step="100" value="${Math.min(Math.max(1000, minimo), maximo)}"${puede ? '' : ' disabled'}>
          <p class="aporte-limites"><span>Mínimo ${toneladas(minimo)}</span><span>Máximo ${toneladas(maximo)}</span></p>
        </div>
      </fieldset>
      <fieldset class="solicitar-paso">
        <legend>2. ¿En qué meses?</legend>
        <div class="pestanas-filtro" id="meses-solicitud">${meses.map((m) => `<button type="button" class="chip chip-chico" data-mes="${m}" aria-pressed="${elegidos.has(m)}">${m}</button>`).join('')}</div>
        <p class="doc-error" id="meses-error" role="alert"></p>
      </fieldset>
      <fieldset class="solicitar-paso">
        <legend>3. Documentos que se adjuntan</legend>
        <ul class="revision-lista">
          ${filaCheck(docsOk, 'Registro SENASA y GlobalGAP', 'Se toman de Mis documentos', docsOk ? '' : '<a class="enlace" href="documentos.html">Subir</a>', docsOk ? '' : 'is-falta')}
          ${filaCheck(fichaOk, 'Ficha de tu producción', 'Parcelas, variedad y capacidad', fichaOk ? '' : '<a class="enlace" href="perfil.html#produccion">Completar</a>')}
        </ul>
      </fieldset>
      <div class="campo">
        <label class="campo-etiqueta" for="presentacion">4. Preséntate (opcional)</label>
        <div class="campo-caja campo-area"><textarea id="presentacion" name="mensaje" rows="3" maxlength="300" placeholder="Ej. Producimos mango Kent en Tambogrande desde 2019." aria-describedby="presentacion-ayuda"></textarea></div>
        <p class="campo-ayuda" id="presentacion-ayuda">Los socios lo leen al votar.</p>
      </div>
      <label class="casilla-linea"><input type="checkbox" name="reglas"><span><strong>Leí y acepto las reglas del grupo</strong>
        <small><button type="button" class="enlace" id="ver-reglas">Ver las reglas de ${esc(c.nombre)}</button></small></span></label>
      <p class="doc-error" id="reglas-error" role="alert"></p>
      <div class="registro-pie">
        <a class="enlace" href="consorcio-detalle.html?id=${c.id}">Cancelar</a>
        <button type="submit" class="btn btn-exportador"${puede ? '' : ' aria-disabled="true"'}>Enviar solicitud ${icono('flecha')}</button>
      </div>
    </form>
    <aside class="solicitar-lateral">
      <section class="ingreso-hero vidrio-petroleo" aria-labelledby="ingreso-titulo" id="ingreso"></section>
      <section class="consejos-lote vidrio-celeste" aria-labelledby="despues-titulo">
        <h2 id="despues-titulo">Qué pasa después</h2>
        <ul class="acuerdos-lista">
          <li>${icono('documento')}<span><strong>Revisan tus documentos</strong><small>Hasta 2 días</small></span></li>
          <li>${icono('personas')}<span><strong>Votan los socios</strong><small>Hasta 5 días</small></span></li>
          <li>${icono('check')}<span><strong>Te damos la bienvenida</strong><small>Puedes retirar la solicitud antes</small></span></li>
        </ul>
      </section>
    </aside>`;

  const form = $('#form-solicitar');
  const rango = $('#aporte');

  function pintarIngreso() {
    const kg = Number(rango.value);
    const calc = calculoPago(kg, c.comision);
    $('#aporte-salida').textContent = toneladas(kg);
    rango.setAttribute('aria-valuetext', `${toneladas(kg)} al mes`);
    $('#ingreso').innerHTML = `<p class="hero-etiqueta" id="ingreso-titulo">Si te aceptan, por cada envío</p>
      <p class="cobro-monto">${soles(calc.neto)}</p><p class="hero-texto">ingreso estimado para ti</p>
      ${filasDatos([[`Venta de ${toneladas(kg)}`, soles(calc.venta)], [`Comisión del grupo (${porciento(c.comision)})`, `− ${soles(calc.comision)}`], ['Tu parte del flete', `− ${soles(calc.flete)}`]], 'resumen-lote filas-oscuras')}
      <p class="hero-texto chico">Referencial: depende del precio de cada pedido.</p>`;
  }

  rango.addEventListener('input', pintarIngreso);
  $('#meses-solicitud').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-mes]');
    if (!chip) return;
    if (elegidos.has(chip.dataset.mes)) elegidos.delete(chip.dataset.mes);
    else elegidos.add(chip.dataset.mes);
    chip.setAttribute('aria-pressed', String(elegidos.has(chip.dataset.mes)));
    if (elegidos.size) $('#meses-error').textContent = '';
  });
  $('#ver-reglas').addEventListener('click', () => verReglas(`Reglas de ${c.nombre}`, c.reglas));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!puede) {
      avisar(libres < minimo ? 'No tienes capacidad libre suficiente para este grupo.' : 'Primero sube tu registro SENASA vigente.');
      return;
    }
    if (!elegidos.size) {
      $('#meses-error').textContent = 'Elige al menos un mes en el que puedas aportar.';
      $('[data-mes]').focus();
      return;
    }
    if (!form.elements.reglas.checked) {
      $('#reglas-error').textContent = 'Debes aceptar las reglas del grupo para enviar tu solicitud.';
      form.elements.reglas.focus();
      return;
    }
    $('#reglas-error').textContent = '';
    const ahora = new Date().toISOString();
    estado.solicitudes = estado.solicitudes.filter((s) => s.consorcio !== c.id);
    estado.solicitudes.push({
      consorcio: c.id, kg: Number(rango.value), meses: meses.filter((m) => elegidos.has(m)), mensaje: form.elements.mensaje.value.trim(),
      enviada: ahora, pregunta: false, reanudada: ahora, estado: 'curso', paso: 2,
      novedades: [{ fecha: ahora, icono: 'check', texto: 'Solicitud recibida', detalle: `${c.coordinador} revisará tus documentos` }]
    });
    agregarNovedad(`Enviaste tu solicitud a ${c.nombre}`, 'Te avisaremos cuando avance.');
    if (!cambio()) {
      avisar('No pudimos guardar tu solicitud. Libera espacio y vuelve a intentarlo.');
      return;
    }
    location.href = `solicitud.html?id=${c.id}&nueva=1`;
  });

  pintarIngreso();
  refrescar = () => {};
}


// =================== MI SOLICITUD ===================
function paginaSolicitud() {
  const id = parametros.get('id') ?? estado.solicitudes.find((s) => s.estado !== 'retirada')?.consorcio;
  const c = consorcioDe(id);
  if (parametros.get('nueva')) setTimeout(() => avisar(`Enviamos tu solicitud a ${c?.nombre ?? 'el consorcio'}.`), 300);

  refrescar = () => {
    const s = solicitudDe(id);
    const caja = $('#solicitud');
    if (!c || !s) {
      $('#ruta-actual').textContent = 'Mi solicitud';
      caja.innerHTML = `<div class="vacio vidrio vacio-ancho">${icono('reloj', 'vacio-icono')}<h3>No tienes una solicitud en curso</h3>
        <p>Explora los consorcios cerca de ti y pide entrar al que más te convenga.</p>
        <a class="btn btn-exportador" href="explorar.html">Explorar consorcios ${icono('flecha')}</a></div>`;
      return;
    }
    const paso = pasoSolicitud(s);
    const limite = new Date(fecha(s.enviada).getTime() + 14 * DIA).toISOString();
    const votos = paso >= 4 ? c.empresas : paso === 3 ? Math.max(1, Math.ceil(c.empresas / 2) - 1) : 0;
    const necesita = Math.floor(c.empresas / 2) + 1;
    const firmada = s.estado === 'firmada';
    const org = documento('organico');
    const pasos = [
      { titulo: 'Enviada', detalle: fechaCorta(s.enviada), hecho: true },
      { titulo: 'Revisión de documentos', detalle: paso > 2 ? 'Aprobados' : s.pregunta ? 'Te hicieron una pregunta' : 'En curso', hecho: paso > 2, actual: paso === 2 },
      { titulo: 'Voto de los socios', detalle: paso > 3 ? `${votos} de ${c.empresas} a favor` : `Necesitas ${necesita} de ${c.empresas}`, hecho: paso > 3, actual: paso === 3 },
      { titulo: 'Bienvenida', detalle: firmada ? 'Acuerdos firmados' : 'Firmas los acuerdos', hecho: firmada, actual: paso === 4 && !firmada }
    ];
    $('#ruta-actual').textContent = c.nombre;
    document.title = `Solicitud a ${c.nombre} | Nexo Export`;

    caja.innerHTML = `
      ${cabeceraHTML('reloj', `Tu solicitud a ${c.nombre}`, `Enviada el ${fechaMedia(s.enviada)} · ${toneladas(s.kg)} al mes${s.meses.length ? ` de ${s.meses[0].toLowerCase()} a ${s.meses.at(-1).toLowerCase()}` : ''}`)}
      <section class="tramite-hero vidrio-petroleo" aria-labelledby="avance-titulo">
        <div class="hero-fila">
          <h2 class="hero-titulo" id="avance-titulo">${firmada ? `¡Eres socio de ${esc(c.nombre)}!` : s.estado === 'aceptada' ? '¡Te aceptaron!' : `Vas en el paso ${paso} de 4`}</h2>
          ${firmada || s.estado === 'aceptada' ? chipEstado('Aceptada', 'ok', 'pastilla') : chipEstado(`Respuesta antes del ${fechaCorta(limite)}`, 'aviso', 'pastilla')}
        </div>
        ${pasosTramite(pasos, 'pasos-oscuros')}
        ${s.estado === 'aceptada' ? `<div class="hero-acciones"><button type="button" class="btn btn-celeste" id="firmar">${icono('check')} Firmar acuerdos y entrar</button>
          <button type="button" class="btn btn-blanco" id="ver-reglas-sol">Leer los acuerdos</button></div>` : ''}
      </section>
      <div class="solicitud-columnas">
        <section class="bloque-vidrio vidrio" aria-labelledby="novedades-titulo">
          <h2 class="bloque-titulo" id="novedades-titulo">Novedades</h2>
          <ul class="novedades-lista">${s.novedades.map((n) => `<li>${icono(n.icono)}<span><strong>${esc(n.texto)}</strong><small>${capitalizar(cuandoFalta(n.fecha))}, ${horaDe(n.fecha)}${n.detalle ? ` · ${esc(n.detalle)}` : ''}</small></span></li>`).join('')}</ul>
          <div class="pagina-acciones">
            <a class="btn ${s.pregunta ? 'btn-exportador' : 'btn-blanco'}" href="mensajes.html?con=${c.id}">${s.pregunta ? 'Responder al coordinador' : 'Escribir al coordinador'} ${icono('flecha')}</a>
            ${firmada ? `<a class="btn btn-blanco" href="consorcio.html">Ir a mis consorcios</a>` : '<button type="button" class="btn btn-blanco" id="retirar">Retirar solicitud</button>'}
          </div>
        </section>
        <section class="consejos-lote vidrio-celeste" aria-labelledby="esperas-titulo">
          <h2 id="esperas-titulo">${firmada ? 'Siguientes pasos' : 'Mientras esperas'}</h2>
          <ul class="tramites-lista">
            ${org && documentoVigente(org) && diasHasta(org.hasta) <= 60 ? `<li><a href="documentos.html#doc-organico">${icono('escudo')}<span><strong>Renueva tu certificado orgánico</strong><small>Vence el ${fechaMedia(org.hasta)}</small></span>${icono('flecha')}</a></li>` : ''}
            <li><a href="inventario.html">${icono('caja')}<span><strong>Actualiza tu inventario</strong><small>Los socios lo ven al votar</small></span>${icono('flecha')}</a></li>
            <li><a href="explorar.html">${icono('buscar')}<span><strong>Compara otros consorcios</strong><small>Puedes tener varias solicitudes</small></span>${icono('flecha')}</a></li>
          </ul>
        </section>
      </div>`;

    $('#retirar')?.addEventListener('click', async () => {
      if (!await confirmar({ titulo: '¿Retirar tu solicitud?', texto: `${c.nombre} dejará de revisarla. Podrás deshacerlo justo después.`, si: 'Sí, retirar', no: 'Volver' })) return;
      conDeshacer('Retiraste tu solicitud.', () => { s.estado = 'retirada'; s.retirada = new Date().toISOString(); });
    });
    $('#ver-reglas-sol')?.addEventListener('click', () => verReglas(`Acuerdos de ${c.nombre}`, c.reglas));
    $('#firmar')?.addEventListener('click', () => conDeshacer(`¡Bienvenido a ${c.nombre}!`, () => {
      s.estado = 'firmada';
      s.novedades.unshift({ fecha: new Date().toISOString(), icono: 'check', texto: 'Firmaste los acuerdos', detalle: 'Ya eres socio' });
      unirseA({ id: c.id, nombre: c.nombre, siglas: c.siglas, empresas: c.empresas + 1, coordinadora: c.coordinador, zona: c.lugar.split(',').pop().trim(), rol: 'Socio' });
    }));
  };
  refrescar();
}

// demostración: la solicitud avanza sola (revisión -> voto -> aceptada)
REVISIONES.push(() => {
  let cambiaron = '';
  estado.solicitudes.filter((s) => s.estado === 'curso').forEach((s) => {
    const paso = pasoSolicitud(s);
    if (paso === (s.paso ?? 2)) return;
    const c = consorcioDe(s.consorcio);
    const ahora = new Date().toISOString();
    if (paso >= 3 && (s.paso ?? 2) < 3) s.novedades.unshift({ fecha: ahora, icono: 'documento', texto: 'Tus documentos están aprobados', detalle: 'Ahora votan los socios' });
    if (paso === 4) {
      s.estado = 'aceptada';
      s.novedades.unshift({ fecha: ahora, icono: 'personas', texto: '¡Los socios votaron a favor!', detalle: 'Firma los acuerdos para entrar' });
      agregarNovedad(`Te aceptaron en ${c?.nombre}`, 'Firma los acuerdos para empezar a aportar.');
      cambiaron = `¡Te aceptaron en ${c?.nombre}! Firma los acuerdos para entrar.`;
    } else cambiaron = cambiaron || `Tu solicitud a ${c?.nombre} pasó a votación de los socios.`;
    s.paso = paso;
  });
  if (!cambiaron) return;
  cambio();
  avisar(cambiaron);
});


// =================== FORMAR MI CONSORCIO ===================
function paginaCrear() {
  const formando = estado.formacion?.estado === 'formacion';
  // si ya formas un grupo, esta pantalla solo sirve para invitar a más
  const soloInvitar = formando;
  const libres = Math.max(0, kgLibres() - kgEnTramite() + (formando ? estado.formacion.aporte : 0));
  const meses = proximosMeses(6).slice(1).map((m) => mesAnio(m));
  const datos = soloInvitar ? JSON.parse(JSON.stringify(estado.formacion)) : estado.borradorConsorcio ?? {
    nombre: '', producto: estado.produccion.producto || 'Mango Kent', zona: estado.produccion.distrito || '', salida: meses[1],
    tamano: 20000, aporte: Math.min(2000, Math.floor(libres / 500) * 500), reglas: { flete: 'toneladas', decisiones: 'mayoria', confirmar: '48h', coordina: 'yo' },
    mensaje: '', invitados: []
  };
  const yaInvitados = new Set(soloInvitar ? estado.formacion.invitados.map((x) => x.id) : []);
  let paso = soloInvitar ? 'invitar' : parametros.get('paso') === 'invitar' && datos.nombre ? 'invitar' : 'datos';
  const PASOS_CREAR = [['datos', 'Datos del grupo'], ['reglas', 'Reglas simples'], ['invitar', 'Invitar productores'], ['activar', 'Activar']];
  const TITULOS = {
    datos: ['empresa', 'Forma tu consorcio', 'Te guiamos en 4 pasos. Puedes cambiar todo antes de activarlo.'],
    reglas: ['escudo', 'Reglas simples', 'Dejamos marcadas las recomendadas. Cada socio las verá antes de aceptar.'],
    invitar: ['enviar', soloInvitar ? `Invita a más socios a ${datos.nombre}` : 'Invita a tus socios', 'Mira cómo se llena el contenedor mientras eliges']
  };
  const mensajeBase = () => `Hola, estoy formando ${datos.nombre || 'un consorcio'} para llenar un contenedor en ${String(datos.salida).split(' ')[0].toLowerCase()}. Mira las reglas y súmate.`;
  if (!datos.mensaje) datos.mensaje = mensajeBase();

  function cabecera() {
    const [ic, titulo, texto] = TITULOS[paso];
    $('#crear-cabecera').innerHTML = cabeceraHTML(ic, titulo, texto, soloInvitar ? `<a class="btn btn-blanco" href="formacion.html">${icono('volver')} Volver a mi grupo</a>` : '');
    $('#ruta-actual').textContent = PASOS_CREAR.find(([id]) => id === paso)[1];
    const indice = PASOS_CREAR.findIndex(([id]) => id === paso);
    $('#pasos-crear').innerHTML = PASOS_CREAR.map(([id, nombre], i) => `<li class="${i < indice ? 'is-hecho' : ''}"${i === indice ? ' aria-current="step"' : ''}>
      <span class="paso-numero">${i < indice ? icono('check') : i + 1}</span> ${nombre}</li>`).join('');
  }

  function guardarBorrador(mensaje = true) {
    if (soloInvitar) return;
    estado.borradorConsorcio = JSON.parse(JSON.stringify(datos));
    guardarEstado();
    pintarEstadoDatos();
    if (mensaje) avisar('Guardamos tu borrador. Puedes seguir cuando quieras.');
  }

  // ---- paso 1: datos ----
  function vistaDatos() {
    const max = Math.max(500, Math.min(datos.tamano, Math.floor(libres / 500) * 500));
    datos.aporte = Math.min(datos.aporte || 500, max);
    return `<form class="crear-form vidrio" id="form-crear" novalidate>
      <h2>¿Cómo será tu grupo?</h2>
      <div class="campos-2">
        ${campoHTML('cr-nombre', 'Nombre del consorcio', 'personas', `<input name="nombre" type="text" maxlength="40" value="${esc(datos.nombre)}" placeholder="Ej. Mango Norte Unido" autocomplete="off">`)}
        ${campoHTML('cr-producto', 'Producto', 'hoja', `<select name="producto">${PRODUCTOS_EXPORTADOR.map((p) => `<option${p === datos.producto ? ' selected' : ''}>${p}</option>`).join('')}</select>`)}
        ${campoHTML('cr-zona', 'Zona', 'ubicacion', `<input name="zona" type="text" maxlength="60" value="${esc(datos.zona)}" placeholder="Ej. Tambogrande, Piura">`)}
        ${campoHTML('cr-salida', 'Primera salida', 'calendario', `<select name="salida">${meses.map((m) => `<option${m === datos.salida ? ' selected' : ''}>${m}</option>`).join('')}</select>`)}
      </div>
      <fieldset class="opciones-grupo">
        <legend>¿Cuánto quieren juntar por envío?</legend>
        <div class="opciones opciones-3">${OPCIONES_GRUPO.tamano.map(([v, t, d], i) => opcionHTML('tamano', v, t, d, datos.tamano === v, i === 1)).join('')}</div>
      </fieldset>
      <fieldset class="opciones-grupo">
        <legend>¿Cuánto aportas tú?</legend>
        <div class="aporte-caja">
          <p class="aporte-valor"><output id="aporte-crear-salida" for="aporte-crear">${toneladas(datos.aporte)}</output><span>de ${peso(libres)} que tienes libres</span></p>
          <label class="visualmente-oculto" for="aporte-crear">Toneladas que aportas</label>
          <input type="range" id="aporte-crear" name="aporte" min="500" max="${max}" step="500" value="${datos.aporte}"${libres < 500 ? ' disabled' : ''}>
        </div>
        ${libres < 500 ? `<p class="nota nota-aviso">${icono('alerta')}<span>No tienes capacidad libre. <a class="enlace" href="perfil.html#produccion">Revisa tu capacidad mensual</a>.</span></p>` : ''}
      </fieldset>
      <div class="registro-pie">
        <a class="enlace" href="${estado.consorcio ? 'consorcio.html' : 'explorar.html'}">Cancelar</a>
        <div class="botones"><button type="button" class="btn btn-blanco" data-borrador>Guardar borrador</button>
        <button type="submit" class="btn btn-exportador">Definir reglas ${icono('flecha')}</button></div>
      </div>
    </form>`;
  }

  // ---- paso 2: reglas ----
  function vistaReglas() {
    const grupos = [['flete', '¿Cómo se reparte el flete y los trámites?'], ['decisiones', '¿Cómo se toman las decisiones?'], ['confirmar', '¿Hasta cuándo se confirma el aporte?'], ['coordina', '¿Quién coordina y cuánto cobra el grupo?']];
    return `<form class="crear-form vidrio" id="form-crear" novalidate>
      ${grupos.map(([id, pregunta]) => `<fieldset class="opciones-grupo"><legend>${pregunta}</legend>
        <div class="opciones opciones-${OPCIONES_GRUPO[id].length}">${OPCIONES_GRUPO[id].map(([v, t, d], i) => opcionHTML(id, v, t, d, datos.reglas[id] === v, i === 0)).join('')}</div></fieldset>`).join('')}
      <div class="registro-pie">
        <button type="button" class="enlace" data-ir="datos">Volver</button>
        <div class="botones"><button type="button" class="btn btn-blanco" data-borrador>Guardar borrador</button>
        <button type="submit" class="btn btn-exportador">Invitar productores ${icono('flecha')}</button></div>
      </div>
    </form>`;
  }

  // ---- paso 3: invitar ----
  function vistaInvitar() {
    const elegidos = new Set(datos.invitados.map((x) => x.id));
    const nuevos = datos.invitados.filter((x) => !yaInvitados.has(x.id)).length;
    return `<section class="llenado vidrio-petroleo" id="llenado" aria-live="polite"></section>
      <div class="invitar-columnas">
        <section class="bloque-vidrio vidrio" aria-labelledby="sugeridos-titulo">
          <div><h2 class="bloque-titulo" id="sugeridos-titulo">Productores sugeridos</h2><p class="bloque-texto">Mismo producto, cerca de ti y con SENASA vigente</p></div>
          <ul class="sugeridos-lista">${PRODUCTORES_SUGERIDOS.map((s) => {
            const dentro = elegidos.has(s.id);
            const fijo = yaInvitados.has(s.id);
            return `<li class="${dentro ? 'is-elegido' : ''}">
              ${avatarSiglas(siglasDe(s.empresa), dentro ? 'avatar-oscuro' : '')}
              <span><strong>${esc(s.empresa)}</strong><small>${esc(s.lugar)} · a ${s.km} km</small></span>
              <b>${numero(s.kg / 1000, 1)} t al mes</b>
              <button type="button" class="btn ${dentro ? 'btn-exportador' : 'btn-blanco'} btn-chico" data-invitar="${s.id}" aria-pressed="${dentro}"${fijo ? ' disabled' : ''}
                aria-label="${dentro ? `Quitar a ${esc(s.empresa)}` : `Añadir a ${esc(s.empresa)}`}">${fijo ? 'Invitado' : dentro ? `Añadido ${icono('check')}` : `Añadir ${icono('mas')}`}</button>
            </li>`;
          }).join('')}</ul>
        </section>
        <div class="invitar-lateral">
          <section class="tramites vidrio" aria-labelledby="fuera-titulo">
            <div><h2 id="fuera-titulo">¿No está en la lista?</h2><p class="tenue chico">Invítalo aunque aún no use Nexo Export</p></div>
            <ul class="tramites-lista">
              <li><a href="https://wa.me/?text=${encodeURIComponent(`${datos.mensaje} ${enlaceInvitacion(datos.nombre)}`)}" target="_blank" rel="noopener">${icono('chat')}<span><strong>Enviar por WhatsApp</strong><small>Se abre un mensaje listo para enviar</small></span>${icono('flecha')}</a></li>
              <li><a href="mailto:?subject=${encodeURIComponent(`Invitación a ${datos.nombre}`)}&body=${encodeURIComponent(`${datos.mensaje}\n\n${enlaceInvitacion(datos.nombre)}`)}">${icono('correo')}<span><strong>Invitar por correo</strong><small>Se abre tu correo con el mensaje</small></span>${icono('flecha')}</a></li>
              <li><button type="button" id="copiar-enlace">${icono('enlace')}<span><strong>Copiar enlace de invitación</strong><small>Vence en 7 días</small></span>${icono('flecha')}</button></li>
            </ul>
          </section>
          <section class="consejos-lote vidrio-celeste" aria-labelledby="mensaje-inv-titulo">
            <h2 id="mensaje-inv-titulo"><label for="mensaje-invitacion">Mensaje de invitación</label></h2>
            <textarea id="mensaje-invitacion" class="area-mensaje" rows="4" maxlength="300">${esc(datos.mensaje)}</textarea>
          </section>
        </div>
      </div>
      <p class="doc-error" id="invitar-error" role="alert"></p>
      <div class="registro-pie crear-pie">
        ${soloInvitar ? '<a class="enlace" href="formacion.html">Volver</a>' : '<button type="button" class="enlace" data-ir="reglas">Volver</button>'}
        <div class="botones">${soloInvitar ? '' : '<button type="button" class="btn btn-blanco" data-borrador>Guardar borrador</button>'}
        <button type="button" class="btn btn-exportador" id="enviar-invitaciones">Enviar ${nuevos || ''} ${nuevos === 1 ? 'invitación' : 'invitaciones'} ${icono('flecha')}</button></div>
      </div>`;
  }

  function pintarLlenado() {
    const caja = $('#llenado');
    if (!caja) return;
    const invitados = datos.invitados.reduce((s, x) => s + x.kg, 0);
    const total = datos.aporte + invitados;
    const tope = Math.max(datos.tamano, total);
    const faltan = datos.tamano - total;
    caja.innerHTML = `<div class="hero-fila"><h2 class="hero-titulo">Si todos aceptan: ${numero(total / 1000, 1)} de ${toneladas(datos.tamano)}</h2>
      ${chipEstado(faltan > 0 ? `Faltan ${toneladas(faltan)}` : '¡Contenedor completo!', faltan > 0 ? 'aviso' : 'ok', 'pastilla')}</div>
      <div class="barra-apilada barra-llenado" role="img" aria-label="Tú ${toneladas(datos.aporte)}, invitados ${toneladas(invitados)}, libre ${toneladas(Math.max(0, faltan))}">
        <span class="seg-tu" style="width:${(datos.aporte / tope) * 100}%"></span><span class="seg-invitados" style="width:${(invitados / tope) * 100}%"></span>
      </div>
      <p class="leyenda-clara"><span><i class="seg-tu"></i>Tú · ${toneladas(datos.aporte)}</span><span><i class="seg-invitados"></i>Invitados · ${toneladas(invitados)}</span><span><i class="seg-libre"></i>Libre · ${toneladas(Math.max(0, faltan))}</span></p>`;
  }

  function pintarLateral() {
    const lateral = $('#crear-lateral');
    lateral.hidden = paso === 'invitar';
    if (paso === 'invitar') return;
    const faltan = Math.max(0, datos.tamano - datos.aporte);
    lateral.innerHTML = `<section class="ingreso-hero vidrio-petroleo" aria-labelledby="primer-titulo">
        <p class="hero-etiqueta" id="primer-titulo">Tu primer contenedor</p>
        <p class="cobro-monto">${numero(datos.aporte / 1000, 1)} de ${toneladas(datos.tamano)}</p>
        ${barra(datos.aporte, datos.tamano, 'barra-clara')}
        <p class="hero-texto chico">${faltan ? `Faltan ${toneladas(faltan)}. Con ${Math.max(2, Math.ceil(faltan / 3500))} a ${Math.max(3, Math.ceil(faltan / 2500))} productores parecidos a ti se completa.` : 'Con tu aporte ya se completa.'}</p>
      </section>
      <section class="consejos-lote vidrio-celeste" aria-labelledby="antes-titulo">
        <h2 id="antes-titulo">Antes de empezar</h2>
        <ul class="acuerdos-lista">
          <li>${icono('personas')}<span><strong>Se necesitan 3 empresas o más</strong></span></li>
          <li>${icono('escudo')}<span><strong>Todas con SENASA vigente</strong></span></li>
          <li>${icono('monedas')}<span><strong>Crear el grupo no tiene costo</strong></span></li>
        </ul>
      </section>`;
  }

  function pintar() {
    cabecera();
    $('#crear-vista').innerHTML = paso === 'datos' ? vistaDatos() : paso === 'reglas' ? vistaReglas() : vistaInvitar();
    $('#crear-contenido').classList.toggle('is-ancho', paso === 'invitar');
    pintarLateral();
    pintarLlenado();
    conectar();
  }

  function irA(destino) {
    paso = destino;
    pintar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    $('#crear-cabecera h1')?.focus();
  }

  function conectar() {
    const form = $('#form-crear');
    $$('[data-borrador]').forEach((b) => b.addEventListener('click', () => { leerForm(); guardarBorrador(); }));
    $$('[data-ir]').forEach((b) => b.addEventListener('click', () => { leerForm(); irA(b.dataset.ir); }));

    if (paso === 'datos') {
      const rango = form.elements.aporte;
      rango.addEventListener('input', () => {
        datos.aporte = Number(rango.value);
        $('#aporte-crear-salida').textContent = toneladas(datos.aporte);
        rango.setAttribute('aria-valuetext', toneladas(datos.aporte));
        pintarLateral();
      });
      $$('input[name="tamano"]', form).forEach((r) => r.addEventListener('change', () => { leerForm(); pintar(); $(`input[name="tamano"][value="${datos.tamano}"]`).focus(); }));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        leerForm();
        const c = form.elements;
        const nombre = datos.nombre;
        const ok = revisar([
          [c.nombre, !nombre ? 'Ponle un nombre a tu grupo.' : nombre.length < 3 ? 'Usa al menos 3 letras.' : CONSORCIOS.some((x) => normal(x.nombre) === normal(nombre)) ? 'Ya existe un consorcio con ese nombre.' : ''],
          [c.zona, datos.zona ? '' : 'Escribe la zona donde están los productores.']
        ]);
        if (!ok) return;
        if (libres < 500) { avisar('Necesitas capacidad libre para aportar a tu grupo.'); return; }
        if (!datos.mensaje || datos.mensaje.startsWith('Hola, estoy formando')) datos.mensaje = mensajeBase();
        guardarBorrador(false);
        irA('reglas');
      });
    }

    if (paso === 'reglas') {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        leerForm();
        guardarBorrador(false);
        irA('invitar');
      });
    }

    if (paso === 'invitar') {
      $('.sugeridos-lista').addEventListener('click', (e) => {
        const boton = e.target.closest('[data-invitar]');
        if (!boton || boton.disabled) return;
        const s = PRODUCTORES_SUGERIDOS.find((x) => x.id === boton.dataset.invitar);
        if (datos.invitados.some((x) => x.id === s.id)) datos.invitados = datos.invitados.filter((x) => x.id !== s.id);
        else datos.invitados.push({ ...s, estado: 'pendiente', nota: 'sin abrir' });
        $('#invitar-error').textContent = '';
        const id = s.id;
        pintar();
        $(`[data-invitar="${id}"]`)?.focus();
      });
      $('#mensaje-invitacion').addEventListener('input', (e) => { datos.mensaje = e.target.value; });
      $('#copiar-enlace').addEventListener('click', () => copiarTexto(enlaceInvitacion(datos.nombre), 'Copiamos el enlace de invitación.'));
      $('#enviar-invitaciones').addEventListener('click', enviar);
    }
  }

  function leerForm() {
    const form = $('#form-crear');
    if (!form) return;
    const c = form.elements;
    if (paso === 'datos') {
      datos.nombre = c.nombre.value.trim();
      datos.producto = c.producto.value;
      datos.zona = c.zona.value.trim();
      datos.salida = c.salida.value;
      datos.tamano = Number($('input[name="tamano"]:checked', form)?.value ?? datos.tamano);
      datos.aporte = Number(c.aporte.value);
    }
    if (paso === 'reglas') Object.keys(datos.reglas).forEach((k) => { datos.reglas[k] = $(`input[name="${k}"]:checked`, form)?.value ?? datos.reglas[k]; });
  }

  function enviar() {
    const nuevos = datos.invitados.filter((x) => !yaInvitados.has(x.id));
    if (!nuevos.length) {
      $('#invitar-error').textContent = soloInvitar ? 'Elige al menos un productor nuevo para invitar.' : 'Elige al menos un productor. Se necesitan 3 empresas para activar el grupo.';
      $('[data-invitar]:not([disabled])')?.focus();
      return;
    }
    const ahora = new Date().toISOString();
    if (soloInvitar) {
      estado.formacion.invitados.push(...nuevos.map((x) => ({ ...x, estado: 'pendiente', nota: 'sin abrir' })));
      estado.formacion.mensaje = datos.mensaje;
    } else {
      estado.formacion = {
        ...datos, invitados: nuevos.map((x) => ({ ...x, estado: 'pendiente', nota: 'sin abrir' })),
        creado: ahora, vence: new Date(Date.now() + 7 * DIA).toISOString(), estado: 'formacion', chat: 'formacion'
      };
      estado.borradorConsorcio = null;
      estado.conversaciones = estado.conversaciones.filter((x) => x.id !== 'formacion');
      estado.conversaciones.unshift({ id: 'formacion', titulo: datos.nombre, sub: 'Grupo en formación', siglas: siglasDe(datos.nombre), sinLeer: 0, mensajes: [{ de: 'yo', texto: datos.mensaje, fecha: ahora }] });
    }
    agregarNovedad(`Enviaste ${nuevos.length} ${nuevos.length === 1 ? 'invitación' : 'invitaciones'}`, `Para ${estado.formacion.nombre}.`);
    cambio();
    location.href = 'formacion.html?enviadas=' + nuevos.length;
  }

  refrescar = () => {};
  pintar();
}

// opción en tarjeta (radio)
function opcionHTML(nombre, valor, titulo, detalle, elegida, recomendada) {
  return `<label class="opcion">
    <input type="radio" name="${nombre}" value="${valor}"${elegida ? ' checked' : ''}>
    <span class="opcion-marca" aria-hidden="true">${icono('check')}</span>
    <span class="opcion-texto"><strong>${titulo}</strong><small>${detalle}</small>${recomendada ? '<span class="estado estado-ok pastilla">Recomendado</span>' : ''}</span>
  </label>`;
}

// campo con el mismo marcado que el generador de páginas
function campoHTML(id, etiqueta, ic, control, ayuda = '') {
  return `<div class="campo">
    <label class="campo-etiqueta" for="${id}">${etiqueta}</label>
    <div class="campo-caja">${icono(ic)}${control.replace(/^<(input|select|textarea)/, `<$1 id="${id}" aria-describedby="${id}-ayuda"`)}</div>
    <p class="campo-ayuda" id="${id}-ayuda" aria-live="polite">${ayuda}</p>
  </div>`;
}

const cabeceraHTML = (ic, titulo, texto, accion = '') => `<div class="pagina-cabecera">
  <div class="pagina-titulo">${icono(ic)}<div><h1 tabindex="-1">${esc(titulo)}</h1><p>${esc(texto)}</p></div></div>
  ${accion ? `<div class="pagina-acciones">${accion}</div>` : ''}
</div>`;


// =================== GRUPO EN FORMACIÓN ===================
function paginaFormacion() {
  const enviadas = Number(parametros.get('enviadas'));
  if (enviadas) setTimeout(() => avisar(`Enviamos ${enviadas} ${enviadas === 1 ? 'invitación' : 'invitaciones'}.`), 300);

  refrescar = () => {
    const f = estado.formacion;
    const caja = $('#formacion');
    if (!f) {
      $('#ruta-actual').textContent = 'Grupo en formación';
      caja.innerHTML = `<div class="vacio vidrio vacio-ancho">${icono('personas', 'vacio-icono')}<h3>No estás formando un consorcio</h3>
        <p>Reúne a productores de tu zona para llenar un contenedor juntos.</p><a class="btn btn-exportador" href="crear-consorcio.html">Formar mi consorcio ${icono('mas')}</a></div>`;
      return;
    }
    $('#ruta-actual').textContent = f.nombre;
    document.title = `${f.nombre} | Nexo Export`;
    const aceptaron = f.invitados.filter((x) => x.estado === 'acepto');
    const pendientes = f.invitados.filter((x) => x.estado === 'pendiente');
    const empresas = aceptaron.length + 1;
    const kgAcept = aceptaron.reduce((s, x) => s + x.kg, 0);
    const kgPend = pendientes.reduce((s, x) => s + x.kg, 0);
    const tope = Math.max(f.tamano, f.aporte + kgAcept + kgPend);
    const senasa = documento('senasa');
    const senasaOk = Boolean(senasa && documentoVigente(senasa));
    const listo = empresas >= 3 && senasaOk;

    if (f.estado === 'activo') {
      caja.innerHTML = `${cabeceraHTML('check', f.nombre, `Activo desde el ${fechaMedia(f.activado)} · ${empresas} empresas`)}
        <section class="tramite-hero vidrio-petroleo"><h2 class="hero-titulo">¡${esc(f.nombre)} está activo!</h2>
          <p class="hero-texto">Firmaron los acuerdos ${empresas} empresas. Ya pueden recibir pedidos de importadores y llenar su primer contenedor en ${esc(String(f.salida).toLowerCase())}.</p>
          <div class="hero-acciones"><a class="btn btn-celeste" href="consorcio.html">Ir a mis consorcios ${icono('flecha')}</a>
          <a class="btn btn-blanco" href="mensajes.html?con=${f.chat}">Escribir al grupo</a></div></section>`;
      return;
    }

    caja.innerHTML = `
      ${cabeceraHTML('reloj', f.nombre, `En formación · las invitaciones vencen el ${fechaMedia(f.vence)}`, `<a class="btn btn-exportador" href="crear-consorcio.html?paso=invitar">Invitar a más ${icono('mas')}</a>`)}
      <ol class="pasos-registro pasos-4" aria-label="Pasos para formar el grupo">
        ${['Datos del grupo', 'Reglas simples', 'Invitar productores'].map((t) => `<li class="is-hecho"><span class="paso-numero">${icono('check')}</span> ${t}</li>`).join('')}
        <li aria-current="step"><span class="paso-numero">4</span> Activar</li>
      </ol>
      <section class="llenado vidrio-petroleo" aria-labelledby="confirmadas-titulo">
        <div class="hero-fila"><h2 class="hero-titulo" id="confirmadas-titulo">${numero((f.aporte + kgAcept) / 1000, 1)} de ${toneladas(f.tamano)} confirmadas</h2>
        ${chipEstado(`${empresas} de 3 empresas mínimas`, empresas >= 3 ? 'ok' : 'aviso', 'pastilla')}</div>
        <div class="barra-apilada barra-llenado" role="img" aria-label="Tú ${toneladas(f.aporte)}, aceptaron ${toneladas(kgAcept)}, por responder ${toneladas(kgPend)}">
          <span class="seg-tu" style="width:${(f.aporte / tope) * 100}%"></span><span class="seg-aceptaron" style="width:${(kgAcept / tope) * 100}%"></span><span class="seg-invitados" style="width:${(kgPend / tope) * 100}%"></span>
        </div>
        <p class="leyenda-clara"><span><i class="seg-tu"></i>Tú · ${toneladas(f.aporte)}</span><span><i class="seg-aceptaron"></i>Aceptaron · ${toneladas(kgAcept)}</span><span><i class="seg-invitados"></i>Por responder · ${toneladas(kgPend)}</span></p>
      </section>
      <div class="solicitud-columnas">
        <section class="bloque-vidrio vidrio" aria-labelledby="invitados-titulo">
          <h2 class="bloque-titulo" id="invitados-titulo">Invitados</h2>
          <ul class="invitados-lista">
            <li>${avatarSiglas(siglasDe(miNombre()), 'avatar-oscuro')}<span><strong>${esc(miNombre())} (tú)</strong><small>${toneladas(f.aporte)} · coordinas</small></span>${chipEstado('Dentro', 'ok')}</li>
            ${f.invitados.map((x) => `<li>${avatarSiglas(siglasDe(x.empresa))}<span><strong>${esc(x.empresa)}</strong><small>${toneladas(x.kg)} · ${esc(x.nota)}</small></span>
              ${x.estado === 'acepto' ? chipEstado('Aceptó', 'ok') : x.estado === 'rechazo' ? chipEstado('No participa', 'neutro') : chipEstado('Pendiente', 'aviso')}
              ${x.estado === 'acepto' ? `<a class="btn btn-blanco btn-chico" href="mensajes.html?con=${f.chat}">Escribir</a>`
                : x.estado === 'pendiente' ? `<button type="button" class="btn btn-blanco btn-chico" data-recordar="${x.id}"${x.recordado ? ' disabled' : ''}>${x.recordado ? 'Recordado' : x.nota === 'sin abrir' ? 'Reenviar' : 'Recordar'}</button>` : ''}
            </li>`).join('')}
          </ul>
        </section>
        <section class="consejos-lote vidrio-celeste" aria-labelledby="activar-titulo">
          <h2 id="activar-titulo">Para activar el grupo</h2>
          <ul class="revision-lista">
            ${filaCheck(true, 'Datos y reglas definidos')}
            ${filaCheck(empresas >= 3, '3 empresas o más', empresas >= 3 ? `${empresas} empresas dentro` : `Falta${3 - empresas > 1 ? 'n' : ''} ${3 - empresas} ${3 - empresas === 1 ? 'aceptación' : 'aceptaciones'}`)}
            ${filaCheck(senasaOk, 'SENASA vigente en los socios', senasaOk ? '' : 'Sube tu registro SENASA', senasaOk ? '' : '<a class="enlace" href="documentos.html">Subir</a>')}
            ${filaCheck(false, 'Firma digital de acuerdos', listo ? 'Se firma al activar' : 'Se pide al completar los socios')}
          </ul>
          <button type="button" class="btn btn-exportador btn-completo" id="activar"${listo ? '' : ' aria-disabled="true"'}>Activar consorcio ${icono('flecha')}</button>
          <button type="button" class="enlace enlace-peligro" id="cancelar-formacion">Cancelar la formación</button>
        </section>
      </div>`;

    $('.invitados-lista').addEventListener('click', (e) => {
      const boton = e.target.closest('[data-recordar]');
      if (!boton) return;
      const x = f.invitados.find((i) => i.id === boton.dataset.recordar);
      x.recordado = Date.now();
      x.nota = 'le recordaste hoy';
      cambio();
      avisar(`Le recordamos a ${x.empresa}.`);
    });

    $('#activar').addEventListener('click', async () => {
      if (!listo) {
        avisar(empresas < 3 ? `Faltan ${3 - empresas} ${3 - empresas === 1 ? 'empresa' : 'empresas'} para activar el grupo.` : 'Primero sube tu registro SENASA vigente.');
        return;
      }
      if (!await confirmar({
        titulo: `¿Firmar los acuerdos y activar ${f.nombre}?`,
        texto: `Las ${empresas} empresas quedarán como socias y el grupo podrá recibir pedidos. Las invitaciones pendientes seguirán abiertas.`,
        si: 'Firmar y activar', no: 'Volver'
      })) return;
      conDeshacer(`¡${f.nombre} está activo!`, () => {
        f.estado = 'activo';
        f.activado = new Date().toISOString();
        unirseA({
          id: 'formacion', nombre: f.nombre, siglas: siglasDe(f.nombre), empresas, coordinadora: cuenta.nombre || miNombre(), zona: f.zona, rol: 'Coordinas',
          miembros: aceptaron.map((x) => ({ empresa: x.empresa, meta: x.kg, confirmado: 0 }))
        });
        agregarNovedad(`${f.nombre} está activo`, `${empresas} empresas firmaron los acuerdos.`);
      });
    });

    $('#cancelar-formacion').addEventListener('click', async () => {
      if (!await confirmar({ titulo: '¿Cancelar la formación del grupo?', texto: 'Avisaremos a los invitados. Podrás deshacerlo justo después.', si: 'Sí, cancelar', no: 'Volver' })) return;
      conDeshacer('Cancelaste la formación del grupo.', () => { estado.formacion = null; });
    });
  };
  refrescar();
}

// demostración: quien recibe un recordatorio acepta al rato
REVISIONES.push(() => {
  const f = estado.formacion;
  if (f?.estado !== 'formacion') return;
  const listos = f.invitados.filter((x) => x.estado === 'pendiente' && x.recordado && Date.now() - x.recordado >= REGLAS.revisionSegundos * 1000);
  if (!listos.length) return;
  listos.forEach((x) => {
    x.estado = 'acepto';
    x.nota = 'aceptó hoy';
    agregarNovedad(`${x.empresa} aceptó tu invitación`, `Se suma a ${f.nombre} con ${toneladas(x.kg)}.`);
  });
  cambio();
  avisar(`${listos.map((x) => x.empresa).join(' y ')} ${listos.length === 1 ? 'aceptó' : 'aceptaron'} tu invitación a ${f.nombre}.`);
});


// =================== INVITACIONES Y SOLICITUDES ===================
function paginaInvitaciones() {
  let pestana = parametros.get('ver') ?? 'todo';
  $('#pestanas-inv').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-pestana]');
    if (!chip) return;
    pestana = chip.dataset.pestana;
    refrescar();
  });

  function recibidaHTML(i) {
    const libres = kgLibres();
    const tramite = kgEnTramite();
    const ajustado = tramite + i.kg > libres;
    const detalleTramite = [
      ...estado.solicitudes.filter((s) => s.estado === 'curso').map((s) => `${toneladas(s.kg)} en ${consorcioDe(s.consorcio)?.nombre}`),
      ...(estado.formacion?.estado === 'formacion' ? [`${toneladas(estado.formacion.aporte)} en ${estado.formacion.nombre}`] : [])
    ].join(' y ');
    return `<article class="invitacion vidrio">
      <div class="invitacion-cabecera">${avatarSiglas(i.siglas, 'avatar-oscuro avatar-hero')}
        <div><h3>${esc(i.de)} te invita a ${esc(i.grupo)}</h3><p>Recibida ${cuandoFalta(i.recibida)} · vence ${cuandoFalta(i.vence)}</p></div>
        ${chipEstado('Por responder', 'aviso', 'pastilla')}</div>
      <dl class="cifras-fila cifras-claras">
        <div><dt>${icono('caja')} Te piden</dt><dd>${toneladas(i.kg)} al mes</dd></div>
        <div><dt>${icono('personas')} Socios</dt><dd>${i.socios} empresas</dd></div>
        <div><dt>${icono('monedas')} Comisión</dt><dd>${porciento(i.comision)}</dd></div>
        <div><dt>${icono('reloj')} Primera salida</dt><dd>${mesAnio(i.salida)}</dd></div>
      </dl>
      ${ajustado ? `<p class="nota nota-aviso">${icono('alerta')}<span><strong>Revisa tu capacidad antes de aceptar.</strong> Tienes ${peso(libres)} libres, pero ya hay ${peso(tramite)} en trámite${detalleTramite ? `: ${esc(detalleTramite)}` : ''}.</span></p>` : ''}
      <div class="respuesta-acciones">
        <button type="button" class="enlace" data-reglas="${i.id}">Ver reglas del grupo</button>
        <div class="botones"><button type="button" class="btn btn-blanco" data-rechazar="${i.id}">Rechazar</button>
        <button type="button" class="btn btn-exportador" data-aceptar="${i.id}">Aceptar invitación ${icono('check')}</button></div>
      </div>
    </article>`;
  }

  function pintar() {
    const recibidas = estado.invitaciones.filter((i) => i.estado === 'pendiente' && fecha(i.vence) > Date.now());
    const f = estado.formacion?.estado === 'formacion' ? estado.formacion : null;
    const enviadas = f ? f.invitados : [];
    const solicitudes = estado.solicitudes.filter((s) => ['curso', 'aceptada'].includes(s.estado));
    const historial = [
      ...estado.invitaciones.filter((i) => i.estado !== 'pendiente' || fecha(i.vence) <= Date.now()).map((i) => [i.estado === 'aceptada' ? 'ok' : 'neutro', `Invitación a ${i.grupo}`, i.estado === 'aceptada' ? 'Aceptaste' : i.estado === 'rechazada' ? 'Rechazaste' : 'Venció']),
      ...estado.solicitudes.filter((s) => ['retirada', 'firmada'].includes(s.estado)).map((s) => [s.estado === 'firmada' ? 'ok' : 'neutro', `Solicitud a ${consorcioDe(s.consorcio)?.nombre}`, s.estado === 'firmada' ? 'Eres socio' : 'La retiraste']),
      ...(estado.formacion?.estado === 'activo' ? [['ok', `Formaste ${estado.formacion.nombre}`, 'Activo']] : [])
    ];
    const PESTANAS = [['todo', 'Todo', null], ['recibidas', 'Recibidas', recibidas.length], ['enviadas', 'Enviadas', enviadas.length], ['solicitudes', 'Mis solicitudes', solicitudes.length], ['historial', 'Historial', null]];
    $('#pestanas-inv').innerHTML = PESTANAS.map(([id, nombre, n]) => `<button type="button" class="chip chip-chico" data-pestana="${id}" aria-pressed="${id === pestana}">${nombre}${n === null ? '' : ` · ${n}`}</button>`).join('');
    const ver = (id) => pestana === 'todo' || pestana === id;

    $('#inv-contenido').innerHTML = `
      ${ver('recibidas') ? `<section class="bloque" aria-labelledby="recibidas-titulo"><h2 class="${pestana === 'todo' ? 'visualmente-oculto' : 'bloque-titulo'}" id="recibidas-titulo">Invitaciones recibidas</h2>
        ${recibidas.length ? recibidas.map(recibidaHTML).join('') : '<p class="vacio-linea">No tienes invitaciones por responder.</p>'}</section>` : ''}
      ${ver('enviadas') || ver('solicitudes') ? `<div class="solicitud-columnas">
        ${ver('enviadas') ? `<section class="bloque-vidrio vidrio" aria-labelledby="enviadas-titulo">
          <div><h2 class="bloque-titulo" id="enviadas-titulo">Enviadas por ti</h2>${f ? `<p class="bloque-texto">${esc(f.nombre)}</p>` : ''}</div>
          ${enviadas.length ? `<ul class="invitados-lista">${enviadas.map((x) => `<li>${avatarSiglas(siglasDe(x.empresa))}<span><strong>${esc(x.empresa)}</strong></span>
            ${x.estado === 'acepto' ? chipEstado('Aceptó', 'ok') : chipEstado('Pendiente', 'aviso')}</li>`).join('')}</ul>
            <a class="btn btn-blanco" href="formacion.html">Ver grupo en formación ${icono('flecha')}</a>`
            : `<p class="vacio-texto">No has enviado invitaciones.</p><a class="btn btn-blanco" href="crear-consorcio.html">Formar mi consorcio ${icono('mas')}</a>`}
        </section>` : ''}
        ${ver('solicitudes') ? `<section class="consejos-lote vidrio-celeste" aria-labelledby="mis-sol-titulo">
          <div><h2 id="mis-sol-titulo">Tus solicitudes</h2><p class="tenue chico">Para entrar a otros consorcios</p></div>
          ${solicitudes.length ? `<ul class="tramites-lista">${solicitudes.map((s) => {
            const paso = pasoSolicitud(s);
            return `<li><a href="solicitud.html?id=${s.consorcio}">${icono(s.estado === 'aceptada' ? 'check' : 'reloj')}<span><strong>${esc(consorcioDe(s.consorcio)?.nombre)} · ${toneladas(s.kg)} al mes</strong>
              <small>${s.estado === 'aceptada' ? 'Te aceptaron: firma los acuerdos' : `Paso ${paso} de 4: ${['', '', 'revisión de documentos', 'voto de los socios'][paso]}`}</small></span>${icono('flecha')}</a></li>`;
          }).join('')}</ul>` : `<p class="tenue chico">No tienes solicitudes en curso.</p><a class="btn btn-exportador btn-chico" href="explorar.html">Explorar consorcios ${icono('flecha')}</a>`}
        </section>` : ''}
      </div>` : ''}
      ${ver('historial') ? `<section class="bloque-vidrio vidrio" aria-labelledby="historial-inv-titulo"><h2 class="bloque-titulo" id="historial-inv-titulo">Historial</h2>
        ${historial.length ? `<ul class="invitados-lista">${historial.map(([tono, t, d]) => `<li><span><strong>${esc(t)}</strong></span>${chipEstado(d, tono)}</li>`).join('')}</ul>` : '<p class="vacio-texto">Aquí quedarán las invitaciones y solicitudes que ya se decidieron.</p>'}
      </section>` : ''}`;
  }

  $('#inv-contenido').addEventListener('click', async (e) => {
    const reglas = e.target.closest('[data-reglas]');
    const aceptar = e.target.closest('[data-aceptar]');
    const rechazar = e.target.closest('[data-rechazar]');
    if (reglas) {
      const i = estado.invitaciones.find((x) => x.id === reglas.dataset.reglas);
      verReglas(`Reglas de ${i.grupo}`, nuevoConsorcio({}).acuerdos);
    }
    if (aceptar) {
      const i = estado.invitaciones.find((x) => x.id === aceptar.dataset.aceptar);
      const ajustado = kgEnTramite() + i.kg > kgLibres();
      if (!await confirmar({
        titulo: `¿Aceptar la invitación a ${i.grupo}?`,
        texto: ajustado ? `Ojo: con esta invitación prometes más de lo que tienes libre (${peso(kgLibres())}). Podrás ajustar tu aporte en cada pedido.` : `Aportarás hasta ${toneladas(i.kg)} al mes. Siempre confirmas tu parte en cada pedido.`,
        si: 'Sí, aceptar', no: 'Volver'
      })) return;
      conDeshacer(`¡Ahora eres parte de ${i.grupo}!`, () => {
        i.estado = 'aceptada';
        unirseA({ id: i.id, nombre: i.grupo, siglas: i.siglas, empresas: i.socios + 1, coordinadora: i.de, rol: 'Socio' });
        agregarNovedad(`Entraste a ${i.grupo}`, `${i.de} te escribirá con los siguientes pasos.`);
      });
    }
    if (rechazar) {
      const i = estado.invitaciones.find((x) => x.id === rechazar.dataset.rechazar);
      if (!await confirmar({ titulo: `¿Rechazar la invitación a ${i.grupo}?`, texto: `Le avisaremos a ${i.de}. Podrás deshacerlo justo después.`, si: 'Sí, rechazar', no: 'Volver' })) return;
      conDeshacer('Rechazaste la invitación.', () => { i.estado = 'rechazada'; });
    }
  });

  refrescar = pintar;
  pintar();
}


// =================== CONTENEDOR COMPARTIDO ===================
const REGLAS_CONTENEDOR = [
  ['Reserva en toneladas', 'Tu espacio se aparta cuando confirmas el pedido.'],
  [`Confirma ${REGLAS.confirmarHoras} horas antes`, 'Si no confirmas, el espacio se ofrece a otro socio.'],
  ['Paga solo tu parte', 'El flete se divide según las toneladas de cada uno.'],
  ['Misma calidad y empaque', 'Primera selección, calibre parejo y jabas etiquetadas.'],
  ['Sale con 18 t o más', 'Con menos, los socios votan: esperar, completar o compartir.']
];

function paginaContenedor() {
  let simulado = estado.reservaProxima?.kg ?? 1500;
  const mesProximo = capitalizar(nombreMes(proximosMeses(2)[1], true));

  function heroHTML(c) {
    const cont = c?.contenedor;
    if (!cont || !c.pedido) {
      return `<section class="contenedor-hero vidrio-petroleo" aria-labelledby="cont-titulo">
        <p class="hero-etiqueta">Contenedor de 20 t</p>
        <h2 class="hero-titulo" id="cont-titulo">${c ? 'Tu grupo aún no tiene un contenedor en curso' : 'Únete a un consorcio para compartir un contenedor'}</h2>
        <p class="hero-texto">Un contenedor lleva 20 t. Cada socio reserva su espacio en toneladas y paga solo su parte del flete.</p>
        ${c ? '' : `<div class="hero-acciones"><a class="btn btn-celeste" href="explorar.html">Explorar consorcios ${icono('flecha')}</a></div>`}
      </section>`;
    }
    const mio = miAporte();
    const total = REGLAS.contenedorKg / 1000;
    const cerrado = Math.round(cont.cerradoKg / 1000);
    const otrosKg = c.miembros.reduce((s, m) => s + m.confirmado, 0);
    const otros = Math.round(otrosKg / 1000);
    const tuyo = Math.max(1, Math.round(mio.meta / 1000));
    const falta = Math.max(0, total - cerrado - otros - tuyo);
    const asegurado = Math.round((cont.cerradoKg + otrosKg + mio.meta) / 1000);
    const bloques = [...Array(cerrado).fill('cerrado'), ...Array(otros).fill('socios'), ...Array(tuyo).fill('tuyo'), ...Array(falta).fill('falta')];
    return `<section class="contenedor-hero vidrio-petroleo" aria-labelledby="cont-titulo">
      <div class="hero-fila"><p class="hero-etiqueta">Contenedor #${esc(cont.codigo)} · ${total} t · ${esc(cont.origen)} → ${esc(cont.destino)}</p>
      ${chipEstado(`Confirma antes del ${fechaCorta(c.cierre)}, ${horaDe(c.cierre)}`, 'aviso', 'pastilla')}</div>
      <h2 class="hero-titulo" id="cont-titulo">${asegurado} de ${total} t aseguradas</h2>
      <div class="bloques-contenedor" role="img" aria-label="${cerrado} t del pedido ${esc(cont.pedidoCerrado)} ya cerrado, ${otros} t de socios confirmados, ${tuyo} t tu espacio y ${falta} t por confirmar">
        ${bloques.map((b, i) => `<span class="bloque-t bloque-${b}">${b === 'tuyo' && (i === bloques.indexOf('tuyo')) ? `<strong>TÚ</strong><small>${toneladas(mio.meta)}</small>` : b === 'falta' ? '?' : ''}</span>`).join('')}
      </div>
      <p class="leyenda-clara">
        <span><i class="bloque-cerrado"></i>Pedido ${esc(cont.pedidoCerrado)} ya cerrado · ${cerrado} t</span>
        <span><i class="bloque-socios"></i>Socios en ${esc(c.pedido)} confirmados · ${numero(otrosKg / 1000, 1)} t</span>
        <span><i class="bloque-tuyo"></i>Tu espacio · ${toneladas(mio.meta)}</span>
        <span><i class="bloque-falta"></i>Falta confirmar · ${falta} t</span>
      </p>
      <p class="hero-texto chico">Cada bloque equivale a 1 tonelada. Las cifras de los bloques están redondeadas.</p>
    </section>`;
  }

  function kpisHTML(c) {
    const mio = miAporte();
    const kg = mio.meta || 1000;
    const calc = calculoPago(kg);
    return `<section class="indicadores" aria-label="Tu espacio en el contenedor">${[
      ['caja', `${toneladas(kg)} de ${REGLAS.contenedorKg / 1000} t`, 'Tu espacio', `Es el ${porcentaje(kg, REGLAS.contenedorKg)} % del contenedor`],
      ['monedas', soles(calc.flete), 'Tu parte del flete', `${porcentaje(kg, REGLAS.contenedorKg)} % de ${soles(REGLAS.fleteContenedor)}`],
      ['reloj', `${REGLAS.confirmarHoras} h antes`, 'Límite para confirmar', c?.cierre ? `${fechaCorta(c.cierre)} a las ${horaDe(c.cierre)}` : 'Del cierre de cada contenedor'],
      ['termometro', c?.contenedor?.temperatura ?? '10 a 12 °C', 'Temperatura del mango', 'La misma para todos']
    ].map(([ic, v, t, d]) => `<div class="indicador vidrio">${icono(ic)}<div><strong>${esc(v)}</strong><span>${t}</span><small>${esc(d)}</small></div></div>`).join('')}</section>`;
  }

  function simuladorHTML() {
    const opciones = [500, 1000, 1500, 2000];
    const libres = kgLibres();
    const calc = calculoPago(simulado);
    const reserva = estado.reservaProxima;
    return `<section class="simulador vidrio-celeste" aria-labelledby="simula-titulo">
      <div><h2 id="simula-titulo">Simula el próximo contenedor (${mesProximo.toLowerCase()})</h2>
      <p class="tenue chico">Elige cuánto aportar y mira lo que recibirías, a ${soles(REGLAS.precioTonelada)} por tonelada</p></div>
      <div class="pestanas-filtro" role="group" aria-label="Toneladas que aportarías">${opciones.map((kg) => `<button type="button" class="chip chip-chico" data-simular="${kg}" aria-pressed="${kg === simulado}"${kg > libres ? ' disabled' : ''}>${toneladas(kg)}</button>`).join('')}</div>
      <div class="simulador-resultado" aria-live="polite">
        <p class="tenue chico">Ingreso estimado con ${toneladas(simulado)}</p>
        <p class="simulador-monto">${soles(calc.neto)}</p>
        <p class="tenue chico">Venta ${soles(calc.venta)} − comisión ${soles(calc.comision)} − flete ${soles(calc.flete)}</p>
      </div>
      <div class="tabla-contenedor"><table class="tabla-exp tabla-compacta">
        <caption class="visualmente-oculto">Comparación de aportes</caption>
        <thead><tr><th scope="col">Aporte</th><th scope="col">Espacio</th><th scope="col">Flete</th><th scope="col">Recibes</th></tr></thead>
        <tbody>${opciones.map((kg) => { const x = calculoPago(kg); return `<tr${kg === simulado ? ' class="is-actual"' : ''}><th scope="row">${toneladas(kg)}</th><td>${numero((kg / REGLAS.contenedorKg) * 100, 1)} %</td><td>${soles(x.flete)}</td><td>${soles(x.neto)}</td></tr>`; }).join('')}</tbody>
      </table></div>
      ${reserva ? `<p class="nota nota-ok">${icono('check')}<span>Reservaste <strong>${toneladas(reserva.kg)}</strong> para ${esc(reserva.mes.toLowerCase())}.</span></p>` : ''}
      <div class="botones-fila botones-izq">
        ${reserva?.kg === simulado ? '<button type="button" class="btn btn-blanco" id="cancelar-reserva">Cancelar reserva</button>'
          : `<button type="button" class="btn btn-exportador" id="reservar"${estado.consorcio ? '' : ' aria-disabled="true"'}>${reserva ? `Cambiar a ${toneladas(simulado)}` : `Reservar ${toneladas(simulado)} para ${mesProximo.toLowerCase()}`} ${icono('flecha')}</button>`}
      </div>
    </section>`;
  }

  function pintar() {
    const c = estado.consorcio;
    $('#contenedor').innerHTML = `
      ${heroHTML(c)}
      ${kpisHTML(c)}
      <div class="contenedor-columnas">
        <section class="bloque-vidrio vidrio" aria-labelledby="reglas-cont-titulo">
          <div><h2 class="bloque-titulo" id="reglas-cont-titulo">5 reglas para compartir espacio</h2><p class="bloque-texto">${c ? `Válidas para todos los socios de ${esc(c.nombre)}` : 'Las mismas en todos los consorcios de Nexo Export'}</p></div>
          <ol class="reglas-numeradas">${REGLAS_CONTENEDOR.map(([t, d], i) => `<li><span class="paso-numero">${i + 1}</span><span><strong>${t}</strong><small>${d}</small></span></li>`).join('')}</ol>
        </section>
        ${simuladorHTML()}
      </div>
      <section class="bloque-vidrio vidrio" aria-labelledby="cambia-titulo">
        <div><h2 class="bloque-titulo" id="cambia-titulo">¿Y si algo cambia?</h2><p class="bloque-texto">Lo que ocurre en cada caso, sin letra pequeña</p></div>
        <div class="grilla-3 cambia-grid">
          <article class="cambia-tarjeta">${icono('alerta')}<h3>No llego a mi cupo</h3><p>Avisa antes del límite. Otro socio toma la diferencia y pagas flete solo por lo que envías.</p>
            <a class="enlace" href="mensajes.html?con=coordinadora">Avisar que aportaré menos</a></article>
          <article class="cambia-tarjeta">${icono('personas')}<h3>El contenedor no se llena</h3><p>Se completa con socios, se comparte con un consorcio aliado o se reprograma por votación.</p>
            <a class="enlace" href="explorar.html">Ver consorcios aliados</a></article>
          <article class="cambia-tarjeta">${icono('estrella')}<h3>Mi fruta no pasa calidad</h3><p>Lo rechazado no viaja ni se paga. Recibes el motivo y las fotos del control.</p>
            <button type="button" class="enlace" id="ver-estandar">Ver estándar de calidad</button></article>
        </div>
      </section>`;

    $('#contenedor').querySelectorAll('[data-simular]').forEach((b) => b.addEventListener('click', () => {
      simulado = Number(b.dataset.simular);
      pintar();
      $(`[data-simular="${simulado}"]`).focus();
    }));
    $('#reservar')?.addEventListener('click', () => {
      if (!estado.consorcio) { avisar('Primero únete a un consorcio para reservar espacio.'); return; }
      conDeshacer(`Reservaste ${toneladas(simulado)} para ${mesProximo.toLowerCase()}.`, () => { estado.reservaProxima = { kg: simulado, mes: mesProximo, fecha: new Date().toISOString() }; });
    });
    $('#cancelar-reserva')?.addEventListener('click', () => conDeshacer('Cancelaste tu reserva.', () => { estado.reservaProxima = null; }));
    $('#ver-estandar').addEventListener('click', () => abrirInfo('Estándar de calidad', 'Lo que se revisa al recibir la fruta en acopio', `<ul class="acuerdos-lista">
      <li>${icono('estrella')}<span><strong>Primera selección</strong><small>Sin golpes, manchas ni cortes en la cáscara</small></span></li>
      <li>${icono('caja')}<span><strong>Calibre parejo</strong><small>8 a 10 frutos por caja de 4 kg</small></span></li>
      <li>${icono('termometro')}<span><strong>Madurez de exportación</strong><small>Firme al tacto, sin color amarillo intenso</small></span></li>
      <li>${icono('etiqueta')}<span><strong>Jabas etiquetadas</strong><small>Con el código del lote en cada jaba</small></span></li></ul>`));
  }

  refrescar = pintar;
  pintar();
}


// =================== ENVÍOS EN CONSORCIO ===================
// línea de dos series (tu fruta / promedio del consorcio), etiquetas directas solo al final
function graficoLineas({ series, etiquetas, min, max, nombre }) {
  const n = etiquetas.length;
  const x = (i) => ((i + 0.5) / n) * 100;
  const y = (v) => ((v - min) / (max - min)) * 100;
  const guias = [];
  for (let v = min; v <= max; v += 5) guias.push(v);
  const ultimos = series.map((s) => s.valores.at(-1));
  return `<div class="grafico-lineas" role="img" aria-label="${esc(nombre)}. ${series.map((s) => `${s.nombre}: ${s.valores.map((v, i) => `${etiquetas[i]} ${v} %`).join(', ')}`).join('. ')}">
    <div class="lineas-area">
      ${guias.map((v) => `<span class="lineas-guia" style="bottom:${y(v)}%"><small>${v} %</small></span>`).join('')}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${series.map((s) => `<polyline class="linea-${s.clase}" points="${s.valores.map((v, i) => `${x(i)},${100 - y(v)}`).join(' ')}" vector-effect="non-scaling-stroke"/>`).join('')}
      </svg>
      ${series.map((s) => s.valores.map((v, i) => `<span class="lineas-punto punto-${s.clase}" style="left:${x(i)}%;bottom:${y(v)}%" title="${esc(s.nombre)} · ${esc(etiquetas[i])}: ${v} %"></span>`).join('')).join('')}
      ${series.map((s, k) => `<span class="lineas-etiqueta ${ultimos[k] >= Math.max(...ultimos) ? 'arriba' : 'abajo'}" style="left:${x(n - 1)}%;bottom:${y(s.valores.at(-1))}%">${s.valores.at(-1)} %</span>`).join('')}
    </div>
    <div class="grafico-meses" style="--cols:${n}" aria-hidden="true">${etiquetas.map((e) => `<span>${esc(e)}</span>`).join('')}</div>
  </div>`;
}

function paginaEnvios() {
  let periodo = 6;
  let destino = 'todos';

  function pintar() {
    const c = estado.consorcio;
    const caja = $('#envios');
    if (!c || !estado.historial.length) {
      $('#envios-sub').textContent = 'Tus envíos junto a tu consorcio';
      $('#descargar-reporte').hidden = true;
      caja.innerHTML = c ? `<div class="vacio vidrio vacio-ancho">${icono('grafico', 'vacio-icono')}<h3>Aún no hay envíos para mostrar</h3>
        <p>Cuando ${esc(c.nombre)} cierre su primer envío verás aquí tus toneladas, la calidad aceptada y a dónde llegó tu fruta.</p>
        <a class="btn btn-exportador" href="pedidos.html">Ver pedidos ${icono('flecha')}</a></div>`
        : vacioSinConsorcio('Aún no envías en consorcio', 'Cuando exportes con un grupo verás aquí gráficos de tus envíos, la calidad aceptada y tus cobros.');
      return;
    }
    $('#descargar-reporte').hidden = false;
    const pagos = pagosHechos();
    const enPeriodo = pagos.slice(-Math.min(periodo - 1, pagos.length));
    const mios = enPeriodo.filter((h) => destino === 'todos' || h.destino === destino);
    const actual = c.pedido && pedido(c.pedido);
    const rango = `${nombreMes(enPeriodo[0].mes, true)} y ${actual ? nombreMes(actual.entrega, true) : nombreMes(enPeriodo.at(-1).mes, true)} de ${fecha(actual?.entrega ?? enPeriodo.at(-1).mes).getFullYear()}`;
    $('#envios-sub').textContent = `Lo que has enviado a ${c.nombre} entre ${rango}`;

    const kgMios = mios.reduce((s, h) => s + h.kg, 0);
    const kgGrupo = enPeriodo.reduce((s, h) => s + h.grupoKg, 0);
    const cobrado = mios.reduce((s, h) => s + h.neto, 0);
    const aceptada = mios.length ? Math.round(mios.reduce((s, h) => s + h.aceptada, 0) / mios.length) : 0;
    const aceptadaGrupo = Math.round(enPeriodo.reduce((s, h) => s + h.grupoAceptada, 0) / enPeriodo.length);
    const etiquetas = enPeriodo.map((h) => mesCorto(h.mes));
    const conActual = actual && destino === 'todos';
    const valoresMios = enPeriodo.map((h) => (destino === 'todos' || h.destino === destino ? h.kg : 0));
    const primero = valoresMios.find((v) => v) ?? 0;
    const ultimo = [...valoresMios].reverse().find((v) => v) ?? 0;
    const mejor = enPeriodo.reduce((a, b) => (b.grupoKg > a.grupoKg ? b : a));
    const veces = mios.filter((h) => h.aceptada > h.grupoAceptada).length;
    const compradores = {};
    mios.forEach((h) => { compradores[h.importador] = (compradores[h.importador] ?? 0) + h.kg; });
    const principal = Object.entries(compradores).sort((a, b) => b[1] - a[1])[0];
    const totalDestinos = c.destinos.reduce((s, [, kg]) => s + kg, 0);
    const destinos = [...new Set(pagos.map((h) => h.destino))];

    caja.innerHTML = `
      <div class="filtros-fila">
        <div class="pestanas-filtro" role="group" aria-label="Periodo">
          ${[[6, 'Últimos 6 meses'], [4, 'Últimos 4 meses']].map(([v, t]) => `<button type="button" class="chip chip-chico" data-periodo="${v}" aria-pressed="${v === periodo}">${t}</button>`).join('')}
        </div>
        <label class="chip chip-select">${icono('globo')}<span class="visualmente-oculto">Destino</span>
          <select id="filtro-destino"><option value="todos">Todos los destinos</option>${destinos.map((d) => `<option${d === destino ? ' selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
      </div>

      <section class="indicadores indicadores-4" aria-label="Resumen de tus envíos">${[
        ['caja', toneladas(kgMios), 'Toneladas tuyas entregadas', `De ${numero(kgGrupo / 1000, 0)} t que envió el consorcio`],
        ['monedas', soles(cobrado), 'Cobrado', `${mios.length} ${mios.length === 1 ? 'envío' : 'envíos'}${mios.length ? `, ${nombreMes(mios[0].mes)} a ${nombreMes(mios.at(-1).mes)}` : ''}`],
        ['estrella', mios.length ? `${aceptada} %` : '—', 'Tu fruta aceptada', `Promedio del consorcio: ${aceptadaGrupo} %`],
        ['barco', actual ? soles(calculoPago(actual.parte).neto) : '—', 'En camino', actual ? `${actual.id} · se paga tras la entrega` : 'Sin envíos en curso']
      ].map(([ic, v, t, d]) => `<div class="indicador vidrio">${icono(ic)}<div><span>${t}</span><strong>${v}</strong><small>${esc(d)}</small></div></div>`).join('')}</section>

      <div class="graficos-2">
        <section class="bloque-vidrio vidrio" aria-labelledby="tus-t-titulo">
          <div class="bloque-cabecera"><div><h2 class="bloque-titulo" id="tus-t-titulo">Tus toneladas por mes</h2><p class="bloque-texto">Lo que aportaste a cada envío</p></div>
          <button type="button" class="btn btn-blanco btn-chico" data-alternar="tus-t" aria-pressed="false">${icono('tabla')} Ver como tabla</button></div>
          <div data-grafico="tus-t">${graficoColumnas({
            valores: [...valoresMios, ...(conActual ? [actual.parte] : [])], etiquetas: [...etiquetas, ...(conActual ? [mesCorto(actual.entrega)] : [])],
            formato: (v) => (v ? toneladas(v) : '—'), nombre: 'Tus toneladas por mes', pendiente: conActual ? valoresMios.length : -1
          })}
          <p class="grafico-leyenda" aria-hidden="true"><span><i class="ley-serie-a"></i>Entregado</span>${conActual ? '<span><i class="ley-pendiente"></i>Por entregar</span>' : ''}</p></div>
          <div class="tabla-contenedor" data-tabla="tus-t" hidden><table class="tabla-exp tabla-compacta"><caption class="visualmente-oculto">Tus toneladas por mes</caption>
            <thead><tr><th scope="col">Mes</th><th scope="col">Toneladas</th></tr></thead>
            <tbody>${enPeriodo.map((h, i) => `<tr><th scope="row">${capitalizar(nombreMes(h.mes, true))}</th><td>${valoresMios[i] ? toneladas(valoresMios[i]) : '—'}</td></tr>`).join('')}
            ${conActual ? `<tr><th scope="row">${capitalizar(nombreMes(actual.entrega, true))}</th><td>${toneladas(actual.parte)} (por entregar)</td></tr>` : ''}</tbody></table></div>
          ${primero && ultimo ? `<p class="insight">${icono('estrella')} ${ultimo >= primero * 2 ? `Duplicaste tu aporte entre ${nombreMes(enPeriodo[0].mes, true)} y ${nombreMes(enPeriodo.at(-1).mes, true)}.` : ultimo > primero ? `Tu aporte creció ${Math.round(((ultimo - primero) / primero) * 100)} % en el periodo.` : 'Tu aporte se mantuvo estable.'}</p>` : ''}
        </section>
        <section class="bloque-vidrio vidrio" aria-labelledby="grupo-t-titulo">
          <div class="bloque-cabecera"><div><h2 class="bloque-titulo" id="grupo-t-titulo">Toneladas del consorcio por mes</h2><p class="bloque-texto">Suma de las ${c.empresas} empresas</p></div>
          <button type="button" class="btn btn-blanco btn-chico" data-alternar="grupo-t" aria-pressed="false">${icono('tabla')} Ver como tabla</button></div>
          <div data-grafico="grupo-t">${graficoColumnas({
            valores: [...enPeriodo.map((h) => h.grupoKg), ...(actual ? [(c.contenedor?.cerradoKg ?? 0) + actual.total] : [])],
            etiquetas: [...etiquetas, ...(actual ? [mesCorto(actual.entrega)] : [])],
            formato: (v) => `${numero(v / 1000, 0)} t`, nombre: 'Toneladas del consorcio por mes', clase: 'grafico-petroleo', pendiente: actual ? enPeriodo.length : -1
          })}
          <p class="grafico-leyenda" aria-hidden="true"><span><i class="ley-actual"></i>Enviado</span>${actual ? '<span><i class="ley-pendiente"></i>En preparación</span>' : ''}</p></div>
          <div class="tabla-contenedor" data-tabla="grupo-t" hidden><table class="tabla-exp tabla-compacta"><caption class="visualmente-oculto">Toneladas del consorcio por mes</caption>
            <thead><tr><th scope="col">Mes</th><th scope="col">Toneladas</th><th scope="col">Tu parte</th></tr></thead>
            <tbody>${enPeriodo.map((h) => `<tr><th scope="row">${capitalizar(nombreMes(h.mes, true))}</th><td>${numero(h.grupoKg / 1000, 0)} t</td><td>${porcentaje(h.kg, h.grupoKg)} %</td></tr>`).join('')}</tbody></table></div>
          <p class="insight">${icono('estrella')} ${capitalizar(nombreMes(mejor.mes, true))} fue el mejor mes del grupo.</p>
        </section>
      </div>

      <div class="graficos-2 graficos-ancho">
        <section class="bloque-vidrio vidrio" aria-labelledby="calidad-titulo">
          <div class="bloque-cabecera"><div><h2 class="bloque-titulo" id="calidad-titulo">Fruta aceptada en control de calidad</h2><p class="bloque-texto">Porcentaje por envío</p></div>
          <button type="button" class="btn btn-blanco btn-chico" data-alternar="calidad" aria-pressed="false">${icono('tabla')} Ver como tabla</button></div>
          <div data-grafico="calidad">
            <p class="grafico-leyenda"><span><i class="ley-linea-a"></i>Tu fruta</span><span><i class="ley-linea-b"></i>Promedio del consorcio</span></p>
            ${graficoLineas({ nombre: 'Fruta aceptada en control de calidad', etiquetas, min: 85, max: 100, series: [
              { nombre: 'Tu fruta', clase: 'a', valores: enPeriodo.map((h) => h.aceptada) },
              { nombre: 'Promedio del consorcio', clase: 'b', valores: enPeriodo.map((h) => h.grupoAceptada) }
            ] })}
          </div>
          <div class="tabla-contenedor" data-tabla="calidad" hidden><table class="tabla-exp tabla-compacta"><caption class="visualmente-oculto">Fruta aceptada por mes</caption>
            <thead><tr><th scope="col">Mes</th><th scope="col">Tu fruta</th><th scope="col">Consorcio</th></tr></thead>
            <tbody>${enPeriodo.map((h) => `<tr><th scope="row">${capitalizar(nombreMes(h.mes, true))}</th><td>${h.aceptada} %</td><td>${h.grupoAceptada} %</td></tr>`).join('')}</tbody></table></div>
          <p class="insight insight-ok">${icono('check')} ${veces === enPeriodo.length ? `Tu fruta supera el promedio en los ${veces} envíos.` : `Tu fruta superó el promedio en ${veces} de ${enPeriodo.length} envíos.`}</p>
        </section>
        <section class="bloque-vidrio vidrio" aria-labelledby="destinos-titulo">
          <div><h2 class="bloque-titulo" id="destinos-titulo">A dónde llegó la fruta</h2><p class="bloque-texto">Reparto de las ${numero(totalDestinos / 1000, 0)} t del consorcio</p></div>
          <ul class="destinos-barras">${c.destinos.map(([d, kg]) => `<li><span class="destino-fila"><strong>${esc(d)}</strong><span>${numero(kg / 1000, 0)} t · ${porcentaje(kg, totalDestinos)} %</span></span>
            <span class="destino-barra" aria-hidden="true"><span style="width:${(kg / c.destinos[0][1]) * 100}%"></span></span></li>`).join('')}</ul>
          ${principal ? `<p class="insight">${icono('globo')} ${esc(principal[0])} es tu principal comprador${pagos.find((h) => h.importador === principal[0]) ? ` en ${esc(pagos.find((h) => h.importador === principal[0]).destino)}` : ''}.</p>` : ''}
        </section>
      </div>

      ${actual ? seguimientoHTML(c, actual) : ''}

      <section class="bloque-vidrio vidrio" aria-labelledby="detalle-envios-titulo">
        <div><h2 class="bloque-titulo" id="detalle-envios-titulo">Detalle por envío</h2><p class="bloque-texto">Los mismos datos de los gráficos, en tabla</p></div>
        <div class="tabla-contenedor"><table class="tabla-exp">
          <caption class="visualmente-oculto">Detalle por envío</caption>
          <thead><tr><th scope="col">Pedido</th><th scope="col">Mes y destino</th><th scope="col">Tus toneladas</th><th scope="col">Tu fruta aceptada</th><th scope="col">Cobrado</th><th scope="col"><span class="visualmente-oculto">Acción</span></th></tr></thead>
          <tbody>
            ${actual && (destino === 'todos' || actual.pais === destino) ? `<tr><th scope="row">${esc(actual.id)}</th><td>${mesCorto(actual.entrega)} · ${esc(actual.pais)}</td><td>${toneladas(actual.parte)}</td><td>Por evaluar</td><td>${chipEstado('En camino', 'aviso')}</td><td><a class="btn btn-blanco btn-chico" href="pedido.html?id=${encodeURIComponent(actual.id)}">Ver</a></td></tr>` : ''}
            ${[...mios].reverse().map((h) => `<tr><th scope="row">${esc(h.id)}</th><td>${mesCorto(h.mes)} · ${esc(h.destino)}</td><td>${toneladas(h.kg)}</td><td>${h.aceptada} %</td><td>${soles(h.neto)}</td>
              <td><button type="button" class="btn btn-blanco btn-chico" data-envio="${esc(h.id)}">Ver</button></td></tr>`).join('')}
          </tbody>
        </table></div>
      </section>`;

    $$('[data-periodo]', caja).forEach((b) => b.addEventListener('click', () => { periodo = Number(b.dataset.periodo); pintar(); $(`[data-periodo="${periodo}"]`).focus(); }));
    $('#filtro-destino').addEventListener('change', (e) => { destino = e.target.value; pintar(); $('#filtro-destino').focus(); });
    $$('[data-alternar]', caja).forEach((b) => prepararAlternar(b, $(`[data-grafico="${b.dataset.alternar}"]`, caja), $(`[data-tabla="${b.dataset.alternar}"]`, caja)));
  }

  function seguimientoHTML(c, p) {
    const etapas = c.seguimiento;
    const actual = etapas.findIndex(([, f]) => fecha(f) > Date.now());
    const llegada = etapas.at(-1)[1];
    return `<section class="seguimiento vidrio-petroleo" id="seguimiento" aria-labelledby="seguimiento-titulo">
      <div class="hero-fila"><div><p class="hero-etiqueta">En curso · Pedido ${esc(p.id)} de ${esc(p.importador)}</p>
        <h2 class="hero-titulo" id="seguimiento-titulo">Contenedor #${esc(c.contenedor?.codigo ?? '')} a ${esc(p.puerto)}</h2></div>
        ${chipEstado(`Llegada estimada ${fechaCorta(llegada)}`, 'info', 'pastilla')}</div>
      ${pasosTramite(etapas.map(([t, f], i) => ({ titulo: t, detalle: fechaCorta(f), hecho: actual === -1 || i < actual, actual: i === actual })), 'pasos-oscuros pasos-6')}
      <p class="hero-texto chico">${esc(p.importador)} ve este mismo avance desde su panel de importador.</p>
    </section>`;
  }

  $('#envios').addEventListener('click', (e) => {
    const boton = e.target.closest('[data-envio]');
    if (!boton) return;
    const h = pagosHechos().find((x) => x.id === boton.dataset.envio);
    abrirInfo(`Envío ${h.id}`, `${capitalizar(nombreMes(h.mes, true))} · ${h.importador}, ${h.destino}`, filasDatos([
      ['Tus toneladas', toneladas(h.kg)], ['Toneladas del consorcio', `${numero(h.grupoKg / 1000, 0)} t`], ['Tu parte del envío', `${porcentaje(h.kg, h.grupoKg)} %`],
      ['Tu fruta aceptada', `${h.aceptada} %`], ['Promedio del consorcio', `${h.grupoAceptada} %`], ['Cobrado', soles(h.neto)]
    ]));
  });

  $('#descargar-reporte').addEventListener('click', () => {
    descargarCSV('reporte-envios.csv', [['Pedido', 'Mes', 'Destino', 'Importador', 'Tus toneladas', 'Toneladas del consorcio', 'Tu fruta aceptada (%)', 'Promedio consorcio (%)', 'Cobrado (S/)'],
      ...pagosHechos().map((h) => [h.id, mesAnio(h.mes), h.destino, h.importador, numero(h.kg / 1000), numero(h.grupoKg / 1000), h.aceptada, h.grupoAceptada, h.neto])]);
    avisar('Descargamos el reporte de tus envíos.');
  });

  refrescar = pintar;
  pintar();
  if (location.hash) setTimeout(() => $(location.hash)?.scrollIntoView({ block: 'start' }), 50);
}


// =================== MENSAJES ===================
const RESPUESTAS = {
  grupo: ['Rosa Medina', 'Gracias por avisar. Lo tengo en cuenta para el reparto.'],
  coordinadora: ['Rosa Medina', 'Perfecto. Cualquier duda me escribes por aquí.'],
  'mango-chira': ['La Quebrada', 'Gracias por responder. Seguimos con la revisión de tu solicitud.'],
  'mango-norte': ['Agro Valle', 'De acuerdo, quedamos atentos.'],
  formacion: ['Agro Valle', 'Gracias por la invitación. Lo revisamos y te confirmamos.']
};

function paginaMensajes() {
  let abierta = parametros.get('con');
  const layout = $('#chat');

  // conversación que aún no existe: se crea al enviar el primer mensaje
  function plantilla(id) {
    const p = pedido(id);
    if (p) return { id, titulo: `${p.contacto} · ${p.importador}`, sub: `Pedido ${p.id} · vía ${estado.consorcio?.nombre ?? 'tu consorcio'}`, siglas: siglasDe(p.importador), sinLeer: 0, mensajes: [] };
    const c = consorcioDe(id);
    if (c) return { id, titulo: c.coordinador, sub: `Coordina ${c.nombre}`, siglas: siglasDe(c.coordinador), sinLeer: 0, mensajes: [] };
    if (id === 'grupo' && estado.consorcio) return { id, titulo: estado.consorcio.nombre, sub: `Grupo · ${estado.consorcio.empresas} empresas`, siglas: estado.consorcio.siglas || siglasDe(estado.consorcio.nombre), sinLeer: 0, mensajes: [] };
    if (id === 'coordinadora' && estado.consorcio?.coordinadora) return { id, titulo: estado.consorcio.coordinadora, sub: `Coordina ${estado.consorcio.nombre}`, siglas: siglasDe(estado.consorcio.coordinadora), sinLeer: 0, mensajes: [] };
    return null;
  }

  const actual = () => conversacion(abierta) ?? (abierta ? plantilla(abierta) : null);

  function enlaceRelacionado(c) {
    if (pedido(c.id)) return `<a class="btn btn-blanco btn-chico" href="pedido.html?id=${encodeURIComponent(c.id)}">Ver pedido</a>`;
    if (consorcioDe(c.id)) return `<a class="btn btn-blanco btn-chico" href="${solicitudDe(c.id) ? `solicitud.html?id=${c.id}` : `consorcio-detalle.html?id=${c.id}`}">${solicitudDe(c.id) ? 'Ver solicitud' : 'Ver consorcio'}</a>`;
    if (c.id === 'grupo') return '<a class="btn btn-blanco btn-chico" href="consorcio.html">Ver consorcio</a>';
    if (c.id === 'formacion' || c.id === estado.formacion?.chat) return '<a class="btn btn-blanco btn-chico" href="formacion.html">Ver grupo</a>';
    return '';
  }

  function pintarLista() {
    const lista = [...estado.conversaciones].sort((a, b) => fecha(b.mensajes.at(-1)?.fecha ?? 0) - fecha(a.mensajes.at(-1)?.fecha ?? 0));
    const extra = abierta && !conversacion(abierta) && plantilla(abierta);
    $('#conversaciones').innerHTML = [...(extra ? [extra] : []), ...lista].map((c) => {
      const ultimo = c.mensajes.at(-1);
      return `<li><a href="mensajes.html?con=${encodeURIComponent(c.id)}" class="conversacion ${c.id === abierta ? 'is-abierta' : ''}" data-con="${esc(c.id)}"${c.id === abierta ? ' aria-current="true"' : ''}>
        ${avatarSiglas(c.siglas)}
        <span><strong>${esc(c.titulo)}</strong><small>${ultimo ? esc(`${ultimo.de === 'yo' ? 'Tú: ' : ''}${ultimo.texto}`) : esc(c.sub)}</small></span>
        ${c.sinLeer ? `<span class="no-leidos" aria-label="${c.sinLeer} sin leer">${c.sinLeer}</span>` : ultimo ? `<small class="conversacion-hora">${fechaCorta(ultimo.fecha)}</small>` : ''}
      </a></li>`;
    }).join('') || '<li class="vacio-linea">Aún no tienes conversaciones.</li>';
  }

  function pintarHilo() {
    const c = actual();
    layout.classList.toggle('is-hilo', Boolean(c));
    const hilo = $('#hilo');
    if (!c) {
      hilo.innerHTML = `<div class="hilo-vacio">${icono('chat', 'vacio-icono')}<p><strong>Elige una conversación</strong></p>
        <p class="tenue chico">Aquí hablas con tu consorcio, tu coordinadora y, a través de ellos, con los importadores.</p></div>`;
      return;
    }
    if (c.sinLeer) {
      c.sinLeer = 0;
      guardarEstado(false);
      pintarCabecera();
    }
    hilo.innerHTML = `
      <div class="hilo-cabecera">
        <button type="button" class="btn-circulo hilo-volver" id="volver-lista" aria-label="Volver a las conversaciones">${icono('volver')}</button>
        ${avatarSiglas(c.siglas)}
        <div><h2 id="hilo-titulo">${esc(c.titulo)}</h2><p>${esc(c.sub)}</p></div>
        ${enlaceRelacionado(c)}
      </div>
      <ol class="mensajes" id="mensajes" role="log" aria-live="polite" aria-labelledby="hilo-titulo">
        ${c.mensajes.length ? c.mensajes.map((m) => `<li class="mensaje ${m.de === 'yo' ? 'is-mio' : ''}">
          ${m.de === 'yo' ? '' : `<strong>${esc(m.de)}</strong>`}<p>${esc(m.texto)}</p><small>${capitalizar(cuandoFalta(m.fecha))}, ${horaDe(m.fecha)}</small>
        </li>`).join('') : '<li class="mensajes-vacio">Escribe el primer mensaje. Te responderán por aquí.</li>'}
        ${c.escribiendo ? `<li class="mensaje escribiendo"><strong>${esc(RESPUESTAS[c.id]?.[0] ?? c.titulo.split(' · ')[0])}</strong><p>Escribiendo…</p></li>` : ''}
      </ol>
      ${pedido(c.id) ? `<p class="hilo-nota">${icono('escudo')} Tus mensajes al importador pasan por ${esc(estado.consorcio?.coordinadora ?? 'tu coordinadora')}. Nunca compartas datos bancarios.</p>` : ''}
      <form class="escribir-mensaje" id="form-mensaje" novalidate>
        <label class="visualmente-oculto" for="texto-mensaje">Escribe un mensaje a ${esc(c.titulo)}</label>
        <textarea id="texto-mensaje" name="texto" rows="1" maxlength="600" placeholder="Escribe un mensaje…"></textarea>
        <button type="submit" class="btn btn-exportador" aria-label="Enviar mensaje">${icono('enviar')}<span class="enviar-texto">Enviar</span></button>
      </form>`;
    const lista = $('#mensajes');
    lista.scrollTop = lista.scrollHeight;

    $('#volver-lista').addEventListener('click', () => {
      abierta = null;
      history.replaceState(null, '', 'mensajes.html');
      pintar();
      $('.conversacion')?.focus();
    });
    const texto = $('#texto-mensaje');
    texto.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        $('#form-mensaje').requestSubmit();
      }
    });
    $('#form-mensaje').addEventListener('submit', (e) => {
      e.preventDefault();
      const valor = texto.value.trim();
      if (!valor) { texto.focus(); return; }
      let conv = conversacion(c.id);
      if (!conv) {
        conv = { ...c, mensajes: [] };
        estado.conversaciones.unshift(conv);
      }
      conv.mensajes.push({ de: 'yo', texto: valor, fecha: new Date().toISOString() });
      conv.respuestaEn = Date.now() + 4000;
      conv.escribiendo = true;
      // responder al coordinador destraba la solicitud
      const s = solicitudDe(conv.id);
      if (s?.pregunta) {
        s.pregunta = false;
        s.reanudada = new Date().toISOString();
        s.novedades.unshift({ fecha: s.reanudada, icono: 'chat', texto: 'Respondiste al coordinador', detalle: 'Tu solicitud sigue en revisión' });
      }
      cambio();
      $('#texto-mensaje').focus();
    });
  }

  function pintar() {
    pintarLista();
    pintarHilo();
  }

  refrescar = () => {
    const enfocado = document.activeElement?.id === 'texto-mensaje';
    const borrador = $('#texto-mensaje')?.value ?? '';
    pintar();
    if ($('#texto-mensaje')) {
      $('#texto-mensaje').value = borrador;
      if (enfocado) $('#texto-mensaje').focus();
    }
  };

  $('#conversaciones').addEventListener('click', (e) => {
    const enlace = e.target.closest('[data-con]');
    if (!enlace) return;
    e.preventDefault();
    abierta = enlace.dataset.con;
    history.replaceState(null, '', `mensajes.html?con=${encodeURIComponent(abierta)}`);
    pintar();
    $('#texto-mensaje')?.focus();
  });

  pintar();
}

// demostración: la otra parte responde unos segundos después
REVISIONES.push(() => {
  const listas = estado.conversaciones.filter((c) => c.respuestaEn && Date.now() >= c.respuestaEn);
  if (!listas.length) return;
  listas.forEach((c) => {
    const p = pedido(c.id);
    const [de, texto] = RESPUESTAS[c.id] ?? (p ? [p.contacto, 'Gracias. Lo coordinamos con el consorcio y te confirmamos.'] : [c.titulo.split(' · ')[0], 'Gracias por tu mensaje. Te respondemos pronto.']);
    c.mensajes.push({ de, texto, fecha: new Date().toISOString() });
    delete c.respuestaEn;
    delete c.escribiendo;
    if (!(pagina === 'mensajes' && parametros.get('con') === c.id) && !(pagina === 'mensajes' && $('#hilo-titulo')?.textContent === c.titulo)) c.sinLeer = (c.sinLeer ?? 0) + 1;
  });
  cambio();
  if (pagina !== 'mensajes') avisar(`Nuevo mensaje de ${listas[0].titulo}.`, { texto: 'Leer', hacer: () => { location.href = `mensajes.html?con=${encodeURIComponent(listas[0].id)}`; } });
});

Object.assign(PAGINAS, {
  consorcio: paginaMiConsorcio,
  explorar: paginaExplorar,
  'consorcio-detalle': paginaConsorcioDetalle,
  solicitar: paginaSolicitar,
  solicitud: paginaSolicitud,
  'crear-consorcio': paginaCrear,
  formacion: paginaFormacion,
  invitaciones: paginaInvitaciones,
  contenedor: paginaContenedor,
  envios: paginaEnvios,
  mensajes: paginaMensajes
});
