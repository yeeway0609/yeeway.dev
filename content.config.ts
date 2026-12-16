import { defineCollection, defineContentConfig } from '@nuxt/content'
import { defineSitemapSchema } from '@nuxtjs/sitemap/content'
import { z } from 'zod'

export default defineContentConfig({
  collections: {
    blog: defineCollection({
      type: 'page',
      source: 'blog/*.md',
      schema: z.object({
        tags: z.array(z.string()),
        publishedOn: z.date(),
        coverImageUrl: z.string().nullish(),
        sitemap: defineSitemapSchema({ z, name: 'blog' }),
      }),
    }),
    pages: defineCollection({
      type: 'page',
      source: 'pages/*.md',
    }),
    projects: defineCollection({
      type: 'data',
      source: 'projects.yml',
      schema: z.object({
        items: z.array(z.object({
          title: z.string(),
          description: z.string(),
          imageURL: z.string(),
          responsibilities: z.string(),
          websiteTitle: z.string().nullish(),
          websiteURL: z.string().nullish(),
          githubTitle: z.string().nullish(),
          githubURL: z.string().nullish(),
          articleTitle: z.string().nullish(),
          articleURL: z.string().nullish(),
          awardTitle: z.string().nullish(),
          awardURL: z.string().nullish(),
          tags: z.array(z.string()),
        })),
        contributions: z.array(z.object({
          repo: z.string(),
          repoURL: z.string(),
          description: z.string(),
          pulls: z.array(z.object({ title: z.string(), url: z.string() })),
        })),
      }),
    }),
    library: defineCollection({
      type: 'data',
      source: 'library.csv',
      schema: z.object({
        notionId: z.string(),
        title: z.string(),
        type: z.enum(['tv', 'movie', 'book']),
        rating: z.coerce.number(),
        imageUrl: z.string().nullish(),
        releaseDate: z.string().nullish(),
        externalUrl: z.string().nullish(),
      }),
    }),
  },
})
