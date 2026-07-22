import { readFileSync } from 'node:fs'

function loadEnvFile(path: string): void {
  let contents: string
  try {
    contents = readFileSync(path, 'utf8')
  } catch {
    return
  }

  for (const line of contents.split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue

    const separator = trimmed.indexOf('=')
    if (separator === -1) continue

    const key = trimmed.slice(0, separator).trim()
    const value = trimmed.slice(separator + 1).trim()
    if (key !== '' && process.env[key] === undefined) {
      process.env[key] = value.replace(/^['"]|['"]$/g, '')
    }
  }
}

loadEnvFile('.env')
