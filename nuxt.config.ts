import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxtjs/color-mode'],

  runtimeConfig: {
    public: {
      siteUrl: 'https://reachexpress.eg',
    },
  },

  colorMode: {
    classSuffix: '',
    preference: 'system',
    fallback: 'dark',
  },

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'ar',
        dir: 'rtl',
      },
      title: 'Reach Express | ريتش إكسبريس للشحن السريع والخدمات اللوجستية',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'ريتش إكسبريس (Reach Express) - أسرع شبكة شحن وتوصيل بين جميع محافظات مصر. تتبع لحظي للشحنات، تحصيل نقدي COD، لوحة تحكم متكاملة للتجار، وتقويم ذكي للاستلام والتسليم.',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/jpeg', href: '/images/logo.jpg' },
      ],
    },
  },
})
