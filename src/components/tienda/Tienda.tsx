'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CONFIG, DIRECCION_COMPLETA, MAPA_EMBED, MAPA_LINK, WA_DEFAULT, fmt, linkWa, type ProductoCarta } from '@/lib/config';
import { norm } from '@/lib/texto';
import type { SucursalPublica } from '@/lib/admin-tipos';
import { contenidoInicioPorClave, estiloColorFondo, type ContenidoInicio } from '@/lib/inicio-tipos';
import Tarjeta from './Tarjeta';
import Comanda, { type Linea } from './Comanda';

const CLAVE_COMANDA = 'dc_comanda_v1';
// Chispas de la portada (posiciones fijas para que el servidor y el navegador dibujen lo mismo)
const CHISPAS = [8, 15, 23, 31, 38, 46, 52, 61, 67, 74, 81, 88, 93, 97].map((x, i) => ({ x, d: (i * 0.73) % 6, t: 5 + ((i * 1.7) % 4), s: 3 + (i % 3) * 2 }));

const IconoWa = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z" />
  </svg>
);
const IconoBolsa = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 10V6a3 3 0 0 1 6 0v4" />
  </svg>
);
const IconoTienda = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 10h18l-1.5-6h-15L3 10Z" /><path d="M5 10v10h14V10M9 20v-6h6v6" /><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
  </svg>
);

/** La carta online de Dicenso Pollo. */
export default function Tienda({ productos, sucursales, contenido }: { productos: ProductoCarta[]; sucursales: SucursalPublica[]; contenido: ContenidoInicio[] }) {
  const secciones = contenidoInicioPorClave(contenido);
  const especialidades = secciones.ticker.texto.split('\n').map((texto) => texto.trim()).filter(Boolean);
  const [comanda, setComanda] = useState<Map<number, number>>(new Map());
  const [abierta, setAbierta] = useState(false);
  const [q, setQ] = useState('');
  const [activa, setActiva] = useState('');
  const [sucursalId, setSucursalId] = useState(String(sucursales[0]?.id ?? ''));
  const [listaSucursalesAbierta, setListaSucursalesAbierta] = useState(false);
  const [toast, setToast] = useState({ txt: '', on: false });
  const [pulso, setPulso] = useState(0);
  const [vistaPrevia, setVistaPrevia] = useState<{ img: string; nombre: string } | null>(null);
  const timerToast = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dialogVistaPrevia = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogVistaPrevia.current;
    if (!dialog) return;
    if (vistaPrevia && !dialog.open) dialog.showModal();
    else if (!vistaPrevia && dialog.open) dialog.close();
  }, [vistaPrevia]);
  useEffect(() => {
    if (!vistaPrevia) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, [vistaPrevia]);
  const sucursalSeleccionada = sucursales.find((s) => s.id === Number(sucursalId)) ?? sucursales[0];
  const tituloLocal = secciones.local.titulo
    .replaceAll('{sucursal}', sucursalSeleccionada?.nombre ?? '')
    .replace(/\s+en\s*$/, '')
    .trim();
  const telefonoSucursal = sucursalSeleccionada?.telefono ?? CONFIG.whatsapp;
  const telefonoVisible = sucursalSeleccionada
    ? sucursalSeleccionada.telefono.startsWith('56') && sucursalSeleccionada.telefono.length === 11
      ? `+56 ${sucursalSeleccionada.telefono[2]} ${sucursalSeleccionada.telefono.slice(3, 7)} ${sucursalSeleccionada.telefono.slice(7)}`
      : `+${sucursalSeleccionada.telefono}`
    : CONFIG.telefonoVisible;
  const direccionSucursal = sucursalSeleccionada
    ? `${sucursalSeleccionada.direccion}, ${sucursalSeleccionada.comuna}`
    : DIRECCION_COMPLETA;
  const coordenadas = sucursalSeleccionada && sucursalSeleccionada.latitud !== null && sucursalSeleccionada.longitud !== null
    ? `${sucursalSeleccionada.latitud},${sucursalSeleccionada.longitud}`
    : null;
  const consultaMapa = sucursalSeleccionada
    ? coordenadas ?? `${sucursalSeleccionada.nombre}, ${sucursalSeleccionada.direccion}, ${sucursalSeleccionada.comuna}, Chile`
    : `${CONFIG.nombre}, ${CONFIG.direccion}, ${CONFIG.comuna}, Chile`;
  const mapaEmbed = sucursalSeleccionada
    ? `https://www.google.com/maps?q=${encodeURIComponent(consultaMapa)}&output=embed`
    : MAPA_EMBED;
  const mapaLink = sucursalSeleccionada
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consultaMapa)}`
    : MAPA_LINK;

  const porVariante = useMemo(() => {
    const m = new Map<number, { p: ProductoCarta; o: ProductoCarta['opciones'][number] }>();
    for (const p of productos) for (const o of p.opciones) m.set(o.id, { p, o });
    return m;
  }, [productos]);
  const categorias = useMemo(() => [...new Set(productos.map((p) => p.categoria))], [productos]);
  const destacados = productos.filter((p) => p.destacado);
  const estrella = productos.find((p) => p.slug === 'pollo-asado') ?? destacados[0] ?? productos[0];
  const precioEstrella = estrella ? Math.max(...estrella.opciones.map((o) => o.precio)) : 0;
  const opEstrella = estrella?.opciones.find((o) => o.precio === precioEstrella);
  const mostrarVistaPrevia = (img: string, nombre: string) => setVistaPrevia({ img, nombre });

  // Comanda guardada en este equipo
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE_COMANDA) ?? '[]') as [number, number][];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- se lee una vez al montar (localStorage no existe en el servidor)
      if (Array.isArray(g)) setComanda(new Map(g.filter(([id, n]) => porVariante.has(id) && !porVariante.get(id)!.p.agotado && n > 0)));
    } catch { /* datos dañados: se ignoran */ }
  }, [porVariante]);
  const guardar = (m: Map<number, number>) => {
    setComanda(m);
    localStorage.setItem(CLAVE_COMANDA, JSON.stringify([...m]));
  };

  const avisar = (txt: string) => {
    setToast({ txt, on: true });
    clearTimeout(timerToast.current);
    timerToast.current = setTimeout(() => setToast((t) => ({ ...t, on: false })), 2200);
  };

  const agregar = (id: number, qty: number) => {
    const m = new Map(comanda);
    m.set(id, Math.min(99, (m.get(id) ?? 0) + qty));
    guardar(m);
    setPulso((n) => n + 1);
    const x = porVariante.get(id);
    if (x) avisar(`${qty} × ${x.p.nombre}${x.o.nombre ? ` (${x.o.nombre})` : ''} a la comanda`);
  };
  const cantidad = (id: number, qty: number) => {
    const m = new Map(comanda);
    if (qty <= 0) m.delete(id); else m.set(id, Math.min(99, qty));
    guardar(m);
  };
  const vaciar = useCallback(() => { setComanda(new Map()); localStorage.removeItem(CLAVE_COMANDA); }, []);
  const cerrar = useCallback(() => setAbierta(false), []);

  const lineas: Linea[] = [...comanda].flatMap(([id, qty]) => {
    const x = porVariante.get(id);
    return x ? [{ id, qty, nombre: x.p.nombre, opcion: x.o.nombre, precio: x.o.precio, img: x.p.img }] : [];
  });
  const unidades = lineas.reduce((s, l) => s + l.qty, 0);
  const total = lineas.reduce((s, l) => s + l.qty * l.precio, 0);

  // Búsqueda (nombre, descripción, opciones o categoría; sin acentos)
  const palabras = norm(q.trim()).split(/\s+/).filter(Boolean);
  const encontrados = palabras.length
    ? productos.filter((p) => {
      const txt = norm(`${p.nombre} ${p.descripcion} ${p.categoria} ${p.opciones.map((o) => `${o.nombre ?? ''} ${o.detalle ?? ''}`).join(' ')}`);
      return palabras.every((w) => txt.includes(w));
    })
    : null;

  // Sección visible de la carta (para resaltar su pestaña)
  const buscando = encontrados !== null;
  useEffect(() => {
    if (buscando) return;
    const obs = new IntersectionObserver((entradas) => {
      const vis = entradas.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setActiva(vis.target.id);
    }, { rootMargin: '-140px 0px -60% 0px' });
    document.querySelectorAll('.seccion-carta').forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, [buscando]);
  const idCat = (c: string) => `c-${norm(c).replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <>
      <header className="cab">
        <div className="wrap cab__in">
          <a className="cab__marca" href="#inicio" aria-label={`${CONFIG.nombre}, inicio`}>
            <img src={secciones.marca.imagen || '/marca/logo-dicenso.webp'} alt={secciones.marca.alt} width={48} height={48} />
            <span>Dicenso<b>Pollo</b></span>
          </a>
          <nav className="cab__nav" aria-label="Secciones">
            <a href="#carta">Carta</a>
            {destacados.length > 0 && <a href="#favoritos">Favoritos</a>}
            <a href="#local">Ubicación</a>
          </nav>
          <div className="cab__sucursales">
            <button
              type="button"
              className="cab__sucursales-btn"
              aria-expanded={listaSucursalesAbierta}
              aria-controls="lista-sucursales"
              onClick={() => setListaSucursalesAbierta((abierta) => !abierta)}
            >
              <IconoTienda />
              <span className="cab__sucursales-txt">{sucursalSeleccionada?.nombre ?? 'Sucursales'}</span>
            </button>
            {listaSucursalesAbierta && (
              <div className="cab__sucursales-lista" id="lista-sucursales" aria-label="Selecciona una sucursal">
                {sucursales.map((sucursal) => (
                  <button
                    key={sucursal.id}
                    type="button"
                    className={sucursal.id === sucursalSeleccionada?.id ? 'is-on' : ''}
                    aria-pressed={sucursal.id === sucursalSeleccionada?.id}
                    onClick={() => {
                      setSucursalId(String(sucursal.id));
                      setListaSucursalesAbierta(false);
                    }}
                  >
                    <b>{sucursal.nombre}</b>
                    <span>{sucursal.direccion}, {sucursal.comuna}</span>
                  </button>
                ))}
                {!sucursales.length && <p>No hay sucursales activas disponibles.</p>}
              </div>
            )}
          </div>
          <button type="button" key={pulso} className={`cab__comanda${pulso ? ' pulso' : ''}`} onClick={() => setAbierta(true)} aria-label={`Abrir la comanda: ${unidades} productos, ${fmt(total)}`}>
            <IconoBolsa /><span className="cab__total">{unidades ? fmt(total) : 'Carrito'}</span>
            {unidades > 0 && <b className="cab__n">{unidades}</b>}
          </button>
        </div>
      </header>

      <main id="inicio">
        {/* ---------- Portada ---------- */}
        <section className="hero" style={estiloColorFondo(secciones.hero.colorFondo)} aria-labelledby="t-hero">
          <div className="hero__chispas" aria-hidden="true">
            {CHISPAS.map((c, i) => <i key={i} style={{ left: `${c.x}%`, animationDelay: `${c.d}s`, animationDuration: `${c.t}s`, width: c.s, height: c.s }} />)}
          </div>
          <div className="wrap hero__in">
            <div className="hero__copy">
              <div className="hero__encabezado">
                <h1 id="t-hero" className="hero__titulo">{secciones.hero.etiqueta}</h1>
                <p className="hero__lema">{secciones.hero.titulo}</p>
              </div>
              <div className="hero__txt">
                <p className="hero__lead">{secciones.hero.texto}</p>
                <div className="hero__cta">
                  <a className="btn btn-fuego" href="#carta">Armar mi pedido</a>
                  <a className="btn btn-borde" href={linkWa(WA_DEFAULT, telefonoSucursal)} target="_blank" rel="noopener noreferrer"><IconoWa /> Pedir por WhatsApp</a>
                </div>
                <ul className="hero__datos">
                  <li><b>Delivery</b> y retiro en el local</li>
                  <li><b>{productos.length}</b> platos en la carta</li>
                </ul>
              </div>
            </div>
            <div className="hero__plato">
              <svg className="hero__anillo" viewBox="0 0 400 400">
                <defs><path id="anillo" d="M200,200 m-176,0 a176,176 0 1,1 352,0 a176,176 0 1,1 -352,0" /></defs>
                <text style={{ fontSize: `${secciones.hero.tamanoTextoAro}px` }}><textPath href="#anillo">{secciones.hero.subtitulo}</textPath></text>
              </svg>
              <div className="hero__foto"><img src={secciones.hero.imagen || '/marca/pollo-fuego.webp'} alt={secciones.hero.alt} width={464} height={364} /></div>
              {estrella && opEstrella && (
                <a className="hero__precio" href={`#p-${estrella.slug}`}>
                  <small>{estrella.nombre}{opEstrella.nombre ? ` ${opEstrella.nombre.toLowerCase()}` : ''}</small>
                  <b>{fmt(precioEstrella)}</b>
                </a>
              )}
            </div>
          </div>
        </section>

        {especialidades.length > 0 && <div className="ticker" style={estiloColorFondo(secciones.ticker.colorFondo)} aria-hidden="true">
          <div className="ticker__pista">
            {[0, 1].map((k) => <span key={k}>{especialidades.map((t, i) => <span key={`${i}-${t}`}>{t}<i>✦</i></span>)}</span>)}
          </div>
        </div>}

        {/* ---------- Favoritos ---------- */}
        {destacados.length > 0 && (
          <section className="seccion favoritos" style={estiloColorFondo(secciones.favoritos.colorFondo)} id="favoritos" aria-labelledby="t-fav">
            <div className="wrap">
              <div className="titulo-sec">
                <p className="eyebrow">{secciones.favoritos.etiqueta}</p>
                <h2 id="t-fav">{secciones.favoritos.titulo}</h2>
              </div>
              <div className="favoritos__riel">
                {destacados.map((p) => <Tarjeta key={p.id} p={p} onAgregar={agregar} onVistaPrevia={mostrarVistaPrevia} grande />)}
              </div>
            </div>
          </section>
        )}

        {/* ---------- Carta ---------- */}
        <section className="seccion carta" style={estiloColorFondo(secciones.carta.colorFondo)} id="carta" aria-labelledby="t-carta">
          <div className="wrap">
            <div className="titulo-sec titulo-sec--fila">
              <div>
                <p className="eyebrow">{secciones.carta.etiqueta}</p>
                <h2 id="t-carta">{secciones.carta.titulo}</h2>
              </div>
              <label className="buscar">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca: arepa, papas, promo…" aria-label="Buscar en la carta" />
              </label>
            </div>
          </div>

          {!encontrados && (
            <nav className="pestanas" aria-label="Secciones de la carta">
              <div className="wrap pestanas__in">
                {categorias.map((c) => (
                  <a key={c} href={`#${idCat(c)}`} className={activa === idCat(c) ? 'is-on' : ''}>{c}</a>
                ))}
              </div>
            </nav>
          )}

          <div className="wrap">
            {encontrados ? (
              <div className="seccion-carta">
                <p className="carta__resultado">{encontrados.length ? `${encontrados.length} resultado${encontrados.length === 1 ? '' : 's'} para “${q.trim()}”` : `No encontramos “${q.trim()}”. Prueba con otra palabra.`}</p>
                <div className="grilla">{encontrados.map((p) => <Tarjeta key={p.id} p={p} onAgregar={agregar} onVistaPrevia={mostrarVistaPrevia} />)}</div>
              </div>
            ) : categorias.map((c, i) => (
              <section key={c} className="seccion-carta" id={idCat(c)} aria-labelledby={`t-${idCat(c)}`}>
                <h3 className="seccion-carta__titulo" id={`t-${idCat(c)}`}><span>{String(i + 1).padStart(2, '0')}</span>{c}</h3>
                <div className="grilla">{productos.filter((p) => p.categoria === c).map((p) => <Tarjeta key={p.id} p={p} onAgregar={agregar} onVistaPrevia={mostrarVistaPrevia} />)}</div>
              </section>
            ))}
          </div>
        </section>

        {/* ---------- Cómo pedir ---------- */}
        <section className="seccion pasos" style={estiloColorFondo(secciones.pasos.colorFondo)} aria-labelledby="t-pasos">
          <div className="wrap">
            <div className="titulo-sec"><p className="eyebrow">{secciones.pasos.etiqueta}</p><h2 id="t-pasos">{secciones.pasos.titulo}</h2></div>
            <ol className="pasos__lista">
              {(['paso-1', 'paso-2', 'paso-3'] as const).map((clave, i) => (
                <li key={clave} style={estiloColorFondo(secciones[clave].colorFondo)}><b>{i + 1}</b><h3>{secciones[clave].titulo}</h3><p>{secciones[clave].texto}</p></li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- El local ---------- */}
        <section className="seccion local" style={estiloColorFondo(secciones.local.colorFondo)} id="local" aria-labelledby="t-local">
          <div className="wrap local__in">
            <div className="local__foto"><img src={sucursalSeleccionada?.imagen || secciones.local.imagen || '/marca/local.webp'} alt={secciones.local.alt.replace('{sucursal}', sucursalSeleccionada?.nombre ?? CONFIG.nombre)} width={1000} height={979} loading="lazy" /></div>
            <div className="local__info">
              <p className="eyebrow">{secciones.local.etiqueta}</p>
              <h2 id="t-local">{tituloLocal || 'Te esperamos'}</h2>
              <p className="local__dir">{direccionSucursal}</p>
              <p>{secciones.local.texto}</p>
              <div className="local__cta">
                <a className="btn btn-wa" href={linkWa(WA_DEFAULT, telefonoSucursal)} target="_blank" rel="noopener noreferrer"><IconoWa /> {telefonoVisible}</a>
                <a className="btn btn-borde" href={mapaLink} target="_blank" rel="noopener noreferrer">Cómo llegar</a>
              </div>
              <div className="local__redes">
                <a href={CONFIG.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
                <a href={CONFIG.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
              </div>
              <iframe className="local__mapa" src={mapaEmbed} title={`Mapa: ${direccionSucursal}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          </div>
        </section>
      </main>

      <footer className="pie" style={estiloColorFondo(secciones.pie.colorFondo)}>
        <div className="wrap pie__in">
          <div className="pie__marca">
            <img src={secciones.marca.imagen || '/marca/logo-dicenso.webp'} alt={secciones.marca.alt} width={64} height={64} loading="lazy" />
            <p><b>{CONFIG.nombre}</b><span>{secciones.pie.texto}</span></p>
          </div>
          <p className="pie__dir">{sucursalSeleccionada ? direccionSucursal : `${CONFIG.direccion}, ${CONFIG.comuna}`} · {telefonoVisible}</p>
          <a className="nw-credito" href="https://novawork.digital/" target="_blank" rel="noopener" aria-label="Desarrollado por Nova Work Marketing (abre novawork.digital)">
            <span>Desarrollado por</span><img src="/novawork/novawork-claro.webp" alt="Nova Work" width={1200} height={447} loading="lazy" />
          </a>
        </div>
        <p className="pie__copy">© {new Date().getFullYear()} {CONFIG.nombre}. Precios en pesos chilenos (CLP).</p>
      </footer>

      {unidades > 0 && !abierta && (
        <button type="button" className="barra-comanda" onClick={() => setAbierta(true)}>
          <span><b>{unidades}</b> en tu comanda</span>
          <span>Ver comanda · <b>{fmt(total)}</b></span>
        </button>
      )}

      <dialog
        className="foto-vista"
        ref={dialogVistaPrevia}
        aria-label={vistaPrevia ? `Vista previa: ${vistaPrevia.nombre}` : 'Vista previa de imagen'}
        onClose={() => setVistaPrevia(null)}
        onCancel={(e) => { e.preventDefault(); setVistaPrevia(null); }}
        onKeyDown={(e) => { if (e.key === 'Escape') setVistaPrevia(null); }}
        onClick={(e) => { if (e.target === e.currentTarget) setVistaPrevia(null); }}
      >
        {vistaPrevia && (
          <>
            <button type="button" className="foto-vista__cerrar" onClick={() => setVistaPrevia(null)} aria-label="Cerrar vista previa">✕</button>
            <img src={vistaPrevia.img} alt={vistaPrevia.nombre} />
            <p>{vistaPrevia.nombre}</p>
          </>
        )}
      </dialog>
      <Comanda abierta={abierta} lineas={lineas} sucursales={sucursales} sucursalId={sucursalId} onSucursalChange={setSucursalId} onCantidad={cantidad} onVaciar={vaciar} onCerrar={cerrar} />
      <div className={`toast${toast.on ? ' on' : ''}`} role="status" aria-live="polite">{toast.txt}</div>
    </>
  );
}
