import { extrudeLevels } from './extrude-design.js';

// An extruded pour's levels in the editor, wherever they're needed (concrete.js, embed.js,
// section-lines.js): extrude.js sets the resolver once it's set up, so one set on something (levelBy
// 'footing', on) stands on the top of that under it; until then, as extrudeLevels has them.
let resolve = null;

export function setExtrudeLevels( fn ) {

	resolve = fn;

}

export const extrudeLevelsOf = entry => resolve ? resolve( entry ) : extrudeLevels( entry.params, entry.state.up );
