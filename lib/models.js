export const DEFAULT_MODEL = "meta/muse-ember-1.1:free";

export const AVAILABLE_MODELS = [
  {
    id: "meta/muse-ember-1.1:free",
    label: "Muse",
    provider: "Meta",
    supportsReasoning: true,
  },
  {
    id: "openai/gpt-4o",
    label: "GPT-4o",
    provider: "OpenAI",
  },
  {
    id: "openai/gpt-4o-mini",
    label: "4o-mini",
    provider: "OpenAI",
  },
];

export const ALLOWED_MODEL_IDS = new Set(AVAILABLE_MODELS.map((m) => m.id));
