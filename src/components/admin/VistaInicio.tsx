'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { estiloColorFondo, type ClaveInicio, type ContenidoInicio } from '@/lib/inicio-tipos';
import { ApiError, api, jsonInit, subirFoto, Tarjeta, type Toast } from './comun';
import EditorFoto from './EditorFoto';

type FotoPreparada = { blob: Blob; url: string };
type CampoInicio = { etiqueta?: string; titulo?: string; tituloAyuda?: string; subtitulo?: string; tamanoTextoAro?: string; colorFondo?: string; texto?: string; multilinea?: boolean; ayuda?: string; imagen?: boolean; alt?: boolean };

const CAMPOS: Record<ClaveInicio, CampoInicio> = {
  hero: { etiqueta: 'Título principal', titulo: 'Frase bajo el título', subtitulo: 'Texto que gira alrededor de la imagen', tamanoTextoAro: 'Tamaño del texto circular', colorFondo: 'Color de fondo de la portada', texto: 'Descripción', imagen: true, alt: true },
  ticker: { colorFondo: 'Color de la cinta', texto: 'Especialidades', multilinea: true, ayuda: 'Escribe una especialidad por línea. Se repiten en la cinta animada.' },
  favoritos: { etiqueta: 'Texto pequeño', titulo: 'Título de la sección', colorFondo: 'Color de fondo de favoritos' },
  carta: { etiqueta: 'Texto pequeño', titulo: 'Título de la sección', colorFondo: 'Color de fondo de la carta' },
  pasos: { etiqueta: 'Texto pequeño', titulo: 'Título de la sección', colorFondo: 'Color de fondo de la sección' },
  'paso-1': { titulo: 'Título del paso', texto: 'Descripción', colorFondo: 'Color de la tarjeta' },
  'paso-2': { titulo: 'Título del paso', texto: 'Descripción', colorFondo: 'Color de la tarjeta' },
  'paso-3': { titulo: 'Título del paso', texto: 'Descripción', colorFondo: 'Color de la tarjeta' },
  local: { etiqueta: 'Texto pequeño', titulo: 'Título (usa {sucursal})', tituloAyuda: 'El nombre se reemplaza automáticamente según la sucursal seleccionada.', texto: 'Descripción', imagen: true, alt: true, colorFondo: 'Color de fondo de la sección' },
  marca: { imagen: true, alt: true },
  pie: { texto: 'Frase bajo el nombre del local', colorFondo: 'Color de fondo del pie' },
};

function SelectorImagen({ imagen, alt, maxKB, disabled, onCambiar, onAlt }: {
  imagen: string; alt: string; maxKB: number; disabled: boolean;
  onCambiar: (foto: FotoPreparada | null) => void; onAlt: (alt: string) => void;
}) {
  const [fuente, setFuente] = useState<File | string | null>(null);

  return (
    <div className="adm-inicio__foto">
      <label className="adm-campo">Imagen de la sección
        <span className="adm-ayuda">La imagen se encuadra en formato cuadrado antes de publicarse.</span>
      </label>
      {imagen
        ? <img className="adm-inicio__miniatura" src={imagen} alt="Vista previa de la imagen" />
        : <div className="adm-inicio__sin-foto">Sin imagen seleccionada</div>}
      <div className="adm-inicio__acciones-foto">
        <label className="adm-btn">{imagen ? 'Cambiar imagen' : 'Subir imagen'}
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={disabled}
            onChange={(e: ChangeEvent<HTMLInputElement>) => { const archivo = e.target.files?.[0]; e.target.value = ''; if (archivo) setFuente(archivo); }} />
        </label>
        {imagen && <button className="adm-btn" type="button" disabled={disabled} onClick={() => onCambiar(null)}>Quitar imagen</button>}
        {imagen && <button className="adm-btn" type="button" disabled={disabled} onClick={() => setFuente(imagen)}>Editar encuadre</button>}
      </div>
      <label className="adm-campo">Texto alternativo
        <input className="adm-input" maxLength={255} value={alt} disabled={disabled} onChange={(e) => onAlt(e.target.value)} />
      </label>
      {fuente && <EditorFoto fuente={fuente} maxKB={maxKB} titulo="Editar imagen de portada"
        onCerrar={() => setFuente(null)}
        onListo={(foto) => { onCambiar(foto); setFuente(null); }} />}
    </div>
  );
}

export default function VistaInicio({ contenido, maxKB, toast, onSesionVencida }: {
  contenido: ContenidoInicio[]; maxKB: number; toast: Toast; onSesionVencida: () => void;
}) {
  const [borradores, setBorradores] = useState(contenido);
  const [guardado, setGuardado] = useState(contenido);
  const [clave, setClave] = useState<ClaveInicio>('hero');
  const [fotos, setFotos] = useState<Partial<Record<ClaveInicio, FotoPreparada>>>({});
  const [ocupado, setOcupado] = useState(false);
  const urls = useRef(new Set<string>());
  const actual = borradores.find((seccion) => seccion.clave === clave)!;
  const original = guardado.find((seccion) => seccion.clave === clave)!;
  const definicion = CAMPOS[clave];
  const cambios = JSON.stringify(actual) !== JSON.stringify(original);

  useEffect(() => () => { urls.current.forEach((url) => URL.revokeObjectURL(url)); }, []);

  function cambiar(campo: keyof ContenidoInicio, valor: string) {
    setBorradores((lista) => lista.map((seccion) => seccion.clave === clave ? { ...seccion, [campo]: valor } : seccion));
  }

  function cambiarTamanoTextoAro(valor: number) {
    setBorradores((lista) => lista.map((seccion) => seccion.clave === clave ? { ...seccion, tamanoTextoAro: valor } : seccion));
  }

  function cambiarFoto(foto: FotoPreparada | null) {
    const anterior = fotos[clave];
    if (anterior) {
      URL.revokeObjectURL(anterior.url);
      urls.current.delete(anterior.url);
    }
    if (foto) {
      urls.current.add(foto.url);
      setFotos((actuales) => ({ ...actuales, [clave]: foto }));
      cambiar('imagen', foto.url);
    } else {
      setFotos((actuales) => { const nuevas = { ...actuales }; delete nuevas[clave]; return nuevas; });
      cambiar('imagen', '');
    }
  }

  async function guardarCambios() {
    if (!cambios || ocupado) return;
    setOcupado(true);
    try {
      const foto = fotos[clave];
      const imagen = foto ? await subirFoto(foto.blob) : actual.imagen;
      const actualizado = await api<ContenidoInicio>('/api/admin/inicio', jsonInit('PATCH', { ...actual, imagen }));
      const nuevo = { ...actualizado, imagen };
      setBorradores((lista) => lista.map((seccion) => seccion.clave === clave ? nuevo : seccion));
      setGuardado((lista) => lista.map((seccion) => seccion.clave === clave ? nuevo : seccion));
      if (foto) {
        URL.revokeObjectURL(foto.url);
        urls.current.delete(foto.url);
        setFotos((actuales) => { const nuevas = { ...actuales }; delete nuevas[clave]; return nuevas; });
      }
      toast(`Se guardaron los cambios de ${actualizado.nombre}.`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onSesionVencida();
      toast(e instanceof Error && e.message ? e.message : 'No se pudieron guardar los cambios.', 'error');
    } finally { setOcupado(false); }
  }

  return (
    <section className="adm-inicio" aria-label="Edición de pantalla principal">
      <nav className="adm-inicio__secciones" aria-label="Secciones de la portada">
        <p>Secciones de la portada</p>
        {borradores.map((seccion) => {
          const pendiente = JSON.stringify(seccion) !== JSON.stringify(guardado.find((x) => x.clave === seccion.clave));
          return (
            <button key={seccion.clave} type="button" className={clave === seccion.clave ? 'is-active' : ''}
              aria-current={clave === seccion.clave ? 'page' : undefined} onClick={() => setClave(seccion.clave)}>
              <span>{seccion.nombre}</span><small>{pendiente ? 'Sin guardar' : seccion.imagen ? 'Texto e imagen' : 'Texto'}</small>
            </button>
          );
        })}
      </nav>

      <div className="adm-inicio__contenido">
        <Tarjeta titulo={actual.nombre} sub="Edita esta sección y revisa cómo quedará antes de guardar." className="adm-inicio__tarjeta">
          <div className="adm-inicio__grid">
            <div className="adm-inicio__campos">
              {definicion.etiqueta && <label className="adm-campo">{definicion.etiqueta}
                <input className="adm-input" maxLength={120} value={actual.etiqueta} disabled={ocupado} onChange={(e) => cambiar('etiqueta', e.target.value)} />
              </label>}
              {definicion.titulo && <label className="adm-campo">{definicion.titulo}
                <input className="adm-input" maxLength={240} value={actual.titulo} disabled={ocupado} onChange={(e) => cambiar('titulo', e.target.value)} />
                {definicion.tituloAyuda && <small className="adm-ayuda">{definicion.tituloAyuda}</small>}
              </label>}
              {definicion.subtitulo && <label className="adm-campo">{definicion.subtitulo}
                <input className="adm-input" maxLength={240} value={actual.subtitulo} disabled={ocupado} onChange={(e) => cambiar('subtitulo', e.target.value)} />
                <small className="adm-ayuda">Este mensaje se repite alrededor de la foto principal.</small>
              </label>}
              {definicion.tamanoTextoAro && <label className="adm-campo adm-inicio__tamano">{definicion.tamanoTextoAro}
                <span className="adm-inicio__tamano-valor"><input className="adm-inicio__rango" type="range" min={14} max={26} step={1} value={actual.tamanoTextoAro} disabled={ocupado}
                  onChange={(e) => cambiarTamanoTextoAro(Number(e.target.value))} /><output>{actual.tamanoTextoAro}px</output></span>
                <small className="adm-ayuda">Ajusta el tamaño sin que el texto se salga del aro.</small>
              </label>}
              {definicion.colorFondo && <label className="adm-campo adm-inicio__color">{definicion.colorFondo}
                <span className="adm-inicio__color-valor">
                  <input type="color" value={actual.colorFondo} disabled={ocupado} onChange={(e) => cambiar('colorFondo', e.target.value)} />
                  <output>{actual.colorFondo.toUpperCase()}</output>
                </span>
                <small className="adm-ayuda">El texto cambia automáticamente a un tono legible.</small>
              </label>}
              {definicion.texto && <label className="adm-campo">{definicion.texto}
                {definicion.multilinea
                  ? <textarea className="adm-input" rows={8} maxLength={2000} value={actual.texto} disabled={ocupado} onChange={(e) => cambiar('texto', e.target.value)} />
                  : <textarea className="adm-input" rows={4} maxLength={2000} value={actual.texto} disabled={ocupado} onChange={(e) => cambiar('texto', e.target.value)} />}
                {definicion.ayuda && <small className="adm-ayuda">{definicion.ayuda}</small>}
              </label>}
              {definicion.imagen && <SelectorImagen imagen={actual.imagen} alt={actual.alt} maxKB={maxKB} disabled={ocupado}
                onCambiar={cambiarFoto} onAlt={(alt) => cambiar('alt', alt)} />}
            </div>

            <aside className="adm-inicio__preview" style={estiloColorFondo(actual.colorFondo)} aria-label="Vista previa del contenido">
              <p>Vista previa</p>
              {actual.imagen && <img src={actual.imagen} alt="" />}
              {clave === 'hero' && actual.subtitulo && <p className="adm-inicio__preview-arco" style={{ fontSize: `${actual.tamanoTextoAro}px` }}>{actual.subtitulo}</p>}
              {clave === 'hero' ? (
                <><h3>{actual.etiqueta}</h3><p className="adm-inicio__preview-lema">{actual.titulo}</p></>
              ) : (
                <>{actual.etiqueta && <small>{actual.etiqueta}</small>}{actual.titulo && <h3>{actual.titulo.replaceAll('{sucursal}', 'Sucursal Centro')}</h3>}</>
              )}
              {actual.texto && <p className={clave === 'ticker' ? 'adm-inicio__preview-lista' : ''}>{actual.texto}</p>}
            </aside>
          </div>

          <footer className="adm-inicio__pie">
            <span>{cambios ? 'Tienes cambios sin guardar.' : 'Esta sección está actualizada.'}</span>
            <button className="btn btn-brasa" type="button" disabled={!cambios || ocupado} onClick={() => void guardarCambios()}>
              {ocupado ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </footer>
        </Tarjeta>
      </div>
    </section>
  );
}