import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { fileExists } from './fs.js'

const CONFIG_NAME = 'build.config.js'

export async function loadBuildConfig<T>(packageRoot: string): Promise<T | undefined> {
  const filePath = join(packageRoot, CONFIG_NAME)
  if (!await fileExists(filePath)) return undefined

  try {
    // eslint-disable-next-line ts/no-unsafe-assignment, ts/no-unsafe-member-access
    const mod = (await import(pathToFileURL(filePath).href)).default
    if (typeof mod === 'function') {
      // eslint-disable-next-line ts/no-unsafe-call
      return mod() as T
    } else {
      return mod as T
    }
  } catch (e: unknown) {
    throw new Error(`Could not load ${CONFIG_NAME}`, { cause: e })
  }
}
