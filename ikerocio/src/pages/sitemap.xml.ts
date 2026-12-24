import type { APIRoute } from 'astro'
import { getPosts, getTags, tagSlug } from '../lib/blog'

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts()
  const day = (d: Date) => d.toISOString().slice(0, 10)
  const pages: [string, string?][] = [
    ['/'],
    ['/en'],
    ['/blog', day(posts[0].data.date)],
    ...(await getTags()).map(([tag]): [string] => [`/tags/${tagSlug(tag)}`]),
    ['/nse-helper'],
    ['/password-checker'],
    ...posts.map(({ id, data }): [string, string] => [`/blog/${id}`, day(data.updated ?? data.date)]),
  ]
  const urls = pages.map(
    ([path, date]) => `<url><loc>${new URL(path, site).href}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`,
  )
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`)
}
