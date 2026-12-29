import { nameKey, readRows } from "./catalogFiles.mjs";

const DINO_SOUNDS = { file: "dino_sounds.csv", columns: ["dino_name", "sound"] };
const ALERT_SOUNDS = { file: "alert_sounds.csv", columns: ["sound_id", "kind", "sound"] };
const PAGE_HEADER = 27;
const OPUS_HEADER = 17;
const OPUS_FRAME_SAMPLES = 2880;
const LAST_PAGE = 4;
const FIRST_PAGE = 2;

export function readSounds(folder) {
  return { dinoSounds: readRows(folder, DINO_SOUNDS), alertSounds: readRows(folder, ALERT_SOUNDS) };
}

function extractVorbis(asset) {
  const pages = [];
  let start = asset.indexOf("OggS");
  const serial = start < 0 ? null : asset.readUInt32LE(start + 14);
  while (
    start >= 0 &&
    start + PAGE_HEADER <= asset.length &&
    asset.toString("latin1", start, start + 4) === "OggS" &&
    asset.readUInt32LE(start + 14) === serial
  ) {
    const segments = [...asset.subarray(start + PAGE_HEADER, start + PAGE_HEADER + asset[start + 26])];
    const end = start + PAGE_HEADER + segments.length + segments.reduce((total, size) => total + size, 0);
    pages.push(asset.subarray(start, end));
    start = end;
  }
  return pages.length ? Buffer.concat(pages) : null;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index << 24;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 0x80000000 ? (value << 1) ^ 0x04c11db7 : value << 1;
  }
  return value >>> 0;
});

function checksum(page) {
  return page.reduce((crc, byte) => ((crc << 8) ^ CRC_TABLE[((crc >>> 24) ^ byte) & 255]) >>> 0, 0);
}

function createPage(packet, sequence, granule, flags) {
  const segments = [...Array(Math.floor(packet.length / 255)).fill(255), packet.length % 255];
  const page = Buffer.concat([Buffer.alloc(PAGE_HEADER), Buffer.from(segments), packet]);
  page.write("OggS", 0, "latin1");
  page[5] = flags;
  page.writeBigInt64LE(BigInt(granule), 6);
  page.writeUInt32LE(1, 14);
  page.writeUInt32LE(sequence, 18);
  page[26] = segments.length;
  page.writeUInt32LE(checksum(page), 22);
  return page;
}

function extractOpus(asset) {
  const start = asset.indexOf("UE4OPUS");
  if (start < 0) {
    return null;
  }
  const head = Buffer.alloc(19);
  head.write("OpusHead", 0, "latin1");
  head[8] = 1;
  head[9] = asset[start + 14];
  head.writeUInt32LE(asset.readUInt16LE(start + 8), 12);
  const tags = Buffer.alloc(16);
  tags.write("OpusTags", 0, "latin1");

  const frames = asset.readUInt16LE(start + 15);
  const pages = [createPage(head, 0, 0, FIRST_PAGE), createPage(tags, 1, 0, 0)];
  let position = start + OPUS_HEADER;
  for (let frame = 1; frame <= frames; frame += 1) {
    const size = asset.readUInt16LE(position);
    const packet = asset.subarray(position + 2, position + 2 + size);
    pages.push(createPage(packet, frame + 1, frame * OPUS_FRAME_SAMPLES, frame === frames ? LAST_PAGE : 0));
    position += 2 + size;
  }
  return Buffer.concat(pages);
}

export function extractAudio(asset) {
  return extractVorbis(asset) ?? extractOpus(asset);
}

function findRepeated(rows, column) {
  const seen = new Set();
  return rows
    .map((row) => row[column])
    .filter((value) => {
      const isRepeated = seen.has(nameKey(value));
      seen.add(nameKey(value));
      return isRepeated;
    });
}

export function findSoundErrors({ dinoSounds, alertSounds }, dinos, kinds) {
  const known = new Set(dinos.map((dino) => nameKey(dino.dino_name)));
  return [
    ...findRepeated(dinoSounds, "dino_name").map((name) => `dino_sounds.csv: «${name}» está repetido`),
    ...dinoSounds
      .filter((row) => !known.has(nameKey(row.dino_name)))
      .map((row) => `dino_sounds.csv: «${row.dino_name}» no está en dinos.csv`),
    ...findRepeated(alertSounds, "sound_id").map((id) => `alert_sounds.csv: «${id}» está repetido`),
    ...alertSounds
      .filter((row) => !/^[a-z0-9_]+$/.test(row.sound_id) || !row.sound)
      .map((row) => `alert_sounds.csv: la fila «${row.sound_id}» está incompleta o su nombre no es válido`),
    ...alertSounds
      .filter((row) => !kinds.includes(row.kind))
      .map((row) => `alert_sounds.csv: aviso no válido «${row.kind}» en «${row.sound_id}»`),
  ];
}

export function findSilentDinos({ dinoSounds }, dinos) {
  const covered = new Set(dinoSounds.filter((row) => row.sound).map((row) => nameKey(row.dino_name)));
  return dinos.map((dino) => dino.dino_name).filter((name) => !covered.has(nameKey(name)));
}

export function isOwnAudio(sound) {
  return /\.(mp3|ogg|wav)$/i.test(sound);
}
