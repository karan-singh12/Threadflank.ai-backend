import type { BackdropPreset, FramingPreset, ModelPreset, PosePreset } from './model-presets';

// Turns a shoot into engine instructions. Pure, so the wording can be tested without an API key.
// The one rule: the garment is the product, so it must come out the same colour, cut and print.
// A shot that restyles the piece shows something the brand can't ship

export type ShootSetup = {
  // A studio body, or the brand's own model in words (see avatars.ts)
  model: Pick<ModelPreset, 'prompt'>;
  pose: PosePreset;
  backdrop: BackdropPreset;
  framing: FramingPreset;
  // Title, category, colours. Helps the engine read the flat photo
  garment?: { title?: string; category?: string; colors?: string[] };
  // e.g. "styled with gold jhumkas"
  direction?: string;
  // A second reference image shows the brand's model, whose face must be kept
  identityReference?: boolean;
};

// Keeps the brand's model recognisable between shoots
export const IDENTITY_RULE =
  'The second reference image shows the model to use. Keep the same person exactly: the same face, features, skin tone, hair and build. Take only the person from it, not their clothes or background.';

// Spelled out feature by feature, "keep the garment the same" alone isn't enough
export const GARMENT_FIDELITY_RULE =
  'GARMENT FIDELITY IS THE TOP PRIORITY. The reference photo is the exact product being sold. Reproduce it precisely: the same colour and shade, the same print, pattern placement and scale, the same fabric, weave and sheen, the same neckline, sleeve length, hem length and overall cut, the same buttons, trims, embroidery and hardware. Do not restyle, recolour, simplify, embellish or "improve" the garment, and do not swap it for a similar one. Fit it to the body with natural drape, folds and shadow as real cloth would fall.';

// Things engines add unless told not to
export const SHOOT_NEGATIVE_RULE =
  'Do not add any text, watermark, logo, label, price tag or graphic overlay. Do not produce a collage, a split frame, a mirror, or more than one person. Do not deform hands, fingers or feet. Do not crop the garment out of the frame. Avoid a plastic, waxy or over-retouched skin finish.';

const list = (values?: string[]) => (values ?? []).map((v) => v.trim()).filter(Boolean);

// Short description from the catalogue row, when the brand picked one
function describeGarment(garment?: ShootSetup['garment']): string {
  if (!garment) return 'the garment in the reference photo';
  const colors = list(garment.colors);
  const parts = [
    colors.length ? colors.slice(0, 3).join(' and ') : '',
    garment.category?.trim() ?? '',
    garment.title?.trim() ? `("${garment.title.trim()}")` : '',
  ].filter(Boolean);
  return parts.length ? `the ${parts.join(' ')} in the reference photo` : 'the garment in the reference photo';
}

// In the order engines read best: what to make, who wears it, pose, place, framing, then the hard rules
export function buildShootPrompt(setup: ShootSetup): string {
  const { model, pose, backdrop, framing } = setup;
  const direction = setup.direction?.trim();

  const lines = [
    `Create a professional fashion e-commerce photograph of ${describeGarment(setup.garment)}, worn by ${model.prompt}.`,
    `The model is ${pose.prompt}.`,
    `The shot is ${framing.prompt}, set against ${backdrop.prompt}.`,
    'Shot on a full-frame camera with an 85mm lens at f/4, sharp focus on the garment, true-to-life colour, the quality of a studio catalogue shoot.',
    direction ? `Art direction from the brand: ${direction}` : '',
    setup.identityReference ? IDENTITY_RULE : '',
    GARMENT_FIDELITY_RULE,
    SHOOT_NEGATIVE_RULE,
  ];

  return lines.filter(Boolean).join('\n\n');
}
