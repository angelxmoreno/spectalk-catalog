# SpecTalk catalog

SpecTalk reads `catalog.json` when it opens and every few hours after that. It lists the providers people can add with one click, and what each model does: chat, voice, speech to text, image or other. Changing it here updates the app for everyone, with no new version needed.

There are no keys or personal settings in here, and there never should be.

## Changing it

- **A provider:** edit `providers` at the top of `catalog.json`.
  - `list`: how to get its models. `models` is the usual way, `ollama` is Ollama's own.
  - `all`: every model it has does this.
  - `models`: what each model does, by exact name.
- **What a model does:** run `bun make.ts`. It rebuilds `known` and OpenAI's `models` from two public lists. If they're wrong about one, put it in `HAND` in `make.ts`.
- Set `updated` to the current time when you edit by hand. The app ignores a copy that isn't newer than the one it has. `make.ts` does this for you.

The app won't change the address of a provider it already ships with, so an edit here can't send anyone's key somewhere else.

## Where it comes from

Model types come from [LiteLLM](https://github.com/BerriAI/litellm) and [models.dev](https://github.com/anomalyco/models.dev), both under the MIT license. Their notices are in `NOTICES.md`.
