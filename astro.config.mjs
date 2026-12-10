// @ts-check
import { defineConfig } from 'astro/config';
import trustKit, { pageDates } from './src/integrations/trust-kit.mjs';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://canadanetpay.com',
  /*
   * Pages consolidees le 2026-09-22 : vingt montants dont le texte ne
   * differait que par un chiffre, 378 paires relevees trop proches. Leur
   * contenu reste accessible dans le tableau de /salary/, qui donne le net
   * calcule pour chacun d'eux et permet de les comparer.
   */
  redirects: {
    '/bonus-calculator/': '/bonus-tax-calculator/',
    '/guides/federal-tax-brackets-2025/': '/guides/federal-tax-brackets-2026/',
    '/updates/cra-2025-rates-update/': '/updates/cra-2026-rates-update/',
    '/salary/25000-salary-after-tax/': '/salary/',
    '/salary/30000-salary-after-tax/': '/salary/',
    '/salary/35000-salary-after-tax/': '/salary/',
    '/salary/40000-salary-after-tax/': '/salary/',
    '/salary/45000-salary-after-tax/': '/salary/',
    '/salary/55000-salary-after-tax/': '/salary/',
    '/salary/60000-salary-after-tax/': '/salary/',
    '/salary/65000-salary-after-tax/': '/salary/',
    '/salary/70000-salary-after-tax/': '/salary/',
    '/salary/80000-salary-after-tax/': '/salary/',
    '/salary/85000-salary-after-tax/': '/salary/',
    '/salary/90000-salary-after-tax/': '/salary/',
    '/salary/95000-salary-after-tax/': '/salary/',
    '/salary/110000-salary-after-tax/': '/salary/',
    '/salary/120000-salary-after-tax/': '/salary/',
    '/salary/130000-salary-after-tax/': '/salary/',
    '/salary/140000-salary-after-tax/': '/salary/',
    '/salary/175000-salary-after-tax/': '/salary/',
    '/salary/200000-salary-after-tax/': '/salary/',
    '/salary/300000-salary-after-tax/': '/salary/',
  },

  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'fr'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    trustKit({ lang: 'en', siteUrl: 'https://canadanetpay.com', siteName: 'Canada Net Pay', founded: '2026-06-27', about: '/about/', method: '/methodology/' }), react(),
    // /embed/ : page d'iframe en noindex, hors sitemap
    // lastmod = date git de chaque page, posée par trust-kit (listé avant : ses hooks de fin de build passent d'abord)
    sitemap({ filter: (page) => !new URL(page).pathname.startsWith('/embed/'),
      serialize: (item) => { const d = pageDates.get(new URL(item.url).pathname); return d ? { ...item, lastmod: d } : item; } })],
  vite: {
    plugins: [tailwindcss()],
  },
});
