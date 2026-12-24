# ikerocio.com

Web personal y blog de Iker Ocio, hechos con [Astro](https://astro.build) y desplegados en Vercel. El código está en `ikerocio/`.

```sh
cd ikerocio
npm install
npm run dev      # http://localhost:4321, con los borradores visibles
npm run build
```

## Escribir un post

Crea `ikerocio/src/content/blog/<url-del-post>/index.md` y deja las imágenes en esa misma carpeta:

```md
---
title: Mi post
date: 2026-12-24
summary: Una frase para Google y para el listado.
tags: [Docker, Ciberseguridad]
image: ./portada.webp
draft: true
---

Texto en markdown, con ![una descripción](./captura.webp).
```

`image`, `updated` y `draft` son opcionales. Con `draft: true` el post no se publica. Las imágenes se optimizan solas.

## Dónde está cada cosa

- `src/data/cv.ts`: experiencia, formación, diplomas y proyectos.
- `src/i18n/`: textos de la portada en español e inglés.
- `src/styles.css`: todo el estilo.
- `vercel.json`: redirecciones desde blog.ikerocio.com.
