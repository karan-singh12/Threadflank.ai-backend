import { findModel } from './model-presets';

/**
 * A brand's own model is built from fixed choices, never free text: every trait below maps to words
 * we wrote, so the description the engine is given is always one we can stand behind. The only free
 * text is `notes`, which goes in as art direction the same way a shoot's direction line does.
 */

export const AVATAR_GENDERS = [
  { id: 'woman', label: 'Woman', prompt: 'woman' },
  { id: 'man', label: 'Man', prompt: 'man' },
] as const;

/** Swatches are for the panel's picker; the prompt is what the engine reads. */
export const AVATAR_SKIN_TONES = [
  { id: 'fair', label: 'Fair', swatch: '#f1d3bd', prompt: 'fair skin with warm undertones' },
  { id: 'light', label: 'Light', swatch: '#e2b897', prompt: 'light skin' },
  { id: 'wheatish', label: 'Wheatish', swatch: '#c99a72', prompt: 'wheatish South Asian skin' },
  { id: 'medium', label: 'Medium', swatch: '#a8774f', prompt: 'medium brown skin' },
  { id: 'dusky', label: 'Dusky', swatch: '#835636', prompt: 'dusky brown skin' },
  { id: 'deep', label: 'Deep', swatch: '#5a3a24', prompt: 'deep brown skin' },
] as const;

export const AVATAR_AGES = [
  { id: '18-24', label: '18–24', prompt: 'in their early twenties' },
  { id: '25-34', label: '25–34', prompt: 'in their late twenties' },
  { id: '35-44', label: '35–44', prompt: 'in their late thirties' },
  { id: '45+', label: '45+', prompt: 'in their early fifties' },
] as const;

/** Hair choices, each limited to the genders it reads naturally for. */
export const AVATAR_HAIR = [
  { id: 'long-straight', label: 'Long, straight', genders: ['woman'], prompt: 'long straight dark hair worn open' },
  { id: 'long-wavy', label: 'Long, wavy', genders: ['woman'], prompt: 'long soft waves of dark hair' },
  { id: 'bun', label: 'Bun', genders: ['woman'], prompt: 'dark hair in a neat low bun' },
  { id: 'bob', label: 'Bob', genders: ['woman'], prompt: 'a sleek chin-length bob' },
  { id: 'curly', label: 'Curly', genders: ['woman', 'man'], prompt: 'natural curly hair' },
  { id: 'short-crop', label: 'Short crop', genders: ['man'], prompt: 'short, neatly cropped dark hair' },
  { id: 'textured', label: 'Textured', genders: ['man'], prompt: 'textured medium-length dark hair swept back' },
  { id: 'long-tied', label: 'Long, tied', genders: ['man'], prompt: 'long dark hair tied back' },
] as const;

export const AVATAR_GENDER_IDS = AVATAR_GENDERS.map((g) => g.id) as unknown as [string, ...string[]];
export const AVATAR_SKIN_IDS = AVATAR_SKIN_TONES.map((s) => s.id) as unknown as [string, ...string[]];
export const AVATAR_AGE_IDS = AVATAR_AGES.map((a) => a.id) as unknown as [string, ...string[]];
export const AVATAR_HAIR_IDS = AVATAR_HAIR.map((h) => h.id) as unknown as [string, ...string[]];

/** Models one brand can keep. */
export const MAX_AVATARS = 12;

/** Prefix that marks a model shot as taken on one of the brand's own models. */
export const AVATAR_PREFIX = 'avatar:';

export type AvatarTraits = {
  gender: string;
  bodyId: string;
  skinTone: string;
  ageRange: string;
  hair: string;
  notes?: string | null;
};

/** Whether this hair choice fits this gender. */
export const hairFits = (hair: string, gender: string) =>
  AVATAR_HAIR.some((h) => h.id === hair && (h.genders as readonly string[]).includes(gender));

/**
 * Who the model is, in words: "a woman in their late twenties with wheatish South Asian skin, long
 * soft waves of dark hair, and an average, balanced build...". Used both to render the portrait and
 * on every shoot, so a model without a portrait still comes back as the same kind of person.
 */
export function describeAvatar(a: AvatarTraits): string {
  const gender = AVATAR_GENDERS.find((g) => g.id === a.gender)?.prompt ?? 'person';
  const age = AVATAR_AGES.find((x) => x.id === a.ageRange)?.prompt ?? '';
  const skin = AVATAR_SKIN_TONES.find((s) => s.id === a.skinTone)?.prompt ?? '';
  const hair = AVATAR_HAIR.find((h) => h.id === a.hair)?.prompt ?? '';
  // The body presets read "a curvy plus-size adult fashion model with ..."; keep the build words.
  const preset = findModel(a.bodyId)?.prompt ?? '';
  const m = preset.match(/^an? (.*?)(?:adult )?fashion model with (.*)$/);
  const body = m ? (m[1].trim() ? `a ${m[1].trim()} build with ${m[2]}` : m[2]) : preset;
  const notes = a.notes?.trim();
  return [
    `an adult ${gender} fashion model ${age}`.trim(),
    skin && `with ${skin}`,
    hair,
    body && `and ${body}`,
    notes && `(${notes})`,
  ]
    .filter(Boolean)
    .join(', ')
    .replace(/, and /, ' and ');
}

/** The portrait render: the model on their own, in plain clothes, as the reference for every shoot. */
export function portraitPrompt(a: AvatarTraits): string {
  return [
    `Create a photorealistic full-length studio photograph of ${describeAvatar(a)}.`,
    'They stand straight on, arms relaxed, wearing a plain fitted white t-shirt and slim neutral trousers, barefoot, against a seamless light grey studio backdrop.',
    'Soft even key light, true-to-life skin texture, sharp focus, the quality of a model agency test shot.',
    'Exactly one person. No text, logo or watermark. No jewellery or accessories.',
  ].join('\n\n');
}
