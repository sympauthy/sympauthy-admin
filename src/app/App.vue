<script lang="ts" setup>
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminLayout from './layout/AdminLayout.vue'
import { useAuthStore } from '@/shared/auth'
import { SaSpinner, SaTooltipProvider } from '@sympauthy/design'

const route = useRoute()
const authStore = useAuthStore()

// A route of the shell with nobody signed in is waiting on the store, or on the redirect to the
// authorization server, so it draws a spinner rather than an empty page.
const showLoading = computed(() => !authStore.isAuthenticated)

// Redirect to login when the user session is lost (e.g. failed token refresh). A sign-out the
// operator asked for is not one: it navigates on its own, and a second redirect would race it.
watch(
  () => authStore.isAuthenticated,
  (isAuthenticated, wasAuthenticated) => {
    if (wasAuthenticated && !isAuthenticated && !authStore.signingOut) {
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

    <AdminLayout v-else>
      <RouterView />
    </AdminLayout>
  </SaTooltipProvider>
</template>
