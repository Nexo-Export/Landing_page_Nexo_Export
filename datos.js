// ------ datos del importador ------
// Todo es de ejemplo mientras no exista un servidor. Lo que el usuario cambia
// (favoritos, cotizaciones, documentos...) se guarda por cuenta en localStorage.

const CATEGORIAS = [
  { id: 'agro', nombre: 'Agroexportación', consorcios: 42, foto: 'cat-agro' },
  { id: 'cacao-cafe', nombre: 'Cacao y café', consorcios: 18, foto: 'cat-cacao-cafe' },
  { id: 'textil', nombre: 'Textil y confección', consorcios: 31, foto: 'cat-textil' },
  { id: 'calzado', nombre: 'Calzado y cuero', consorcios: 12, foto: 'cat-calzado' },
  { id: 'imprenta', nombre: 'Imprenta y gráfica', consorcios: 9, foto: 'cat-imprenta' },
  { id: 'artesanias', nombre: 'Artesanías', consorcios: 15, foto: 'cat-artesanias' },
  { id: 'superalimentos', nombre: 'Superalimentos', consorcios: 42, foto: 'cat-superalimentos' },
  { id: 'pesca', nombre: 'Pesca y acuicultura', consorcios: 18, foto: 'cat-pesca' }
];

// disponible = toneladas (o unidades) que el proveedor puede comprometer hoy
const PRODUCTOS = [
  { id: 'palta-hass', nombre: 'Palta Hass', categoria: 'agro', proveedor: 'BioPalta Export Perú EIRL', precio: 1000, unidad: 't', disponible: 35, certificados: ['SENASA', 'GlobalGAP'], valoracion: 4.7, resenas: 23 },
  { id: 'mango-kent', nombre: 'Mango Kent', categoria: 'agro', proveedor: 'Frutas del Norte S.A.C', consorcio: 'mango-peru', foto: 'mango', precio: 1800, unidad: 't', disponible: 4, certificados: ['SENASA', 'GlobalGAP'], valoracion: 4.8, resenas: 31 },
  { id: 'cafe-altura', nombre: 'Café de altura', categoria: 'cacao-cafe', proveedor: 'Coffe Export Perú EIRL', precio: 2800, unidad: 't', disponible: 18, certificados: ['Orgánico'], valoracion: 4.9, resenas: 40 },
  { id: 'papa', nombre: 'Papa nativa', categoria: 'agro', proveedor: 'Papa Export Perú EIRL', precio: 900, unidad: 't', disponible: 50, certificados: ['SENASA'], valoracion: 4.5, resenas: 12 },
  { id: 'kion', nombre: 'Kión', categoria: 'agro', proveedor: 'Consorcio Kion’s Perú S.A.C', consorcio: 'kion-peru', precio: 2400, unidad: 't', disponible: 12, certificados: ['SENASA'], valoracion: 4.6, resenas: 18 },
  { id: 'cebolla', nombre: 'Cebolla roja', categoria: 'agro', proveedor: 'CebollaExport Aín S.A.C', consorcio: 'cebolla-ain', precio: 1200, unidad: 't', disponible: 18, certificados: ['SENASA'], valoracion: 4.6, resenas: 27 },
  { id: 'pina', nombre: 'Piña', categoria: 'agro', proveedor: 'Consorcio Piña’s Perú', consorcio: 'pinas-peru', precio: 1600, unidad: 't', disponible: 20, certificados: ['SENASA', 'GlobalGAP'], valoracion: 4.7, resenas: 21 },
  { id: 'cacao', nombre: 'Cacao', categoria: 'cacao-cafe', proveedor: 'Cacoco Export Perú E.I.R.L', consorcio: 'cacao-andino', precio: 2000, unidad: 't', disponible: 10, certificados: ['Orgánico'], valoracion: 4.8, resenas: 35 },
  { id: 'cacao-fino', nombre: 'Cacao fino de aroma', categoria: 'cacao-cafe', proveedor: 'Consorcio Cacao’s Chocow', consorcio: 'cacao-chocow', foto: 'cacao-granos', precio: 2300, unidad: 't', disponible: 10, certificados: ['Orgánico', 'SENASA'], valoracion: 4.7, resenas: 16 },
  { id: 'jeans', nombre: 'Jeans', categoria: 'textil', proveedor: 'Marquez Export Perú E.I.R.L', precio: 9, unidad: 'unidad', disponible: 5000, certificados: [], valoracion: 4.4, resenas: 9 },
  { id: 'quinua', nombre: 'Quinua orgánica', categoria: 'superalimentos', proveedor: 'Maca Junín', consorcio: 'maca-junin', precio: 2100, unidad: 't', disponible: 13, certificados: ['Orgánico', 'SENASA'], valoracion: 4.8, resenas: 22 },
  { id: 'uva', nombre: 'Uva Red Globe', categoria: 'agro', proveedor: 'Viñedos del Sur S.A.C', precio: 1500, unidad: 't', disponible: 25, certificados: ['SENASA', 'GlobalGAP'], valoracion: 4.6, resenas: 14 },
  { id: 'arandanos', nombre: 'Arándanos frescos', categoria: 'agro', proveedor: 'Consorcio Arándanos', consorcio: 'arandanos', precio: 3200, unidad: 't', disponible: 12, certificados: ['SENASA', 'GlobalGAP'], valoracion: 4.9, resenas: 30 }
];

const CONSORCIOS = [
  { id: 'mango-peru', nombre: 'Mango Perú', siglas: 'MP', color: 'arena', region: 'Piura', empresas: 6, capacidad: 20, comprometido: 16, auditado: true },
  { id: 'cacao-andino', nombre: 'Cacao Andino', siglas: 'CA', color: 'beige', region: 'Cusco', empresas: 9, capacidad: 30, comprometido: 30, auditado: true },
  { id: 'maca-junin', nombre: 'Maca Junín', siglas: 'MJ', color: 'celeste', region: 'Junín', empresas: 4, capacidad: 25, comprometido: 12, auditado: true },
  { id: 'pinas-peru', nombre: 'Consorcio Piña’s Perú', siglas: 'PP', color: 'verde', region: 'Junín', empresas: 5, capacidad: 40, comprometido: 20, auditado: true },
  { id: 'cebolla-ain', nombre: 'CebollaExport Aín S.A.C', siglas: 'CE', color: 'arena', region: 'Arequipa', empresas: 4, capacidad: 30, comprometido: 12, auditado: true },
  { id: 'arandanos', nombre: 'Consorcio Arándanos', siglas: 'AR', color: 'celeste', region: 'La Libertad', empresas: 7, capacidad: 20, comprometido: 8, auditado: false },
  { id: 'kion-peru', nombre: 'Consorcio Kion’s Perú', siglas: 'KP', color: 'beige', region: 'Junín', empresas: 5, capacidad: 18, comprometido: 6, auditado: true },
  { id: 'cacao-chocow', nombre: 'Consorcio Cacao’s Chocow', siglas: 'CC', color: 'verde', region: 'San Martín', empresas: 6, capacidad: 15, comprometido: 5, auditado: true }
];

const PUERTOS = ['Róterdam, NL', 'Santos, BR', 'Hamburgo, DE', 'Los Ángeles, US'];

// orden de las etapas de una cotización
const ETAPAS_COTIZACION = ['solicitada', 'propuesta', 'negociacion', 'aceptada'];
const NOMBRE_ESTADO = {
  solicitada: 'Solicitud enviada',
  propuesta: 'Propuesta recibida',
  negociacion: 'En negociación',
  aceptada: 'Aceptada',
  cerrada: 'Cerrada'
};

function estadoInicial() {
  return {
    version: 1,
    favoritos: { productos: ['palta-hass', 'cacao', 'quinua', 'cafe-altura'], consorcios: ['mango-peru', 'cacao-andino', 'maca-junin'] },
    comparar: ['mango-peru', 'cacao-andino'],
    busquedas: ['palta hass', 'cacao'],
    leidas: [],
    borrador: null,
    avisos: { envios: true, mensajes: true, productos: false },
    actualizado: Date.now(),
    cotizaciones: [
      {
        id: 'c-pina', producto: 'pina', titulo: 'Piña fresca', foto: 'pina-fresca', consorcio: 'pinas-peru',
        volumen: 20, precio: 1600, puerto: 'Róterdam, NL', estado: 'propuesta', cosecha: 80, socios: 5, sinLeer: 2,
        requisitos: [{ nombre: 'Certificado SENASA', listo: true }, { nombre: 'GlobalGAP', listo: true }, { nombre: 'Ficha técnica del lote', listo: false }],
        mensajes: [
          { de: 'consorcio', texto: 'Hola, revisamos tu solicitud de piña fresca.', hora: '09:12' },
          { de: 'consorcio', texto: 'Enviamos nuestra propuesta para 20 toneladas.', hora: '09:40' }
        ]
      },
      {
        id: 'c-cebolla', producto: 'cebolla', titulo: 'Cebolla fresca', foto: 'cebolla', consorcio: 'cebolla-ain',
        volumen: 12, precio: 1200, puerto: 'Santos, BR', estado: 'negociacion', cosecha: 60, socios: 4, sinLeer: 1,
        requisitos: [{ nombre: 'Certificado SENASA', listo: true }, { nombre: 'Certificado de origen', listo: true }, { nombre: 'Ficha técnica del lote', listo: true }],
        mensajes: [
          { de: 'consorcio', texto: 'Propuesta: S/ 1,300 por tonelada.', hora: 'Ayer' },
          { de: 'yo', texto: 'Contraoferta: S/ 1,200 por tonelada.', hora: 'Ayer' },
          { de: 'consorcio', texto: 'Lo revisamos con los socios y te confirmamos.', hora: '08:05' }
        ]
      },
      {
        id: 'c-arandanos', producto: 'arandanos', titulo: 'Arándanos frescos', foto: 'arandanos', consorcio: 'arandanos',
        volumen: 8, precio: null, puerto: 'Róterdam, NL', estado: 'solicitada', cosecha: 35, socios: 7, sinLeer: 0,
        requisitos: [{ nombre: 'Certificado SENASA', listo: false }, { nombre: 'GlobalGAP', listo: false }],
        mensajes: [{ de: 'yo', texto: 'Necesito 8 toneladas para enero.', hora: '20 Nov' }]
      }
    ],
    envios: [
      {
        id: 'e021', nombre: 'Envío 021', producto: 'Mango Kent', contenedor: '#NX-4092', origen: 'Puerto del Callao, PE',
        destino: 'Puerto de Róterdam, NL', liberacion: 'Hoy, 18:30', estado: 'aduana', avance: 75,
        etapas: [
          { nombre: 'Preparación', fecha: '18 Nov', detalle: 'Carga consolidada', estado: 'hecho' },
          { nombre: 'Tránsito', fecha: '28 Nov', detalle: 'En ruta marítima', estado: 'hecho' },
          { nombre: 'En aduana', fecha: 'Actual', detalle: 'Revisión en destino', estado: 'actual' },
          { nombre: 'Entregado', fecha: 'Est. 1 Dic', detalle: 'Entrega al importador', estado: 'pendiente' }
        ],
        documentos: [
          { nombre: 'Factura comercial', tipo: 'factura', estado: 'aprobado' },
          { nombre: 'Conocimiento de embarque', tipo: 'embarque', estado: 'aprobado' },
          { nombre: 'Certificado fitosanitario', tipo: 'fitosanitario', estado: 'revision' },
          { nombre: 'Certificado de origen', tipo: 'origen', estado: 'aprobado' }
        ]
      },
      {
        id: 'e022', nombre: 'Envío 022', producto: 'Uva Red Globe', contenedor: '#NX-3092', origen: 'Puerto del Callao, PE',
        destino: 'Puerto de Santos, BR', liberacion: '14 Dic, 18:30', estado: 'observado', avance: 50,
        etapas: [
          { nombre: 'Preparación', fecha: '18 Nov', detalle: 'Carga consolidada', estado: 'hecho' },
          { nombre: 'Tránsito', fecha: '23 Nov', detalle: 'En ruta marítima', estado: 'hecho' },
          { nombre: 'En aduana', fecha: 'En revisión', detalle: 'Documento observado', estado: 'error' },
          { nombre: 'Entregado', fecha: 'Pendiente', detalle: 'Entrega al importador', estado: 'pendiente' }
        ],
        documentos: [
          { nombre: 'Factura comercial', tipo: 'factura', estado: 'aprobado' },
          { nombre: 'Conocimiento de embarque', tipo: 'embarque', estado: 'aprobado' },
          { nombre: 'Certificado fitosanitario', tipo: 'fitosanitario', estado: 'observado', motivo: 'La imagen está borrosa: no se lee la fecha de vencimiento.' },
          { nombre: 'Certificado de origen', tipo: 'origen', estado: 'aprobado' }
        ]
      },
      {
        id: 'e023', nombre: 'Envío 023', producto: 'Palta Hass', contenedor: '#NX-3093', origen: 'Puerto del Callao, PE',
        destino: 'Puerto de Santos, BR', liberacion: '24 Nov', estado: 'entregado', avance: 100,
        etapas: [
          { nombre: 'Preparación', fecha: '18 Nov', detalle: 'Carga consolidada', estado: 'hecho' },
          { nombre: 'Tránsito', fecha: '23 Nov', detalle: 'En ruta marítima', estado: 'hecho' },
          { nombre: 'En aduana', fecha: '24 Nov', detalle: 'Liberado', estado: 'hecho' },
          { nombre: 'Entregado', fecha: 'Completado', detalle: 'Recibido por el importador', estado: 'hecho' }
        ],
        documentos: [
          { nombre: 'Factura comercial', tipo: 'factura', estado: 'aprobado' },
          { nombre: 'Conocimiento de embarque', tipo: 'embarque', estado: 'aprobado' },
          { nombre: 'Certificado fitosanitario', tipo: 'fitosanitario', estado: 'aprobado' },
          { nombre: 'Certificado de origen', tipo: 'origen', estado: 'aprobado' }
        ]
      }
    ]
  };
}

// ------ buscar en los datos ------
const producto = (id) => PRODUCTOS.find((p) => p.id === id);
const consorcio = (id) => CONSORCIOS.find((c) => c.id === id);
const categoria = (id) => CATEGORIAS.find((c) => c.id === id);
const fotoProducto = (p) => `Imagenes/productos/${p.foto ?? p.id}.jpg`;
const libres = (c) => Math.max(0, c.capacidad - c.comprometido);

// ------ formatos peruanos ------
const soles = (n) => `S/ ${Number(n).toLocaleString('es-PE')}`;
const precioUnidad = (p) => `${soles(p.precio)} / ${p.unidad}`;
const cantidad = (n, unidad) => `${Number(n).toLocaleString('es-PE')} ${unidad === 'unidad' ? (n === 1 ? 'unidad' : 'unidades') : unidad}`;

function horaActual() {
  return new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// evita meter HTML del usuario en la página
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ------ estado guardado por cuenta ------
let estado = null;
let claveEstado = '';

function cargarEstado(cuenta) {
  claveEstado = `nexo.importador.${cuenta.id}`;
  const guardado = leer(localStorage, claveEstado, null);
  estado = guardado?.version === 1 ? guardado : estadoInicial();
  guardarEstado(false);
}

function guardarEstado(marcarCambio = true) {
  if (marcarCambio) estado.actualizado = Date.now();
  guardar(localStorage, claveEstado, estado);
}

const cotizacion = (id) => estado.cotizaciones.find((c) => c.id === id);
const envio = (id) => estado.envios.find((e) => e.id === id);
const cotizacionesEnCurso = () => estado.cotizaciones.filter((c) => ['solicitada', 'propuesta', 'negociacion'].includes(c.estado));
const enviosActivos = () => estado.envios.filter((e) => e.estado !== 'entregado');
const esFavorito = (tipo, id) => estado.favoritos[tipo].includes(id);

// notificaciones calculadas a partir del estado
function notificaciones() {
  const lista = [];
  if (estado.avisos.envios) {
    estado.envios.filter((e) => e.estado === 'observado').forEach((e) => lista.push({
      id: `obs-${e.id}`, tipo: 'error', grupo: 'hacer', icono: 'alerta', titulo: 'Tu carga está detenida',
      texto: `${e.nombre} necesita un documento corregido.`, accion: 'Corregir ahora', enlace: `envios.html?id=${e.id}&revisar=1`
    }));
    estado.envios.filter((e) => e.estado === 'entregado').forEach((e) => lista.push({
      id: `ent-${e.id}`, tipo: 'ok', grupo: 'novedad', icono: 'check', titulo: '¡Llegó tu carga!',
      texto: `${e.nombre} fue entregado en ${e.destino.replace('Puerto de ', '')}.`
    }));
  }
  if (estado.avisos.mensajes) {
    estado.cotizaciones.filter((c) => c.estado === 'propuesta').forEach((c) => lista.push({
      id: `prop-${c.id}-${c.precio}`, tipo: 'aviso', grupo: 'hacer', icono: 'chat', titulo: 'Tienes una propuesta',
      texto: `${c.titulo}, ${c.volumen} t por ${soles(c.volumen * c.precio)}.`, accion: 'Ver propuesta', enlace: `cotizaciones.html?id=${c.id}`
    }));
  }
  return lista;
}
