import type { APIRoute } from 'astro'
import { getPosts } from '../lib/blog'
import { escapeXml } from '../lib/xml'

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts()
  const items = posts.map(({ id, data }) => {
    const url = new URL(`/blog/${id}`, site).href
    return `<item>
<guid>${url}</guid>
<title>${escapeXml(data.title)}</title>
<link>${url}</link>
<description>${escapeXml(data.summary)}</description>
<pubDate>${data.date.toUTCString()}</pubDate>
${data.tags.map((t) => `<category>${escapeXml(t)}</category>`).join('')}
</item>`
  })
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Blog de Iker</title>
<link>${new URL('/blog', site).href}</link>
<description>A veces escribo sobre hacking, tecnología y curiosidades.</description>
<language>es-ES</language>
<atom:link href="${new URL('/feed.xml', site).href}" rel="self" type="application/rss+xml"/>
${items.join('\n')}
</channel></rss>`)
}
