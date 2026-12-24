const nextTranslate = require("next-translate-plugin");
const { locales, defaultLocale } = require("./i18n.json");

// Versión = momento del build en hora peninsular: AAAA.MM.DD-HHmm
// Se guarda en process.env para que todos los procesos del build usen la misma
process.env.NEXT_PUBLIC_APP_VERSION ||= new Date()
  .toLocaleString("sv-SE", {
    timeZone: "Europe/Madrid",
    dateStyle: "short",
    timeStyle: "short",
  })
  .replaceAll("-", ".")
  .replace(" ", "-")
  .replace(":", "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION },
  // El plugin solo lo añade si existe pages/, que no está en la imagen Docker final
  i18n: { locales, defaultLocale },
};

module.exports = nextTranslate(nextConfig, { turbopack: true });
