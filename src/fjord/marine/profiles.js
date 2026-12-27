// Shallow passes through the 100 m Duesund square. Dive times, turn limits
// and diver clearance are animation choices. Prey lists cover local fish
// in the simulation and omit other foods such as squid and krill.
//
// Cruise and pursuit in m/s, turn in rad/s, beat in cycles/s. Amplitude is
// half the stroke span in body lengths. Larger whales take slower strokes.
// https://doi.org/10.1242/jeb.237586
// https://doi.org/10.1111/j.1748-7692.2003.tb01318.x
// https://doi.org/10.1111/2041-210X.13751
//
// Dive and air in seconds, depth and alert in metres. Breathe is the depth
// of the model origin in body lengths with the nose or blowhole at water
// level, allowing a little clearance below the centre of each opening.
export const mammals = {
  // https://www.hi.no/hi/temasider/arter/nise
  porpoise: {
    prey: ['herring', 'mackerel'], predators: [],
    cruise: 1.5, burst: 3.8, turn: 1.55, beat: 1.7, amplitude: .098, style: 1,
    dive: 38, air: 1.6, depth: 10, alert: 7.5, breathe: .071
  },
  // https://www.hi.no/hi/temasider/arter/steinkobbe
  'harbour-seal': {
    prey: ['saithe', 'herring'], predators: [],
    cruise: 1.15, burst: 2.9, turn: 1.9, beat: .86, amplitude: .135, style: -1,
    dive: 86, air: 12, depth: 14, alert: 3.2, breathe: .018
  },
  // https://www.hi.no/hi/temasider/arter/vagehval
  minke: {
    prey: ['herring', 'mackerel'], predators: [],
    cruise: 2.1, burst: 4.1, turn: .44, beat: .34, amplitude: .102, style: 3,
    dive: 62, air: 2.6, depth: 15, alert: 8.5, breathe: .055
  },
  // A herring-feeding pod for this scene.
  // https://www.hi.no/hi/nyheter/2025/mai/folg-reisen-pa-sporet-av-vestlandsspekkhoggerne
  orca: {
    prey: ['herring'], predators: [],
    cruise: 2.15, burst: 5.6, turn: .74, beat: .5, amplitude: .105, style: 2,
    dive: 46, air: 3.2, depth: 13, alert: 6, breathe: .075
  },
  // https://www.hi.no/hi/temasider/arter/havert
  'grey-seal': {
    prey: ['cod', 'saithe', 'haddock', 'wolffish'], predators: [],
    cruise: 1.4, burst: 3.3, turn: 1.38, beat: .74, amplitude: .126, style: -1,
    dive: 108, air: 15, depth: 23, alert: 4, breathe: .033
  },
  // https://www.fisheries.noaa.gov/species/white-beaked-dolphin
  'white-beaked-dolphin': {
    prey: ['herring', 'whiting', 'haddock', 'cod'], predators: [],
    cruise: 2.25, burst: 5.3, turn: 1.3, beat: 1.23, amplitude: .108, style: 1,
    dive: 40, air: 1.9, depth: 12, alert: 4.5, breathe: .061
  },
  // https://nammco.no/atlantic-white-sided-dolphin-2/
  'white-sided-dolphin': {
    prey: ['herring', 'mackerel'], predators: [],
    cruise: 2.45, burst: 5.7, turn: 1.45, beat: 1.42, amplitude: .105, style: 1,
    dive: 29, air: 1.7, depth: 8, alert: 4, breathe: .058
  },
  // https://www.fisheries.noaa.gov/species/long-finned-pilot-whale
  'pilot-whale': {
    prey: ['cod', 'herring', 'mackerel'], predators: [],
    cruise: 1.85, burst: 4.4, turn: .68, beat: .54, amplitude: .108, style: 2,
    dive: 92, air: 4, depth: 27, alert: 6.5, breathe: .078
  },
  // https://www.hi.no/hi/temasider/arter/finnhval
  'fin-whale': {
    prey: ['herring', 'mackerel'], predators: [],
    cruise: 2.65, burst: 4.3, turn: .22, beat: .19, amplitude: .085, style: 3,
    dive: 78, air: 4.8, depth: 20, alert: 12, breathe: .048
  },
  // https://www.hi.no/hi/temasider/arter/knolhval
  humpback: {
    prey: ['herring'], predators: [],
    cruise: 1.95, burst: 3.55, turn: .35, beat: .24, amplitude: .093, style: 4,
    dive: 72, air: 5.4, depth: 16, alert: 9, breathe: .052
  }
}
