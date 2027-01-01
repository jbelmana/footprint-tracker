// Errors a person can do something about. Their message is shown as it is.

/** The rules don't allow this change. */
export class InvalidChange extends Error {}

export class NotFound extends Error {}

/** Someone else changed it after the caller last saw it. */
export class Stale extends Error {}

/** A file in the vault can't be read without losing something. A person has to look at it. */
export class DamagedFile extends Error {}
