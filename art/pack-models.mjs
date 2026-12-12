// Lossless EXT_meshopt_compression. No geometry reordering, welding or quantization.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { MeshoptEncoder: enc, MeshoptDecoder: dec } = await import(
  process.env.MESHOPT_MODULE || 'meshoptimizer'
);
await Promise.all([enc.ready, dec.ready]);
const pad = (n) => (4 - (n % 4)) % 4;
const u32 = (n) => {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(n);
  return bytes;
};
for (const name of (process.argv.includes('--efe') ? ['efe'] : ['adana', 'mahalle', 'usta'])) {
  const raw = readFileSync('art/raw/' + name + '.glb');
  const end = 20 + raw.readUInt32LE(12);
  const json = JSON.parse(raw.subarray(20, end).toString());
  const bin = raw.subarray(end + 8);
  const ext = 'EXT_meshopt_compression';
  json.extensionsUsed = [...(json.extensionsUsed || []), ext];
  json.extensionsRequired = [...(json.extensionsRequired || []), ext];
  json.buffers.push({ byteLength: json.buffers[0].byteLength, extensions: { [ext]: { fallback: true } } });
  const chunks = [];
  let offset = 0;
  for (const [index, view] of json.bufferViews.entries()) {
    const a = json.accessors.find((a) => a.bufferView === index);
    let bytes = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    if (a) {
      const mode = a.type === 'SCALAR' ? 'INDICES' : 'ATTRIBUTES';
      const stride = bytes.length / a.count;
      const packed = enc.encodeGltfBuffer(bytes, a.count, stride, mode);
      const check = Buffer.alloc(bytes.length);
      dec.decodeGltfBuffer(check, a.count, stride, packed, mode);
      assert(check.equals(bytes));
      bytes = packed;
      view.buffer = 1;
      view.extensions = {
        [ext]: {
          buffer: 0,
          byteOffset: offset,
          byteLength: bytes.length,
          byteStride: stride,
          mode,
          count: a.count,
        },
      };
    } else view.byteOffset = offset;
    chunks.push(bytes, Buffer.alloc(pad(bytes.length)));
    offset += bytes.length + pad(bytes.length);
  }
  json.buffers[0].byteLength = offset;
  const text = Buffer.from(JSON.stringify(json));
  const head = Buffer.concat([text, Buffer.alloc(pad(text.length), 32)]);
  const glb = Buffer.concat([
    raw.subarray(0, 8),
    u32(28 + head.length + offset),
    u32(head.length),
    Buffer.from('JSON'),
    head,
    u32(offset),
    Buffer.from('BIN\0'),
    ...chunks,
  ]);
  writeFileSync('assets/' + name + '.glb', glb);
  console.log(name, raw.length, '->', glb.length);
}
