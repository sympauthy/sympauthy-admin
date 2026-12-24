import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { AuthService, type AuthUser } from './AuthService'
import type { User } from 'oidc-client-ts'

export const useAuthStore = defineStore('auth', () => {
  const authService = new AuthService()
  const user = ref<AuthUser | null>(null)
  const initialized = ref(false)
  /** Set once the operator asked to sign out, so the session it ends is not taken for one lost. */
  const signingOut = ref(false)

  const isAuthenticated = computed(() => user.value !== null)
  /** The `sub` of the signed-in operator, which keys what the browser keeps for each of them. */
  const userId = computed(() => user.value?.sub ?? null)
  const userName = computed(() => user.value?.name ?? '')
  const userEmail = computed(() => user.value?.email ?? '')
  const grantedScopes = computed(() => user.value?.scopes ?? [])

  function hasScope(scope: string): boolean {
    return grantedScopes.value.includes(scope)
  }

  function hasAllScopes(scopes: string[]): boolean {
    return scopes.every(hasScope)
  }

  /** The scopes of [scopes] the token was not granted, which a disabled control names. */
  function missingScopes(scopes: string[]): string[] {
    return scopes.filter((scope) => !hasScope(scope))
  }

  function setUser(oidcUser: User | null): void {
    user.value = oidcUser ? AuthService.toAuthUser(oidcUser) : null
  }

  async function initialize(): Promise<void> {
    if (initialized.value) return

    authService.onUserLoaded((oidcUser: User) => {
      setUser(oidcUser)
    })

    authService.onUserUnloaded(() => {
      user.value = null
    })

    authService.onSilentRenewError((error: Error) => {
      console.error('Silent renew error.', error)
      user.value = null
    })

    const existingUser = await authService.getUser()
    if (existingUser) {
      setUser(existingUser)
    }

    initialized.value = true
  }

  /** The operator this browser holds a session for, signed in or not yet renewed. */
  async function storedUserId(): Promise<string | null> {
    return await authService.getStoredUserId()
  }

  async function trySilentRenew(): Promise<boolean> {
    const renewedUser = await authService.trySilentRenew()
    if (renewedUser) {
      setUser(renewedUser)
      return true
    }
    return false
  }

  async function signinRedirect(
    targetUrl?: string,
    extraQueryParams?: Record<string, string>
  ): Promise<void> {
    await authService.signinRedirect(targetUrl, extraQueryParams)
  }

  async function signinRedirectCallback(): Promise<string> {
    const oidcUser = await authService.signinRedirectCallback()
    setUser(oidcUser)
    const state = oidcUser.state as { targetUrl?: string } | undefined
    return state?.targetUrl ?? '/'
  }

  /**
   * Sign out through the server, or, when that fails, sign in again from the panel's root.
   *
   * The sign-in waits for the library to give up, since giving up stops whatever the page was
   * loading, a redirect already under way included.
   */
  async function signout(): Promise<void> {
    signingOut.value = true
    if (!(await authService.signout())) {
      user.value = null
      await authService.signinRedirect()
    }
  }

  async function makeAuthorizationHeaders(
    method: string,
    path: string
  ): Promise<Record<string, string>> {
    return await authService.makeAuthorizationHeaders(method, path)
  }

  return {
    user,
    initialized,
    signingOut,
    isAuthenticated,
    userId,
    userName,
    userEmail,
    grantedScopes,
    hasScope,
    hasAllScopes,
    missingScopes,
    initialize,
    storedUserId,
    trySilentRenew,
    signinRedirect,
    signinRedirectCallback,
    signout,
    makeAuthorizationHeaders
  }
})
