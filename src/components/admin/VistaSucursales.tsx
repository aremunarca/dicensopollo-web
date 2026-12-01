'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { SucursalAdmin } from '@/lib/admin-tipos';
import { ApiError, api, jsonInit, subirFoto, Tarjeta, type Toast } from './comun';
import EditorFoto from './EditorFoto';

type DatosSucursal = { nombre: string; telefono: string; direccion: string; comuna: string; latitud: string; longitud: string; imagen: string };
type FotoPreparada = { blob: Blob; url: string };
const VACIO: DatosSucursal = { nombre: '', telefono: '', direccion: '', comuna: '', latitud: '', longitud: '', imagen: '' };
const datosDe = (s: SucursalAdmin): DatosSucursal => ({
  nombre: s.nombre, telefono: s.telefono, direccion: s.direccion, comuna: s.comuna,
  latitud: s.latitud?.toString() ?? '', longitud: s.longitud?.toString() ?? '', imagen: s.imagen ?? '',
});
const revocarFoto = (foto: FotoPreparada | null) => { if (foto) URL.revokeObjectURL(foto.url); };

function SelectorFotoSucursal({ imagen, maxKB, disabled, onCambiar }: {
  imagen: string;
  maxKB: number;
  disabled?: boolean;
  onCambiar: (foto: FotoPreparada | null) => void;
}) {
  const [fuente, setFuente] = useState<File | string | null>(null);

  return (
    <div className="adm-campo adm-sucursal-foto-campo">
      <span>Imagen de la sucursal</span>
      {imagen
        ? <img className="adm-sucursal-foto" src={imagen} alt="Vista previa de la sucursal" />
        : <span className="adm-ayuda">Sin imagen: se mostrará la foto general del local.</span>}
      <div className="adm-sucursal-acciones">
        <label className="adm-btn">{imagen ? 'Cambiar imagen' : 'Subir imagen'}
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={disabled}
            onChange={(e) => { const archivo = e.target.files?.[0]; e.target.value = ''; if (archivo) setFuente(archivo); }} />
        </label>
        {imagen && <button className="adm-btn" type="button" disabled={disabled} onClick={() => onCambiar(null)}>Quitar imagen</button>}
        {imagen && <button className="adm-btn" type="button" disabled={disabled} onClick={() => setFuente(imagen)}>Editar imagen</button>}
      </div>
      {fuente && <EditorFoto fuente={fuente} maxKB={maxKB} titulo="Imagen de la sucursal"
        onCerrar={() => setFuente(null)}
        onListo={(foto) => { onCambiar(foto); setFuente(null); }} />}
    </div>
  );
}

export default function VistaSucursales({ maxKB, toast, onSesionVencida }: { maxKB: number; toast: Toast; onSesionVencida: () => void }) {
  const [sucursales, setSucursales] = useState<SucursalAdmin[] | null>(null);
  const [form, setForm] = useState(VACIO);
  const [fotoNueva, setFotoNueva] = useState<FotoPreparada | null>(null);
  const [editando, setEditando] = useState<number | null>(null);
  const [edicion, setEdicion] = useState<DatosSucursal>(VACIO);
  const [fotoEdicion, setFotoEdicion] = useState<{ id: number; foto: FotoPreparada | null } | null>(null);
  const [ocupado, setOcupado] = useState<number | 'nueva' | null>(null);

  const fallar = useCallback((e: unknown, mensaje: string) => {
    if (e instanceof ApiError && e.status === 401) onSesionVencida();
    toast(e instanceof Error && e.message ? e.message : mensaje, 'error');
  }, [onSesionVencida, toast]);

  useEffect(() => {
    api<SucursalAdmin[]>('/api/admin/sucursales').then(setSucursales).catch((e) => fallar(e, 'No se pudieron cargar las sucursales.'));
  }, [fallar]);

  function cambiarFotoNueva(foto: FotoPreparada | null) {
    revocarFoto(fotoNueva);
    setFotoNueva(foto);
    setForm((actual) => ({ ...actual, imagen: foto?.url ?? '' }));
  }

  function cambiarFotoEdicion(id: number, foto: FotoPreparada | null) {
    if (fotoEdicion?.id === id) revocarFoto(fotoEdicion.foto);
    setFotoEdicion({ id, foto });
    setEdicion((actual) => ({ ...actual, imagen: foto?.url ?? '' }));
  }

  function empezarEdicion(sucursal: SucursalAdmin) {
    revocarFoto(fotoEdicion?.foto ?? null);
    setEditando(sucursal.id);
    setEdicion(datosDe(sucursal));
    setFotoEdicion({ id: sucursal.id, foto: null });
  }

  function cancelarEdicion() {
    revocarFoto(fotoEdicion?.foto ?? null);
    setFotoEdicion(null);
    setEditando(null);
  }

  async function crear(e: FormEvent) {
    e.preventDefault();
    if (ocupado) return;
    setOcupado('nueva');
    try {
      const imagen = fotoNueva ? await subirFoto(fotoNueva.blob) : form.imagen;
      const nueva = await api<SucursalAdmin>('/api/admin/sucursales', jsonInit('POST', { ...form, imagen }));
      setSucursales((l) => [...(l ?? []), nueva]);
      setForm(VACIO);
      revocarFoto(fotoNueva);
      setFotoNueva(null);
      toast(`Sucursal "${nueva.nombre}" creada.`);
    } catch (err) { fallar(err, 'No se pudo crear la sucursal.'); }
    finally { setOcupado(null); }
  }

  async function guardar(id: number) {
    setOcupado(id);
    try {
      const pendiente = fotoEdicion?.id === id ? fotoEdicion.foto : null;
      const imagen = pendiente ? await subirFoto(pendiente.blob) : edicion.imagen;
      const actualizada = await api<SucursalAdmin>(`/api/admin/sucursales/${id}`, jsonInit('PATCH', { ...edicion, imagen }));
      setSucursales((l) => l?.map((s) => s.id === id ? actualizada : s) ?? l);
      revocarFoto(pendiente);
      setFotoEdicion(null);
      setEditando(null);
      toast(`Sucursal "${actualizada.nombre}" actualizada.`);
    } catch (err) { fallar(err, 'No se pudo actualizar la sucursal.'); }
    finally { setOcupado(null); }
  }

  async function cambiarEstado(s: SucursalAdmin) {
    setOcupado(s.id);
    try {
      const actualizada = await api<SucursalAdmin>(`/api/admin/sucursales/${s.id}`, jsonInit('PATCH', { activo: !s.activo }));
      setSucursales((l) => l?.map((x) => x.id === s.id ? actualizada : x) ?? l);
      toast(`Sucursal "${s.nombre}" ${s.activo ? 'desactivada' : 'activada'}.`);
    } catch (err) { fallar(err, 'No se pudo cambiar el estado de la sucursal.'); }
    finally { setOcupado(null); }
  }

  return (
    <section className="adm-sucursales" aria-label="Sucursales">
      <Tarjeta titulo="Sucursales registradas" sub="Cada sucursal recibe los pedidos en su propio WhatsApp">
        {!sucursales ? <p className="adm-vacio-s">Cargando sucursales…</p> : !sucursales.length ? (
          <p className="adm-vacio-s">Aún no hay sucursales registradas.</p>
        ) : (
          <ul className="adm-lista-sucursales">
            {sucursales.map((s) => (
              <li key={s.id} className={!s.activo ? 'is-inactivo' : ''}>
                {editando === s.id ? (
                  <div className="adm-sucursal-edicion">
                    <label className="adm-campo">Nombre
                      <input className="adm-input" maxLength={80} value={edicion.nombre} onChange={(e) => setEdicion({ ...edicion, nombre: e.target.value })} />
                    </label>
                    <label className="adm-campo">WhatsApp con código de país
                      <input className="adm-input" type="tel" inputMode="tel" placeholder="56912345678" maxLength={24} value={edicion.telefono} onChange={(e) => setEdicion({ ...edicion, telefono: e.target.value })} />
                    </label>
                    <label className="adm-campo">Dirección
                      <input className="adm-input" maxLength={255} value={edicion.direccion} onChange={(e) => setEdicion({ ...edicion, direccion: e.target.value })} />
                    </label>
                    <label className="adm-campo">Comuna
                      <input className="adm-input" maxLength={80} value={edicion.comuna} onChange={(e) => setEdicion({ ...edicion, comuna: e.target.value })} />
                    </label>
                    <label className="adm-campo">Latitud
                      <input className="adm-input" type="number" step="any" min="-90" max="90" placeholder="-33.426" value={edicion.latitud} onChange={(e) => setEdicion({ ...edicion, latitud: e.target.value })} />
                    </label>
                    <label className="adm-campo">Longitud
                      <input className="adm-input" type="number" step="any" min="-180" max="180" placeholder="-70.699" value={edicion.longitud} onChange={(e) => setEdicion({ ...edicion, longitud: e.target.value })} />
                    </label>
                    <SelectorFotoSucursal imagen={edicion.imagen} maxKB={maxKB} disabled={ocupado === s.id} onCambiar={(foto) => cambiarFotoEdicion(s.id, foto)} />
                    <div className="adm-sucursal-acciones">
                      <button className="btn btn-brasa" type="button" disabled={ocupado === s.id} onClick={() => void guardar(s.id)}>Guardar</button>
                      <button className="adm-btn" type="button" onClick={cancelarEdicion}>Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <>
                    {s.imagen && <img className="adm-sucursal-miniatura" src={s.imagen} alt="" />}
                    <span className="adm-sucursal-info">
                      <b>{s.nombre} {!s.activo && <em>· desactivada</em>}</b>
                      <small>{s.direccion}, {s.comuna}</small>
                      <small>WhatsApp: +{s.telefono}</small>
                      <small>Coordenadas: {s.latitud !== null && s.longitud !== null ? `${s.latitud}, ${s.longitud}` : 'Sin configurar'}</small>
                    </span>
                    <div className="adm-sucursal-acciones">
                      <button className="adm-btn" type="button" onClick={() => empezarEdicion(s)}>Editar</button>
                      <button className="adm-btn" type="button" disabled={ocupado === s.id} onClick={() => void cambiarEstado(s)}>{s.activo ? 'Desactivar' : 'Activar'}</button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <form className="adm-card adm-form" onSubmit={crear}>
        <header><h3>Nueva sucursal</h3><span>WhatsApp en formato internacional, incluyendo el código de país</span></header>
        <label className="adm-campo">Nombre
          <input className="adm-input" required minLength={2} maxLength={80} placeholder="Ej.: Sucursal Centro" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
        </label>
        <label className="adm-campo">WhatsApp con código de país
          <input className="adm-input" required type="tel" inputMode="tel" placeholder="56912345678" maxLength={24} value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
        </label>
        <label className="adm-campo">Dirección
          <input className="adm-input" required minLength={4} maxLength={255} placeholder="Calle y número" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
        </label>
        <label className="adm-campo">Comuna
          <input className="adm-input" required minLength={2} maxLength={80} placeholder="Comuna" value={form.comuna} onChange={(e) => setForm({ ...form, comuna: e.target.value })} />
        </label>
        <label className="adm-campo">Latitud
          <input className="adm-input" type="number" step="any" min="-90" max="90" placeholder="-33.426" value={form.latitud} onChange={(e) => setForm({ ...form, latitud: e.target.value })} />
        </label>
        <label className="adm-campo">Longitud
          <input className="adm-input" type="number" step="any" min="-180" max="180" placeholder="-70.699" value={form.longitud} onChange={(e) => setForm({ ...form, longitud: e.target.value })} />
        </label>
        <SelectorFotoSucursal imagen={form.imagen} maxKB={maxKB} disabled={ocupado !== null} onCambiar={cambiarFotoNueva} />
        <button className="btn btn-brasa" type="submit" disabled={ocupado !== null}>{ocupado === 'nueva' ? 'Creando…' : 'Crear sucursal'}</button>
      </form>
    </section>
  );
}
