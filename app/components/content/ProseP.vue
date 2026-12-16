<!-- EXPLAIN: 用 div 取代 p，因為圖片會渲染成 <figure>，放在 <p> 內會造成 hydration mismatch -->
<template>
  <div class="content-text mb-4 sm:mb-6">
    <slot />
  </div>
</template>
