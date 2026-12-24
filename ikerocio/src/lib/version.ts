/** Momento del build en hora peninsular: AAAA.MM.DD-HHmm */
export const version = new Date()
  .toLocaleString('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' })
  .replaceAll('-', '.')
  .replace(' ', '-')
  .replace(':', '')
