import fs from 'node:fs'
import { once } from 'node:events'
import { constants, createGzip, gunzipSync } from 'node:zlib'

// A single gzip member is required by Tauri's GzDecoder. Reset the deflate dictionary
// between tar headers and files so a changed timestamp or file cannot shift every
// subsequent compressed byte and destroy delta matches.
export async function normalizeArchive(source, destination) {
  const tar = gunzipSync(fs.readFileSync(source))
  const gzip = createGzip({ level: 6 })
  const chunks = []
  gzip.on('data', (chunk) => chunks.push(chunk))
  const completion = once(gzip, 'end')
  const write = (bytes) =>
    new Promise((resolve, reject) =>
      gzip.write(bytes, (error) => (error ? reject(error) : resolve())),
    )
  const flush = () =>
    new Promise((resolve, reject) =>
      gzip.flush(constants.Z_FULL_FLUSH, (error) =>
        error ? reject(error) : resolve(),
      ),
    )
  let offset = 0
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512)
    if (header.every((byte) => byte === 0)) break
    const sizeText = header
      .subarray(124, 136)
      .toString('ascii')
      .replaceAll('\0', '')
      .trim()
    if (!/^[0-7]+$/.test(sizeText))
      throw new Error('Unsupported tar size encoding.')
    const paddedSize = Math.ceil(parseInt(sizeText, 8) / 512) * 512
    if (offset + 512 + paddedSize > tar.length)
      throw new Error('Truncated tar entry.')
    await write(header)
    await flush()
    offset += 512
    if (paddedSize) {
      await write(tar.subarray(offset, offset + paddedSize))
      await flush()
    }
    offset += paddedSize
  }
  await write(tar.subarray(offset))
  gzip.end()
  await completion
  const archive = Buffer.concat(chunks)
  if (!gunzipSync(archive).equals(tar))
    throw new Error('Normalized archive changed tar contents.')
  fs.writeFileSync(destination, archive)
}
