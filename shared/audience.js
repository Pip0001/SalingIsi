// Existing studies store one program as a string. An empty selection means all.
export function selection(value) {
  return Array.isArray(value) ? value : value ? [value] : []
}
export function accepts(value, program) {
  const list = selection(value)
  return !list.length || list.includes(program)
}
export function audienceLabel(value) {
  return selection(value).join(', ') || 'Semua program studi'
}
