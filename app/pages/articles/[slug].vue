<script setup lang="ts">
import { businessInfo, getPublishedArticles } from '~/data/business'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const publishedArticles = computed(() => getPublishedArticles())
const article = computed(() => publishedArticles.value.find((item) => item.slug === slug.value))

if (!article.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'المقال غير موجود',
  })
}

const relatedArticles = computed(() =>
  publishedArticles.value.filter((item) => item.slug !== slug.value).slice(0, 2)
)

useSeoMeta({
  title: () => article.value?.seoTitle || businessInfo.fullName,
  description: () => article.value?.seoDescription || businessInfo.tagline,
  keywords: () => article.value?.keywords || '',
  ogType: 'article',
})
</script>

<template>
  <article v-if="article" class="py-12 sm:py-20">
    <div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
      <nav class="mb-8 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400" aria-label="مسار التنقل">
        <NuxtLink to="/" class="transition hover:text-orange-600 dark:hover:text-orange-400">الرئيسية</NuxtLink>
        <span>/</span>
        <NuxtLink to="/articles" class="transition hover:text-orange-600 dark:hover:text-orange-400">المقالات</NuxtLink>
        <span>/</span>
        <span class="font-semibold text-slate-900 dark:text-white">{{ article.title }}</span>
      </nav>

      <header data-aos="fade-up">
        <div class="flex flex-wrap items-center gap-3 text-xs">
          <span class="rounded-full bg-orange-500/15 px-3.5 py-1 font-semibold text-orange-600 dark:text-orange-400">
            {{ article.category }}
          </span>
          <span class="text-slate-500 dark:text-slate-400">{{ article.readTime }}</span>
          <span class="text-slate-300 dark:text-slate-700">•</span>
          <time :datetime="article.publishedAt" class="text-slate-500 dark:text-slate-400">
            {{ article.publishedAt }}
          </time>
        </div>

        <h1 class="mt-4 text-3xl font-bold leading-snug text-slate-900 sm:text-4xl dark:text-white">
          {{ article.title }}
        </h1>
        <p class="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
          {{ article.excerpt }}
        </p>
      </header>

      <div class="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 shadow-lg dark:border-slate-800 dark:bg-navy-900" data-aos="fade-up">
        <img :src="article.image" :alt="article.title" class="aspect-[16/9] w-full object-cover" />
      </div>

      <div class="mt-10 space-y-6 text-base leading-loose text-slate-700 sm:text-lg dark:text-slate-300" data-aos="fade-up">
        <p v-for="(paragraph, idx) in article.content" :key="idx">{{ paragraph }}</p>

        <section v-for="(sec, sIdx) in article.sections" :key="sIdx" class="pt-4">
          <h2 class="mb-3 text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">{{ sec.heading }}</h2>
          <p>{{ sec.body }}</p>
        </section>
      </div>

      <div class="mt-12 rounded-3xl border border-orange-500/30 bg-gradient-to-l from-navy-900 to-navy-950 p-7 text-white shadow-xl sm:p-9" data-aos="fade-up">
        <div class="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 class="text-xl font-bold sm:text-2xl">جاهز لشحن طلباتك بأسرع وقت في مصر؟</h2>
            <p class="mt-2 text-sm text-slate-300">
              أنشئ شحنتك الآن عبر لوحة تحكم ريتش إكسبريس وأصدر رقم التتبع فوراً.
            </p>
          </div>
          <div class="flex flex-wrap gap-3">
            <NuxtLink to="/dashboard?new=1" class="rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-400">
              أنشئ شحنة الآن
            </NuxtLink>
            <NuxtLink to="/track" class="rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500/20">
              تتبع شحنة
            </NuxtLink>
          </div>
        </div>
      </div>

      <section v-if="relatedArticles.length" class="mt-16 border-t border-slate-200 pt-12 dark:border-slate-800">
        <div class="flex items-center justify-between gap-4">
          <h2 class="text-2xl font-bold text-slate-900 dark:text-white">مقالات ذات صلة</h2>
          <NuxtLink to="/articles" class="text-sm font-bold text-orange-600 hover:text-orange-500 dark:text-orange-400">
            عرض جميع المقالات ←
          </NuxtLink>
        </div>

        <div class="mt-6 grid gap-6 sm:grid-cols-2">
          <article
            v-for="rel in relatedArticles"
            :key="rel.id"
            class="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-navy-900/70"
          >
            <NuxtLink :to="`/articles/${rel.slug}`" class="block aspect-[16/9] overflow-hidden">
              <img :src="rel.image" :alt="rel.title" class="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </NuxtLink>
            <div class="p-5">
              <span class="text-xs font-semibold text-orange-600 dark:text-orange-400">{{ rel.category }}</span>
              <h3 class="mt-2 text-base font-bold text-slate-900 dark:text-white">
                <NuxtLink :to="`/articles/${rel.slug}`" class="hover:text-orange-600 dark:hover:text-orange-400">
                  {{ rel.title }}
                </NuxtLink>
              </h3>
            </div>
          </article>
        </div>
      </section>
    </div>
  </article>
</template>
