import type { JSONSchemaType } from 'ajv'

// The object form of a resource's AJV schema. Reading its parts off `JSONSchemaType<T>` without
// narrowing it to an object first would accept a missing key, a wrong `type` or an extra key alike.
type ObjectSchema<T> = Extract<JSONSchemaType<T>, { type: 'object' }>

/**
 * The `properties` of [T]'s schema, which a base resource declares once and two resources over the
 * same record spread into their own. AJV publishes no name for it.
 */
export type ObjectSchemaProperties<T> = NonNullable<ObjectSchema<T>['properties']>

/** The `required` of [T]'s schema, spread as [ObjectSchemaProperties] is. */
export type ObjectSchemaRequired<T> = NonNullable<ObjectSchema<T>['required']>
