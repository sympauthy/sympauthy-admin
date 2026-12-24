<script lang="ts" setup>
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminLayout from './layout/AdminLayout.vue'
import { useAuthStore } from '@/shared/auth'
import { SaSpinner, SaTooltipProvider } from '@sympauthy/design'

const route = useRoute()
const authStore = useAuthStore()

const showLayout = computed(() => {
  return route.meta.noLayout !== true && authStore.isAuthenticated
})

// Signed out is never a screen of its own: it is the store loading, or the redirect to the
// authorization server under way, so it is drawn as one spinner rather than an empty page.
const showLoading = computed(() => {
  return route.meta.noLayout !== true && !authStore.isAuthenticated
})

// Redirect to login when the user session is lost (e.g. failed token refresh)
watch(
  () => authStore.isAuthenticated,
  (isAuthenticated, wasAuthenticated) => {
    if (wasAuthenticated && !isAuthenticated) {
      authStore.signinRedirect(route.fullPath)
    }
  }
)
</script>

<template>
  <!-- One provider for every hint, so moving the pointer from one to the next skips the delay the
       first one waited. -->
  <SaTooltipProvider>
    <RouterView v-if="route.meta.noLayout" />

    <div v-else-if="showLoading" class="flex min-h-screen items-center justify-center">
      <SaSpinner size="lg" />
    </div>

    <AdminLayout v-else-if="showLayout">
      <RouterView />
    </AdminLayout>
  </SaTooltipProvider>
</template>
