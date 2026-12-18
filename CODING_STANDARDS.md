# Coding standards

Check every diff against these before opening a PR and when reviewing one. Formatting and syntax belong to the linter and type checker, not here.

## Design

- Solve the problem in front of you. Add an option, layer or abstraction when a second real use needs it.
- Give each module one clear job and a small interface that hides its details.
- Keep business rules in pure functions, apart from the database, network and UI.
- Pass in what varies or comes from outside, such as the clock, settings and services. Reusable code makes no hidden assumptions about its caller.
- Define each rule, constant and default once, and import it everywhere else.

## Readability

- Name things by what they mean to the product, using the terms in `GLOSSARY.md`.
- Prefer plain code over clever code, and early returns over deep nesting.
- Comments explain why, or a constraint the code can't show. Delete any that repeat the code.
- Match the style of the surrounding code. Remove dead code instead of commenting it out.

## Data and errors

- Validate everything from outside at the boundary, then trust the types inside.
- Make invalid states impossible to express in types where it's practical. Avoid type casts; explain any that remain.
- Fail early with a message that says what went wrong and what to do about it. Never swallow an error silently.
- Group database changes that must succeed together in one transaction.

## Security

- Require a session by default. Making something public is a deliberate, visible choice.
- Keep secrets and personal data out of code, logs, error messages and commits.

## Tests

- Test behavior through public interfaces, so tests survive refactoring.
- Every new behavior and bug fix comes with a test that was seen failing first.
- Expected values come from the spec or a worked example, not from repeating the code's own calculation.
- Replace only what's outside our control, such as time and third-party services.
- Tests and their helpers live in each package's `test/` folder, not in `src/`.

## Dependencies

- Add one only when it saves real work over the platform or what's already installed. Prefer maintained packages and free services.

## Changes

- Each PR does one thing. Unrelated cleanup gets its own PR.
- Update the docs, glossary or ADR in the same PR as the change that makes them outdated.
