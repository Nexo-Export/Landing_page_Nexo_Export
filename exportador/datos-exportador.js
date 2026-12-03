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

// consorcios que se pueden explorar (de ejemplo; la distancia es desde la parcela del productor)
const CONSORCIOS = [
  {
    id: 'mango-chira', nombre: 'Mango del Chira', siglas: 'MC', lugar: 'Sullana, Piura', km: 38, empresas: 4, cupos: 2,
    buscan: 3000, comision: 0.04, calidad: 96, envios: 6, foto: 'lote-productor', producto: 'Mango Kent', exporta: 'Países Bajos y España',
    coordinador: 'La Quebrada', minimo: 500, requisitos: ['senasa', 'globalgap', 'minimo', 'distancia'],
    reglas: [['caja', 'El flete se reparte por toneladas', ''], ['personas', 'Para entrar votan los socios: basta la mayoría', ''],
      ['alerta', 'Si no cumples tu cupo dos veces, lo pierdes', ''], ['reloj', 'Puedes salir avisando 30 días antes', 'Los pedidos ya confirmados se cumplen']],
    miembros: [['La Quebrada', 1800, 'Coordina'], ['Palma Sur', 1200], ['El Algarrobo', 900], ['Vega Real', 600]]
  },
  {
    id: 'frutos-tambogrande', nombre: 'Frutos de Tambogrande', siglas: 'FT', lugar: 'Tambogrande, Piura', km: 14, empresas: 5, cupos: 1,
    buscan: 1500, comision: 0.05, calidad: 91, envios: 4, foto: 'lote-mangos', producto: 'Mango Kent', exporta: 'Estados Unidos y Canadá',
    coordinador: 'Huerta Grande', minimo: 500, requisitos: ['senasa', 'globalgap', 'organico', 'distancia'],
    reglas: [['caja', 'El flete se reparte por toneladas', ''], ['personas', 'Decisiones por mayoría', ''],
      ['hoja', 'Toda la fruta se vende como orgánica', 'Necesitas el certificado vigente toda la campaña'], ['reloj', 'Confirmas tu aporte 5 días antes', '']],
    miembros: [['Huerta Grande', 1500, 'Coordina'], ['San Isidro', 1000], ['Los Ceibos', 900], ['Malingas', 700], ['El Porvenir', 500]]
  },
  {
    id: 'valle-norte', nombre: 'Valle Norte Export', siglas: 'VN', lugar: 'Motupe, Lambayeque', km: 190, empresas: 8, cupos: 3,
    buscan: 5000, comision: 0.03, calidad: 93, envios: 11, foto: 'lote-arbol', producto: 'Mango Kent', exporta: 'Estados Unidos y Chile',
    coordinador: 'Agroexport Motupe', minimo: 2000, requisitos: ['senasa', 'minimo', 'distancia', 'organico'],
    reglas: [['caja', 'Flete en partes iguales', 'Todos pagan lo mismo, envíen mucho o poco'], ['personas', 'Decide el coordinador', ''],
      ['alerta', 'Aporte mínimo de 2 t por envío', ''], ['reloj', 'Puedes salir al cerrar la campaña', '']],
    miembros: [['Agroexport Motupe', 2000, 'Coordina'], ['Jayanca Frutales', 1500], ['Olmos Verde', 1200], ['Chóchope', 900]]
  }
];

// productores que se sugieren al formar un consorcio (mismo producto, cerca y con SENASA)
const PRODUCTORES_SUGERIDOS = [
  { id: 'agro-valle', empresa: 'Agro Valle', lugar: 'Tambogrande', km: 12, kg: 5000 },
  { id: 'sol-alto-piura', empresa: 'Sol de Alto Piura', lugar: 'Chulucanas', km: 48, kg: 3000 },
  { id: 'la-vina', empresa: 'La Viña', lugar: 'Las Lomas', km: 56, kg: 4000 },
  { id: 'valle-hermoso', empresa: 'Valle Hermoso', lugar: 'Sullana', km: 40, kg: 3500 },
  { id: 'huerta-nueva', empresa: 'Huerta Nueva', lugar: 'Tambogrande', km: 9, kg: 2500 }
];

// opciones al formar un consorcio; la primera de cada grupo es la recomendada
const OPCIONES_GRUPO = {
  tamano: [[10000, '10 t · medio contenedor', 'Se comparte el contenedor con otro grupo. Más fácil de llenar.'],
    [20000, '20 t · contenedor completo', 'Menor costo de flete por tonelada. Necesita más socios.'],
    [40000, '40 t · dos contenedores', 'Para grupos que ya tienen compradores fijos.']],
  flete: [['toneladas', 'Según las toneladas', 'Quien envía 2 de 20 t paga el 10 %.'], ['iguales', 'En partes iguales', 'Todos pagan lo mismo, envíen mucho o poco.']],
  decisiones: [['mayoria', 'Por mayoría', 'Más de la mitad de las empresas. Un voto cada una.'], ['todos', 'Todos de acuerdo', 'Más lento: una sola empresa puede frenar.'],
    ['coordinador', 'Decide el coordinador', 'Rápido, pero requiere mucha confianza.']],
  confirmar: [['48h', '48 horas antes del cierre', 'Da tiempo de reasignar un espacio libre.'], ['5d', '5 días antes', 'Más ordenado, menos flexible.']],
  coordina: [['yo', 'Yo coordino · 3 %', 'Organizas citas, documentos y pagos.'], ['externo', 'Gestor externo · 5 %', 'Alguien contratado se encarga de todo.'],
    ['turnos', 'Turnos entre socios · 0 %', 'Cambia el responsable en cada envío.']]
};

// cuánto recibe el productor por un volumen (cada parte se redondea para que la resta cuadre)
function calculoPago(kg, comision = REGLAS.comision) {
  const venta = Math.round((kg / 1000) * REGLAS.precioTonelada);
  const cobro = Math.round(venta * comision);
  const flete = Math.round((REGLAS.fleteContenedor * kg) / REGLAS.contenedorKg);
  return { venta, comision: cobro, flete, neto: venta - cobro - flete };
}

// ------ fechas: se guardan como texto ISO ------
const desdeHoy = (dias, hora = 9) => {
  const f = new Date(Date.now() + dias * DIA);
  f.setHours(hora, 0, 0, 0);
  return f.toISOString();
};

const fecha = (iso) => new Date(iso);
const diasHasta = (iso) => Math.ceil((fecha(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DIA);
const fechaCorta = (iso) => fecha(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace(/[.-]/g, ' ').replace(/\s+/g, ' ').trim();
const nombreMes = (iso, largo = false) => fecha(iso).toLocaleDateString('es-PE', { month: largo ? 'long' : 'short' }).replace('.', '').toLowerCase();
const mesAnio = (iso) => capitalizarTexto(fecha(iso).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }));
const capitalizarTexto = (texto) => String(texto).charAt(0).toUpperCase() + String(texto).slice(1);
// mitad de un mes pasado (o futuro, con número negativo) respecto al actual
const mesAtras = (n, dia = 15) => {
  const hoy = new Date();
  return new Date(hoy.getFullYear(), hoy.getMonth() - n, dia, 9).toISOString();
};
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
    version: 2,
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
    siguienteLote: 1,
    // parte 2 y 3
    historial: [],          // envíos terminados: lo que entregaste, cuánto aceptaron y cuánto cobraste
    cuentaBanco: null,
    otrosGrupos: [],        // consorcios a los que entraste además del principal
    solicitudes: [],        // pedidos para entrar a otro consorcio
    invitaciones: [],       // invitaciones que te llegaron
    formacion: null,        // el consorcio que estás formando
    borradorConsorcio: null,
    reservaProxima: null,   // toneladas apartadas para el próximo contenedor
    conversaciones: []
  };
}

// consorcio con lo mínimo para que las pantallas funcionen
function nuevoConsorcio(datos) {
  return {
    id: '', nombre: '', siglas: '', empresas: 1, coordinadora: '', zona: '', desde: new Date().toISOString(), meta: 0, confirmado: 0,
    miembros: [], contenedor: null, salida: null, cierre: null, destinos: [], seguimiento: [],
    acuerdos: [['caja', 'Cada quien paga según lo que envía', 'Flete y trámites en proporción a tus toneladas'],
      ['escudo', 'Solo fruta de primera selección', 'Lo rechazado no se paga ni ocupa espacio'],
      ['reloj', 'Confirmas 48 h antes del cierre', 'Si no, tu cupo pasa a otro socio'],
      ['personas', 'Decisiones por mayoría', 'Un voto por empresa']],
    ...datos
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
      {
        id: 'MP-015', importador: 'Andes Import BV', contacto: 'Joe', pais: 'Países Bajos', puerto: 'Róterdam', producto: 'Mango Kent',
        total: 4000, parte: 1000, entrega: desdeHoy(40), vence: desdeHoy(0, 18), recibido: desdeHoy(-1, 10), estado: 'por-responder',
        mensaje: 'Buscamos calibre 8 a 10 en cajas de 4 kg. Si pueden entregar una semana antes, mejor para nuestra campaña.',
        reparto: [{ empresa: 'Frutos del Sur', kg: 1000, yo: true }, { empresa: 'Campo Verde', kg: 1200 }, { empresa: 'La Esperanza', kg: 1000 }, { empresa: 'Frutales Chira', kg: 800 }]
      },
      {
        id: 'MP-016', importador: 'Nordic Fresh AB', contacto: 'Ingrid', pais: 'Suecia', puerto: 'Gotemburgo', producto: 'Mango Kent',
        total: 8000, parte: 1500, entrega: desdeHoy(69), vence: desdeHoy(3, 18), recibido: desdeHoy(0, 9), estado: 'por-responder',
        mensaje: 'Es nuestro primer pedido con ustedes. Necesitamos GlobalGAP vigente de todos los productores.',
        reparto: [{ empresa: 'Frutos del Sur', kg: 1500, yo: true }, { empresa: 'Campo Verde', kg: 2000 }, { empresa: 'La Esperanza', kg: 1800 },
          { empresa: 'Frutales Chira', kg: 1200 }, { empresa: 'San Lorenzo', kg: 1000 }, { empresa: 'Tierra Norte', kg: 500 }]
      },
      {
        id: 'MP-014', importador: 'Andes Import BV', contacto: 'Joe', pais: 'Países Bajos', puerto: 'Róterdam', producto: 'Mango Kent',
        total: 4000, parte: 1000, entrega: manana, vence: null, recibido: desdeHoy(-14, 11), estado: 'confirmado', confirmado: desdeHoy(-12, 16),
        mensaje: 'Gracias por confirmar tan rápido. Quedamos atentos a la fecha de zarpe.',
        reparto: [{ empresa: 'Frutos del Sur', kg: 1000, yo: true }, { empresa: 'Campo Verde', kg: 880 }, { empresa: 'La Esperanza', kg: 720 },
          { empresa: 'Frutales Chira', kg: 600 }, { empresa: 'San Lorenzo', kg: 480 }, { empresa: 'Tierra Norte', kg: 320 }]
      }
    ],
    consorcio: nuevoConsorcio({
      id: 'mango-peru', nombre: 'Mango Perú', siglas: 'MP', empresas: 6, coordinadora: 'Rosa Medina', zona: 'Piura', desde: mesAtras(21, 10),
      meta: 4000, confirmado: 2560, pedido: 'MP-014', salida: desdeHoy(5, 8), cierre: desdeHoy(3, 8),
      acopio: { lugar: 'Centro de acopio de Piura', direccion: 'Carretera Piura–Sullana, km 4' },
      // otros socios en el pedido en curso: cuánto les toca y cuánto ya confirmaron
      miembros: [
        { empresa: 'Campo Verde', meta: 880, confirmado: 880 }, { empresa: 'La Esperanza', meta: 720, confirmado: 720 },
        { empresa: 'Frutales Chira', meta: 600, confirmado: 320 }, { empresa: 'San Lorenzo', meta: 480, confirmado: 280 },
        { empresa: 'Tierra Norte', meta: 320, confirmado: 0 }
      ],
      contenedor: { codigo: 'NX-4110', origen: 'Paita', destino: 'Róterdam', cerradoKg: 16000, pedidoCerrado: 'MP-013', temperatura: '10 a 12 °C' },
      destinos: [['Países Bajos', 72000], ['España', 29000], ['Estados Unidos', 23000], ['Brasil', 14000]],
      seguimiento: [['Pedido aceptado', desdeHoy(-12)], ['Acopio', manana], ['Contenedor cerrado', desdeHoy(3)],
        ['Zarpe desde Paita', desdeHoy(5)], ['Aduana en Róterdam', desdeHoy(25)], ['Entregado', desdeHoy(28)]]
    }),
    // envíos terminados de los últimos meses (kg tuyos y del grupo, y % aceptado en control de calidad)
    historial: [
      { id: 'MP-002', mes: mesAtras(5), destino: 'Brasil', importador: 'Frutas do Sul Ltda', kg: 600, aceptada: 92, grupoKg: 18000, grupoAceptada: 90 },
      { id: 'MP-003', mes: mesAtras(4), destino: 'Países Bajos', importador: 'Andes Import BV', kg: 800, aceptada: 94, grupoKg: 24000, grupoAceptada: 91 },
      { id: 'MP-005', mes: mesAtras(3), destino: 'Estados Unidos', importador: 'Pacific Foods', kg: 900, aceptada: 96, grupoKg: 27000, grupoAceptada: 92 },
      { id: 'MP-008', mes: mesAtras(2), destino: 'España', importador: 'Iberfruta SL', kg: 1100, aceptada: 97, grupoKg: 31000, grupoAceptada: 93 },
      { id: 'MP-011', mes: mesAtras(1), destino: 'Países Bajos', importador: 'Andes Import BV', kg: 1200, aceptada: 98, grupoKg: 38000, grupoAceptada: 92 }
    ],
    cuentaBanco: { banco: 'BCP', termina: '4821' },
    solicitudes: [{
      consorcio: 'mango-chira', kg: 1000, meses: ['Diciembre', 'Enero', 'Febrero'], mensaje: 'Producimos mango Kent en Tambogrande desde 2019.',
      enviada: desdeHoy(-9, 10), pregunta: true, reanudada: null, estado: 'curso',
      novedades: [
        { fecha: desdeHoy(0, 11), icono: 'documento', texto: 'La Quebrada está revisando tu GlobalGAP', detalle: '' },
        { fecha: desdeHoy(-1, 16), icono: 'chat', texto: '«¿Tu parcela cuenta con riego tecnificado?»', detalle: 'Mensaje del coordinador · responde para avanzar' },
        { fecha: desdeHoy(-9, 10), icono: 'check', texto: 'Solicitud recibida', detalle: '' }
      ]
    }],
    invitaciones: [{
      id: 'alto-piura', de: 'Algarrobos del Norte', grupo: 'Alto Piura Mango', siglas: 'AP', kg: 1500, socios: 5, comision: 0.04,
      salida: mesAtras(-1, 1), recibida: desdeHoy(-1, 17), vence: desdeHoy(5, 23), estado: 'pendiente'
    }],
    formacion: {
      nombre: 'Mango Norte Unido', producto: 'Mango Kent', zona: 'Tambogrande, Piura', salida: mesAtras(-2, 1), tamano: 20000, aporte: 2000,
      reglas: { flete: 'toneladas', decisiones: 'mayoria', confirmar: '48h', coordina: 'yo' },
      mensaje: 'Hola, estoy formando Mango Norte Unido para llenar un contenedor en febrero. Mira las reglas y súmate.',
      invitados: [
        { id: 'agro-valle', empresa: 'Agro Valle', lugar: 'Tambogrande', km: 12, kg: 5000, estado: 'acepto', nota: 'aceptó hoy' },
        { id: 'sol-alto-piura', empresa: 'Sol de Alto Piura', lugar: 'Chulucanas', km: 48, kg: 3000, estado: 'pendiente', nota: 'vio la invitación' },
        { id: 'la-vina', empresa: 'La Viña', lugar: 'Las Lomas', km: 56, kg: 4000, estado: 'pendiente', nota: 'sin abrir' }
      ],
      creado: desdeHoy(-2, 12), vence: desdeHoy(5, 23), estado: 'formacion', chat: 'mango-norte'
    },
    conversaciones: [
      {
        id: 'grupo', titulo: 'Mango Perú', sub: 'Grupo · 6 empresas', siglas: 'MP', sinLeer: 1,
        mensajes: [
          { de: 'Rosa Medina', texto: `El contenedor NX-4110 cierra el ${diaSemana(desdeHoy(3))} a las 08:00. Confirmen su aporte antes, por favor.`, fecha: desdeHoy(-1, 9) },
          { de: 'Campo Verde', texto: 'Nuestras 0,88 t ya están en el acopio.', fecha: desdeHoy(-1, 11) },
          { de: 'Rosa Medina', texto: 'Gracias. Mañana recibimos al resto desde las 08:00.', fecha: desdeHoy(0, 8) }
        ]
      },
      {
        id: 'coordinadora', titulo: 'Rosa Medina', sub: 'Coordinadora de Mango Perú', siglas: 'RM', sinLeer: 0,
        mensajes: [
          { de: 'Rosa Medina', texto: `Hola. Recuerda adjuntar la declaración del lote ${p}-014 antes de la entrega de mañana.`, fecha: desdeHoy(-1, 15) },
          { de: 'yo', texto: 'Sí, hoy la subo. Gracias por avisar.', fecha: desdeHoy(-1, 16) }
        ]
      },
      {
        id: 'MP-015', titulo: 'Joe · Andes Import BV', sub: 'Pedido MP-015 · vía Mango Perú', siglas: 'AI', sinLeer: 1,
        mensajes: [{ de: 'Joe', texto: 'Buscamos calibre 8 a 10 en cajas de 4 kg. Si pueden entregar una semana antes, mejor para nuestra campaña.', fecha: desdeHoy(-1, 10) }]
      },
      {
        id: 'mango-chira', titulo: 'La Quebrada', sub: 'Coordina Mango del Chira', siglas: 'LQ', sinLeer: 1,
        mensajes: [{ de: 'La Quebrada', texto: '¿Tu parcela cuenta con riego tecnificado? Lo preguntamos a todos los que quieren entrar.', fecha: desdeHoy(-1, 16) }]
      },
      {
        id: 'mango-norte', titulo: 'Mango Norte Unido', sub: 'Grupo en formación', siglas: 'MN', sinLeer: 0,
        mensajes: [{ de: 'Agro Valle', texto: 'Aceptamos. ¿Cuándo firmamos los acuerdos?', fecha: desdeHoy(0, 10) }]
      }
    ],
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
  if (!(guardado?.version >= 1)) estado = estadoVacio();
  else if (guardado.version < 2 && guardado.ejemplo) {
    // la campaña de ejemplo de la versión anterior se completa con pedidos, pagos y consorcios
    const ejemplo = estadoEjemplo(cuenta);
    estado = { ...ejemplo, ...guardado, pedidos: ejemplo.pedidos, consorcio: ejemplo.consorcio, version: 2 };
  } else estado = { ...estadoVacio(), ...guardado, version: 2 };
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

// ------ pedidos, entregas y pagos ------
const pedidoVencido = (p) => p.estado === 'por-responder' && p.vence && fecha(p.vence) <= Date.now();
const entregaDe = (idPedido) => estado.entregas.find((e) => e.pedido === idPedido);
const nombreCorto = (empresa) => String(empresa || '').replace(/\s*\b(s\.?a\.?c?\.?|e\.?i\.?r\.?l\.?|s\.?r\.?l\.?)\s*$/i, '').trim();
// fecha estimada de cobro: llegada al destino + días de pago
function fechaCobro(p) {
  const llegada = estado.consorcio?.pedido === p.id && estado.consorcio.seguimiento.length
    ? estado.consorcio.seguimiento.at(-1)[1]
    : new Date(fecha(p.entrega).getTime() + 28 * DIA).toISOString();
  return new Date(fecha(llegada).getTime() + REGLAS.pagoDias * DIA).toISOString();
}
const pagosHechos = () => estado.historial.map((h) => ({ ...h, ...calculoPago(h.kg), pagado: new Date(fecha(h.mes).getTime() + (REGLAS.pagoDias + 20) * DIA).toISOString() }));
const porCobrar = () => estado.pedidos.filter((p) => p.estado === 'confirmado');

// ------ consorcios ------
const consorcioDe = (id) => CONSORCIOS.find((c) => c.id === id);
const solicitudDe = (id) => estado.solicitudes.find((s) => s.consorcio === id && s.estado !== 'retirada');
const conversacion = (id) => estado.conversaciones.find((c) => c.id === id);
// lo que ya prometiste en trámites abiertos (solicitudes en curso y el grupo que formas)
const kgEnTramite = () => estado.solicitudes.filter((s) => s.estado === 'curso').reduce((t, s) => t + s.kg, 0)
  + (estado.formacion?.estado === 'formacion' ? estado.formacion.aporte : 0);

// lo que tú ya dejaste listo en el pedido del consorcio: lotes con declaración aprobada
function miAporte() {
  const c = estado.consorcio;
  const p = c?.pedido && pedido(c.pedido);
  if (!p) return { meta: 0, confirmado: 0 };
  const listos = estado.lotes.filter((l) => l.pedido === p.id && l.declaracion.estado === 'aprobada').reduce((t, l) => t + l.kg, 0);
  return { meta: p.parte, confirmado: Math.min(p.parte, listos) };
}

// requisitos de un consorcio comparados con tus documentos e inventario
function requisitosDe(c) {
  const senasa = documento('senasa');
  const gap = documento('globalgap');
  const org = documento('organico');
  const libres = kgLibres();
  const vigenteHasta = (d) => (d && documentoVigente(d) && d.hasta ? `Vigente hasta ${fecha(d.hasta).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })}` : 'Súbelo en Mis documentos');
  const lista = {
    senasa: { texto: 'Registro SENASA', ok: Boolean(senasa && documentoVigente(senasa)), detalle: vigenteHasta(senasa), arreglo: 'documentos.html' },
    globalgap: { texto: 'Certificación GlobalGAP', ok: Boolean(gap && documentoVigente(gap)), detalle: vigenteHasta(gap), arreglo: 'documentos.html' },
    organico: {
      texto: 'Certificado orgánico para toda la campaña', ok: Boolean(org && documentoVigente(org) && diasHasta(org.hasta) > 90),
      detalle: org && documentoVigente(org) ? `El tuyo vence ${cuandoFalta(org.hasta)}: renuévalo` : 'No tienes certificado orgánico vigente', arreglo: 'documentos.html'
    },
    minimo: { texto: `Aporte mínimo de ${peso(c.minimo)} por campaña`, ok: libres >= c.minimo, detalle: `Tienes ${peso(libres)} libres`, arreglo: 'perfil.html#produccion' },
    distancia: { texto: 'Parcela a menos de 60 km', ok: c.km <= 60, detalle: `Tu parcela está a ${c.km} km`, arreglo: '' }
  };
  return c.requisitos.map((id) => ({ id, ...lista[id] }));
}

// compatibilidad: [texto, tono]
function compatibilidad(c) {
  const faltan = requisitosDe(c).filter((r) => !r.ok).length;
  if (!faltan) return ['Muy compatible', 'ok'];
  if (faltan === 1) return ['Falta 1 requisito', 'aviso'];
  return ['Poco compatible', 'error'];
}

// avance de una solicitud: 1 enviada, 2 revisión, 3 voto, 4 bienvenida (demo: avanza sola cada 12 s)
function pasoSolicitud(s) {
  if (s.estado === 'aceptada' || s.estado === 'firmada') return 4;
  if (s.pregunta || !s.reanudada) return 2;
  const pasados = (Date.now() - fecha(s.reanudada)) / 1000;
  return pasados < REGLAS.revisionSegundos ? 2 : pasados < REGLAS.revisionSegundos * 2 ? 3 : 4;
}

// pasar a ser socio de un grupo: el primero es tu consorcio principal
function unirseA(grupo) {
  if (!estado.consorcio) estado.consorcio = nuevoConsorcio(grupo);
  else estado.otrosGrupos.push({ id: grupo.id, nombre: grupo.nombre, siglas: grupo.siglas, empresas: grupo.empresas, rol: grupo.rol ?? 'Socio' });
}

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
    etiqueta: diasHasta(p.vence) <= 0 ? 'Responde hoy' : `Quedan ${diasHasta(p.vence)} días`, accion: 'Responder', enlace: `pedido.html?id=${p.id}`, aviso: 'pedidos'
  }));

  estado.invitaciones.filter((i) => i.estado === 'pendiente' && fecha(i.vence) > Date.now()).forEach((i) => lista.push({
    id: `inv-${i.id}`, tono: 'info', icono: 'personas', prioridad: 3, titulo: `${i.de} te invita a ${i.grupo}`,
    texto: `Te piden ${peso(i.kg)} al mes. Vence ${cuandoFalta(i.vence)}.`, etiqueta: 'Invitación', accion: 'Ver', enlace: 'invitaciones.html', aviso: 'consorcios'
  }));

  estado.solicitudes.filter((s) => s.estado === 'curso' && s.pregunta).forEach((s) => lista.push({
    id: `sol-${s.consorcio}`, tono: 'info', icono: 'chat', prioridad: 3, titulo: `${consorcioDe(s.consorcio)?.nombre ?? 'El consorcio'} te hizo una pregunta`,
    texto: 'Respóndela para que tu solicitud avance.', etiqueta: 'Solicitud', accion: 'Responder', enlace: `mensajes.html?con=${s.consorcio}`, aviso: 'consorcios'
  }));

  estado.solicitudes.filter((s) => s.estado === 'aceptada').forEach((s) => lista.push({
    id: `bienvenida-${s.consorcio}`, tono: 'ok', icono: 'personas', prioridad: 2, titulo: `Te aceptaron en ${consorcioDe(s.consorcio)?.nombre ?? 'el consorcio'}`,
    texto: 'Firma los acuerdos para empezar a aportar.', etiqueta: 'Bienvenida', accion: 'Firmar', enlace: `solicitud.html?id=${s.consorcio}`, aviso: 'consorcios'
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
  const chats = estado.conversaciones.filter((c) => c.sinLeer);
  if (chats.length) {
    lista.push({
      id: `chat-${chats.map((c) => `${c.id}.${c.mensajes.length}`).join('-')}`, tono: 'info', icono: 'chat', grupo: 'novedad',
      titulo: chats.length === 1 ? `Mensaje nuevo de ${chats[0].titulo}` : `${chats.length} conversaciones con mensajes nuevos`,
      texto: chats.map((c) => c.titulo).join(', '), accion: 'Leer', enlace: chats.length === 1 ? `mensajes.html?con=${chats[0].id}` : 'mensajes.html'
    });
  }
  (estado.novedades ?? []).slice(0, 5).forEach((n) => lista.push({ ...n, tono: 'ok', icono: 'check', grupo: 'novedad' }));
  return lista;
}
