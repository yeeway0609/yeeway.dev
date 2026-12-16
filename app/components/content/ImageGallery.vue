<!--
  ::image-gallery{class="grid grid-cols-2 gap-4"}
  ![](圖片網址 1)
  ![](圖片網址 2)
  ::
  mdc-unwrap="p" 拆掉 Markdown 段落外層，讓每張圖片直接成為 grid item
-->
<template>
  <div>
    <slot mdc-unwrap="p" />
  </div>
</template>
