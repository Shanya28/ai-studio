import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPhoto, parsePhoto, photoBytes, MAX_PHOTO_BYTES, MAX_PHOTO_SIDE } from "../src/domain/imageInput.js";

/* Fixtures construites octet par octet : le validateur lit les vraies dimensions dans l'en-tête,
   un test qui s'appuierait sur un fichier d'exemple ne dirait pas s'il les lit vraiment. */

/** PNG minimal : signature + IHDR portant largeur et hauteur (le reste du fichier n'est pas lu). */
function png(width: number, height: number, pad = 0): Buffer {
  const head = Buffer.alloc(24);
  head.writeUInt32BE(0x89504e47, 0);
  head.writeUInt32BE(0x0d0a1a0a, 4);
  head.writeUInt32BE(13, 8);
  head.write("IHDR", 12, "ascii");
  head.writeUInt32BE(width, 16);
  head.writeUInt32BE(height, 20);
  return Buffer.concat([head, Buffer.alloc(pad)]);
}

/** JPEG minimal : SOI, un segment quelconque à sauter, puis le SOF0 qui porte la taille. */
function jpeg(width: number, height: number, pad = 0, marker = 0xc0): Buffer {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, ...Array(14).fill(0)]);
  const sof = Buffer.alloc(11);
  sof.writeUInt16BE(0xff00 | marker, 0);
  sof.writeUInt16BE(9, 2);
  sof.writeUInt8(8, 4);
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, Buffer.alloc(pad)]);
}

const uri = (mime: string, b: Buffer) => `data:${mime};base64,${b.toString("base64")}`;

test("une photo PNG et une photo JPEG dans les clous sont acceptées, dimensions lues dans les octets", () => {
  const p = checkPhoto(uri("image/png", png(480, 360)));
  assert.ok(p.ok);
  assert.deepEqual({ ...p.info, bytes: 0 }, { mime: "image/png", bytes: 0, width: 480, height: 360 });

  const j = checkPhoto(uri("image/jpeg", jpeg(300, 480)));
  assert.ok(j.ok);
  assert.equal(j.info.mime, "image/jpeg");
  assert.equal(j.info.width, 300);
  assert.equal(j.info.height, 480);
});

test("les dimensions déclarées par le client ne sont jamais crues : seuls les octets comptent", () => {
  // Le data URI annonce du PNG et le contenu est un JPEG 600 de large : refusé sur sa vraie taille.
  const menteur = uri("image/png", jpeg(600, 400));
  assert.equal(checkPhoto(menteur).ok, false);
});

test("la borne exacte passe, un pixel de plus est refusé avec ses vraies dimensions", () => {
  assert.ok(checkPhoto(uri("image/png", png(MAX_PHOTO_SIDE, MAX_PHOTO_SIDE))).ok);
  const trop = checkPhoto(uri("image/png", png(MAX_PHOTO_SIDE + 1, 200)));
  assert.equal(trop.ok, false);
  assert.match(trop.ok === false ? trop.reason : "", new RegExp(`${MAX_PHOTO_SIDE + 1}×200`));
  assert.equal(checkPhoto(uri("image/png", png(200, MAX_PHOTO_SIDE + 1))).ok, false);
  // Borne héritée de Cloudflare (strictement plus petit que 512×512) et gardée : 512 est refusé.
  assert.equal(checkPhoto(uri("image/png", png(512, 512))).ok, false);
});

test("le poids est borné, et la raison donne le chiffre", () => {
  const lourd = checkPhoto(uri("image/jpeg", jpeg(400, 400, MAX_PHOTO_BYTES)));
  assert.equal(lourd.ok, false);
  assert.match(lourd.ok === false ? lourd.reason : "", /trop lourde/);
  assert.ok(checkPhoto(uri("image/jpeg", jpeg(400, 400, MAX_PHOTO_BYTES - 1000))).ok);
});

test("un JPEG dont la taille est portée par un SOF2 (progressif) est lu comme un SOF0", () => {
  const p = checkPhoto(uri("image/jpeg", jpeg(320, 240, 0, 0xc2)));
  assert.ok(p.ok);
  assert.equal(p.info.width, 320);
});

test("les segments qui partagent la plage SOF ne sont pas pris pour un cadre", () => {
  // Une table de Huffman (0xc4) avant le vrai SOF : si elle était lue comme un cadre, la taille
  // sortirait de ses octets de données au lieu du cadre réel.
  const dht = Buffer.concat([Buffer.from([0xff, 0xc4, 0x00, 0x08]), Buffer.alloc(6, 0x7f)]);
  const sof = Buffer.alloc(11);
  sof.writeUInt16BE(0xffc0, 0);
  sof.writeUInt16BE(9, 2);
  sof.writeUInt16BE(240, 5);
  sof.writeUInt16BE(320, 7);
  const b = Buffer.concat([Buffer.from([0xff, 0xd8]), dht, sof]);
  const p = checkPhoto(uri("image/jpeg", b));
  assert.ok(p.ok);
  assert.equal(p.info.width, 320);
  assert.equal(p.info.height, 240);
});

test("ce qui n'est pas une photo exploitable est refusé, chaque cas avec sa raison", () => {
  const cas: [unknown, RegExp][] = [
    [undefined, /absente/],
    ["", /absente/],
    [42, /absente/],
    ["data:image/gif;base64,R0lGODlh", /Format non accepté/],
    ["data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=", /Format non accepté/],
    ["https://exemple.com/main.jpg", /Format non accepté/],
    ["data:image/png;base64,", /Format non accepté/],
    [uri("image/png", Buffer.alloc(0)), /Format non accepté/],
    [uri("image/png", Buffer.from("pas une image du tout, juste du texte")), /illisible/],
    [uri("image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0])), /illisible/],
    [uri("image/png", png(0, 0)), /illisible/],
  ];
  for (const [value, motif] of cas) {
    const r = checkPhoto(value);
    assert.equal(r.ok, false, `accepté à tort : ${String(value).slice(0, 40)}`);
    assert.match(r.ok === false ? r.reason : "", motif);
  }
});

test("les espaces autour du data URI ne font pas échouer la lecture", () => {
  const p = checkPhoto(`\n  ${uri("image/png", png(100, 100))}  `);
  assert.ok(p.ok);
  assert.equal(p.info.width, 100);
});

test("parsePhoto garde la photo valide et rend null sans bruit sur le reste", () => {
  const bonne = uri("image/png", png(100, 100));
  assert.equal(parsePhoto(` ${bonne} `), bonne);
  assert.equal(parsePhoto(uri("image/png", png(900, 900))), null);
  assert.equal(parsePhoto("bonjour"), null);
  assert.equal(parsePhoto(undefined), null);
});

test("photoBytes rend les octets d'origine, prêts pour le multipart", () => {
  const source = png(64, 64, 20);
  const out = photoBytes(uri("image/png", source));
  assert.ok(out);
  assert.equal(out.mime, "image/png");
  assert.ok(out.bytes.equals(source));
  assert.equal(photoBytes("pas un data uri"), null);
});
