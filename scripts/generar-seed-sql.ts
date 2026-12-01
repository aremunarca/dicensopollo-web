import fs from 'node:fs';
import path from 'node:path';

type SeedVariante = {
  codigo: string;
  nombre: string | null;
  detalle: string | null;
  precio: number;
  actualizarNombre?: boolean;
};

type SeedProducto = {
  slug: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  opcion: string;
  destacado: boolean;
  img: string;
  variantes: SeedVariante[];
};

type SeedCarta = {
  origen: string;
  extraido: string;
  categorias: string[];
  productos: SeedProducto[];
};

const root = path.resolve(import.meta.dirname, '..');
const input = path.join(root, 'prisma', 'seed-data', 'carta.json');
const output = path.join(root, 'prisma', 'seed.sql');
const carta = JSON.parse(fs.readFileSync(input, 'utf8')) as SeedCarta;

function sqlString(value: string | null): string {
  if (value === null) return 'NULL';
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

function sqlBool(value: boolean): string {
  return value ? 'TRUE' : 'FALSE';
}

const lines: string[] = [
  '-- Seed SQL generado desde prisma/seed-data/carta.json',
  `-- Origen: ${carta.origen}`,
  `-- Extraído: ${carta.extraido}`,
  '-- Idempotente: puede ejecutarse varias veces sin duplicar categorías, productos u opciones.',
  '',
  'START TRANSACTION;',
  '',
];

lines.push('-- Categorías');
carta.categorias.forEach((nombre, index) => {
  lines.push(
    `INSERT IGNORE INTO categorias (nombre, orden) VALUES (${sqlString(nombre)}, ${index + 1});`,
  );
});

lines.push('', '-- Productos');
carta.productos.forEach((producto, index) => {
  lines.push(
    `INSERT INTO productos (slug, nombre, descripcion, categoria_id, img, opcion, destacado, activo, orden, created_at, updated_at) ` +
      `SELECT ${sqlString(producto.slug)}, ${sqlString(producto.nombre)}, ${sqlString(producto.descripcion)}, ` +
      `c.id, ${sqlString(producto.img)}, ${sqlString(producto.opcion)}, ${sqlBool(producto.destacado)}, TRUE, ${index + 1}, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3) ` +
      `FROM categorias c WHERE c.nombre = ${sqlString(producto.categoria)} AND NOT EXISTS (SELECT 1 FROM productos p WHERE p.slug = ${sqlString(producto.slug)});`,
  );

  producto.variantes.forEach((variante, varianteIndex) => {
    lines.push(
      `INSERT INTO variantes (producto_id, codigo, nombre, detalle, precio, activo, orden, created_at, updated_at) ` +
        `SELECT p.id, ${sqlString(variante.codigo)}, ${sqlString(variante.nombre)}, ${sqlString(variante.detalle)}, ${variante.precio}, TRUE, ${varianteIndex}, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3) ` +
        `FROM productos p WHERE p.slug = ${sqlString(producto.slug)} AND NOT EXISTS (SELECT 1 FROM variantes v WHERE v.codigo = ${sqlString(variante.codigo)});`,
    );
    lines.push(
      `UPDATE variantes SET precio = ${variante.precio}` +
        `${variante.actualizarNombre ? `, nombre = ${sqlString(variante.nombre)} ` : ' '}` +
        `WHERE codigo = ${sqlString(variante.codigo)};`,
    );
  });
});

lines.push('', 'COMMIT;', '');
fs.writeFileSync(output, `${lines.join('\n')}\n`, 'utf8');
console.log(`Generado ${path.relative(root, output)} con ${carta.categorias.length} categorías, ${carta.productos.length} productos y ${carta.productos.reduce((total, producto) => total + producto.variantes.length, 0)} opciones.`);
