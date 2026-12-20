import { getPublishedArticles } from '~/data/business'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const requestUrl = getRequestURL(event)
  const baseUrl = (requestUrl.origin || config.public.siteUrl || 'https://reachexpress.eg').replace(/\/$/, '')

  const articles = getPublishedArticles()
  const staticPages = ['', '/track', '/dashboard', '/calendar', '/articles']

  const urls = [
    ...staticPages.map((path) => ({
      loc: `${baseUrl}${path || '/'}`,
      lastmod: new Date().toISOString().slice(0, 10),
      changefreq: 'weekly',
      priority: path === '' ? '1.0' : '0.8',
    })),
    ...articles.map((article) => ({
      loc: `${baseUrl}/articles/${article.slug}`,
      lastmod: article.publishedAt,
      changefreq: 'monthly',
      priority: '0.7',
    })),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`

  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return xml
})
