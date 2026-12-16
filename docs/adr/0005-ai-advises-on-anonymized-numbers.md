# The AI assistant advises using anonymized, precomputed numbers (Gemini free tier)

Safe to Spend and every other figure are calculated with fixed rules in `packages/core`. The AI assistant only *explains* those numbers and answers "Can I afford…?" with them. It never does its own math and never creates or changes data. It runs on Google's Gemini API free tier (project rule: prefer free third-party services). Free-tier prompts may be used by Google and read by human reviewers, so the backend sends only computed, anonymized figures: no notes, merchant names, wallet names or account digits. The provider sits behind a small interface in `apps/api`, so moving to a paid tier or another provider is a one-file change.

## Considered Options

- **Anthropic Claude API:** rejected for now because it costs money per request.
- **Letting the model read raw transactions:** rejected. It's a privacy risk on the free tier, and the model's math can't be trusted.
