import { defineConfig } from 'vite'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CREDITS, LICENCES, LICENCE_LINKS } from './data/credits.js'

/**
 * CREDITS.md, written from data/credits.js: the same list as the credits page,
 * readable on GitHub and as plain text
 */
function creditsMarkdown() {
  const lines = [
    '# Map credits',
    '',
    'Where every texture in the solar system came from. This file is written by the',
    'build from `data/credits.js`, which also feeds the credits page (`credits.html`);',
    'edit that file, not this one. Maps live in `public/assets/maps/`.',
    '',
    '## Licences',
    '',
    ...Object.entries(LICENCES).map(([name, meaning]) =>
      `- **${name}**: ${meaning}` + (LICENCE_LINKS[name] ? ` [Licence text](${LICENCE_LINKS[name]})` : '')),
    '',
    'Every map was resized and saved as JPEG for the web (Saturn\'s rings as PNG). Where a spacecraft',
    'never imaged part of a body, that part is filled with a smooth blend of the',
    'surrounding surface, and is not real data; the notes say where.',
  ]
  for (const { group, items } of CREDITS) {
    lines.push('', `## ${group}`, '')
    for (const c of items) {
      lines.push(`### ${c.body}`, '', `- File: \`${c.file}\``, `- Source: ${c.source}`, `- Licence: ${c.licence}`)
      if (c.url) lines.push(`- From: <${c.url}>`)
      if (c.notes) lines.push(`- Notes: ${c.notes}`)
      lines.push('')
    }
  }
  return lines.join('\n').trimEnd() + '\n'
}

/** write CREDITS.md to the repository root on every build */
function credits() {
  return {
    name: 'credits-markdown',
    buildStart() {
      writeFileSync(resolve(__dirname, 'CREDITS.md'), creditsMarkdown())
    },
  }
}

export default defineConfig({
  base: '/',
  plugins: [credits()],
  build: {
    outDir: 'docs',
    assetsDir: 'assets',
    rollupOptions: {
      // two pages: the site, and the map credits linked from its footer
      input: {
        main: resolve(__dirname, 'index.html'),
        credits: resolve(__dirname, 'credits.html'),
      },
      output: {
        manualChunks: undefined
      }
    }
  }
})
