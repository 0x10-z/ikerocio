const nextTranslate = require("next-translate-plugin");
const { locales, defaultLocale } = require("./i18n.json");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // El plugin solo lo añade si existe pages/, que no está en la imagen Docker final
  i18n: { locales, defaultLocale },
};

module.exports = nextTranslate(nextConfig, { turbopack: true });
