import 'server-only';
import { HttpError, str } from './api';
import { prisma } from './prisma';
import { borrarSiHuerfana, fotoValida } from './fotos';
import type { SucursalAdmin, SucursalPublica } from './admin-tipos';

type DatosSucursal = {
  nombre: string;
  telefono: string;
  direccion: string;
  comuna: string;
  latitud?: number | null;
  longitud?: number | null;
  imagen?: string | null;
  activo?: boolean;
};
type CambiosSucursal = Partial<DatosSucursal>;

const telefonoValido = (valor: unknown) => {
  if (typeof valor !== 'string' || !/^\+?[\d\s().-]+$/.test(valor.trim())) return null;
  const digitos = valor.replace(/\D/g, '');
  return /^\d{8,15}$/.test(digitos) ? digitos : null;
};

function coordenada(valor: unknown, min: number, max: number): number | null {
  if (valor === null || valor === '') return null;
  if (typeof valor !== 'number' && typeof valor !== 'string') return null;
  const numero = typeof valor === 'number' ? valor : valor.trim() === '' ? null : Number(valor);
  return numero !== null && Number.isFinite(numero) && numero >= min && numero <= max ? numero : null;
}

function leerSucursal(body: Record<string, unknown>, parcial: false): DatosSucursal;
function leerSucursal(body: Record<string, unknown>, parcial: true): CambiosSucursal;
function leerSucursal(body: Record<string, unknown>, parcial = false): CambiosSucursal {
  const datos: CambiosSucursal = {};
  if (!parcial || body.nombre !== undefined) {
    const nombre = str(body.nombre, 80);
    if (nombre.length < 2) throw new HttpError(400, 'Escribe el nombre de la sucursal.');
    datos.nombre = nombre;
  }
  if (!parcial || body.telefono !== undefined) {
    const telefono = telefonoValido(body.telefono);
    if (!telefono) throw new HttpError(400, 'El WhatsApp debe incluir el código de país y tener entre 8 y 15 dígitos.');
    datos.telefono = telefono;
  }
  if (!parcial || body.direccion !== undefined) {
    const direccion = str(body.direccion, 255);
    if (direccion.length < 4) throw new HttpError(400, 'Escribe la dirección de la sucursal.');
    datos.direccion = direccion;
  }
  if (!parcial || body.comuna !== undefined) {
    const comuna = str(body.comuna, 80);
    if (comuna.length < 2) throw new HttpError(400, 'Escribe la comuna de la sucursal.');
    datos.comuna = comuna;
  }
  if (!parcial || body.latitud !== undefined || body.longitud !== undefined) {
    const latitud = coordenada(body.latitud, -90, 90);
    const longitud = coordenada(body.longitud, -180, 180);
    const sinCoordenadas = (body.latitud === undefined || body.latitud === '' || body.latitud === null)
      && (body.longitud === undefined || body.longitud === '' || body.longitud === null);
    if (!sinCoordenadas && (latitud === null || longitud === null)) {
      throw new HttpError(400, 'Escribe una latitud entre -90 y 90 y una longitud entre -180 y 180.');
    }
    datos.latitud = sinCoordenadas ? null : latitud;
    datos.longitud = sinCoordenadas ? null : longitud;
  }
  if (!parcial || body.imagen !== undefined) {
    const imagen = body.imagen === null ? '' : str(body.imagen, 500);
    if (!fotoValida(imagen)) throw new HttpError(400, 'La imagen de la sucursal debe ser una ruta o URL válida.');
    datos.imagen = imagen || null;
  }
  if (body.activo !== undefined) {
    if (typeof body.activo !== 'boolean') throw new HttpError(400, 'Estado de sucursal inválido.');
    datos.activo = body.activo;
  }
  return datos;
}

export async function listarSucursalesPublicas(): Promise<SucursalPublica[]> {
  return prisma.sucursal.findMany({
    where: { activo: true },
    select: { id: true, nombre: true, telefono: true, direccion: true, comuna: true, latitud: true, longitud: true, imagen: true },
    orderBy: [{ orden: 'asc' }, { id: 'asc' }],
  });
}

export async function listarSucursalesAdmin(): Promise<SucursalAdmin[]> {
  return prisma.sucursal.findMany({
    select: { id: true, nombre: true, telefono: true, direccion: true, comuna: true, latitud: true, longitud: true, imagen: true, activo: true, orden: true },
    orderBy: [{ orden: 'asc' }, { id: 'asc' }],
  });
}

export async function crearSucursal(body: Record<string, unknown>): Promise<SucursalAdmin> {
  const datos = leerSucursal(body, false);
  const ultimo = await prisma.sucursal.aggregate({ _max: { orden: true } });
  return prisma.sucursal.create({
    data: { ...datos, orden: (ultimo._max.orden ?? 0) + 1 },
    select: { id: true, nombre: true, telefono: true, direccion: true, comuna: true, latitud: true, longitud: true, imagen: true, activo: true, orden: true },
  });
}

export async function actualizarSucursal(id: number, body: Record<string, unknown>): Promise<SucursalAdmin> {
  const actual = await prisma.sucursal.findUnique({ where: { id }, select: { id: true, activo: true, imagen: true } });
  if (!actual) throw new HttpError(404, 'La sucursal no existe.');
  const datos = leerSucursal(body, true);
  if (actual.activo && datos.activo === false) {
    const activas = await prisma.sucursal.count({ where: { activo: true } });
    if (activas <= 1) throw new HttpError(409, 'Debe quedar al menos una sucursal activa para recibir pedidos.');
  }
  const actualizada = await prisma.sucursal.update({
    where: { id },
    data: datos,
    select: { id: true, nombre: true, telefono: true, direccion: true, comuna: true, latitud: true, longitud: true, imagen: true, activo: true, orden: true },
  });
  if (datos.imagen !== undefined && datos.imagen !== actual.imagen) {
    await borrarSiHuerfana(actual.imagen);
  }
  return actualizada;
}
