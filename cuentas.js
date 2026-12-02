// ------ datos de las cuentas y validaciones ------
// OJO: todavia no hay servidor, las cuentas se guardan en el navegador (localStorage).
// Sirve para la demostración; en producción esto lo tiene que hacer un backend.

const CLAVE_CUENTAS = 'nexo.cuentas';
const CLAVE_SESION = 'nexo.sesion';

function leer(almacen, nombre, porDefecto) {
  try {
    return JSON.parse(almacen.getItem(nombre)) ?? porDefecto;
  } catch {
    return porDefecto;
  }
}

function guardar(almacen, nombre, valor) {
  almacen.setItem(nombre, JSON.stringify(valor));
}

// ------ normalizar lo que escribe el usuario ------
function limpiarCorreo(valor) {
  return valor.trim().toLowerCase();
}

function limpiarCelular(valor) {
  const numero = valor.replace(/[\s\-().]/g, '').replace(/^\+/, '');
  // un celular peruano con o sin el 51 es el mismo
  return /^519\d{8}$/.test(numero) ? numero.slice(2) : numero;
}

function limpiarIdentificador(valor) {
  return valor.includes('@') ? limpiarCorreo(valor) : limpiarCelular(valor);
}

// ------ validaciones: devuelven el mensaje de error o '' si está bien ------
const esCorreo = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
const esCelular = (v) => /^\+?[\d\s\-().]+$/.test(v.trim()) && /^\d{9,15}$/.test(limpiarCelular(v));

// el ultimo digito del RUC es de control (modulo 11)
function rucValido(ruc) {
  if (!/^(10|15|17|20)\d{9}$/.test(ruc)) return false;
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = pesos.reduce((total, peso, i) => total + peso * Number(ruc[i]), 0);
  const control = (11 - (suma % 11)) % 10;
  return control === Number(ruc[10]);
}

const validadores = {
  identificador(v) {
    if (!v.trim()) return 'Escribe tu correo o celular.';
    if (v.includes('@')) return esCorreo(v) ? '' : 'Revisa el correo, por ejemplo nombre@empresa.com.';
    return esCelular(v) ? '' : 'Escribe un correo válido o un celular de al menos 9 dígitos.';
  },
  correo(v) {
    if (!v.trim()) return 'Escribe tu correo.';
    return esCorreo(v) ? '' : 'Revisa el correo, por ejemplo nombre@empresa.com.';
  },
  celular(v) {
    if (!v.trim()) return 'Escribe tu celular.';
    return esCelular(v) ? '' : 'El celular debe tener entre 9 y 15 dígitos.';
  },
  nombre(v) {
    const limpio = v.trim();
    if (!limpio) return 'Escribe tus nombres y apellidos.';
    if (!/^[\p{L}' .-]+$/u.test(limpio)) return 'Usa solo letras.';
    return limpio.split(/\s+/).length >= 2 ? '' : 'Incluye al menos un nombre y un apellido.';
  },
  empresa(v) {
    return v.trim().length >= 3 ? '' : 'Escribe la razón social (mínimo 3 caracteres).';
  },
  pais(v) {
    return v ? '' : 'Selecciona tu país.';
  },
  rubro(v) {
    return v.trim().length >= 3 ? '' : 'Indica tu rubro, por ejemplo Agricultura.';
  },
  ruc(v) {
    if (!/^\d{11}$/.test(v.trim())) return 'El RUC tiene 11 dígitos.';
    return rucValido(v.trim()) ? '' : 'Ese RUC no es válido, revisa los dígitos.';
  },
  clave(v) {
    const faltan = [];
    if (v.length < 8) faltan.push('8 caracteres');
    if (!/\p{L}/u.test(v)) faltan.push('una letra');
    if (!/\d/.test(v)) faltan.push('un número');
    if (!/[^\p{L}\d\s]/u.test(v)) faltan.push('un símbolo');
    return faltan.length ? `Falta: ${faltan.join(', ')}.` : '';
  },
  requerido(v) {
    return v ? '' : 'Escribe tu contraseña.';
  }
};

// ------ contraseñas: nunca se guardan en texto plano ------
function aHex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function crearSal() {
  return aHex(crypto.getRandomValues(new Uint8Array(16)));
}

async function cifrar(clave, sal) {
  const texto = new TextEncoder().encode(clave);
  // crypto.subtle solo existe en https, localhost o archivo local
  if (!crypto.subtle) {
    let h = 2166136261;
    for (const c of sal + clave) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return 'simple-' + (h >>> 0).toString(16);
  }
  const base = await crypto.subtle.importKey('raw', texto, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 100000 }, base, 256);
  return aHex(bits);
}

// ------ cuentas ------
const leerCuentas = () => leer(localStorage, CLAVE_CUENTAS, []);

function buscarCuenta(perfil, identificador) {
  const id = limpiarIdentificador(identificador);
  return leerCuentas().find((c) => c.perfil === perfil && (c.correo === id || c.celular === id));
}

function agregarCuenta(cuenta) {
  guardar(localStorage, CLAVE_CUENTAS, [...leerCuentas(), cuenta]);
}

function actualizarCuenta(id, cambios) {
  guardar(localStorage, CLAVE_CUENTAS, leerCuentas().map((c) => (c.id === id ? { ...c, ...cambios } : c)));
}

// ------ sesión: con "Recordarme" dura hasta cerrar sesión, sin él hasta cerrar la pestaña ------
function iniciarSesion(cuenta, recordar) {
  cerrarSesion();
  guardar(recordar ? localStorage : sessionStorage, CLAVE_SESION, cuenta.id);
}

function cuentaActual() {
  const id = leer(sessionStorage, CLAVE_SESION, null) ?? leer(localStorage, CLAVE_SESION, null);
  return leerCuentas().find((c) => c.id === id) ?? null;
}

function cerrarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
  localStorage.removeItem(CLAVE_SESION);
}

// ------ código de verificación (vence en 10 minutos) ------
function nuevoCodigo() {
  const numero = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return {
    valor: String(numero).padStart(6, '0'),
    vence: Date.now() + 10 * 60 * 1000,
    reenviarDesde: Date.now() + 45 * 1000,
    intentos: 0
  };
}

// devuelve '' si el código es correcto
function revisarCodigo(codigo, escrito) {
  if (escrito.length < 6) return 'Completa los 6 dígitos.';
  if (Date.now() > codigo.vence) return 'El código venció, pide uno nuevo.';
  if (codigo.intentos >= 5) return 'Demasiados intentos, pide un código nuevo.';
  if (escrito !== codigo.valor) {
    codigo.intentos += 1;
    return 'El código no coincide.';
  }
  return '';
}
