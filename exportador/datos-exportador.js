// ------ datos del exportador ------
// Todo es de ejemplo mientras no exista un servidor. Lo que el usuario cambia
// (lotes, documentos, avisos...) se guarda por cuenta en localStorage.

// reglas de ejemplo: cuando el equipo las confirme, solo se cambian aquí
const REGLAS = {
  precioTonelada: 1800,     // soles por tonelada de mango Kent (referencial)
  comision: 0.04,           // lo que cobra el consorcio por coordinar
  fleteContenedor: 2200,    // soles por contenedor, se reparte según toneladas
  contenedorKg: 20000,      // un contenedor lleva 20 t
  confirmarHoras: 48,       // aviso antes del cierre para confirmar el aporte
  pagoDias: 15,             // días después de la entrega para cobrar
  avisoVencimiento: 30,     // días antes de que venza un certificado
  maxFotos: 5,
  revisionSegundos: 12      // demostración: lo que tarda en aprobarse un documento
};

const DIA = 24 * 60 * 60 * 1000;

const TIPOS_DOCUMENTO = {
  senasa: { nombre: 'Registro SENASA', detalle: 'Lugar de producción', obligatorio: true, icono: 'escudo', entidad: 'SENASA' },
  globalgap: { nombre: 'GlobalGAP', detalle: 'Buenas prácticas agrícolas', obligatorio: false, icono: 'escudo', entidad: 'Control Union Perú' },
  organico: { nombre: 'Certificado orgánico', detalle: 'Producción orgánica', obligatorio: false, icono: 'hoja', entidad: 'Control Union Perú' },
  otro: { nombre: 'Otro certificado', detalle: 'Documento adicional', obligatorio: false, icono: 'documento', entidad: '' }
};

// lo que suele pedir cada destino (referencial, falta validarlo con el equipo)
const DESTINOS = [
  { nombre: 'Unión Europea', piden: ['senasa', 'globalgap'] },
  { nombre: 'Estados Unidos', piden: ['senasa'] },
  { nombre: 'Mercados orgánicos', piden: ['senasa', 'organico'] }
];

const CALIDADES = ['Primera selección', 'Segunda selección', 'Industrial'];
const PRODUCTOS_EXPORTADOR = ['Mango Kent', 'Mango Edward', 'Palta Hass', 'Uva Red Globe', 'Arándano', 'Cacao', 'Café', 'Otro'];

// ------ fechas: se guardan como texto ISO ------
const desdeHoy = (dias, hora = 9) => {
  const f = new Date(Date.now() + dias * DIA);
  f.setHours(hora, 0, 0, 0);
  return f.toISOString();
};

const fecha = (iso) => new Date(iso);
const diasHasta = (iso) => Math.ceil((fecha(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DIA);
const fechaCorta = (iso) => fecha(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace(/[.-]/g, ' ').replace(/s+/g, ' ').trim();
const fechaMedia = (iso) => fecha(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
const diaSemana = (iso) => fecha(iso).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
const horaDe = (iso) => fecha(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
const aInput = (iso) => (iso ? new Date(fecha(iso).getTime() - fecha(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 10) : '');
const deInput = (valor) => (valor ? new Date(`${valor}T09:00:00`).toISOString() : '');

function cuandoFalta(iso) {
  const d = diasHasta(iso);
  if (d === 0) return 'hoy';
  if (d === 1) return 'mañana';
  if (d === -1) return 'ayer';
  return d > 0 ? `en ${d} días` : `hace ${-d} días`;
}

// ------ formatos peruanos ------
const soles = (n) => `S/ ${Math.round(Number(n)).toLocaleString('es-PE')}`;
// coma decimal como en los diseños: 1,48 t
const numero = (n, decimales = 2) => Number(n).toLocaleString('es', { maximumFractionDigits: decimales });
const peso = (kg) => (Math.abs(kg) < 1000 ? `${numero(kg, 0)} kg` : `${numero(kg / 1000)} t`);
const porcentaje = (parte, total) => (total ? Math.round((parte / total) * 100) : 0);

function horaActual() {
  return new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// evita meter HTML del usuario en la página
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// "Frutos del Sur S.A.C." -> "FDS": prefijo de los códigos de lote
function prefijoLotes(empresa) {
  const palabras = String(empresa || 'Lote').replace(/\b(s\.?a\.?c?\.?|e\.?i\.?r\.?l\.?|s\.?r\.?l\.?)\b/gi, '').trim().split(/\s+/);
  const letras = palabras.length > 1 ? palabras.slice(0, 3).map((p) => p[0]) : [...palabras[0].slice(0, 3)];
  return letras.join('').normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase();
}

// ------ estado guardado por cuenta ------
let estado = null;
let claveEstado = '';

function estadoVacio() {
  return {
    version: 1,
    ejemplo: false,
    actualizado: Date.now(),
    leidas: [],
    avisos: { entregas: true, vencimientos: true, pedidos: true, consorcios: false, resumen: false },
    produccion: { producto: '', capacidad: 0, parcelas: [], temporada: '', distrito: '' },
    lotes: [],
    documentos: ['senasa', 'globalgap'].map((tipo) => ({
      id: tipo, tipo, nombre: TIPOS_DOCUMENTO[tipo].nombre, detalle: TIPOS_DOCUMENTO[tipo].detalle,
      estado: 'pendiente', entidad: '', desde: '', hasta: '', archivo: null, historial: []
    })),
    entregas: [],
    pedidos: [],
    consorcio: null,
    envio: null,
    prevision: [],
    borradorLote: null,
    novedades: [],
    siguienteLote: 1
  };
}

// el ejemplo cuenta la misma historia que se diseñó en figma
function estadoEjemplo(cuenta) {
  const p = prefijoLotes(cuenta.empresa);
  const manana = desdeHoy(1, 8);
  const historialDoc = (texto, dias) => ({ fecha: desdeHoy(dias), texto });
  return {
    ...estadoVacio(),
    ejemplo: true,
    produccion: {
      producto: 'Mango Kent', capacidad: 4000, temporada: 'Noviembre a febrero', distrito: 'Tambogrande, Piura',
      parcelas: [{ nombre: 'El Molino', hectareas: 1.5 }, { nombre: 'La Rivera', hectareas: 1 }]
    },
    lotes: [
      {
        id: `${p}-014`, producto: 'Mango Kent', parcela: 'El Molino', cosecha: desdeHoy(-15), kg: 640, estimado: false,
        calidad: 'Primera selección', calibre: '8 a 10 por caja', pedido: 'MP-014', fotos: ['lote-arbol', 'lote-mangos', 'lote-productor'],
        declaracion: { estado: 'pendiente', archivo: null }, publicado: false, notas: '',
        historial: [
          { fecha: desdeHoy(-1), texto: 'Cita de entrega confirmada', detalle: 'Centro de acopio de Piura, 08:00 h' },
          { fecha: desdeHoy(-2), texto: 'Asignado al pedido MP-014', detalle: '640 kg de 1 t comprometida' },
          { fecha: desdeHoy(-15), texto: 'Lote registrado', detalle: 'Cosecha en parcela El Molino' }
        ]
      },
      {
        id: `${p}-015`, producto: 'Mango Kent', parcela: 'La Rivera', cosecha: desdeHoy(-12), kg: 360, estimado: false,
        calidad: 'Primera selección', calibre: '8 a 10 por caja', pedido: 'MP-014', fotos: ['lote-mangos'],
        declaracion: { estado: 'aprobada', archivo: { nombre: `Declaracion_${p}-015.pdf`, peso: '262 KB' } }, publicado: false, notas: '',
        historial: [
          { fecha: desdeHoy(-3), texto: 'Declaración de origen aprobada', detalle: 'Revisada por el consorcio' },
          { fecha: desdeHoy(-2), texto: 'Asignado al pedido MP-014', detalle: '360 kg de 1 t comprometida' },
          { fecha: desdeHoy(-12), texto: 'Lote registrado', detalle: 'Cosecha en parcela La Rivera' }
        ]
      },
      {
        id: `${p}-016`, producto: 'Mango Kent', parcela: 'El Molino', cosecha: desdeHoy(4), kg: 480, estimado: true,
        calidad: 'Primera selección', calibre: '', pedido: null, fotos: ['lote-productor'],
        declaracion: { estado: 'pendiente', archivo: null }, publicado: true, notas: 'Cosecha estimada',
        historial: [{ fecha: desdeHoy(-4), texto: 'Lote planificado', detalle: 'Peso estimado, se confirma al cosechar' }]
      }
    ],
    documentos: [
      {
        id: 'senasa', tipo: 'senasa', nombre: 'Registro SENASA', detalle: 'Lugar de producción', estado: 'aprobado', entidad: 'SENASA',
        desde: desdeHoy(-263), hasta: desdeHoy(102), archivo: { nombre: 'Registro_SENASA.pdf', peso: '410 KB' },
        historial: [historialDoc('Aprobado por Nexo Export', -260), historialDoc('Documento subido', -262)]
      },
      {
        id: 'globalgap', tipo: 'globalgap', nombre: 'GlobalGAP', detalle: 'Buenas prácticas agrícolas', estado: 'aprobado', entidad: 'Control Union Perú',
        desde: desdeHoy(-3), hasta: desdeHoy(362), archivo: { nombre: 'GlobalGAP_2027.pdf', peso: '1,1 MB' },
        historial: [historialDoc('Renovación aprobada', -2), historialDoc('Documento subido', -3)]
      },
      {
        id: 'organico', tipo: 'organico', nombre: 'Certificado orgánico', detalle: 'Producción orgánica', estado: 'aprobado', entidad: 'Control Union Perú',
        desde: desdeHoy(-358), hasta: desdeHoy(7), archivo: { nombre: 'Certificado_organico_2026.pdf', peso: '980 KB' },
        historial: [historialDoc('Aprobado por Nexo Export', -355), historialDoc('Documento subido', -358)]
      }
    ],
    entregas: [{
      id: 'ent-mp014', pedido: 'MP-014', fecha: manana, lugar: 'Centro de acopio de Piura', direccion: 'Carretera Piura–Sullana, km 4',
      recibe: 'Rosa Medina', lotes: [`${p}-014`, `${p}-015`], cita: true
    }],
    pedidos: [
      { id: 'MP-015', importador: 'Andes Import BV', pais: 'Países Bajos', total: 4000, parte: 1000, entrega: desdeHoy(40), vence: desdeHoy(0, 18), estado: 'por-responder' },
      { id: 'MP-016', importador: 'Nordic Fresh AB', pais: 'Suecia', total: 8000, parte: 1500, entrega: desdeHoy(69), vence: desdeHoy(3, 18), estado: 'por-responder' },
      { id: 'MP-014', importador: 'Andes Import BV', pais: 'Países Bajos', total: 4000, parte: 1000, entrega: manana, vence: null, estado: 'confirmado' }
    ],
    consorcio: { id: 'mango-peru', nombre: 'Mango Perú', siglas: 'MP', empresas: 6, coordinadora: 'Rosa Medina', meta: 4000, confirmado: 2560 },
    envio: {
      pedido: 'MP-014',
      documentos: [
        { id: 'guia', nombre: 'Guía de remisión', quien: 'Tú', para: desdeHoy(1), estado: 'adjuntar' },
        { id: 'factura', nombre: 'Factura comercial', quien: 'Consorcio', para: desdeHoy(3), estado: 'preparacion' },
        { id: 'fito', nombre: 'Certificado fitosanitario', quien: 'Consorcio ante SENASA', para: desdeHoy(3), estado: 'tramite' },
        { id: 'origen', nombre: 'Certificado de origen', quien: 'Consorcio', para: desdeHoy(3), estado: 'listo' },
        { id: 'embarque', nombre: 'Conocimiento de embarque', quien: 'Naviera', para: desdeHoy(4), estado: 'zarpar' }
      ]
    },
    // kg previstos por mes: 2 meses atrás, este mes (null = lo que hay en inventario) y 3 meses adelante
    prevision: [1700, 2400, null, 3200, 2600, 1200],
    siguienteLote: 17
  };
}

function cargarEstado(cuenta) {
  claveEstado = `nexo.exportador.${cuenta.id}`;
  const guardado = leer(localStorage, claveEstado, null);
  estado = guardado?.version >= 1 ? { ...estadoVacio(), ...guardado } : estadoVacio();
  guardarEstado(false);
}

// devuelve false si el navegador se quedó sin espacio (fotos muy pesadas)
function guardarEstado(marcarCambio = true) {
  if (marcarCambio) estado.actualizado = Date.now();
  try {
    guardar(localStorage, claveEstado, estado);
    return true;
  } catch {
    return false;
  }
}

// ------ buscar y calcular ------
const lote = (id) => estado.lotes.find((l) => l.id === id);
const documento = (id) => estado.documentos.find((d) => d.id === id);
const pedido = (id) => estado.pedidos.find((p) => p.id === id);
const fotoLote = (nombre) => (String(nombre).startsWith('data:') ? nombre : `../Imagenes/exportador/${nombre}.jpg`);

// el inventario cuenta también lo estimado de cosechas próximas
const kgInventario = () => estado.lotes.reduce((s, l) => s + l.kg, 0);
const kgComprometidos = () => estado.pedidos.filter((p) => p.estado === 'confirmado').reduce((s, p) => s + p.parte, 0);
const kgLibres = () => Math.max(0, estado.produccion.capacidad - kgComprometidos());
const proximaEntrega = () => estado.entregas.filter((e) => fecha(e.fecha) > Date.now()).sort((a, b) => fecha(a.fecha) - fecha(b.fecha))[0];
const pedidosPorResponder = () => estado.pedidos.filter((p) => p.estado === 'por-responder' && (!p.vence || fecha(p.vence) > Date.now()));
const proximaCosecha = () => estado.lotes.filter((l) => l.estimado).sort((a, b) => fecha(a.cosecha) - fecha(b.cosecha))[0];

// estado visible de un documento: [texto, tono, prioridad]
function estadoDocumento(d) {
  if (d.estado === 'pendiente') return TIPOS_DOCUMENTO[d.tipo]?.obligatorio ? ['Falta subirlo', 'error', 0] : ['Sin subir', 'neutro', 4];
  if (d.renovacion) return ['Renovación en revisión', 'info', 3];
  if (d.estado === 'revision') return ['En revisión', 'info', 3];
  const dias = diasHasta(d.hasta);
  if (dias < 0) return ['Vencido', 'error', 0];
  if (dias <= REGLAS.avisoVencimiento) return [`Vence ${cuandoFalta(d.hasta)}`, 'aviso', 1];
  return ['Vigente', 'ok', 5];
}

const documentoVigente = (d) => ['ok', 'aviso'].includes(estadoDocumento(d)[1]) || Boolean(d.renovacion && diasHasta(d.hasta) >= 0);

const ESTADO_DECLARACION = {
  pendiente: ['Falta declaración', 'error'],
  revision: ['Declaración en revisión', 'info'],
  aprobada: ['Documentos completos', 'ok']
};

// estado visible de un lote
function estadoLote(l) {
  if (l.estimado) return ['En producción', 'aviso'];
  if (l.declaracion.estado === 'pendiente') return ESTADO_DECLARACION.pendiente;
  if (l.declaracion.estado === 'revision') return ESTADO_DECLARACION.revision;
  return l.pedido ? ['Listo para entregar', 'ok'] : ['Disponible', 'ok'];
}

// lo que falta revisar antes de salir a una entrega
function revisarEntrega(e) {
  const lotes = e.lotes.map(lote).filter(Boolean);
  const faltan = lotes.filter((l) => l.declaracion.estado !== 'aprobada');
  const obligatorios = estado.documentos.filter((d) => TIPOS_DOCUMENTO[d.tipo]?.obligatorio || d.estado !== 'pendiente');
  return [
    { texto: 'Lotes asignados', ok: lotes.length > 0 },
    { texto: 'Certificados vigentes', ok: obligatorios.every(documentoVigente) },
    { texto: 'Cita confirmada', ok: Boolean(e.cita) },
    ...(faltan.length
      ? faltan.map((l) => ({ texto: `Declaración ${l.id}`, ok: false, revision: l.declaracion.estado === 'revision', lote: l.id }))
      : [{ texto: 'Declaraciones', ok: lotes.length > 0 }])
  ];
}

// documentos del envío que también revisa el importador (solo en el ejemplo)
const ESTADO_ENVIO_DOC = {
  adjuntar: ['Por adjuntar', 'error'],
  preparacion: ['En preparación', 'aviso'],
  tramite: ['En trámite', 'aviso'],
  revision: ['En revisión', 'info'],
  listo: ['Listo', 'ok'],
  zarpar: ['Al zarpar', 'neutro']
};

// pendientes ordenados por urgencia; los usa Inicio, notificaciones y la búsqueda
function pendientes() {
  const lista = [];
  const entrega = proximaEntrega();

  estado.lotes.filter((l) => !l.estimado && l.declaracion.estado === 'pendiente').forEach((l) => {
    const urgente = entrega?.lotes.includes(l.id);
    lista.push({
      id: `decl-${l.id}`, tono: urgente ? 'error' : 'aviso', icono: 'documento', prioridad: urgente ? 0 : 2,
      titulo: `Declaración del lote ${l.id}`,
      texto: urgente ? `Adjúntala antes de la entrega de ${cuandoFalta(entrega.fecha)}.` : 'Sin ella el lote no puede entregarse.',
      etiqueta: urgente ? 'Urgente' : 'Pendiente', accion: 'Adjuntar', subir: 'declaracion', lote: l.id, aviso: 'entregas'
    });
  });

  estado.documentos.forEach((d) => {
    const [texto, tono, prioridad] = estadoDocumento(d);
    if (prioridad > 1) return;
    lista.push({
      id: `doc-${d.id}-${d.hasta}`, tono, icono: TIPOS_DOCUMENTO[d.tipo].icono, prioridad,
      titulo: d.estado === 'pendiente' ? `Sube tu ${d.nombre}` : `${d.nombre} ${texto.toLowerCase()}`,
      texto: d.estado === 'pendiente' ? 'Es obligatorio para entrar a un consorcio y exportar.'
        : diasHasta(d.hasta) < 0 ? 'Renuévalo para seguir aportando a pedidos.' : `Vence el ${fechaMedia(d.hasta)}.`,
      etiqueta: d.estado === 'pendiente' ? 'Obligatorio' : texto.replace('Vence ', ''), accion: d.estado === 'pendiente' ? 'Subir' : 'Renovar',
      subir: d.estado === 'pendiente' ? 'certificado' : 'renovar', documento: d.id,
      aviso: d.estado === 'pendiente' ? '' : 'vencimientos'
    });
  });

  pedidosPorResponder().forEach((p) => lista.push({
    id: `ped-${p.id}`, tono: 'info', icono: 'cotizar', prioridad: diasHasta(p.vence) <= 0 ? 1 : 3,
    titulo: `Pedido de ${p.importador}`,
    texto: `Pide ${peso(p.total)} a ${estado.consorcio?.nombre ?? 'tu consorcio'}. Tu parte sugerida: ${peso(p.parte)}.`,
    etiqueta: diasHasta(p.vence) <= 0 ? 'Responde hoy' : `Quedan ${diasHasta(p.vence)} días`, accion: 'Responder', pagina: 'pedidos', aviso: 'pedidos'
  }));

  estado.envio?.documentos.filter((d) => d.quien === 'Tú' && d.estado === 'adjuntar').forEach((d) => lista.push({
    id: `envio-${d.id}`, tono: 'aviso', icono: 'documento', prioridad: 2, titulo: `${d.nombre} del envío ${estado.envio.pedido}`,
    texto: `La necesitas para el ${fechaMedia(d.para)}.`, etiqueta: 'Pendiente', accion: 'Adjuntar', subir: 'envio', documento: d.id, aviso: 'entregas'
  }));

  if (!estado.produccion.capacidad) {
    lista.push({
      id: 'perfil-produccion', tono: 'info', icono: 'hoja', prioridad: 4, titulo: 'Cuéntanos qué produces',
      texto: 'Con tu producto y capacidad te sugerimos pedidos y consorcios.', etiqueta: 'Perfil', accion: 'Completar', enlace: 'perfil.html#produccion'
    });
  }
  return lista.sort((a, b) => a.prioridad - b.prioridad);
}

// notificaciones calculadas a partir del estado
function notificaciones() {
  const lista = pendientes()
    .filter((p) => !p.aviso || estado.avisos[p.aviso])
    .map((p) => ({ ...p, grupo: 'hacer' }));
  const entrega = proximaEntrega();
  if (entrega && estado.avisos.entregas) {
    lista.push({
      id: `cita-${entrega.id}-${entrega.fecha}`, tono: 'ok', icono: 'camion', grupo: 'novedad',
      titulo: `Cita confirmada para ${cuandoFalta(entrega.fecha)}`, texto: `${entrega.lugar}, ${horaDe(entrega.fecha)} h.`
    });
  }
  estado.lotes.filter((l) => l.declaracion.estado === 'revision').forEach((l) => lista.push({
    id: `rev-${l.id}`, tono: 'info', icono: 'reloj', grupo: 'novedad',
    titulo: `Revisando la declaración ${l.id}`, texto: `${estado.consorcio?.coordinadora ?? 'El consorcio'} te avisará al aprobarla.`
  }));
  (estado.novedades ?? []).slice(0, 5).forEach((n) => lista.push({ ...n, tono: 'ok', icono: 'check', grupo: 'novedad' }));
  return lista;
}
