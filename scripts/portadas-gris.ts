/**
 * Fotos provisionales, en gris liso:
 * - Colecciones (portada): gris claro la 1ª, uno un poco más oscuro la 2ª (y así, alternando).
 *   1200 × 1800 (2:3, como en /collections).
 * - Workshops (foto principal): otros tres grises, uno distinto para cada uno (y vuelta a empezar).
 *   1800 × 1200 (3:2).
 * Se cambian luego en el Studio por las fotos de verdad. Se puede ejecutar más de una vez.
 *
 * Se ejecuta en el Mac, desde la carpeta del proyecto:
 *   npx sanity exec scripts/portadas-gris.ts --with-user-token
 */
import { deflateSync } from "node:zlib";
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2026-12-16" });
const COLLECTION_GRAYS = [
  { name: "gris-claro", rgb: [0xe6, 0xe5, 0xe0] },
  { name: "gris-medio", rgb: [0xc9, 0xc8, 0xc3] },
];
const WORKSHOP_GRAYS = [
  { name: "gris-perla", rgb: [0xdb, 0xd9, 0xd3] },
  { name: "gris-piedra", rgb: [0xbd, 0xbb, 0xb5] },
  { name: "gris-topo", rgb: [0xa9, 0xa7, 0xa1] },
];
type Gray = (typeof COLLECTION_GRAYS)[number];

/** PNG de un solo color, sin librerías. */
function solidPng(width: number, height: number, [r, g, b]: number[]) {
  const table = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // 8 bits por canal
  header[9] = 2; // RGB
  const row = Buffer.alloc(1 + width * 3);
  for (let x = 0; x < width; x++) row.set([r, g, b], 1 + x * 3);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Pone los grises, por orden, en el campo de foto de cada documento de un tipo. */
async function fill(type: string, field: string, grays: Gray[], [w, h]: [number, number]) {
  const docs = await client.fetch<{ _id: string; name: string }[]>(
    `*[_type == $type && !(_id in path("drafts.**"))] | order(coalesce(orderRank, ""), date desc) { _id, "name": coalesce(name.es, name, title.es, title) }`,
    { type },
  );
  if (!docs.length) return;
  // Se sube cada gris una vez (si ya estaba, Sanity reutiliza el mismo).
  const assets: string[] = [];
  for (const g of grays) {
    const asset = await client.assets.upload("image", solidPng(w, h, g.rgb), { filename: `foto-${g.name}.png`, contentType: "image/png" });
    assets.push(asset._id);
  }
  for (const [i, d] of docs.entries()) {
    const image = { _type: "image", asset: { _type: "reference", _ref: assets[i % assets.length] } };
    await client.patch(d._id).set({ [field]: image }).commit();
    // Si tiene cambios sin publicar, también en el borrador.
    await client.patch(`drafts.${d._id}`).set({ [field]: image }).commit().catch(() => null);
    console.log(`${d.name}: ${grays[i % grays.length].name}`);
  }
}

async function main() {
  await fill("collection", "cover", COLLECTION_GRAYS, [1200, 1800]);
  await fill("workshop", "cover", WORKSHOP_GRAYS, [1800, 1200]);
  console.log("Listo. Se cambian luego en el Studio (Foto de portada / Foto principal).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
