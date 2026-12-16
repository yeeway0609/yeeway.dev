<script setup lang="ts">
useSeoMeta({ title: '專案作品' })

const { data, error } = await useAsyncData('projects', async () => {
  try {
    return await queryCollection('projects').first()
  }
  catch (err) {
    console.error('[Projects] Failed to query projects collection:', err)
    throw err
  }
})

if (error.value || !data.value?.items.length) {
  throw createError({ statusCode: 500, statusMessage: '[projects] 讀取 content/projects.yml 失敗', fatal: true })
}
</script>

<template>
  <main class="layout-container w-full pb-20">
    <h1 class="page-title">
      專案作品
    </h1>
    <p class="page-sub-title">
      展示過往的一些作品和貢獻
    </p>

    <div class="grid place-items-center gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      <ProjectsProjectCard
        v-for="project in data?.items"
        :key="project.title"
        :project="project"
      />
    </div>

    <section
      v-if="data?.contributions.length"
      class="mt-16"
    >
      <h2 class="mb-6 text-2xl font-bold">
        開源貢獻
      </h2>
      <ul class="grid gap-4 sm:grid-cols-2">
        <li
          v-for="contribution in data.contributions"
          :key="contribution.repo"
          class="rounded-lg border bg-card p-4 text-card-foreground"
        >
          <NuxtLink
            class="flex items-center gap-2 font-semibold hover:text-primary"
            :to="contribution.repoURL"
            target="_blank"
          >
            <Icon
              class="size-5"
              name="tabler:brand-github"
            />
            {{ contribution.repo }}
          </NuxtLink>
          <p class="mt-2 text-sm text-muted-foreground">
            {{ contribution.description }}
          </p>
          <div class="mt-3 flex flex-col gap-1 text-sm">
            <NuxtLink
              v-for="pull in contribution.pulls"
              :key="pull.url"
              class="w-fit underline underline-offset-3 hover:text-primary"
              :to="pull.url"
              target="_blank"
            >
              {{ pull.title }}
            </NuxtLink>
          </div>
        </li>
      </ul>
    </section>
  </main>
</template>
