<template>
  <Navigation v-if="showChrome" />
  <RouterView class="content" :class="{ 'content--bare': !showChrome }" />
  <ConfirmDialog />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ConfirmDialog from 'primevue/confirmdialog'
import Navigation from './components/Nav/Navigation.vue'

const route = useRoute()
const showChrome = computed(() => !route.meta.hideChrome)
</script>


<style scoped lang="scss">
.content {
  padding: 1rem 1rem 50px;
  margin-left: var(--admin-sidebar-width);
  background-color: var(--app-background);

  @media screen and (max-width: 800px) {
    margin-left: 0;
  }

  &--bare {
    margin-left: 0;
    padding: 0;
  }
}
</style>

<style lang="scss">
#app {
  --admin-sidebar-width: 16rem;
}

/* ConfirmDialog is teleported to <body>. Preserve explicit line breaks. */
.p-confirmdialog-message {
  white-space: pre-line;
}
</style>
