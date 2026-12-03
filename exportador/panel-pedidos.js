// ------ panel del exportador, parte 2: pedidos, entregas, pagos y lo que ve el importador ------
// usa lo definido en datos-exportador.js y panel-exportador.js

// =================== PIEZAS COMPARTIDAS (también las usa panel-consorcio.js) ===================
function agregarNovedad(titulo, texto) {
  estado.novedades = [{ id: `nov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, titulo, texto }, ...(estado.novedades ?? [])].slice(0, 10);
}

// ventana genérica para ver un detalle
function abrirInfo(titulo, sub, html) {
  const dialogo = $('#dlg-info');
  $('#info-titulo', dialogo).textContent = titulo;
  $('.info-sub', dialogo).textContent = sub;
  $('.info-cuerpo', dialogo).innerHTML = html;
  dialogo.showModal();
}

// lista de filas [etiqueta, valor] para detalles y cálculos
const filasDatos = (filas, clase = 'resumen-lote') => `<dl class="${clase}">${filas.map(([e, v]) => `<div><dt>${e}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

function descargarCSV(nombre, filas) {
  const texto = filas.map((fila) => fila.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  descargarTexto(nombre, `﻿${texto}`);
}

const toneladas = (kg) => `${numero(kg / 1000, 2)} t`;
// "Mango Kent" -> "mango Kent" dentro de una frase
const enFrase = (texto) => String(texto).charAt(0).toLowerCase() + String(texto).slice(1);
const mesCorto = (iso) => capitalizar(nombreMes(iso));

// gráfico de columnas: una sola serie, la última puede ir punteada (pendiente)
function graficoColumnas({ valores, etiquetas, formato, nombre, clase = 'grafico-serie-a', pendiente = -1 }) {
  const tope = Math.max(...valores, 1) * 1.15;
  return `<div class="grafico ${clase}" role="img" aria-label="${esc(nombre)}: ${etiquetas.map((e, i) => `${e} ${formato(valores[i])}${i === pendiente ? ' (pendiente)' : ''}`).join(', ')}">
    <div class="grafico-columnas" style="--cols:${valores.length}">
      ${valores.map((v, i) => `<div class="grafico-columna ${i === pendiente ? 'is-pendiente' : ''}" title="${esc(etiquetas[i])}: ${esc(formato(v))}${i === pendiente ? ' · pendiente' : ''}">
        <span class="grafico-valor">${formato(v)}</span>
        <span class="grafico-barra" style="height:${(v / tope) * 100}%"></span>
      </div>`).join('')}
    </div>
    <div class="grafico-meses" style="--cols:${valores.length}" aria-hidden="true">${etiquetas.map((e) => `<span>${esc(e)}</span>`).join('')}</div>
  </div>`;
}

// botón "Ver como tabla" que alterna entre gráfico y tabla
function prepararAlternar(boton, grafico, tabla) {
  let verTabla = false;
  const pintar = () => {
    boton.setAttribute('aria-pressed', String(verTabla));
    boton.innerHTML = verTabla ? `${icono('grafico')} Ver gráfico` : `${icono('tabla')} Ver como tabla`;
    grafico.hidden = verTabla;
    tabla.hidden = !verTabla;
  };
  boton.addEventListener('click', () => { verTabla = !verTabla; pintar(); });
  pintar();
}

// estado visible de un pedido: [texto, tono]
function estadoPedido(p) {
  if (pedidoVencido(p)) return ['Venció sin respuesta', 'neutro'];
  if (p.estado === 'por-responder') return diasHasta(p.vence) <= 0 ? [`Responde hoy antes de las ${horaDe(p.vence)}`, 'error'] : [`Quedan ${diasHasta(p.vence)} días`, 'aviso'];
  if (p.estado === 'propuesta') return [`Propusiste ${toneladas(p.propuesta)}`, 'info'];
  if (p.estado === 'confirmado') return [diasHasta(p.entrega) >= 0 ? `Confirmado · entregas ${cuandoFalta(p.entrega)}` : 'Confirmado · en camino', 'ok'];
  if (p.estado === 'rechazado') return ['No participas', 'neutro'];
  return ['Terminado', 'neutro'];
}

// sin consorcio no llegan pedidos ni hay entregas
const vacioSinConsorcio = (titulo, texto) => `<div class="vacio vidrio vacio-ancho">
  ${icono('personas', 'vacio-icono')}
  <h3>${titulo}</h3>
  <p>${texto}</p>
  <div class="botones-fila">
    <a class="btn btn-exportador" href="explorar.html">Explorar consorcios ${icono('flecha')}</a>
    <a class="btn btn-blanco" href="crear-consorcio.html">Formar mi consorcio ${icono('mas')}</a>
  </div>
</div>`;


// =================== PEDIDOS ===================
const FILTROS_PEDIDOS = [
  ['responder', 'Por responder', (p) => ['por-responder', 'propuesta'].includes(p.estado) && !pedidoVencido(p)],
  ['confirmados', 'Confirmados', (p) => p.estado === 'confirmado'],
  ['terminados', 'Terminados', null],
  ['todos', 'Todos', () => true]
];

function tarjetaPedido(p) {
  const [texto, tono] = estadoPedido(p);
  const responder = p.estado === 'por-responder' && !pedidoVencido(p);
  return `<article class="pedido-tarjeta vidrio">
    <span class="avatar avatar-pedido" aria-hidden="true">${esc(iniciales(p.importador))}</span>
    <div class="pedido-texto">
      <h3><a href="pedido.html?id=${encodeURIComponent(p.id)}">${esc(p.importador)} pide ${toneladas(p.total)} de ${esc(enFrase(p.producto))}</a></h3>
      <p>Pedido ${esc(p.id)} · ${esc(p.pais)} · vía ${esc(estado.consorcio?.nombre ?? 'tu consorcio')}</p>
    </div>
    ${chipEstado(texto, tono, 'pastilla')}
    <dl class="pedido-cifras">
      <div><dt>${p.estado === 'confirmado' ? 'Tu parte' : 'Tu parte sugerida'}</dt><dd>${toneladas(p.estado === 'propuesta' ? p.propuesta : p.parte)}</dd></div>
      <div><dt>Entrega en acopio</dt><dd>${fechaCorta(p.entrega)}</dd></div>
    </dl>
    <a class="btn ${responder ? 'btn-exportador' : 'btn-blanco'}" href="pedido.html?id=${encodeURIComponent(p.id)}">${responder ? 'Ver y responder' : 'Ver pedido'} ${icono('flecha')}</a>
  </article>`;
}

function paginaPedidos() {
  let filtro = pedidosPorResponder().length ? 'responder' : 'todos';

  $('#filtros-pedidos').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filtro]');
    if (!chip) return;
    filtro = chip.dataset.filtro;
    refrescar();
  });

  function pintarTerminados() {
    const pagos = pagosHechos();
    $('#tabla-terminados').innerHTML = pagos.length ? `<table class="tabla-exp">
      <caption class="visualmente-oculto">Pedidos terminados</caption>
      <thead><tr><th scope="col">Pedido</th><th scope="col">Importador</th><th scope="col">Mes</th><th scope="col">Tu parte</th><th scope="col">Aceptada</th><th scope="col">Cobraste</th><th scope="col">Estado</th></tr></thead>
      <tbody>${[...pagos].reverse().map((h) => `<tr><th scope="row">${esc(h.id)}</th><td>${esc(h.importador)}</td><td>${capitalizar(nombreMes(h.mes, true))}</td><td>${toneladas(h.kg)}</td><td>${h.aceptada} %</td><td>${soles(h.neto)}</td><td>${chipEstado('Cobrado', 'ok')}</td></tr>`).join('')}</tbody>
    </table>` : '<p class="vacio-texto">Cuando termines tu primer pedido lo verás aquí con lo que cobraste.</p>';
  }

  refrescar = () => {
    if (!estado.consorcio) {
      $('#filtros-pedidos').hidden = true;
      $('#bloque-terminados').hidden = true;
      $('#pedidos').innerHTML = vacioSinConsorcio('Los pedidos llegan a través de tu consorcio',
        'Únete a un grupo o forma el tuyo. Cuando un importador pida, verás aquí tu parte sugerida y decidirás si participas.');
      return;
    }
    $('#filtros-pedidos').innerHTML = FILTROS_PEDIDOS.map(([id, nombre, cond]) => {
      const n = cond ? estado.pedidos.filter(cond).length : estado.historial.length;
      return `<button type="button" class="chip chip-chico" data-filtro="${id}" aria-pressed="${id === filtro}">${nombre}${id === 'todos' ? '' : ` · ${n}`}</button>`;
    }).join('');

    const [, , condicion] = FILTROS_PEDIDOS.find(([id]) => id === filtro);
    const soloTerminados = filtro === 'terminados';
    $('#bloque-terminados').hidden = !['terminados', 'todos'].includes(filtro);
    pintarTerminados();

    const orden = { 'por-responder': 0, propuesta: 1, confirmado: 2, rechazado: 3 };
    const lista = soloTerminados ? [] : estado.pedidos.filter(condicion).sort((a, b) => (orden[a.estado] - orden[b.estado]) || (fecha(a.entrega) - fecha(b.entrega)));
    $('#conteo-pedidos').textContent = soloTerminados ? `${estado.historial.length} pedidos terminados` : `${lista.length} ${lista.length === 1 ? 'pedido' : 'pedidos'}`;
    $('#pedidos').hidden = soloTerminados;
    $('#pedidos').innerHTML = lista.length ? lista.map(tarjetaPedido).join('')
      : `<p class="vacio-linea">${icono('check')} ${filtro === 'responder' ? 'Respondiste todos los pedidos. Te avisaremos cuando llegue otro.' : 'No hay pedidos con este filtro.'}</p>`;
  };
  refrescar();
}


// =================== DETALLE DEL PEDIDO ===================
const ETAPAS_PEDIDO = [
  ['Solicitud', (p) => `Pidió ${toneladas(p.total)} de ${p.producto}`, () => 'Te llega el aviso'],
  ['Reparto', (p) => `Ve que ${estado.consorcio?.nombre ?? 'el consorcio'} lo prepara`, (p) => `${estado.consorcio?.coordinadora ?? 'La coordinación'} propone tu parte: ${toneladas(p.parte)}`],
  ['Propuesta', () => 'Recibe la confirmación del grupo', () => 'Confirmas tu parte o propones otra'],
  ['Preparación', () => 'Ve el avance de documentos', () => 'Entregas en acopio con tu declaración'],
  ['Envío', (p) => `Sigue el contenedor hasta ${p.puerto}`, () => 'Ves el seguimiento en Envíos'],
  ['Cierre', () => 'Confirma la recepción', () => `Cobras ${REGLAS.pagoDias} días después`]
];

function etapaPedido(p) {
  if (p.estado === 'por-responder' || p.estado === 'propuesta') return 2;
  if (p.estado === 'rechazado') return -1;
  if (diasHasta(p.entrega) >= 0) return 3;
  return 4;
}

function paginaPedido() {
  const id = parametros.get('id') ?? pedidosPorResponder()[0]?.id ?? estado.pedidos[0]?.id;
  const dialogo = $('#dlg-volumen');
  const form = $('#form-volumen');

  function respuestaHTML(p) {
    const libres = kgLibres();
    const senasa = documento('senasa');
    const puede = p.parte <= libres && senasa && documentoVigente(senasa);
    const avisos = estado.documentos.filter((d) => d.estado !== 'pendiente' && d.hasta && fecha(d.hasta) < fecha(p.entrega) && diasHasta(d.hasta) >= 0 && !d.renovacion);
    const vigentes = estado.documentos.filter((d) => documentoVigente(d) && d.tipo !== 'otro' && d.tipo !== 'organico').map((d) => d.nombre.replace('Registro ', ''));
    const tope = Math.max(...p.reparto.map((r) => r.kg));
    const yo = nombreCorto(cuenta.empresa) || 'Tu empresa';

    let acciones = '';
    if (p.estado === 'por-responder' && !pedidoVencido(p)) {
      acciones = `<div class="respuesta-acciones">
        <button type="button" class="enlace" id="no-participar">No participar esta vez</button>
        <div class="botones">
          <button type="button" class="btn btn-blanco" id="proponer">Proponer otro volumen</button>
          <button type="button" class="btn btn-exportador" id="confirmar-parte"${puede ? '' : ' aria-disabled="true"'}>${icono('check')} Confirmar ${toneladas(p.parte)}</button>
        </div>
      </div>`;
    } else if (p.estado === 'propuesta') {
      acciones = `<p class="nota">${icono('reloj')}<span>Propusiste <strong>${toneladas(p.propuesta)}</strong>. ${esc(estado.consorcio?.coordinadora ?? 'La coordinación')} revisa el reparto y te avisa.</span></p>
        <div class="respuesta-acciones"><button type="button" class="enlace" id="retirar-propuesta">Retirar propuesta</button></div>`;
    } else if (p.estado === 'confirmado') {
      acciones = `<p class="nota nota-ok">${icono('check')}<span>Confirmaste <strong>${toneladas(p.parte)}</strong>. ${diasHasta(p.entrega) >= 0 ? `Entregas en acopio el ${diaSemana(p.entrega)}.` : 'Tu fruta ya va en camino.'}</span></p>
        <div class="respuesta-acciones"><a class="btn btn-exportador" href="entregas.html">Ver mi entrega ${icono('flecha')}</a></div>`;
    } else if (p.estado === 'rechazado') {
      acciones = `<p class="nota">${icono('alerta')}<span>Decidiste no participar. Tu parte se ofrece a otros socios.</span></p>
        ${pedidoVencido(p) ? '' : '<div class="respuesta-acciones"><button type="button" class="btn btn-blanco" id="reconsiderar">Volver a considerarlo</button></div>'}`;
    } else {
      acciones = `<p class="nota">${icono('reloj')}<span>El plazo para responder venció. Escríbele a tu coordinadora si aún quieres participar.</span></p>`;
    }

    return `<section class="respuesta vidrio" aria-labelledby="respuesta-titulo">
      <div><h2 class="bloque-titulo" id="respuesta-titulo">Tu respuesta</h2>
      <p class="bloque-texto">${esc(estado.consorcio?.coordinadora ?? 'La coordinación')} propone este reparto. Tú confirmas solo tu parte.</p></div>
      <ul class="reparto" aria-label="Reparto propuesto">${p.reparto.map((r) => `
        <li class="${r.yo ? 'is-yo' : ''}">
          <span class="reparto-nombre">${esc(r.yo ? `${yo} (tú)` : r.empresa)}</span>
          <span class="reparto-barra" aria-hidden="true"><span style="width:${(r.kg / tope) * 100}%"></span></span>
          <strong>${toneladas(r.yo && p.estado === 'propuesta' ? p.propuesta : r.kg)}</strong>
        </li>`).join('')}
      </ul>
      <ul class="revision-lista">
        <li class="${puede ? 'is-ok' : 'is-falta'}">${icono(puede ? 'check' : 'alerta')}<span><strong>${puede ? 'Puedes cumplirlo' : 'Revisa antes de confirmar'}</strong>
          <small>${p.parte <= libres ? `Tienes ${peso(libres)} libres` : `Solo tienes ${peso(libres)} libres: propón un volumen menor`}${senasa && documentoVigente(senasa) ? ` y ${vigentes.join(' y ')} vigente${vigentes.length > 1 ? 's' : ''}` : ' · falta tu registro SENASA vigente'}</small></span></li>
        ${avisos.map((d) => `<li class="is-aviso">${icono('alerta')}<span><strong>Antes de ${nombreMes(p.entrega, true)}: renueva tu ${esc(d.nombre.toLowerCase())}</strong><small>Vence el ${fechaMedia(d.hasta)}</small></span>
          <button type="button" class="btn btn-blanco btn-chico" data-subir="renovar" data-documento="${d.id}">Renovar</button></li>`).join('')}
      </ul>
      ${acciones}
    </section>`;
  }

  function pintar() {
    const p = pedido(id);
    const caja = $('#pedido-detalle');
    if (!p) {
      caja.innerHTML = `<div class="vacio vidrio vacio-ancho">${icono('cotizar', 'vacio-icono')}<h3>No encontramos este pedido</h3>
        <p>Puede que ya no esté disponible.</p><a class="btn btn-exportador" href="pedidos.html">Ver mis pedidos ${icono('flecha')}</a></div>`;
      return;
    }
    $('#ruta-actual').textContent = `Pedido ${p.id}`;
    document.title = `Pedido ${p.id} | Nexo Export`;
    const [texto, tono] = estadoPedido(p);
    const calculo = calculoPago(p.estado === 'propuesta' ? p.propuesta : p.parte);
    const etapa = etapaPedido(p);
    const chat = conversacion(p.id);

    caja.innerHTML = `
      <section class="pedido-hero vidrio-petroleo" aria-labelledby="pedido-titulo">
        <div class="hero-fila">
          <p class="hero-etiqueta">Pedido ${esc(p.id)} · enviado por ${esc(p.contacto)}, de ${esc(p.importador)} (importador verificado)</p>
          ${chipEstado(texto, tono, 'pastilla')}
        </div>
        <h1 class="hero-titulo" id="pedido-titulo">${toneladas(p.total)} de ${esc(enFrase(p.producto))} para ${nombreMes(p.entrega, true)}</h1>
        <dl class="hero-cifras">
          <div><dt>Precio por tonelada</dt><dd>${soles(REGLAS.precioTonelada)}</dd></div>
          <div><dt>Valor del pedido completo</dt><dd>${soles((p.total / 1000) * REGLAS.precioTonelada)}</dd></div>
          <div><dt>Entrega en acopio</dt><dd>${fechaCorta(p.entrega)}</dd></div>
          <div><dt>Puerto de destino</dt><dd>${esc(p.puerto)}</dd></div>
        </dl>
      </section>

      <div class="pedido-columnas">
        ${respuestaHTML(p)}
        <div class="pedido-lateral">
          <section class="recibirias vidrio-celeste" aria-labelledby="recibirias-titulo">
            <h2 id="recibirias-titulo"><span>Lo que recibirías</span><strong>${soles(calculo.neto)}</strong></h2>
            ${filasDatos([[`Venta de ${toneladas(p.estado === 'propuesta' ? p.propuesta : p.parte)}`, soles(calculo.venta)],
              [`Comisión del grupo (${Math.round(REGLAS.comision * 100)} %)`, `− ${soles(calculo.comision)}`], ['Tu parte del flete', `− ${soles(calculo.flete)}`]], 'resumen-lote calculo-filas')}
            <p class="tenue chico">Referencial. Cobras ${REGLAS.pagoDias} días después de que el importador confirme la recepción.</p>
          </section>
          <section class="mensaje-importador vidrio" aria-labelledby="mensaje-titulo">
            <h2 id="mensaje-titulo">Mensaje del importador</h2>
            <blockquote><p>“${esc(p.mensaje)}”</p><footer>${esc(p.contacto)} · ${esc(p.importador)}</footer></blockquote>
            <a class="btn btn-blanco" href="mensajes.html?con=${encodeURIComponent(p.id)}">${icono('chat')} ${chat ? 'Responder en el chat' : 'Escribir por el consorcio'}</a>
          </section>
        </div>
      </div>

      <section class="bloque-vidrio vidrio" aria-labelledby="ambos-titulo">
        <div><h2 class="bloque-titulo" id="ambos-titulo">El mismo pedido, visto por ambos lados</h2>
        <p class="bloque-texto">Lo que ve el importador en su panel y lo que haces tú en cada etapa</p></div>
        <div class="tabla-contenedor"><table class="tabla-exp">
          <caption class="visualmente-oculto">Etapas del pedido ${esc(p.id)}</caption>
          <thead><tr><th scope="col">Etapa</th><th scope="col">Lo que ve el importador</th><th scope="col">Lo que haces tú</th><th scope="col">Estado</th></tr></thead>
          <tbody>${ETAPAS_PEDIDO.map(([nombre, importador, tu], i) => {
            const [t, c] = etapa < 0 ? (i < 2 ? ['Hecho', 'ok'] : ['No participas', 'neutro']) : i < etapa ? ['Hecho', 'ok'] : i === etapa ? ['En curso', 'aviso'] : ['Pendiente', 'neutro'];
            return `<tr${i === etapa ? ' class="is-actual"' : ''}><th scope="row">${nombre}</th><td>${esc(importador(p))}</td><td>${esc(tu(p))}</td><td>${chipEstado(t, c)}</td></tr>`;
          }).join('')}</tbody>
        </table></div>
      </section>`;

    $('#confirmar-parte')?.addEventListener('click', () => confirmarParte(p));
    $('#proponer')?.addEventListener('click', () => abrirVolumen(p));
    $('#no-participar')?.addEventListener('click', () => noParticipar(p));
    $('#retirar-propuesta')?.addEventListener('click', () => conDeshacer('Retiraste tu propuesta.', () => {
      p.estado = 'por-responder';
      delete p.propuesta;
      delete p.propuestaEn;
    }));
    $('#reconsiderar')?.addEventListener('click', () => conDeshacer('Puedes responder de nuevo.', () => { p.estado = 'por-responder'; }));
  }

  function confirmarParte(p) {
    const senasa = documento('senasa');
    if (!senasa || !documentoVigente(senasa)) {
      avisar('Necesitas tu registro SENASA vigente para confirmar.', { texto: 'Subirlo', hacer: () => { location.href = 'documentos.html'; } });
      return;
    }
    if (p.parte > kgLibres()) {
      avisar(`Solo tienes ${peso(kgLibres())} libres. Propón un volumen menor.`, { texto: 'Proponer', hacer: () => abrirVolumen(p) });
      return;
    }
    conDeshacer(`Confirmaste ${toneladas(p.parte)} para el pedido ${p.id}.`, () => {
      p.estado = 'confirmado';
      p.confirmado = new Date().toISOString();
      if (!entregaDe(p.id)) {
        const acopio = estado.consorcio?.acopio ?? { lugar: 'Centro de acopio', direccion: 'Te avisaremos la dirección' };
        estado.entregas.push({ id: `ent-${p.id}`, pedido: p.id, fecha: p.entrega, lugar: acopio.lugar, direccion: acopio.direccion, recibe: estado.consorcio?.coordinadora ?? '', lotes: [], cita: false });
      }
    });
  }

  async function noParticipar(p) {
    if (!await confirmar({
      titulo: '¿No participar en este pedido?',
      texto: `Tu parte de ${toneladas(p.parte)} se ofrecerá a otros socios de ${estado.consorcio?.nombre ?? 'tu consorcio'}. Podrás deshacerlo justo después.`,
      si: 'Sí, no participo', no: 'Volver'
    })) return;
    conDeshacer('Le avisamos al consorcio que esta vez no participas.', () => { p.estado = 'rechazado'; });
  }

  function abrirVolumen(p) {
    const c = form.elements;
    $('.volumen-sub', dialogo).textContent = `Pedido ${p.id} · te sugieren ${toneladas(p.parte)} · tienes ${peso(kgLibres())} libres`;
    c.t.value = numero(Math.min(p.parte, kgLibres()) / 1000, 1);
    c.t.max = String(kgLibres() / 1000);
    c.motivo.value = '';
    marcar(c.t, '');
    ayudaCampo(c.t, `Máximo ${peso(kgLibres())}, lo que tienes libre.`);
    pintarCalculo();
    form.dataset.pedido = p.id;
    dialogo.showModal();
    c.t.focus();
  }

  function pintarCalculo() {
    const kg = Math.round(Number(form.elements.t.value.replace(',', '.')) * 1000);
    $('.volumen-calculo', form).textContent = kg > 0 ? `Recibirías unos ${soles(calculoPago(kg).neto)} por ${toneladas(kg)}.` : '';
  }

  form.elements.t.addEventListener('input', pintarCalculo);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = pedido(form.dataset.pedido);
    const c = form.elements;
    const kg = Math.round(Number(c.t.value.replace(',', '.')) * 1000);
    let error = '';
    if (!c.t.value.trim() || Number.isNaN(kg)) error = 'Escribe cuántas toneladas puedes aportar.';
    else if (kg < 100) error = 'El mínimo es 0,1 t.';
    else if (kg > kgLibres()) error = `Solo tienes ${peso(kgLibres())} libres.`;
    else if (kg === p.parte) error = 'Es la misma parte sugerida: mejor confírmala.';
    if (!revisar([[c.t, error]])) return;
    dialogo.close();
    conDeshacer(`Enviaste tu propuesta de ${toneladas(kg)}.`, () => {
      p.estado = 'propuesta';
      p.propuesta = kg;
      p.propuestaEn = Date.now();
      p.motivo = c.motivo.value.trim();
    });
  });

  refrescar = pintar;
  pintar();
}

// demostración: la coordinadora acepta la propuesta al rato
REVISIONES.push(() => {
  const listos = estado.pedidos.filter((p) => p.estado === 'propuesta' && p.propuestaEn && Date.now() - p.propuestaEn >= REGLAS.revisionSegundos * 1000);
  if (!listos.length) return;
  listos.forEach((p) => {
    const anterior = p.parte;
    p.parte = p.propuesta;
    const mio = p.reparto.find((r) => r.yo);
    if (mio) mio.kg = p.propuesta;
    const otro = p.reparto.find((r) => !r.yo);
    if (otro) otro.kg += anterior - p.propuesta;
    p.estado = 'confirmado';
    p.confirmado = new Date().toISOString();
    delete p.propuesta;
    delete p.propuestaEn;
    if (!entregaDe(p.id)) {
      const acopio = estado.consorcio?.acopio ?? { lugar: 'Centro de acopio', direccion: 'Te avisaremos la dirección' };
      estado.entregas.push({ id: `ent-${p.id}`, pedido: p.id, fecha: p.entrega, lugar: acopio.lugar, direccion: acopio.direccion, recibe: estado.consorcio?.coordinadora ?? '', lotes: [], cita: false });
    }
    agregarNovedad(`Aceptaron tu propuesta para ${p.id}`, `Tu parte queda en ${toneladas(p.parte)}.`);
  });
  cambio();
  avisar(`${estado.consorcio?.coordinadora ?? 'La coordinación'} aceptó tu propuesta para ${listos.map((p) => p.id).join(' y ')}.`);
});


// =================== ENTREGAS ===================
const KG_POR_JABA = 80;

function paginaEntregas() {
  const dialogo = $('#dlg-horario');
  const form = $('#form-horario');

  function pasosEntrega(e, checks) {
    const docsOk = checks.every((x) => x.ok);
    const actual = !e.lotes.length ? 0 : !docsOk ? 1 : 2;
    return [['Asignado', e.lotes.length ? `${e.lotes.length} ${e.lotes.length === 1 ? 'lote' : 'lotes'}` : 'Asigna tus lotes'],
      ['Documentos', docsOk ? 'Completos' : `Falta${checks.filter((x) => !x.ok).length > 1 ? 'n' : ''} ${checks.filter((x) => !x.ok).length}`],
      ['Recepción en acopio', `${capitalizar(cuandoFalta(e.fecha))}, ${horaDe(e.fecha)} h`],
      ['Pesaje y calidad', 'Al recibir'],
      ['Rumbo al puerto', estado.consorcio?.contenedor?.origen ?? 'Paita']]
      .map(([titulo, detalle], i) => ({ titulo, detalle, hecho: i < actual, actual: i === actual }));
  }

  function pintarHero(e) {
    const hero = $('#entrega-hero');
    if (!e) {
      hero.innerHTML = `<p class="hero-etiqueta">Tu próxima entrega</p>
        <h2 class="hero-titulo" id="entrega-titulo">No tienes entregas programadas</h2>
        <p class="hero-texto">Cuando confirmes tu parte en un pedido, aquí verás el día, el lugar, tu carga y lo que debes llevar.</p>
        <div class="hero-acciones"><a class="btn btn-celeste" href="${estado.consorcio ? 'pedidos.html' : 'explorar.html'}">${estado.consorcio ? 'Ver pedidos' : 'Explorar consorcios'} ${icono('flecha')}</a></div>`;
      return;
    }
    const p = pedido(e.pedido);
    const lotes = e.lotes.map(lote).filter(Boolean);
    const checks = revisarEntrega(e);
    const faltan = checks.filter((x) => !x.ok && !x.revision).length;
    const falta = checks.find((x) => !x.ok && x.lote && !x.revision);
    const kg = lotes.reduce((s, l) => s + l.kg, 0) || p?.parte || 0;
    hero.innerHTML = `
      <div class="hero-fila">
        <p class="hero-etiqueta">Orden ${esc(e.pedido)} · Consorcio ${esc(estado.consorcio?.nombre ?? '')}</p>
        ${chipEstado(faltan ? `Falta${faltan > 1 ? 'n' : ''} ${faltan} ${faltan > 1 ? 'cosas' : 'cosa'}` : checks.some((x) => x.revision) ? 'Documentos en revisión' : 'Todo listo', faltan ? 'aviso' : 'ok', 'pastilla')}
      </div>
      <h2 class="hero-titulo" id="entrega-titulo">${toneladas(kg)} de ${esc(enFrase(lotes[0]?.producto ?? p?.producto ?? 'fruta'))} · ${cuandoFalta(e.fecha)} ${horaDe(e.fecha)} h</h2>
      ${e.cambio ? `<p class="hero-texto">${icono('reloj')} Pediste cambiar al ${diaSemana(e.cambio.fecha)}, ${horaDe(e.cambio.fecha)} h. Esperando respuesta de ${esc(e.recibe || 'la coordinación')}.</p>` : ''}
      <ol class="pasos-entrega">${pasosEntrega(e, checks).map((s, i) => `
        <li class="${s.hecho ? 'is-hecho' : ''} ${s.actual ? 'is-actual' : ''}"${s.actual ? ' aria-current="step"' : ''}>
          <span class="paso-numero">${s.hecho ? icono('check') : i + 1}</span><strong>${s.titulo}</strong><small>${esc(s.detalle)}</small>
        </li>`).join('')}
      </ol>
      <div class="hero-acciones">
        ${falta ? `<button type="button" class="btn btn-celeste" data-subir="declaracion" data-lote="${esc(falta.lote)}">Adjuntar declaración ${icono('subir')}</button>` : ''}
        ${!lotes.length ? `<a class="btn btn-celeste" href="inventario.html">Asignar lotes ${icono('flecha')}</a>` : ''}
        ${e.cambio ? '<button type="button" class="btn btn-blanco" id="cancelar-cambio">Cancelar cambio de horario</button>'
          : `<button type="button" class="btn btn-blanco" id="otro-horario">${icono('calendario')} Pedir otro horario</button>`}
      </div>`;

    $('#otro-horario')?.addEventListener('click', () => abrirHorario(e));
    $('#cancelar-cambio')?.addEventListener('click', () => conDeshacer('Mantienes el horario original.', () => { delete e.cambio; }));
  }

  function pintarTarjetas(e) {
    const caja = $('#entrega-tarjetas');
    caja.hidden = !e;
    if (!e) return;
    const lotes = e.lotes.map(lote).filter(Boolean);
    let jaba = 1;
    const filas = lotes.map((l) => {
      const n = Math.ceil(l.kg / KG_POR_JABA);
      const desde = jaba;
      jaba += n;
      return `<li><span><strong>${esc(l.id)}</strong><small>Jabas ${desde} a ${desde + n - 1} · ${esc(l.parcela)}</small></span><b>${peso(l.kg)}</b></li>`;
    });
    const total = lotes.reduce((s, l) => s + l.kg, 0);
    const listos = e.listos ?? {};
    const checks = revisarEntrega(e);
    const guia = estado.envio?.pedido === e.pedido ? estado.envio.documentos.find((d) => d.id === 'guia') : null;

    caja.innerHTML = `
      <article class="acopio-tarjeta vidrio">
        <img src="../Imagenes/exportador/acopio.jpg" alt="Patio de carga del centro de acopio" width="400" height="180" loading="lazy">
        <div class="acopio-info">
          <h2>${esc(e.lugar)}</h2>
          <p>${icono('ubicacion')} ${esc(e.direccion)}</p>
          <p>${icono('calendario')} ${capitalizar(diaSemana(e.fecha))}, ${horaDe(e.fecha)} h</p>
          ${e.recibe ? `<p>${icono('usuario')} Recibe: ${esc(e.recibe)}</p>` : ''}
          <a class="btn btn-blanco btn-chico" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.lugar}, ${e.direccion}`)}" target="_blank" rel="noopener">${icono('mapa')} Cómo llegar</a>
        </div>
      </article>
      <article class="carga-tarjeta vidrio">
        <h2>Tu carga</h2>
        ${lotes.length ? `<ul class="aporte-lista carga-lista">${filas.join('')}</ul>
          <p class="carga-total"><span>Total · ${jaba - 1} jabas</span><strong>${peso(total)}</strong></p>`
          : `<p class="tenue chico">Aún no asignas lotes a esta entrega.</p><a class="btn btn-exportador btn-chico" href="inventario.html">Ir a mi inventario ${icono('flecha')}</a>`}
      </article>
      <article class="salir-tarjeta vidrio-celeste">
        <h2>Antes de salir</h2>
        <ul class="salir-lista">
          ${checks.map((x) => `<li class="${x.ok ? 'is-ok' : x.revision ? 'is-revision' : 'is-falta'}">${icono(x.ok ? 'check' : x.revision ? 'reloj' : 'alerta')}<span>${esc(x.texto)}${x.revision ? ' · en revisión' : ''}</span></li>`).join('')}
          ${guia ? `<li class="${guia.estado === 'listo' ? 'is-ok' : guia.estado === 'revision' ? 'is-revision' : 'is-falta'}">${icono(guia.estado === 'listo' ? 'check' : guia.estado === 'revision' ? 'reloj' : 'alerta')}<span>Guía de remisión${guia.estado === 'adjuntar' ? ' · <button type="button" class="enlace" data-subir="envio" data-documento="guia">adjuntar</button>' : ''}</span></li>` : ''}
          <li><label class="casilla-salir"><input type="checkbox" data-listo="jabas"${listos.jabas ? ' checked' : ''}> Jabas etiquetadas con el código del lote</label></li>
          <li><label class="casilla-salir"><input type="checkbox" data-listo="pesado"${listos.pesado ? ' checked' : ''}> Fruta pesada sin las jabas</label></li>
        </ul>
      </article>`;

    $$('[data-listo]', caja).forEach((casilla) => casilla.addEventListener('change', () => {
      e.listos = { ...(e.listos ?? {}), [casilla.dataset.listo]: casilla.checked };
      guardarEstado();
      pintarEstadoDatos();
    }));
  }

  function pintarProgramadas(actual) {
    const otras = estado.entregas.filter((e) => e !== actual && fecha(e.fecha) > Date.now()).sort((a, b) => fecha(a.fecha) - fecha(b.fecha));
    $('#bloque-programadas').hidden = !otras.length;
    $('#programadas').innerHTML = otras.map((e) => {
      const p = pedido(e.pedido);
      return `<li class="pendiente-item">
        <span class="pendiente-icono">${icono('camion')}</span>
        <span class="pendiente-texto"><strong>Pedido ${esc(e.pedido)} · ${toneladas(p?.parte ?? 0)}</strong><small>${capitalizar(diaSemana(e.fecha))} · ${esc(e.lugar)}</small></span>
        ${chipEstado(e.lotes.length ? 'Lotes asignados' : 'Asigna tus lotes', e.lotes.length ? 'ok' : 'aviso')}
        <a class="btn btn-blanco btn-chico" href="pedido.html?id=${encodeURIComponent(e.pedido)}">Ver pedido</a>
      </li>`;
    }).join('');
  }

  function pintarAnteriores() {
    const pagos = pagosHechos();
    $('#descargar-historial').hidden = !pagos.length;
    $('#tabla-anteriores').innerHTML = pagos.length ? `<table class="tabla-exp">
      <caption class="visualmente-oculto">Entregas anteriores</caption>
      <thead><tr><th scope="col">Fecha</th><th scope="col">Pedido</th><th scope="col">Volumen</th><th scope="col">Calidad</th><th scope="col">Pago</th><th scope="col"><span class="visualmente-oculto">Acciones</span></th></tr></thead>
      <tbody>${[...pagos].reverse().map((h) => `<tr><th scope="row">${fechaCorta(h.mes)}</th><td>${esc(h.id)} · ${esc(h.destino)}</td><td>${toneladas(h.kg)}</td>
        <td>${h.aceptada} % aceptada</td><td>${chipEstado('Pagado', 'ok')}</td>
        <td><button type="button" class="btn btn-blanco btn-chico" data-detalle="${esc(h.id)}">Ver detalle</button></td></tr>`).join('')}</tbody>
    </table>` : '<p class="vacio-texto">Aquí verás tus entregas pasadas y cómo salió el control de calidad.</p>';
  }

  $('#tabla-anteriores').addEventListener('click', (ev) => {
    const boton = ev.target.closest('[data-detalle]');
    if (!boton) return;
    const h = pagosHechos().find((x) => x.id === boton.dataset.detalle);
    abrirInfo(`Entrega del pedido ${h.id}`, `${capitalizar(diaSemana(h.mes))} · ${h.importador}, ${h.destino}`, filasDatos([
      ['Volumen entregado', toneladas(h.kg)], ['Aceptado en calidad', `${h.aceptada} %`], ['Promedio del consorcio', `${h.grupoAceptada} %`],
      ['Pagado', soles(h.neto)], ['Fecha de pago', fechaMedia(h.pagado)]
    ]));
  });

  $('#descargar-historial').addEventListener('click', () => {
    descargarCSV('historial-entregas.csv', [['Fecha', 'Pedido', 'Destino', 'Importador', 'Toneladas', 'Aceptada (%)', 'Pagado (S/)'],
      ...pagosHechos().map((h) => [aInput(h.mes), h.id, h.destino, h.importador, numero(h.kg / 1000), h.aceptada, h.neto])]);
    avisar('Descargamos tu historial de entregas.');
  });

  // ---- pedir otro horario ----
  function abrirHorario(e) {
    const base = fecha(e.fecha);
    const opciones = [];
    for (let d = 0; d <= 2; d += 1) {
      [8, 10, 14].forEach((h) => {
        const f = new Date(base);
        f.setDate(base.getDate() + d);
        f.setHours(h, 0, 0, 0);
        if (f.getTime() !== base.getTime() && f > Date.now()) opciones.push(f.toISOString());
      });
    }
    $('.horario-sub', dialogo).textContent = `Hoy está para el ${diaSemana(e.fecha)}, ${horaDe(e.fecha)} h. ${e.recibe || 'La coordinación'} confirmará el cambio.`;
    $('#horarios').innerHTML = opciones.slice(0, 6).map((f, i) => `<label class="chip chip-radio horario">
      <input type="radio" name="horario" value="${f}"${i === 0 ? '' : ''}> ${capitalizar(fecha(f).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric' }).replace('.', ''))} · ${horaDe(f)} h
    </label>`).join('');
    $('#horario-error').textContent = '';
    form.elements.motivo.value = '';
    form.dataset.entrega = e.id;
    dialogo.showModal();
    $('input', $('#horarios'))?.focus();
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const elegido = $('input[name="horario"]:checked', form);
    if (!elegido) {
      $('#horario-error').textContent = 'Elige uno de los horarios disponibles.';
      $('input', $('#horarios'))?.focus();
      return;
    }
    const e = estado.entregas.find((x) => x.id === form.dataset.entrega);
    dialogo.close();
    conDeshacer('Enviamos tu pedido de cambio de horario.', () => {
      e.cambio = { fecha: elegido.value, motivo: form.elements.motivo.value.trim(), pedido: Date.now() };
    });
  });

  refrescar = () => {
    const e = proximaEntrega();
    pintarHero(e);
    pintarTarjetas(e);
    pintarProgramadas(e);
    pintarAnteriores();
  };
  refrescar();
}

// demostración: la coordinadora acepta el cambio de horario al rato
REVISIONES.push(() => {
  const listos = estado.entregas.filter((e) => e.cambio && Date.now() - e.cambio.pedido >= REGLAS.revisionSegundos * 1000);
  if (!listos.length) return;
  listos.forEach((e) => {
    e.fecha = e.cambio.fecha;
    delete e.cambio;
    e.lotes.map(lote).filter(Boolean).forEach((l) => l.historial.unshift({ fecha: new Date().toISOString(), texto: 'Cambio de horario confirmado', detalle: `${e.lugar}, ${diaSemana(e.fecha)} ${horaDe(e.fecha)} h` }));
    agregarNovedad('Cambio de horario confirmado', `Entregas el ${diaSemana(e.fecha)}, ${horaDe(e.fecha)} h.`);
  });
  cambio();
  avisar(`${listos[0].recibe || 'La coordinación'} aceptó el cambio de horario.`);
});


// =================== PAGOS ===================
function paginaPagos() {
  function pintarHero() {
    const hero = $('#cobro-hero');
    const p = porCobrar().sort((a, b) => fecha(a.entrega) - fecha(b.entrega))[0];
    if (!p) {
      hero.innerHTML = `<p class="hero-etiqueta">Próximo cobro</p><h2 class="hero-titulo">No tienes cobros pendientes</h2>
        <p class="hero-texto">Cuando confirmes tu parte en un pedido verás aquí cuánto recibirás y cuándo.</p>
        <div class="hero-acciones"><a class="btn btn-celeste" href="pedidos.html">Ver pedidos ${icono('flecha')}</a></div>`;
      return;
    }
    hero.innerHTML = `
      <p class="hero-etiqueta">Próximo cobro · Pedido ${esc(p.id)}</p>
      <p class="cobro-monto">${soles(calculoPago(p.parte).neto)}</p>
      <p class="hero-texto"><strong>Estimado ${fechaMedia(fechaCobro(p))}</strong></p>
      <p class="hero-texto">Se paga ${REGLAS.pagoDias} días después de que ${esc(p.importador)} confirme la recepción.</p>
      <div class="hero-acciones"><a class="btn btn-celeste" href="envios.html#seguimiento">Ver seguimiento del envío ${icono('flecha')}</a></div>`;
  }

  function pintarCalculo() {
    const p = porCobrar()[0];
    const kg = p?.parte ?? 1000;
    const c = calculoPago(kg);
    const cuentaTxt = estado.cuentaBanco ? `en tu cuenta ${esc(estado.cuentaBanco.banco)} terminada en ${esc(estado.cuentaBanco.termina)}` : 'en la cuenta que registres antes de tu primer pago';
    $('#calculo').innerHTML = `
      <h2 id="calculo-titulo">Cómo se calcula</h2>
      <p class="tenue chico">${p ? `Tu parte del pedido ${esc(p.id)}` : 'Ejemplo con 1 t de mango Kent'}</p>
      ${filasDatos([[`Venta: ${toneladas(kg)} × ${soles(REGLAS.precioTonelada)}`, soles(c.venta)],
        [`Comisión del consorcio (${Math.round(REGLAS.comision * 100)} %)`, `− ${soles(c.comision)}`],
        [`Flete: ${numero((kg / REGLAS.contenedorKg) * 100, 1)} % del contenedor`, `− ${soles(c.flete)}`]], 'resumen-lote calculo-filas')}
      <p class="calculo-total"><span>Recibes ${cuentaTxt}</span><strong>${soles(c.neto)}</strong></p>`;
  }

  function pintarKpis() {
    const pagos = pagosHechos();
    const total = pagos.reduce((s, h) => s + h.neto, 0);
    const pendiente = porCobrar().reduce((s, p) => s + calculoPago(p.parte).neto, 0);
    const rango = pagos.length ? `de ${nombreMes(pagos[0].mes, true)} a ${nombreMes(pagos.at(-1).mes, true)}` : 'aún sin pagos';
    $('#kpis-pagos').innerHTML = [
      ['monedas', soles(total), `Cobrado ${rango}`, `${pagos.length} ${pagos.length === 1 ? 'pago' : 'pagos'}`],
      ['reloj', soles(pendiente), 'Por cobrar', porCobrar().map((p) => p.id).join(', ') || 'Nada pendiente'],
      ['grafico', pagos.length ? soles(total / pagos.length) : '—', 'Promedio por envío', pagos.length ? `${toneladas(pagos.reduce((s, h) => s + h.kg, 0) / pagos.length)} en promedio` : 'Con tu primer pago']
    ].map(([ic, valor, titulo, detalle]) => `<div class="indicador vidrio">${icono(ic)}<div><strong>${valor}</strong><span>${titulo}</span><small>${esc(detalle)}</small></div></div>`).join('');
  }

  function pintarGrafico() {
    const pagos = pagosHechos();
    const pendientes = porCobrar();
    const bloque = $('#bloque-grafico-pagos');
    bloque.hidden = !pagos.length && !pendientes.length;
    if (bloque.hidden) return;
    const valores = [...pagos.map((h) => h.neto), ...(pendientes.length ? [pendientes.reduce((s, p) => s + calculoPago(p.parte).neto, 0)] : [])];
    const etiquetas = [...pagos.map((h) => mesCorto(h.mes)), ...(pendientes.length ? [mesCorto(pendientes[0].entrega)] : [])];
    $('#grafico-pagos').innerHTML = graficoColumnas({
      valores, etiquetas, formato: (v) => soles(v), nombre: 'Lo que cobraste por mes', pendiente: pendientes.length ? valores.length - 1 : -1
    }) + `<p class="grafico-leyenda" aria-hidden="true"><span><i class="ley-serie-a"></i>Cobrado</span>${pendientes.length ? '<span><i class="ley-pendiente"></i>Por cobrar</span>' : ''}</p>`;
    $('#tabla-pagos-mes').innerHTML = `<table class="tabla-exp">
      <caption class="visualmente-oculto">Lo que cobraste por mes</caption>
      <thead><tr><th scope="col">Mes</th><th scope="col">Pedido</th><th scope="col">Monto</th><th scope="col">Estado</th></tr></thead>
      <tbody>${pagos.map((h) => `<tr><th scope="row">${capitalizar(nombreMes(h.mes, true))}</th><td>${esc(h.id)}</td><td>${soles(h.neto)}</td><td>Cobrado</td></tr>`).join('')}
      ${pendientes.map((p) => `<tr><th scope="row">${capitalizar(nombreMes(p.entrega, true))}</th><td>${esc(p.id)}</td><td>${soles(calculoPago(p.parte).neto)}</td><td>Por cobrar</td></tr>`).join('')}</tbody>
    </table>`;
  }

  function pintarHistorial() {
    const pagos = pagosHechos();
    $('#tabla-historial-pagos').innerHTML = pagos.length || porCobrar().length ? `<table class="tabla-exp">
      <caption class="visualmente-oculto">Historial de pagos</caption>
      <thead><tr><th scope="col">Pedido</th><th scope="col">Importador</th><th scope="col">Volumen</th><th scope="col">Monto</th><th scope="col">Estado</th><th scope="col"><span class="visualmente-oculto">Acciones</span></th></tr></thead>
      <tbody>
        ${porCobrar().map((p) => `<tr><th scope="row">${esc(p.id)}</th><td>${esc(p.importador)}</td><td>${toneladas(p.parte)}</td><td>${soles(calculoPago(p.parte).neto)}</td>
          <td>${chipEstado(`Estimado ${fechaCorta(fechaCobro(p))}`, 'aviso')}</td><td><button type="button" class="btn btn-blanco btn-chico" data-ver="${esc(p.id)}">Ver detalle</button></td></tr>`).join('')}
        ${[...pagos].reverse().map((h) => `<tr><th scope="row">${esc(h.id)}</th><td>${esc(h.importador)}</td><td>${toneladas(h.kg)}</td><td>${soles(h.neto)}</td>
          <td>${chipEstado(`Pagado ${fechaCorta(h.pagado)}`, 'ok')}</td>
          <td><div class="botones-tabla"><button type="button" class="btn btn-blanco btn-chico" data-constancia="${esc(h.id)}">${icono('descargar')} Descargar</button>
          <button type="button" class="btn btn-blanco btn-chico" data-ver="${esc(h.id)}">Ver detalle</button></div></td></tr>`).join('')}
      </tbody>
    </table>` : '<p class="vacio-texto">Tus pagos aparecerán aquí con su detalle y constancia.</p>';
  }

  $('#tabla-historial-pagos').addEventListener('click', (ev) => {
    const ver = ev.target.closest('[data-ver]');
    const constancia = ev.target.closest('[data-constancia]');
    if (ver) {
      const h = pagosHechos().find((x) => x.id === ver.dataset.ver);
      const p = pedido(ver.dataset.ver);
      const kg = h?.kg ?? p.parte;
      const c = calculoPago(kg);
      abrirInfo(`Pago del pedido ${ver.dataset.ver}`, h ? `Pagado el ${fechaMedia(h.pagado)}` : `Estimado ${fechaMedia(fechaCobro(p))}`, filasDatos([
        [`Venta: ${toneladas(kg)} × ${soles(REGLAS.precioTonelada)}`, soles(c.venta)], [`Comisión (${Math.round(REGLAS.comision * 100)} %)`, `− ${soles(c.comision)}`],
        ['Tu parte del flete', `− ${soles(c.flete)}`], ['Recibes', `<strong>${soles(c.neto)}</strong>`]
      ]));
    }
    if (constancia) {
      const h = pagosHechos().find((x) => x.id === constancia.dataset.constancia);
      descargarTexto(`constancia-${h.id}.txt`, `NEXO EXPORT · Constancia de pago (ejemplo)\n\nPedido: ${h.id}\nImportador: ${h.importador} (${h.destino})\nVolumen: ${toneladas(h.kg)}\nVenta: ${soles(h.venta)}\nComisión: -${soles(h.comision)}\nFlete: -${soles(h.flete)}\nPagado: ${soles(h.neto)} el ${fechaMedia(h.pagado)}\n`);
      avisar(`Descargamos la constancia del pedido ${h.id}.`);
    }
  });

  $('#descargar-resumen').addEventListener('click', () => {
    descargarCSV('resumen-pagos.csv', [['Pedido', 'Importador', 'Toneladas', 'Venta (S/)', 'Comisión (S/)', 'Flete (S/)', 'Recibes (S/)', 'Estado', 'Fecha'],
      ...pagosHechos().map((h) => [h.id, h.importador, numero(h.kg / 1000), h.venta, h.comision, h.flete, h.neto, 'Pagado', aInput(h.pagado)]),
      ...porCobrar().map((p) => { const c = calculoPago(p.parte); return [p.id, p.importador, numero(p.parte / 1000), c.venta, c.comision, c.flete, c.neto, 'Por cobrar', aInput(fechaCobro(p))]; })]);
    avisar('Descargamos el resumen de tus pagos.');
  });

  prepararAlternar($('#ver-tabla-pagos'), $('#grafico-pagos'), $('#tabla-pagos-mes'));

  refrescar = () => {
    pintarHero();
    pintarCalculo();
    pintarKpis();
    pintarGrafico();
    pintarHistorial();
  };
  refrescar();
}


// =================== LO QUE VE EL IMPORTADOR ===================
function paginaVista() {
  // borrador: qué lotes quedarían visibles al guardar
  let visibles = new Set(estado.lotes.filter((l) => l.publicado && !l.pedido).map((l) => l.id));
  const guardados = () => new Set(estado.lotes.filter((l) => l.publicado && !l.pedido).map((l) => l.id));
  const hayCambios = () => {
    const g = guardados();
    return g.size !== visibles.size || [...visibles].some((id) => !g.has(id));
  };

  function pintarLotes() {
    $('#publicar-lotes').innerHTML = estado.lotes.length ? estado.lotes.map((l) => {
      const reservado = Boolean(l.pedido);
      const activo = visibles.has(l.id);
      const foto = l.fotos[0] ? `<img src="${fotoLote(l.fotos[0])}" alt="" width="56" height="56">` : `<span class="publicar-sin-foto">${icono('imagen')}</span>`;
      return `<li class="publicar-item">
        ${foto}
        <span class="publicar-texto"><strong>${esc(l.id)} · ${peso(l.kg)}${l.estimado ? ' est.' : ''}</strong>
        <small>${reservado ? `Reservado para ${esc(l.pedido)}` : `${l.estimado ? 'Cosecha' : 'Cosechado'} ${fechaCorta(l.cosecha)} · libre`}</small></span>
        <label class="interruptor interruptor-publicar"><span>${reservado ? 'No se ofrece' : activo ? 'Visible' : 'No se ofrece'}</span>
          <input type="checkbox" data-publicar="${esc(l.id)}"${activo ? ' checked' : ''}${reservado ? ' disabled' : ''} aria-label="Mostrar ${esc(l.id)} a importadores"></label>
      </li>`;
    }).join('') : `<li class="vacio-linea">Aún no tienes lotes. <a class="enlace" href="registrar-lote.html">Registra uno</a> para poder ofrecerlo.</li>`;
  }

  function pintarFicha() {
    const prod = estado.produccion;
    const senasa = documento('senasa');
    const lotesVisibles = estado.lotes.filter((l) => visibles.has(l.id));
    const fotosOk = lotesVisibles.length > 0 && lotesVisibles.every((l) => l.fotos.length >= 2);
    const items = [
      [Boolean(prod.producto && prod.capacidad && prod.parcelas.length), 'Parcelas, variedad y capacidad', 'Complétalos en tu perfil', 'perfil.html#produccion'],
      [Boolean(senasa && documentoVigente(senasa)), 'Certificados vigentes', 'Sube tu registro SENASA', 'documentos.html'],
      [fotosOk, lotesVisibles.length ? 'Fotos de tus lotes' : 'Al menos un lote visible', lotesVisibles.length ? 'Las fichas con 2 o más fotos reciben más consultas' : 'Activa un lote para aparecer en las búsquedas', lotesVisibles.length ? `lote.html?id=${encodeURIComponent(lotesVisibles.find((l) => l.fotos.length < 2)?.id ?? '')}` : '']
    ];
    $('#ficha-checks').innerHTML = items.map(([ok, titulo, ayuda, enlace]) => `<li class="${ok ? 'is-ok' : 'is-aviso'}">${icono(ok ? 'check' : 'alerta')}
      <span><strong>${titulo}</strong>${ok ? '' : `<small>${ayuda}</small>`}</span>${!ok && enlace ? `<a class="enlace" href="${enlace}">Completar</a>` : ''}</li>`).join('');
  }

  function pintarPrevia() {
    const lotesVisibles = estado.lotes.filter((l) => visibles.has(l.id));
    const senasa = documento('senasa');
    const certs = estado.documentos.filter((d) => documentoVigente(d) && ['senasa', 'globalgap'].includes(d.tipo)).map((d) => d.nombre.replace('Registro ', ''));
    const caja = $('#tarjeta-previa');
    if (!lotesVisibles.length) {
      caja.innerHTML = `<div class="previa-vacia">${icono('ojo', 'vacio-icono')}<strong>No apareces en las búsquedas</strong><p>Activa al menos un lote libre para que los importadores te encuentren.</p></div>`;
      return;
    }
    const foto = lotesVisibles.find((l) => l.fotos.length)?.fotos ?? [];
    const desde = lotesVisibles.map((l) => l.cosecha).sort((a, b) => fecha(a) - fecha(b))[0];
    caja.innerHTML = `<article class="previa-tarjeta">
      ${foto.length ? `<img src="${fotoLote(foto.includes('lote-productor') ? 'lote-productor' : foto[0])}" alt="" width="420" height="170">` : ''}
      <h3>${esc(nombreCorto(cuenta.empresa) || 'Tu empresa')}</h3>
      <p class="tenue chico">${esc(estado.produccion.distrito || 'Perú')}${estado.consorcio ? ` · Socio de ${esc(estado.consorcio.nombre)}` : ''}</p>
      ${senasa && documentoVigente(senasa) ? `<p class="estado estado-ok">${esc(certs.join(' y '))} ${certs.length > 1 ? 'vigentes' : 'vigente'}</p>` : '<p class="estado estado-aviso">Certificados por confirmar</p>'}
      <dl class="previa-datos">
        <div><dt>${icono('hoja')} Producto</dt><dd>${esc(lotesVisibles[0].producto)}</dd></div>
        <div><dt>${icono('caja')} Disponible</dt><dd>${peso(lotesVisibles.reduce((s, l) => s + l.kg, 0))}</dd></div>
        <div><dt>${icono('calendario')} Desde</dt><dd>${fechaCorta(desde)}</dd></div>
      </dl>
      <button type="button" class="btn btn-exportador btn-completo" data-aviso="Es una vista previa: así verá el botón el importador.">Pedir cotización al consorcio ${icono('flecha')}</button>
    </article>`;
  }

  function pintarAviso() {
    const cambios = hayCambios();
    $('#sin-guardar').hidden = !cambios;
    $('#guardar-publicacion').classList.toggle('is-pendiente', cambios);
  }

  $('#publicar-lotes').addEventListener('change', (e) => {
    const casilla = e.target.closest('[data-publicar]');
    if (!casilla) return;
    if (casilla.checked) visibles.add(casilla.dataset.publicar);
    else visibles.delete(casilla.dataset.publicar);
    pintarLotes();
    pintarFicha();
    pintarPrevia();
    pintarAviso();
    $(`[data-publicar="${CSS.escape(casilla.dataset.publicar)}"]`)?.focus();
  });

  $('#guardar-publicacion').addEventListener('click', () => {
    if (!hayCambios()) {
      avisar('Tu publicación ya está al día.');
      return;
    }
    const n = visibles.size;
    conDeshacer(n ? `Publicamos ${n} ${n === 1 ? 'lote' : 'lotes'} para los importadores.` : 'Ya no ofreces lotes a los importadores.', () => {
      estado.lotes.forEach((l) => { if (!l.pedido) l.publicado = visibles.has(l.id); });
    }, () => { visibles = guardados(); refrescar(); });
  });

  window.addEventListener('beforeunload', (e) => {
    if (hayCambios()) e.preventDefault();
  });

  refrescar = () => {
    pintarLotes();
    pintarFicha();
    pintarPrevia();
    pintarAviso();
  };
  refrescar();
}

Object.assign(PAGINAS, {
  pedidos: paginaPedidos,
  pedido: paginaPedido,
  entregas: paginaEntregas,
  pagos: paginaPagos,
  'vista-importador': paginaVista
});
