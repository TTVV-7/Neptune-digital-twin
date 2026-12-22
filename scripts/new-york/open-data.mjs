// New York's open data (data.cityofnewyork.us), asked for a page at a time and kept as CSV files, for records.mjs and streets.mjs.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function ask( id, query, as = 'csv' ) {

	for ( let tries = 1; ; tries ++ ) try {

		const res = await fetch( `https://data.cityofnewyork.us/resource/${ id }.${ as }?${ new URLSearchParams( query ) }`, { signal: AbortSignal.timeout( 180000 ) } );
		if ( ! res.ok ) throw new Error( `${ id }: ${ res.status }` );
		return await res.text();

	} catch ( err ) { if ( tries === 5 ) throw err; await new Promise( done => setTimeout( done, 4000 * tries ) ); }

}

// sets: { name: [ its id, the columns wanted, rows a page, which rows ] }, into <raw>/<name>/000.csv...
export async function fetchSets( raw, sets ) {

	await Promise.all( Object.entries( sets ).map( async ( [ name, [ id, columns, most, where = null ] ] ) => {

		rmSync( join( raw, name ), { recursive: true, force: true } );
		mkdirSync( join( raw, name ), { recursive: true } );
		for ( let page = 0; ; page ++ ) {

			const text = await ask( id, { $select: columns, ...where && { $where: where }, $order: ':id', $limit: most, $offset: page * most } );
			writeFileSync( join( raw, name, `${ String( page ).padStart( 3, '0' ) }.csv` ), text );
			const rows = text.split( '\n' ).length - 2;
			console.log( name, page, rows );
			if ( rows < most * 0.98 ) break;

		}

	} ) );

}

// A set's rows, as objects.
export function* rowsOf( raw, name ) {

	for ( const file of readdirSync( join( raw, name ) ).filter( f => f.endsWith( '.csv' ) ).sort() ) {

		let head = null;
		for ( const line of readFileSync( join( raw, name, file ), 'utf8' ).split( /\r?\n(?=")/ ) ) {

			if ( ! line.trim() ) continue;
			const cells = [];
			for ( const [ , quoted, bare ] of line.trim().matchAll( /(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g ) ) cells.push( quoted?.replaceAll( '""', '"' ) ?? bare );
			if ( ! head ) { head = cells; continue; }
			yield Object.fromEntries( head.map( ( key, i ) => [ key, cells[ i ] ?? '' ] ) );

		}

	}

}
