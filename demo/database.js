// Browser-only adapter for the tagged SQL used in server/store.js and seed.js.
import { PGlite } from '@electric-sql/pglite'
import schema from '../server/schema.sql?raw'

export const randomUUID = () => crypto.randomUUID()
export const isDeepStrictEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export const encodePoster = () => null
export const createAuth = (sql) => ({
  async user(token, tx = sql) {
    const [row] = await tx`SELECT uid FROM logins WHERE token=${token}`
    return row?.uid
  },
})

function adapter(client) {
  const tag = (parts, ...values) => {
    // The store uses only fixed column names and two seed insert shapes.
    if (!Array.isArray(parts)) return { fragment: parts }
    const params = []
    const bind = (value) => {
      params.push(value)
      return '$' + params.length
    }
    const query = values.reduce((sql, value, i) => {
      const fragment = value?.fragment
      if (fragment === undefined) return sql + bind(value) + parts[i + 1]
      if (typeof fragment === 'string' && ['aa', 'ab', 'image', 'thumbnail'].includes(fragment))
        return sql + fragment + parts[i + 1]
      const columns = Object.keys(fragment).join(',')
      if (!['a,b,sa,sb,status,aa,ab,updated', 'uid,body,created'].includes(columns))
        throw Error('Unexpected demo SQL fragment')
      return (
        sql +
        '(' +
        columns +
        ') VALUES (' +
        Object.values(fragment).map(bind).join(',') +
        ')' +
        parts[i + 1]
      )
    }, parts[0])
    return client.query(query, params).then((result) => result.rows)
  }
  tag.begin = (...args) => client.transaction((tx) => args.at(-1)(adapter(tx)))
  tag.exec = (query) => client.exec(query)
  tag.end = () => client.close()
  return tag
}

export const connect = () => adapter(new PGlite())
export const initialize = (tx) => tx.exec(schema)
export const write = (sql, fn) => sql.begin(fn)
