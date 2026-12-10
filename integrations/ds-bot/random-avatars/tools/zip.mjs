// The installer archives are tiny. ZIP STORE plus fixed timestamps makes their bytes
// independent of system ZIP utilities, compression settings and file modification times.
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i += 1) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  return n
})

export function crc32(bytes) {
  let c = 0xffffffff
  for (const value of bytes) c = (c >>> 8) ^ table[(c ^ value) & 0xff]
  return (c ^ 0xffffffff) >>> 0
}

export function makeZip(files) {
  const contents = [], central = []
  let offset = 0
  for (const [path, bytes] of [...files].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    if (!/^[a-z0-9._/-]+$/i.test(path) || path.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Unsafe ZIP path')
    const name = Buffer.from(path, 'ascii')
    const crc = crc32(bytes)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x21, 12) // 1980-01-01 00:00:00, ZIP minimum date
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(bytes.length, 18)
    local.writeUInt32LE(bytes.length, 22)
    local.writeUInt16LE(name.length, 26)
    const header = Buffer.alloc(46)
    header.writeUInt32LE(0x02014b50)
    header.writeUInt16LE(0x0314, 4) // Unix creator, ZIP 2.0
    local.copy(header, 6, 4, 30)
    header.writeUInt32LE(0x81a40000, 38) // ordinary file, 0644
    header.writeUInt32LE(offset, 42)
    contents.push(local, name, bytes)
    central.push(header, name)
    offset += local.length + name.length + bytes.length
  }
  const directory = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(files.size, 8)
  end.writeUInt16LE(files.size, 10)
  end.writeUInt32LE(directory.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...contents, directory, end])
}
