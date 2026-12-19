// Downloads the two Sketchfab models the Mars colony's buildings are made round (scripts/blender/
// mars-colony.py; credits in drive/public/rides/CREDITS-colony.md) into a folder, for Blender:
//
//   SketchFab_API=<token> node scripts/fetch-colony-models.mjs <folder>
//   SKETCHFAB_DIR=<folder> python scripts/blender/mars-colony.py <out> hq
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const MODELS = {
	'9a55af34f7654097bd72f0642d83ccce': 'Habitat Lander Pod (jmleach1987, CC BY)',
	'772f4be391a245f699c54e6cf157c58d': 'Classic Shipping Container (Sebastian Webster, CC BY)',
};
const out = process.argv[ 2 ] ?? 'sketchfab';
const token = process.env.SketchFab_API ?? process.env.SKETCHFAB_TOKEN;
if ( ! token ) throw new Error( 'Set SketchFab_API to a Sketchfab API token' );
for ( const [ uid, name ] of Object.entries( MODELS ) ) {

	const answer = await fetch( `https://api.sketchfab.com/v3/models/${ uid }/download`, { headers: { Authorization: `Token ${ token }` } } );
	if ( ! answer.ok ) throw new Error( `${ name }: ${ answer.status }` );
	const { glb } = await answer.json();
	const file = await fetch( glb.url );
	await mkdir( join( out, uid ), { recursive: true } );
	await writeFile( join( out, uid, 'model.glb' ), Buffer.from( await file.arrayBuffer() ) );
	console.log( `${ name } → ${ join( out, uid, 'model.glb' ) }` );

}
