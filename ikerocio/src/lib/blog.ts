import { getCollection } from 'astro:content'

/** Posts del más reciente al más antiguo. Los borradores solo se ven en local. */
export async function getPosts() {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft)
  return posts.sort((a, b) => +b.data.date - +a.data.date)
}

export const tagSlug = (tag: string) =>
  tag
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')

/** Etiquetas con su número de posts, de más a menos usadas */
export async function getTags() {
  const total = new Map<string, number>()
  for (const { data } of await getPosts()) for (const tag of data.tags) total.set(tag, (total.get(tag) ?? 0) + 1)
  return [...total].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
