import { WORLDS } from '../../cabinet/js/worlds.js';

// What stands on each pair of pages.
// [what, x, z, height, options]  x and z are in the book's own metres: spine at 0, front edge at +.95, page 1.5 wide.
// pull: where the paper tab moves the piece {x, y, r, s}. move: how it breathes. y: held up by a paper strip.
export const HELLO = 'hello', END = 'career';
export const ORDER = [HELLO, 'the-amazing-saniboy', 'maleficus', 'tikto-king', 'alberts-ark-idle', 'draft-fever-bowl', 'the-plooshies', 'shells-and-tails', END];
const world = slug => ({ wall: WORLDS[slug].wall, floor: WORLDS[slug].floor, mote: WORLDS[slug].mote });
export const SPREADS = {
  [HELLO]: {
    paper: '#ffd65c', back: '#e8552f', ink: '#ffffff', tab: '#1d6fb8', rays: ['#ffd65c', '#ffc53a'],
    things: [['letters', 0, -.4, .74, { str: 'Saif', y: .32, w: 800, fill: '#ffd65c', line: '#7a1f12', pull: { y: .16, s: 1.08 } }], ['letters', 0, -.16, .27, { str: 'Unity developer', y: .06, w: 1150, fill: '#1d6fb8', line: '#0b2f63' }], ['wizard', -1.13, -.3, .98, { pull: { r: .16 } }], ['ship', 1.05, -.34, .82, { pull: { x: .08, r: -.12 }, move: 'bob' }], ['pink', -.72, .18, .5, { pull: { y: .16 }, move: 'hop' }], ['orange', .74, .2, .48, { pull: { y: .16 }, move: 'hop' }], ['panda', .32, .4, .34, { pull: { y: .12 }, move: 'hop' }], ['bunny', -.3, .4, .42, { pull: { y: .12 }, move: 'hop' }], ['germ', -1.2, .46, .36, { move: 'sway', pull: { r: 1.2 } }], ['qb', 1.17, .3, .44, { pull: { x: -.1 } }]],
  },
  'the-amazing-saniboy': { ...world('the-amazing-saniboy'), paper: '#e9f1f3', back: '#1673bd', ink: '#ffffff', tab: '#e3222b',
    things: [['boys', -1.02, -.02, .74, { pull: { x: .3 } }], ['germ', 1.1, -.08, .6, { move: 'sway', pull: { x: .1, y: .17, r: -1.6, s: .55 } }], ['yellow', .82, .38, .27, { move: 'hop', pull: { x: .4, r: -.8 } }], ['bomb', -.62, .42, .28, { move: 'hop', pull: { x: -.5, r: .8 } }], ['witch', 1.24, -.5, .42, { y: .82, move: 'float', pull: { y: .2, x: .1 } }], ['bubble', -.4, .3, .12, { y: .1, move: 'float', pull: { y: .5 } }], ['bubble', -.78, .2, .16, { y: .3, move: 'float', pull: { y: .6, x: .3 } }], ['bubble', .3, .42, .1, { y: .06, move: 'float', pull: { y: .4 } }]] },
  maleficus: { ...world('maleficus'), paper: '#4a3352', back: '#2c0f45', ink: '#ffeccc', tab: '#cf4a08',
    things: [['wizard', -1.0, -.02, .98, { pull: { x: .16, r: -.1 } }], ['flame', 1.02, -.05, .56, { move: 'fire', pull: { s: 1.7 } }], ['flame', 1.28, .16, .4, { move: 'fire', pull: { s: 1.8 } }], ['flame', .68, .36, .27, { move: 'fire', pull: { s: 2 } }], ['flame', -.5, .4, .24, { move: 'fire', pull: { s: 2 } }], ['mallogo', 0, .3, .32, { pull: { y: .08 } }], ['crystal', -1.32, .32, .27, { move: 'sway' }], ['crystal', 1.3, -.5, .3, { y: .9, move: 'float', pull: { y: .2 } }]] },
  'tikto-king': { ...world('tikto-king'), paper: '#c4efe2', back: '#d65388', ink: '#ffffff', tab: '#c45a0a',
    things: [['pink', -1.02, .02, .74, { move: 'hop', pull: { x: .2, y: .14 } }], ['orange', 1.02, .02, .72, { move: 'hop', pull: { x: -.2, y: .14 } }], ['cross', -.45, .38, .24, { move: 'sway', pull: { r: 1.57, y: .13, x: .12 } }], ['nought', 0, .42, .24, { move: 'sway', pull: { y: .14 } }], ['cross', .45, .38, .24, { move: 'sway', pull: { r: -1.57, y: .13, x: -.12 } }], ['carton', 1.27, .4, .26, {}], ['nought', -1.27, -.5, .24, { y: .95, move: 'float' }], ['cross', 1.27, -.5, .24, { y: .95, move: 'float' }]] },
  'alberts-ark-idle': { ...world('alberts-ark-idle'), paper: '#53cfd8', back: '#0c6f9c', ink: '#ffffff', tab: '#b81f45',
    things: [['ship', -.98, .06, .78, { move: 'sail', pull: { x: .5, r: -.06 } }], ['wave', -.72, .22, .15, { move: 'tide' }], ['palm', 1.16, -.02, .66, { move: 'sway', pull: { r: -.2 } }], ['wave', .72, .3, .14, { move: 'tide' }], ['arklogo', .62, .38, .34, { pull: { y: .1 } }], ['cloud', -1.2, -.52, .2, { y: .96, move: 'float', pull: { x: .3 } }], ['cloud', 1.15, -.5, .22, { y: .92, move: 'float', pull: { x: -.3 } }]] },
  'draft-fever-bowl': { ...world('draft-fever-bowl'), paper: '#3f9b3a', back: '#1531a8', ink: '#ffffff', tab: '#e2521d',
    things: [['qb', -1.0, .0, .66, { pull: { r: -.1, x: .06 } }], ['runner', 1.12, .02, .86, { pull: { y: .06, s: 1.08 } }], ['football', -.5, .3, .17, { y: .16, move: 'float', pull: { x: 1.2, y: .75, r: -5 } }], ['dfblogo', .55, .38, .32, {}], ['post', -.62, -.12, .62, {}], ['post', 1.34, -.45, .7, {}]] },
  'the-plooshies': { ...world('the-plooshies'), paper: '#6b6078', back: '#6a3fa8', ink: '#ffffff', tab: '#c2410c',
    things: [['stop', -1.0, -.14, .62, {}], ['panda', -.82, .24, .42, { move: 'hop', pull: { x: .66, y: .05 } }], ['sign', -1.33, .2, .5, { move: 'sway' }], ['blossom', 1.18, -.12, .74, { move: 'sway' }], ['plologo', .52, .1, .24, { pull: { y: .08 } }], ['hydrant', 1.2, .3, .26, {}], ['cloud', 1.2, -.5, .22, { y: .94, move: 'float', pull: { x: -.2 } }]] },
  'shells-and-tails': { ...world('shells-and-tails'), paper: '#2c4a2a', back: '#0e2233', ink: '#ffe9c9', tab: '#b8450f',
    things: [['house', -1.02, -.16, .92, {}], ['turtle', -.62, .3, .5, { move: 'hop', pull: { x: .42 } }], ['bunny', 1.02, .08, .68, { move: 'hop', pull: { y: .2 } }], ['mushroom', 1.32, .28, .28, { move: 'sway', pull: { s: 1.5 } }], ['lantern', .72, .3, .42, { move: 'sway' }], ['grass', -.85, .46, .11, { move: 'sway' }], ['grass', .85, .48, .11, { move: 'sway' }], ['mushroom', -1.3, .36, .24, { move: 'sway', pull: { s: 1.5 } }]] },
  [END]: {
    paper: '#bfe3a1', back: '#1f8a86', ink: '#ffffff', tab: '#ee4b2b', rays: ['#8fd3ee', '#a9def3'], things: [], // studios are added from the data
  },
};
