import { claimIsComputed, type ClaimResource } from '@/entities/claim'
import type { CreateInvitationInput } from '@/entities/invitation'
import { translateMessage } from '@/shared/i18n'
import { displayTimeZone, endOfDay, toApiDateTime } from '@/shared/lib'

/** A claim the invitation pre-assigns, as the claims step holds it. */
export interface InvitationDraftClaim {
  claim: ClaimResource
  /** Written as the API takes every claim value of an invitation: a boolean as `true` or `false`. */
  value: string
  locked: boolean
}

/**
 * The presets the details step offers, in days, the same on every deployment. Seven and thirty are
 * the server's own default and maximum where a deployment leaves them unset; the admin API publishes
 * neither, so a deployment's own are not offered.
 */
export const INVITATION_EXPIRY_PRESETS = ['1', '7', '30'] as const

/**
 * How long the invitation lasts: a preset's number of days from the moment it is created, or until
 * the end of the day chosen. Written as text, as a radio's value is.
 */
export type InvitationExpiry = (typeof INVITATION_EXPIRY_PRESETS)[number] | 'date'

/** Everything the steps before the review ask for. */
export interface InvitationDraft {
  audienceId: string | null
  claims: InvitationDraftClaim[]
  note: string
  expiry: InvitationExpiry
  /** The day chosen under `date`, written `YYYY-MM-DD` as a date input writes it. */
  expiryDate: string
}

/** A draft nothing has been answered in yet: no audience, no claim, no note, and seven days. */
export function emptyInvitationDraft(): InvitationDraft {
  return { audienceId: null, claims: [], note: '', expiry: '7', expiryDate: '' }
}

const DAY_IN_MS = 24 * 60 * 60 * 1000

/**
 * When an invitation created at [now] expires: that many days after it for a preset, or the end of
 * the day chosen in the zone the panel writes dates in, which is the zone the operator read the day
 * in. Null while no day is chosen.
 */
export function invitationDraftExpiresAt(draft: InvitationDraft, now: Date): Date | null {
  if (draft.expiry !== 'date') {
    return new Date(now.getTime() + Number(draft.expiry) * DAY_IN_MS)
  }
  return draft.expiryDate ? endOfDay(draft.expiryDate, displayTimeZone()) : null
}

/** The claims the draft pre-assigns that it also locks. */
export function invitationDraftLockedClaims(draft: InvitationDraft): InvitationDraftClaim[] {
  return draft.claims.filter((claim) => claim.locked)
}

/**
 * What the server is asked to create from [draft], at [now]. A preset is reckoned from the moment
 * the request is sent, which is the moment the server creates the invitation, give or take the
 * request's flight.
 */
export function createInvitationInput(draft: InvitationDraft, now: Date): CreateInvitationInput {
  const input: CreateInvitationInput = { audience_id: draft.audienceId ?? '' }
  const expiresAt = invitationDraftExpiresAt(draft, now)
  if (expiresAt) {
    input.expires_at = toApiDateTime(expiresAt)
  }
  if (draft.claims.length > 0) {
    input.claims = Object.fromEntries(draft.claims.map(({ claim, value }) => [claim.id, value]))
  }
  const locked = invitationDraftLockedClaims(draft)
  if (locked.length > 0) {
    input.locked_claims = locked.map(({ claim }) => claim.id)
  }
  const note = draft.note.trim()
  if (note) {
    input.note = note
  }
  return input
}

/**
 * The claims an invitation pre-assigns, read back in a few words — "2 claims, 1 locked" — as the
 * stepper and the code's step sum them up.
 */
export function invitationClaimsSummary(count: number, locked: number): string {
  if (count === 0) {
    return translateMessage('pages.invitationNew.claimsSummary.none')
  }
  const claims = translateMessage('pages.invitationNew.claimsSummary.claims', { count }, count)
  return locked === 0
    ? claims
    : translateMessage('pages.invitationNew.claimsSummary.locked', { claims, locked })
}

/**
 * Whether an invitation can pre-assign [claim]: one in use, collected rather than computed by the
 * server — which writes those itself — and not holding JSON, which no field of the flow fills.
 * Whether its audience accepts it is the claim collection's to answer.
 */
export function invitationCanPreAssign(claim: ClaimResource): boolean {
  return claim.enabled && !claimIsComputed(claim) && claim.type !== 'json'
}
