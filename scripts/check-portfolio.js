import { readFileSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const pages = ['README.md', 'README.id.md', 'ROADMAP.md', 'CHANGELOG.md', 'docs/architecture.md', 'docs/database.md', 'docs/api.md', 'docs/accessibility.md', 'docs/deployment.md']
for (const page of pages) {
  const body = readFileSync(page, 'utf8')
  for (const [, url] of body.matchAll(/(?:\]\(|<img src=")([^)"\s]+)/g)) {
    if (/^(https?:|#)/.test(url)) continue
    const file = resolve(dirname(page), decodeURIComponent(url.split('#')[0]))
    if (!statSync(file).size) throw Error('Empty reference in ' + page + ' → ' + url)
  }
}
const erd = readFileSync('docs/database.md', 'utf8')
const schema = readFileSync('server/schema.sql', 'utf8')
for (const [, name] of schema.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/gi)) {
  if (!erd.includes(name + ' {')) throw Error('Missing table in ERD: ' + name)
}
console.log('Portfolio references and ERD table coverage checked.')
