import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://www.ikerocio.com',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  // Cada imagen se sirve al tamaño de la pantalla
  image: { layout: 'constrained' },
  markdown: {
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
  },
})
