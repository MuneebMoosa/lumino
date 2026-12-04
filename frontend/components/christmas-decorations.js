import { Asterisk, Snowflake } from 'lucide-react';
import { FestiveScene } from './festive-motion';

// Horizontal placement and animation phase are fixed so the server draws
// the same spread of flakes on every render, including before hydration.
const snowflakes = [
  [5, 24, 22, .76], [18, 11, 27, .58], [32, 17, 24, .66], [46, 9, 30, .47],
  [12, 14, 29, .62], [25, 26, 23, .76], [38, 11, 28, .56], [51, 19, 26, .54],
  [56, 9, 32, .6], [62, 15, 25, .53], [75, 22, 28, .6], [87, 11, 31, .53],
  [95, 18, 25, .64], [44, 21, 23, .71], [54, 25, 26, .67],
  [3, 10, 29, .39], [9, 12, 24, .5], [15, 9, 31, .35], [21, 15, 26, .6],
  [28, 10, 28, .4], [35, 12, 32, .52], [41, 28, 25, .6], [48, 11, 30, .38],
  [7, 14, 31, .55], [23, 11, 29, .43], [30, 13, 24, .5], [43, 17, 27, .45],
  [59, 21, 27, .7], [66, 10, 30, .65], [70, 16, 26, .56], [79, 12, 23, .53],
  [83, 25, 30, .61], [90, 14, 25, .54], [97, 9, 32, .55],
  [47, 16, 24, .7], [53, 15, 29, .63],
];

// Coordinates follow the four warm bulbs in hero-christmas.webp.
const bulbs = [[64.84, 8.6, 13, -4], [79.02, 5.25, 17, -11],
  [87.12, 3.12, 19, -7], [95.12, 2.5, 23, -12]];

const stringLights = [
  [4, 10], [11, 19], [18, 13], [25, 22], [32, 13], [40, 19],
  [60, 19], [68, 13], [75, 22], [82, 13], [89, 19], [96, 10],
];

export function ChristmasLightString() {
  return <FestiveScene className="christmas-light-string">
    <div className="christmas-light-wire" />
    {stringLights.map(([x, drop], index) => <span key={x} className="christmas-light-drop"
      style={{ left: `${x}%`, '--sag': Math.sqrt(1 - (x / 50 - 1) ** 2), '--drop': `${drop}px` }}>
      <i className="festive-animation" style={{
        animationDuration: `${11 + index % 5 * 3}s`,
        animationDelay: `-${(index * 7 + 3) % 17}s`,
      }} />
    </span>)}
  </FestiveScene>;
}

function Snow({ flakes, phaseOffset = 0 }) {
  return <div className="christmas-snow">
    {flakes.map(([x, size, duration, opacity], index) => {
      const Flake = index % 3 === 1 ? Asterisk : Snowflake;
      return <span key={x} className="christmas-flake festive-animation" style={{
        left: `${x}%`, '--flake-size': `${size}px`, '--flake-opacity': opacity,
        '--breeze': `${index % 2 ? -18 : 24}px`, animationDuration: `${duration}s`,
        animationDelay: `-${duration * (((index * 7 + phaseOffset) % 23 + 1) / 25)}s`,
      }}><Flake size={size} strokeWidth={index % 3 === 0 ? 1.3 : 1.75} /></span>;
    })}
  </div>;
}

const gutterFlakes = [
  [22, 12, 24, .73], [69, 10, 29, .58], [37, 15, 30, .66],
  [54, 11, 27, .7], [14, 10, 33, .47], [78, 14, 26, .62],
];

const sectionFlakes = {
  masthead: [[36, 8, 12, .35], [49, 11, 15, .43], [61, 9, 14, .4], [72, 7, 13, .32]],
  heading: [[34, 10, 17, .48], [43, 8, 21, .45], [51, 15, 24, .66],
    [57, 9, 19, .5], [64, 12, 21, .53], [76, 8, 22, .47]],
  footer: [[33, 9, 22, .35], [45, 13, 25, .44], [53, 8, 19, .39],
    [63, 11, 24, .43], [70, 8, 23, .36]],
};

export function ChristmasSectionSnow({ section }) {
  return <FestiveScene className={`christmas-section-snow christmas-section-snow-${section}`}>
    <Snow flakes={sectionFlakes[section]} phaseOffset={4} />
  </FestiveScene>;
}

export function ChristmasGutters() {
  return <div className="christmas-gutters" aria-hidden="true">
    <div className="christmas-gutter"><Snow flakes={gutterFlakes} /></div>
    <div className="christmas-gutter"><Snow flakes={[...gutterFlakes].reverse()} phaseOffset={11} /></div>
  </div>;
}

export function ChristmasHeroSnow() {
  return <FestiveScene className="christmas-hero-snow"><Snow flakes={snowflakes} /></FestiveScene>;
}

export function ChristmasHeroDecorations() {
  return <FestiveScene>
    <div className="christmas-art-lights">
      {bulbs.map(([x, y, duration, delay]) => <span key={x} className="christmas-bulb festive-animation"
        style={{ left: `${x}%`, top: `${y}%`, animationDuration: `${duration}s`, animationDelay: `${delay}s` }} />)}
    </div>
    <div className="christmas-ornaments">
      <span className="christmas-ring" />
      <span className="christmas-ring" />
      <span className="christmas-sparkle" />
      <span className="christmas-sparkle" />
      <span className="christmas-sparkle" />
      <span className="christmas-shooting-star festive-animation" />
    </div>
  </FestiveScene>;
}

export function ChristmasPine() {
  return <div className="christmas-pine" aria-hidden="true">
    {[0, 1].map(corner => <span key={corner} className="christmas-sprig">
      <i /><i /><i /><b />
    </span>)}
  </div>;
}
