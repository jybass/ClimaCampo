import { inflateRawSync, crc32 } from "node:zlib";
import fs from "node:fs";
fs.mkdirSync(".dados", { recursive: true });
async function baixar(y) {
  const url =
    "https://portal.inmet.gov.br/uploads/dadoshistoricos/" + y + ".zip";
  async function range(interval) {
    const res = await fetch(url, {
      headers: { Range: "bytes=" + interval },
      signal: AbortSignal.timeout(60000),
    });
    if (res.status !== 206) throw Error("Intervalo indisponível " + res.status);
    return Buffer.from(await res.arrayBuffer());
  }
  const tail = await range("-130000");
  for (let i = 0; i < tail.length - 46; i++) {
    if (tail.readUInt32LE(i) !== 0x02014b50) continue;
    const name = tail.toString(
      "latin1",
      i + 46,
      i + 46 + tail.readUInt16LE(i + 28),
    );
    if (!/A839.*csv$/i.test(name)) continue;
    const start = tail.readUInt32LE(i + 42),
      size = tail.readUInt32LE(i + 20);
    const data = await range(start + "-" + (start + size + 512));
    const offset = 30 + data.readUInt16LE(26) + data.readUInt16LE(28);
    const content = inflateRawSync(data.subarray(offset, offset + size));
    if (crc32(content) !== tail.readUInt32LE(i + 16))
      throw Error("CRC inválido");
    fs.writeFileSync(".dados/" + y + ".csv", content);
    console.log(name, content.length);
    return;
  }
  throw Error("A839 ausente em " + y);
}
const year = new Date().getUTCFullYear();
await Promise.all(
  Array.from({ length: 6 }, (_, i) =>
    baixar(year - i).catch((e) => {
      console.error(year - i, e);
      process.exitCode = 1;
    }),
  ),
);
