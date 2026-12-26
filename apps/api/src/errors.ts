/**
 * The first thing that went wrong, under the errors that wrap it. A failed query's own message
 * only repeats the query and its values, which can be personal; the reason is in its cause.
 */
export function rootCause(error: Error): Error {
  const inner: unknown = error instanceof AggregateError ? error.errors[0] : error.cause;
  return inner instanceof Error ? rootCause(inner) : error;
}
