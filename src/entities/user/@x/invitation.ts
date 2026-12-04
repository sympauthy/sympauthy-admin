/**
 * Cross-import public API exposed by the `user` entity to the `invitation` entity.
 *
 * Slices on the same layer may not import each other directly (see CLAUDE.md).
 * An invitation embeds the user who signed up with it and the administrator who
 * created or revoked it, so the user slice explicitly publishes the part of its
 * model the invitation slice may use.
 */
export { type UserResource, userIdentifierLabel, userResourceSchema } from '../model/UserResource'
