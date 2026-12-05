import type { WorkspacePackage } from '../package-json/collect-package-jsons.js'

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { generateDenoWorkspace } from './generate-workspace.js'

describe('generateDenoWorkspace', () => {
  const dirs: string[] = []

  afterEach(async () => {
    await Promise.all(dirs.map(dir => rm(dir, { recursive: true, force: true })))
    dirs.length = 0
  })

  it('runs root finalizeDenoJson', async () => {
    const workspaceRoot = await mkdtemp(join(tmpdir(), 'fuman-jsr-ws-'))
    dirs.push(workspaceRoot)
    const packageRoot = join(workspaceRoot, 'packages', 'pkg')
    await mkdir(packageRoot, { recursive: true })
    await writeFile(join(packageRoot, 'index.ts'), 'export const n = 1\n')
    await writeFile(join(packageRoot, 'package.json'), JSON.stringify({
      name: '@tmp/pkg',
      version: '1.0.0',
      exports: { '.': './index.ts' },
    }))
    await writeFile(join(workspaceRoot, 'package.json'), JSON.stringify({
      name: 'root',
      workspaces: ['packages/*'],
    }))

    const workspace: WorkspacePackage[] = [
      {
        path: workspaceRoot,
        packageJsonPath: join(workspaceRoot, 'package.json'),
        root: true,
        json: { name: 'root', workspaces: ['packages/*'] },
      },
      {
        path: packageRoot,
        packageJsonPath: join(packageRoot, 'package.json'),
        root: false,
        json: {
          name: '@tmp/pkg',
          version: '1.0.0',
          exports: { '.': './index.ts' },
        },
      },
    ]

    const outDir = await generateDenoWorkspace({
      workspaceRoot,
      workspacePackages: workspace,
      rootConfig: {
        outputDir: 'jsr-out',
        dryRun: false,
        finalizeDenoJson(_ctx, denoJson) {
          denoJson.fromRoot = true
        },
      },
    })

    const packageOut = join(outDir, '@tmp__pkg')
    const denoJson = JSON.parse(await readFile(join(packageOut, 'deno.json'), 'utf8')) as { fromRoot?: boolean }
    expect(denoJson.fromRoot).toBe(true)
  })
})
