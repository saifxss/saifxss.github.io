// One cabinet, eight liveries. Each game repaints the whole machine.
// body: painted wood, trim: edge moulding, pop: buttons and stripes, dark: kick panel and story screen.
export const HOME = 'career';
export const SKINS = {
  career:                { body: '#ee4b2b', trim: '#ffc83d', pop: '#0f7fc4', dark: '#7c1622', ink: '#fff6e0' },
  'the-amazing-saniboy': { body: '#1b93e6', trim: '#e3222b', pop: '#ffd233', dark: '#0b2f63', ink: '#ffffff' },
  maleficus:             { body: '#5b2380', trim: '#ff8a1f', pop: '#ffb52e', dark: '#2a0d42', ink: '#ffeccc' },
  'alberts-ark-idle':    { body: '#38aee0', trim: '#f29a26', pop: '#b81f45', dark: '#0b4767', ink: '#fff7e2' },
  'tikto-king':          { body: '#ffd25e', trim: '#ef6fa3', pop: '#3cbfa8', dark: '#74405f', ink: '#fff5d6' },
  'draft-fever-bowl':    { body: '#1c3fd6', trim: '#e2521d', pop: '#f4f6ff', dark: '#0d1c66', ink: '#ffffff' },
  'the-plooshies':       { body: '#9a5fd0', trim: '#f3b04a', pop: '#3fb6e8', dark: '#3f2170', ink: '#fff2dc' },
  'shells-and-tails':    { body: '#1f3a4d', trim: '#ff8b2b', pop: '#f7a4a4', dark: '#0d1c28', ink: '#ffe9c9' },
};
// Released work first, then the rest, then his career as a playable level.
export const ORDER = ['the-amazing-saniboy', 'maleficus', 'tikto-king', 'alberts-ark-idle', 'draft-fever-bowl', 'the-plooshies', 'shells-and-tails', HOME];
export const LETTERED = { maleficus: 'Maleficus', 'tikto-king': 'Tikto King', 'shells-and-tails': 'Shells And Tails' };
