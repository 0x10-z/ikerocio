import type { APIRoute } from 'astro'
import { getPosts } from '../lib/blog'

// Índice del buscador del blog. Se genera en cada build a partir de los posts.
const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const plain = (html: string) =>
  html
    .replace(/<\/?(?:p|div|li|ul|ol|h\d|pre|br|tr|td|th|table|blockquote|hr|img|iframe)\b[^>]*>/g, ' ')
    .replace(/<span class="line">/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
      hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(+dec) : (named[name] ?? all),
    )
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFC')

export const GET: APIRoute = async () => {
  const posts = await getPosts()
  return Response.json(
    posts.map(({ id, data, rendered }) => {
      if (!rendered) throw new Error(`El post ${id} no tiene contenido para el buscador`)
      // Cada apartado empieza en un título con id, que sirve de enlace directo
      const [intro, ...rest] = rendered.html.split(/(?=<h[1-6] id=")/)
      return {
        id,
        title: data.title.normalize('NFC'),
        tags: data.tags,
        sections: [
          { slug: '', heading: '', text: `${data.summary.normalize('NFC')} ${plain(intro)}` },
          ...rest.map((html) => {
            const [, slug, heading] = html.match(/^<h[1-6] id="([^"]*)"[^>]*>([\s\S]*?)<\/h[1-6]>/)!
            return { slug, heading: plain(heading), text: plain(html.replace(/^[\s\S]*?<\/h[1-6]>/, '')) }
          }),
        ],
      }
    }),
  )
}
