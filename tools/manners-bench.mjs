// Checks which names are taken away (shared/schemas/manners.js). The rude ones are in rot13.
import { isRude } from '../shared/schemas/manners.js';
import { cleanName } from '../shared/net/protocol.js';
const rot = (s) => s.replace(/[a-z]/gi, (c) => { const b = c < 'a' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b); });
const RUDE = 'shpx|SHHHPX|s h p x|s.h_p-x|fu1g|fu!g|$uvg|a1tt3e|av99re|avt tre|A V T T N|snt69|kKshpxKk|n55|Ovt Nff|ovgpu3f|сhag|süpx|ju0er|p0px|Uvgyre|n55u0yr|f1hg|PHAG'.split('|').map(rot);
const NICE = "Cassandra|Scunthorpe|Dick|Nigel|Niger|Chris Hitchens|Therapist|Hancock|Raccoon|Matsushita|Nazir|Ignazio|Saltwater|Fukuda|Swank|Essex|Pakistan|Grape|David|Bot 2|Host b|Employee|Big Bass|Shiitake|Janus|Classic|Titus|Cumberland|Analise|Peacock|Spice|Jose 88|O'Brien|Mike 1|Зоя|さくら|Assassin|Sussex|Dickens|Night Rider|Rapier|Cockburn|Bob Itch".split('|');
const slipped = RUDE.filter((n) => !isRude(n)), wronged = NICE.filter((n) => isRude(n) || cleanName(n) === 'Employee' && n !== 'Employee');
console.log(`${slipped.length ? 'FAIL' : 'ok  '} rude names are taken away ${slipped.map(rot).join(', ')}`);
console.log(`${wronged.length ? 'FAIL' : 'ok  '} ordinary names stay ${wronged.join(', ')}`);
if (slipped.length || wronged.length) process.exit(1);
