// The kinds of place a contract can send you. Only facts the game rules need; how each
// one looks is in client/src/scenes/looks.js.
//   plan      room mix for the generator (see planRooms)
//   heights   room heights in metres
//   leaves    share of doorways that have a door hung in them
//   sky       room types with no roof
//   themes    which furniture lists each room type is dealt from
import { THEMES_FOR } from './furniture.js';

const HEIGHTS = { entrance: 4.8, corridor: 3.6, small: 3.6, medium: 4.8, hall: 7.2 };

export const SITES = {
  house: {
    name: 'Residence', monsters: ['lodger'], plan: {}, heights: HEIGHTS, leaves: 1, sky: [],
    themes: { ...THEMES_FOR, entrance: ['entrance'], corridor: ['corridor'] },
  },
  hospital: {
    name: 'Hospital', monsters: ['matron', 'nun'], plan: { halls: [1, 1], mediums: [5, 7], shape: [0.35, 1] }, leaves: 0.85, sky: [],
    heights: { entrance: 3.6, corridor: 3.2, small: 3.2, medium: 3.6, hall: 6 },
    themes: { entrance: ['hWaiting'], corridor: ['hCorridor'], small: ['hExam', 'hStore', 'hStaff', 'hExam'], medium: ['hWard', 'hTheatre', 'hOffice', 'hWard'], hall: ['hBigWard', 'hCanteen'], shaft: ['shaft'] },
  },
  construction: {
    name: 'Building site', monsters: ['foghorn'], plan: { halls: [2, 3], mediums: [4, 5], shape: [0, 0.7] }, leaves: 0.15, sky: ['hall'],
    heights: { entrance: 4.8, corridor: 4.8, small: 4.8, medium: 6, hall: 9.6 },
    themes: { entrance: ['cGate'], corridor: ['cCorridor'], small: ['cSmall', 'cHut', 'cSmall'], medium: ['cFrame', 'cPour'], hall: ['cYard'], shaft: ['shaft'] },
  },
  tunnel: {
    name: 'Tunnels', monsters: ['grub', 'dweller'], plan: { halls: [1, 1], mediums: [2, 4], shape: [0.35, 1], extraCorridors: 3 }, leaves: 0.1, sky: [],
    heights: { entrance: 3.6, corridor: 2.9, small: 2.9, medium: 3.6, hall: 6 },
    themes: { entrance: ['tMouth'], corridor: ['tCorridor'], small: ['tNiche', 'tCrew'], medium: ['tPump', 'tDepot'], hall: ['tCistern'], shaft: ['shaft'] },
  },
  arcade: {
    special: 'FNAF', // inspired by: only offered as a special file, from the cabinet beside the board
    name: 'Arcade', monsters: ['mascot'], plan: { halls: [2, 2], mediums: [4, 5], shape: [0, 0.7] }, leaves: 0.7, sky: [],
    heights: { entrance: 3.6, corridor: 3.2, small: 3.2, medium: 4, hall: 6 },
    themes: { entrance: ['aFoyer'], corridor: ['aCorridor'], small: ['aStaff', 'aPrizes', 'aRepair'], medium: ['aGames', 'aParty', 'aGames'], hall: ['aFloor', 'aShow'], shaft: ['shaft'] },
  },
  theatre: {
    name: 'Theatre', monsters: ['rerun'], plan: { halls: [2, 2], mediums: [4, 6], shape: [0.2, 1] }, leaves: 0.9, sky: [],
    heights: { entrance: 4.8, corridor: 3.6, small: 3.2, medium: 4.8, hall: 7.2 },
    themes: { entrance: ['pFoyer'], corridor: ['pCorridor'], small: ['pDressing', 'pProps', 'pDressing'], medium: ['pStudio', 'pWardrobe', 'pBar'], hall: ['pStalls', 'pStage'], shaft: ['shaft'] },
  },
  museum: {
    name: 'Museum', monsters: ['exhibit'], plan: { halls: [2, 3], mediums: [5, 6], shape: [0, 0.8] }, leaves: 0.35, sky: [],
    heights: { entrance: 4.8, corridor: 4.2, small: 3.6, medium: 4.8, hall: 7.2 },
    themes: { entrance: ['mFoyer'], corridor: ['mCorridor'], small: ['mArchive', 'mGuard', 'mArchive'], medium: ['mGallery', 'mEgypt', 'mGallery'], hall: ['mBones', 'mStatues'], shaft: ['shaft'] },
  },
  graveyard: {
    name: 'Graveyard', monsters: ['wendigo'], plan: { halls: [2, 3], mediums: [5, 6], shape: [0, 0.7] }, leaves: 0.2, sky: ['entrance', 'corridor', 'medium', 'hall'],
    heights: { entrance: 4.8, corridor: 4.8, small: 3.2, medium: 4.8, hall: 6 },
    themes: { entrance: ['gGate'], corridor: ['gPath'], small: ['gCrypt', 'gToolshed', 'gCrypt'], medium: ['gPlot', 'gFamily', 'gPlot'], hall: ['gField'], shaft: ['gBell'] },
  },
  fair: {
    name: 'County fair', monsters: ['clown'], plan: { halls: [2, 2], mediums: [5, 6], shape: [0, 0.7] }, leaves: 0.3, sky: ['entrance', 'corridor', 'medium'],
    heights: { entrance: 4.8, corridor: 4.8, small: 3.2, medium: 4.8, hall: 7.2 },
    themes: { entrance: ['fGate'], corridor: ['fMidway'], small: ['fWagon', 'fDressing', 'fMirrors'], medium: ['fStalls', 'fRide', 'fBeasts'], hall: ['fBigTop', 'fShow'], shaft: ['shaft'] },
  },
  snow: {
    name: 'Snow station', monsters: ['yeti'], plan: { halls: [2, 3], mediums: [4, 6], shape: [0, 0.7] }, leaves: 0.35, sky: ['entrance', 'corridor', 'medium', 'hall'],
    heights: { entrance: 4.8, corridor: 4.8, small: 3.2, medium: 4.8, hall: 6 },
    themes: { entrance: ['sGate'], corridor: ['sTrench'], small: ['sBunks', 'sLab', 'sStore'], medium: ['sYard', 'sCave', 'sYard'], hall: ['sField'], shaft: ['shaft'] },
  },
  ship: {
    special: 'Alien',
    name: 'Spaceship', monsters: ['stowaway'], plan: { halls: [2, 2], mediums: [4, 6], shape: [0.2, 1] }, leaves: 0.5, sky: [],
    heights: { entrance: 3.6, corridor: 3, small: 3, medium: 3.8, hall: 6 },
    themes: { entrance: ['xLock'], corridor: ['xSpine'], small: ['xPods', 'xStore', 'xPods'], medium: ['xBridge', 'xLabs', 'xNest'], hall: ['xEngine', 'xHold'], shaft: ['shaft'] },
  },
  underworld: {
    name: 'Underworld', monsters: ['landlord'], plan: { halls: [2, 3], mediums: [4, 5], shape: [0.1, 0.9] }, leaves: 0.15, sky: [],
    heights: { entrance: 4.8, corridor: 3.6, small: 3.6, medium: 4.8, hall: 7.2 },
    themes: { entrance: ['uGate'], corridor: ['uPath'], small: ['uCell', 'uOssuary'], medium: ['uChapel', 'uPit'], hall: ['uCourt', 'uAbyss'], shaft: ['shaft'] },
  },
};
export const SITE_IDS = Object.keys(SITES);
// Who lives in this one. A place with two has one or the other, by the building's number.
export const hostOf = (site, seed) => { const { monsters } = SITES[site]; return monsters[Math.floor(seed) % monsters.length]; };
