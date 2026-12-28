// The kinds of place a contract can send you. Only facts the game rules need; how each
// one looks is in client/src/scenes/looks.js.
//   plan      room mix for the generator (see planRooms)
//   heights   room heights in metres
//   leaves    share of doorways that have a door hung in them
//   sky       room types with no roof
//   key       its key room (key-rooms.js): size in cells, height in metres
//   dens      how many small rooms can only be crawled into
//   upstairs  furniture lists for the second floor, where there is one
//   gear      things to use (gear-pieces.js): [piece, how many to try, fewest in all, room types, where]
//   must      small rooms that are always there
//   themes    which furniture lists each room type is dealt from
import { THEMES_FOR } from './furniture.js';

const HEIGHTS = { entrance: 4.8, corridor: 3.6, small: 3.6, medium: 4.8, hall: 7.2 };

export const SITES = {
  house: {
    trick: 'Its parlour has a board that knows where it is.',
    name: 'Residence', monsters: ['lodger'], plan: { halls: [0, 1], mediums: [4, 6], shape: [0, 0.6], wide: [12, 15], cells: [180, 205] }, heights: HEIGHTS, leaves: 1, sky: [],
    themes: { ...THEMES_FOR, entrance: ['entrance'], corridor: ['corridor'] },
    key: { theme: 'kHouse', size: [5, 5], height: 5.4 }, dens: 2,
  },
  hospital: {
    trick: 'Bandages do not hold here: only an IV drip closes a wound.',
    name: 'Hospital', wounds: true, // whatever hurts you in here, only a drip closes it
    monsters: ['matron', 'nun'], plan: { halls: [0, 1], mediums: [6, 8], layout: 'comb', wide: [15, 18] }, leaves: 0.85, sky: [],
    heights: { entrance: 3.6, corridor: 3.2, small: 3.2, medium: 3.6, hall: 6 },
    themes: { entrance: ['hWaiting'], corridor: ['hCorridor'], small: ['hExam', 'hStore', 'hStaff', 'hExam'], medium: ['hWard', 'hTheatre', 'hOffice', 'hWard'], hall: ['hBigWard', 'hCanteen'], shaft: ['shaft'] },
    key: { theme: 'kHospital', size: [5, 5], height: 5 }, dens: 2, gear: { drip: ['drip', 2, 3, ['medium', 'small', 'hall']] },
  },
  construction: {
    trick: 'Climb the scaffolding: there is a second floor.',
    name: 'Building site', monsters: ['foghorn'], plan: { halls: [1, 2], mediums: [4, 6], shape: [0, 0.7] }, leaves: 0.15, sky: ['hall'],
    heights: { entrance: 4.8, corridor: 4.8, small: 4.8, medium: 6, hall: 9.6 },
    themes: { entrance: ['cGate'], corridor: ['cCorridor'], small: ['cSmall', 'cHut', 'cSmall'], medium: ['cFrame', 'cPour'], hall: ['cYard'], shaft: ['shaft'] },
    key: { theme: 'kConstruction', size: [5, 5], height: 8.4 }, dens: 1, upstairs: ['cSmall', 'cFrame'],
  },
  tunnel: {
    trick: 'Throw the breaker at the platform and every lamp comes on.',
    name: 'Tunnels', monsters: ['grub', 'dweller'], together: true, plan: { halls: [0, 1], mediums: [3, 5], layout: 'twin', extraCorridors: 2, wide: [14, 17] }, leaves: 0.1, sky: [],
    heights: { entrance: 3.6, corridor: 2.9, small: 2.9, medium: 3.6, hall: 6 },
    themes: { entrance: ['tMouth'], corridor: ['tCorridor'], small: ['tNiche', 'tCrew'], medium: ['tPump', 'tDepot'], hall: ['tCistern'], shaft: ['shaft'] },
    key: { theme: 'kTunnel', size: [7, 4], height: 4.4 }, dens: 3,
  },
  arcade: {
    special: 'FNAF', // inspired by: only offered as a special file, from the cabinet beside the board
    trick: 'Sit down in a security room. The cameras show him, and the code of the prize vault.',
    name: 'Arcade', monsters: ['mascot'], plan: { halls: [1, 1], mediums: [4, 5], shape: [0.35, 0.7] }, leaves: 0.7, sky: [],
    heights: { entrance: 3.6, corridor: 3.2, small: 3.2, medium: 4, hall: 6 },
    themes: { entrance: ['aFoyer'], corridor: ['aCorridor'], small: ['aStaff', 'aPrizes', 'aRepair'], medium: ['aGames', 'aParty', 'aGames'], hall: ['aFloor', 'aShow'], shaft: ['shaft'] },
    key: { theme: 'kArcade', size: [6, 5], height: 4.6 }, dens: 1, must: ['aSecurity', 'aSecurity'], gear: { cams: ['camDesk', 0, 2, []], vault: ['vault', 1, 1, ['medium', 'hall']], fuse: ['fuseBox', 1, 1, ['medium', 'hall', 'corridor']] }, eyes: true, // cameras.js
  },
  theatre: {
    trick: 'Take the station off the air and she has nowhere to come out.',
    name: 'Theatre', monsters: ['rerun'], plan: { halls: [0, 1], mediums: [5, 7], layout: 'court', wide: [15, 17], cells: [235, 260] }, leaves: 0.9, sky: [],
    heights: { entrance: 4.8, corridor: 3.6, small: 3.2, medium: 4.8, hall: 7.2 },
    themes: { entrance: ['pFoyer'], corridor: ['pCorridor'], small: ['pDressing', 'pProps', 'pDressing'], medium: ['pStudio', 'pWardrobe', 'pBar'], hall: ['pStalls', 'pStage'], shaft: ['shaft'] },
    key: { theme: 'kTheatre', size: [6, 7], height: 7.2 }, dens: 1,
  },
  museum: {
    trick: 'The insects behind glass are worth money. Breaking glass is loud.',
    name: 'Museum', monsters: ['exhibit'], plan: { halls: [2, 3], mediums: [5, 6], shape: [0.35, 0.6] }, leaves: 0.35, sky: [],
    heights: { entrance: 4.8, corridor: 4.2, small: 3.6, medium: 4.8, hall: 7.2 },
    themes: { entrance: ['mFoyer'], corridor: ['mCorridor'], small: ['mArchive', 'mGuard', 'mArchive'], medium: ['mGallery', 'mEgypt', 'mGallery'], hall: ['mBones', 'mStatues'], shaft: ['shaft'] },
    key: { theme: 'kMuseum', size: [6, 6], height: 7.6 }, dens: 1, gear: { bugs: ['bugCase', 4, 6, ['medium', 'hall', 'corridor']] },
  },
  graveyard: {
    trick: 'Ring the chapel bell and everything goes there. Be elsewhere.',
    name: 'Graveyard', monsters: ['wendigo'], plan: { halls: [1, 2], mediums: [6, 7], shape: [0, 0.35], cells: [220, 250] }, leaves: 0.2, sky: ['entrance', 'corridor', 'medium', 'hall'],
    heights: { entrance: 4.8, corridor: 4.8, small: 3.2, medium: 4.8, hall: 6 },
    themes: { entrance: ['gGate'], corridor: ['gPath'], small: ['gCrypt', 'gToolshed', 'gCrypt'], medium: ['gPlot', 'gFamily', 'gPlot'], hall: ['gField'], shaft: ['gBell'] },
    key: { theme: 'kGraveyard', size: [5, 7], height: 7.4 }, dens: 2,
  },
  fair: {
    trick: 'Ride the wheel and jump: the second floor is up there.',
    name: 'County fair', monsters: ['clown'], plan: { halls: [0, 1], mediums: [5, 7], layout: 'court', wide: [15, 17], cells: [235, 260] }, leaves: 0.3, sky: ['entrance', 'corridor', 'medium'],
    heights: { entrance: 4.8, corridor: 4.8, small: 3.2, medium: 4.8, hall: 7.2 },
    themes: { entrance: ['fGate'], corridor: ['fMidway'], small: ['fWagon', 'fDressing', 'fMirrors'], medium: ['fStalls', 'fRide', 'fBeasts'], hall: ['fBigTop', 'fShow'], shaft: ['shaft'] },
    key: { theme: 'kFair', size: [6, 6], height: 10.4 }, dens: 1, upstairs: ['fDressing', 'fStalls'],
  },
  snow: {
    trick: 'Take a sled down the hills. Scoop snowballs from a pile (E), throw them with Q.',
    name: 'Snow station', monsters: ['yeti'], plan: { halls: [0, 1], mediums: [4, 6], shape: [0, 0.7], cells: [225, 255] }, leaves: 0.35, sky: ['entrance', 'corridor', 'medium', 'hall'],
    heights: { entrance: 4.8, corridor: 4.8, small: 3.2, medium: 4.8, hall: 6 },
    themes: { entrance: ['sGate'], corridor: ['sTrench'], small: ['sBunks', 'sLab', 'sStore'], medium: ['sYard', 'sCave', 'sYard'], hall: ['sField'], shaft: ['shaft'] },
    key: { theme: 'kSnow', size: [8, 5], height: 9.6, count: 2, next: [7, 5] }, dens: 2, gear: { sled: ['sledRack', 3, 4, ['small', 'medium', 'corridor']], pile: ['snowPile', 9, 5, ['corridor', 'medium', 'hall', 'entrance']] },
  },
  ship: {
    special: 'Alien',
    trick: 'The vents are quick. You may not be the only one in them.',
    name: 'Spaceship', monsters: ['stowaway'], plan: { halls: [1, 1], mediums: [5, 7], layout: 'hull', wide: [10, 11], cells: [220, 240] }, leaves: 0.5, sky: [],
    heights: { entrance: 3.6, corridor: 3, small: 3, medium: 3.8, hall: 6 },
    themes: { entrance: ['xLock'], corridor: ['xSpine'], small: ['xPods', 'xStore', 'xPods'], medium: ['xBridge', 'xLabs', 'xNest'], hall: ['xEngine', 'xHold'], shaft: ['shaft'] },
    key: { theme: 'kShip', size: [6, 6], height: 6.4 }, dens: 1, gear: { vent: ['vent', 7, 4, ['small', 'medium', 'hall', 'corridor']] }, pairs: 'vent',
  },
  underworld: {
    trick: 'Lava kills anything. The Styx goes all the way round: ask Charon for a ride.',
    name: 'Underworld', monsters: ['landlord'], plan: { halls: [1, 1], mediums: [6, 8], layout: 'styx', moat: 2, below: 2, wide: [11, 13], cells: [146, 164] }, leaves: 0.15, sky: [],
    heights: { entrance: 4.8, corridor: 3.6, small: 3.6, medium: 4.8, hall: 7.2 },
    themes: { entrance: ['uGate'], corridor: ['uPath'], small: ['uCell', 'uOssuary'], medium: ['uChapel', 'uPit'], hall: ['uCourt', 'uAbyss'], shaft: ['shaft'] },
    key: { theme: 'kUnderworld', size: [16, 2], height: 5.4, count: 4 }, dens: 1, gear: { lava: ['lava', 5, 2, ['medium', 'hall'], 'floor'] },
  },
};
export const SITE_IDS = Object.keys(SITES);
// Who lives in this one. A place with two has one or the other, by the building's number. together: both.
export const livesIn = (site, seed) => (SITES[site].together ? SITES[site].monsters : [hostOf(site, seed)]);
export const hostOf = (site, seed) => { const { monsters } = SITES[site]; return monsters[Math.floor(seed) % monsters.length]; };
