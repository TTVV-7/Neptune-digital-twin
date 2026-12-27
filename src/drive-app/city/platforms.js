// Railway and tram platforms drawn (platforms-plan.js says where): the raised slab with its coping and yellow line, a roof on steel
// posts in its part of the world's own way, benches and lamps, and the station's name on its signs.
import { CanvasTexture, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';

const FAR = 620;
const STYLES = {
	japan: { slab: 0xb9b6ae, wall: 0x9b988f, line: 0xe8bd22, coping: 0xd8d6ce, steel: 0xd9ddd8, roof: 0xe9ebe8, under: 0xc9cdca, trim: 0x8fa3a8, bench: 0x3f7fb0, sign: [ '#ffffff', '#1c2126', '#2f8a4a' ], shape: 'gable', tip: 0.35 },
	britain: { slab: 0x8f8b85, wall: 0x8a6a58, line: 0xe3c04a, coping: 0xe6e4dc, steel: 0x2f4a3f, roof: 0x5c646a, under: 0xe6e0cd, trim: 0xe9e3d0, bench: 0x2f4a3f, sign: [ '#ffffff', '#1d2b4f', '#1d2b4f' ], shape: 'gable', tip: 0.75, valance: true },
	europe: { slab: 0xa9a49a, wall: 0x94908a, line: 0xf0eee6, coping: 0xc9c5bb, steel: 0x6d7880, roof: 0x7d8587, under: 0xd5d6d2, trim: 0x59636b, bench: 0x7b8890, sign: [ '#1f3f78', '#ffffff', '#ffffff' ], shape: 'wings', tip: 0.55 },
	america: { slab: 0xaeaaa1, wall: 0xa09c93, line: 0xe9c02a, coping: 0xe9c02a, steel: 0x3c4a44, roof: 0x4f5f58, under: 0xb8bcb4, trim: 0x33413b, bench: 0x4b5a52, sign: [ '#22313d', '#ffffff', '#c9a13a' ], shape: 'gable', tip: 0.85 },
};
const LAMP = 0xf3ead0, DARK = 0x4a4844, GLASS = 0xa9c0c6;

let board = null;
const boards = new Map();
// A station's name, white on blue or as its country has it; one picture for each name.
function boardOf( name, [ ground, ink, band ] ) {

	const key = `${ name } ${ ground }`;
	if ( boards.has( key ) ) return boards.get( key );
	const canvas = document.createElement( 'canvas' ), c = Object.assign( canvas, { width: 512, height: 96 } ).getContext( '2d' );
	c.fillStyle = ground; c.fillRect( 0, 0, 512, 96 );
	c.fillStyle = band; c.fillRect( 0, 84, 512, 6 );
	c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
	for ( let size = 56; size > 14; size -= 3 ) { c.font = `600 ${ size }px "Helvetica Neue", Arial, sans-serif`; if ( c.measureText( name ).width < 478 ) break; }
	c.fillText( name, 256, 45, 484 );
	const map = new CanvasTexture( canvas );
	map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
	const material = new MeshLambertMaterial( { map } );
	boards.set( key, material );
	return material;

}

/**
 * One platform, into `parts` (which take [ east, up, north ]).
 * @returns { signs: [ [ east, up, north, heading of its face ] ], count of what it has }
 */
export function layPlatform( parts, one ) {

	const { spots, kind, rise, roof, shelter } = one, look = STYLES[ one.style ] ?? STYLES.europe, last = spots.length - 1, signs = [], count = { posts: 0, benches: 0, lamps: 0, signs: 0 };
	const way = spots.map( ( s, i ) => { const a = spots[ Math.max( 0, i - 1 ) ], b = spots[ Math.min( last, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ ( b[ 0 ] - a[ 0 ] ) / l, ( b[ 1 ] - a[ 1 ] ) / l ]; } );
	// A point `off` m to the left of spot i's middle, `up` over the platform.
	const at = ( i, off, up = 0 ) => [ spots[ i ][ 0 ] - way[ i ][ 1 ] * off, spots[ i ][ 4 ] + up, spots[ i ][ 1 ] + way[ i ][ 0 ] * off ];
	const strip = ( i, a0, a1, b0, b1, ua, ub, out, hex ) => parts.quad( at( i, a0, ua ), at( i + 1, a1, ua ), at( i + 1, b1, ub ), at( i, b0, ub ), out, hex );
	for ( let i = 0; i < last; i ++ ) {

		const s = spots[ i ], q = spots[ i + 1 ], l0 = s[ 2 ], l1 = q[ 2 ], r0 = - s[ 3 ], r1 = - q[ 3 ], left = s[ 5 ] && q[ 5 ], right = s[ 6 ] && q[ 6 ], up = [ 0, 1, 0 ], [ ux, uy ] = way[ i ];
		// The top, from its left to its right: coping, paving, the line not to cross, paving.
		const thin = l0 - r0 < 2.6 || l1 - r1 < 2.6, cuts = [ [ l0, l1 ] ];
		const tones = [];
		if ( left ) { cuts.push( [ l0 - 0.3, l1 - 0.3 ] ); tones.push( look.coping ); if ( ! thin ) { cuts.push( [ l0 - 0.7, l1 - 0.7 ], [ l0 - 0.95, l1 - 0.95 ] ); tones.push( look.slab, look.line ); } }
		if ( right ) { if ( ! thin ) { cuts.push( [ r0 + 0.95, r1 + 0.95 ], [ r0 + 0.7, r1 + 0.7 ], [ r0 + 0.3, r1 + 0.3 ] ); tones.push( look.slab, look.line, look.slab ); } else { cuts.push( [ r0 + 0.3, r1 + 0.3 ] ); tones.push( look.slab ); } }
		cuts.push( [ r0, r1 ] ); tones.push( right ? look.coping : look.slab );
		for ( let k = 0; k < tones.length; k ++ ) strip( i, cuts[ k ][ 0 ], cuts[ k ][ 1 ], cuts[ k + 1 ][ 0 ], cuts[ k + 1 ][ 1 ], 0, 0, up, tones[ k ] );
		for ( const [ o0, o1, sign ] of [ [ l0, l1, 1 ], [ r0, r1, - 1 ] ] ) {

			const out = [ - uy * sign, 0, ux * sign ], lip = Math.min( 0.16, rise * 0.4 );
			strip( i, o0, o1, o0, o1, 0, - lip, out, look.coping );
			strip( i, o0 - sign * 0.07, o1 - sign * 0.07, o0 - sign * 0.07, o1 - sign * 0.07, - lip, - rise - 0.9, out, look.wall );

		}

	}

	for ( const [ i, sign ] of [ [ 0, - 1 ], [ last, 1 ] ] ) parts.quad( at( i, spots[ i ][ 2 ], 0 ), at( i, - spots[ i ][ 3 ], 0 ), at( i, - spots[ i ][ 3 ], - rise - 0.9 ), at( i, spots[ i ][ 2 ], - rise - 0.9 ), [ way[ i ][ 0 ] * sign, 0, way[ i ][ 1 ] * sign ], look.wall );

	const local = ( i, off ) => { const [ ux, uy ] = way[ i ], o = at( i, off ); return parts.within( ( [ x, y, z ] ) => [ o[ 0 ] + ux * x - uy * z, o[ 1 ] + y, o[ 2 ] + uy * x + ux * z ] ); };
	const face = ( i, off, up, wide = 2.6 ) => {

		const p = at( i, off, up ), [ ux, uy ] = way[ i ];
		if ( one.name ) { signs.push( [ p[ 0 ], p[ 1 ], p[ 2 ], ux, uy, wide ] ); count.signs ++; }

	};
	const bench = ( i, off, two ) => {

		const here = local( i, off );
		count.benches ++;
		for ( const side of two ? [ 1, - 1 ] : [ spots[ i ][ 5 ] ? 1 : - 1 ] ) {

			here.box( - 1.1, 1.1, 0.42, 0.47, side * 0.08, side * 0.52, look.bench );
			here.box( - 1.1, 1.1, 0.52, 0.86, side * 0.03, side * 0.08, look.bench );
			for ( const x of [ - 0.9, 0.9 ] ) here.box( x - 0.03, x + 0.03, 0, 0.42, side * 0.1, side * 0.46, DARK );

		}

	};
	const lamp = ( i, off ) => {

		const here = local( i, off );
		count.lamps ++;
		here.box( - 0.06, 0.06, 0, 4.4, - 0.06, 0.06, look.steel );
		for ( const side of spots[ i ][ 5 ] && spots[ i ][ 6 ] ? [ - 1, 1 ] : [ spots[ i ][ 5 ] ? 1 : - 1 ] ) { here.box( - 0.05, 0.05, 4.34, 4.42, Math.min( 0, side * 1.1 ), Math.max( 0, side * 1.1 ), look.steel ); here.box( - 0.16, 0.16, 4.26, 4.35, side * 1.05 - 0.3, side * 1.05 + 0.3, LAMP ); }

	};
	// Where along its width things stand: the middle of one between two tracks, else toward its back.
	const back = i => { const s = spots[ i ]; return s[ 5 ] === s[ 6 ] ? ( s[ 2 ] - s[ 3 ] ) / 2 : s[ 5 ] ? Math.max( - s[ 3 ] + 0.5, ( s[ 2 ] - s[ 3 ] ) / 2 - ( s[ 2 ] + s[ 3 ] ) * 0.18 ) : Math.min( s[ 2 ] - 0.5, ( s[ 2 ] - s[ 3 ] ) / 2 + ( s[ 2 ] + s[ 3 ] ) * 0.18 ); };

	if ( roof ) {

		const [ from, to ] = roof, eave = 3.5, edge = ( i, sign ) => sign > 0 ? spots[ i ][ 2 ] - ( spots[ i ][ 5 ] ? 0.45 : 0 ) : - spots[ i ][ 3 ] + ( spots[ i ][ 6 ] ? 0.45 : 0 ), trim = 0.28;
		// (Its two slopes meet over the posts: up to a ridge, or down to a gutter between two wings.)
		const ridge = look.shape === 'gable' ? eave + look.tip : eave + 0.1, rim = look.shape === 'gable' ? eave : eave + look.tip;
		for ( let i = from; i < to; i ++ ) for ( const sign of [ 1, - 1 ] ) {

			const [ a0, a1, b0, b1 ] = [ back( i ), back( i + 1 ), edge( i, sign ), edge( i + 1, sign ) ], out = [ - way[ i ][ 1 ] * sign, 0, way[ i ][ 0 ] * sign ];
			strip( i, a0, a1, b0, b1, ridge + 0.14, rim + 0.14, [ 0, 1, 0 ], look.roof );
			strip( i, a0, a1, b0, b1, ridge, rim, [ 0, - 1, 0 ], look.under );
			strip( i, b0, b1, b0, b1, rim + 0.16, rim - trim, out, look.trim );
			strip( i, b0 - sign * 0.05, b1 - sign * 0.05, b0 - sign * 0.05, b1 - sign * 0.05, rim + 0.1, rim - trim, out.map( v => - v ), look.trim );
			// (A wooden valance, cut in points.)
			if ( look.valance ) {

				const l = Math.hypot( spots[ i + 1 ][ 0 ] - spots[ i ][ 0 ], spots[ i + 1 ][ 1 ] - spots[ i ][ 1 ] ), n = Math.round( l / 0.5 ), p = t => { const A = at( i, b0, rim - trim ), B = at( i + 1, b1, rim - trim ); return [ A[ 0 ] + ( B[ 0 ] - A[ 0 ] ) * t, A[ 1 ] + ( B[ 1 ] - A[ 1 ] ) * t, A[ 2 ] + ( B[ 2 ] - A[ 2 ] ) * t ]; };
				for ( let k = 0; k < n; k ++ ) { const a = p( k / n ), b = p( ( k + 1 ) / n ), m = p( ( k + 0.5 ) / n ); m[ 1 ] -= 0.24; for ( const w of [ 1, - 1 ] ) parts.quad( a, b, m, m, out.map( v => v * w ), look.trim ); }

			}

		}
		for ( const [ i, sign ] of [ [ from, - 1 ], [ to, 1 ] ] ) for ( const s of [ 1, - 1 ] ) for ( const w of [ 1, - 1 ] ) parts.quad( at( i, back( i ), ridge + 0.14 ), at( i, edge( i, s ), rim + 0.14 ), at( i, edge( i, s ), rim - trim ), at( i, back( i ), look.shape === 'gable' ? rim - trim : ridge - trim ), [ way[ i ][ 0 ] * sign * w, 0, way[ i ][ 1 ] * sign * w ], look.trim );
		// Its posts, and what's between them.
		for ( let i = from, k = 0; i <= to; i += 2, k ++ ) {

			const here = local( i, back( i ) );
			count.posts ++;
			// (A wide roof's stand in pairs.)
			const broad = edge( i, 1 ) - edge( i, - 1 ) > 9;
			for ( const z of broad ? [ - 2.6, 2.6 ] : [ 0 ] ) { const top = ridge + ( rim - ridge ) * Math.abs( z ) / Math.max( 1, Math.abs( edge( i, Math.sign( z ) || 1 ) - back( i ) ) ); here.box( - 0.11, 0.11, 0, top, z - 0.11, z + 0.11, look.steel ); here.box( - 0.2, 0.2, 0, 0.35, z - 0.2, z + 0.2, look.steel ); }
			if ( broad ) { here.box( - 0.08, 0.08, eave - 0.45, eave - 0.2, - 2.6, 2.6, look.steel ); }
			for ( const sign of [ 1, - 1 ] ) { const reach = Math.abs( edge( i, sign ) - back( i ) ) * 0.72; if ( reach > 0.8 && ! broad ) here.beam( [ 0, eave - 0.9, 0 ], [ 0, ridge + ( rim - ridge ) * 0.72 - 0.08, sign * reach ], 0.1, 0.14, look.steel ); }
			if ( i + 1 <= to && k % 2 === 0 ) bench( i + 1, back( i + 1 ), spots[ i ][ 5 ] && spots[ i ][ 6 ] );
			else if ( i + 1 <= to ) { local( i + 1, back( i + 1 ) ).box( - 1.35, 1.35, 2.35, 2.92, - 0.05, 0.05, DARK ); face( i + 1, back( i + 1 ), 2.635 ); for ( const x of [ - 1.1, 1.1 ] ) local( i + 1, back( i + 1 ) ).box( x - 0.025, x + 0.025, 2.92, ridge, - 0.025, 0.025, DARK ); }

		}

	}

	if ( shelter >= 0 ) {

		// A shelter of glass and steel with its back to the far side, open to the track; one in the middle of two tracks looks one way.
		const s = spots[ shelter ], turn = s[ 5 ] ? 1 : - 1, wide = Math.min( 1.7, ( s[ 2 ] + s[ 3 ] ) * 0.5 ), off = s[ 5 ] ? Math.max( - s[ 3 ] + 0.25, s[ 2 ] - 1.3 - wide ) : Math.min( s[ 2 ] - 0.25, - s[ 3 ] + 1.3 + wide ), here = local( shelter, off ), L = Math.min( kind === 'tram' ? 2.2 : 3.4, ( spots.length - 1 ) * 1.2 ), z = v => [ Math.min( v[ 0 ] * turn, v[ 1 ] * turn ), Math.max( v[ 0 ] * turn, v[ 1 ] * turn ) ];
		here.box( - L, L, 0.35, 2.1, ...z( [ 0, 0.05 ] ), GLASS );
		for ( const x of [ - L, L - 0.05 ] ) here.box( x, x + 0.05, 0.35, 2.1, ...z( [ 0.05, wide * 0.8 ] ), GLASS );
		for ( let k = 0; k <= 4; k ++ ) { const x = - L + L * k / 2; here.box( x - 0.05, x + 0.05, 0, 2.35, ...z( [ - 0.03, 0.09 ] ), look.steel ); }
		here.box( - L - 0.15, L + 0.15, 2.35, 2.5, ...z( [ - 0.15, wide + 0.15 ] ), look.roof );
		here.box( - L + 0.5, L - 0.5, 0.44, 0.5, ...z( [ 0.12, 0.52 ] ), look.bench );
		for ( const x of [ - L + 0.7, L - 0.7 ] ) here.box( x - 0.03, x + 0.03, 0, 0.44, ...z( [ 0.15, 0.48 ] ), DARK );
		count.benches ++;
		if ( kind === 'tram' && one.name ) { here.box( - 1.3, 1.3, 2.52, 2.98, ...z( [ 0.6, 0.68 ] ), DARK ); face( shelter, off + turn * 0.64, 2.75, 2.5 ); }

	}

	// Out in the open: lamps, and the name on two legs.
	if ( kind === 'rail' ) for ( let i = 1, k = 0; i < last; i ++ ) {

		if ( roof && i >= roof[ 0 ] - 1 && i <= roof[ 1 ] + 1 || shelter >= 0 && Math.abs( i - shelter ) < 2 ) continue;
		if ( i % 5 === 1 ) { if ( spots[ i ][ 7 ] ) bench( i, back( i ), spots[ i ][ 5 ] && spots[ i ][ 6 ] ); else lamp( i, back( i ) ); }
		else if ( i % 5 === 3 && k ++ % 2 === 0 && one.name ) {

			const here = local( i, back( i ) );
			for ( const x of [ - 1.25, 1.25 ] ) here.box( x - 0.05, x + 0.05, 0, 2.5, - 0.05, 0.05, look.steel );
			here.box( - 1.35, 1.35, 1.82, 2.4, - 0.045, 0.045, DARK );
			face( i, back( i ), 2.11 );

		}

	}

	return { signs, count };

}

/**
 * @param platforms what place.js keeps: { list: [ planPlatforms' ] }
 * @return { group, solid (what a car runs into), count, update( camera ) }
 */
export function buildPlatforms( platforms ) {

	const group = new Group(), solid = new Group(), cells = [], named = new Map(), count = { platforms: 0, posts: 0, benches: 0, lamps: 0, signs: 0 };
	group.name = 'platforms'; solid.name = 'platforms to run into';
	const parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 200 );
	for ( const one of platforms?.list ?? [] ) {

		const made = layPlatform( parts, one );
		count.platforms ++;
		for ( const key of Object.keys( made.count ) ) count[ key ] += made.count[ key ];
		for ( const sign of made.signs ) { const key = `${ one.style } ${ one.name }`; if ( ! named.has( key ) ) named.set( key, { one, list: [] } ); named.get( key ).list.push( sign ); }

	}
	const seen = mesh => { mesh.geometry.computeBoundingSphere(); const { center, radius } = mesh.geometry.boundingSphere; cells.push( { mesh, x: center.x, z: center.z, r: radius } ); };
	for ( const mesh of parts.meshes( steelPaint(), 'platform' ) ) {

		mesh.castShadow = mesh.receiveShadow = true;
		group.add( mesh ); seen( mesh );
		const hard = new Mesh( mesh.geometry, mesh.material );
		hard.name = 'platform'; hard.visible = false;
		solid.add( hard );

	}
	if ( named.size && typeof document !== 'undefined' ) {

		board ??= new PlaneGeometry( 1, 1 );
		const matrix = new Matrix4(), x = new Vector3(), y = new Vector3( 0, 1, 0 ), z = new Vector3();
		for ( const { one, list } of named.values() ) {

			const mesh = new InstancedMesh( board, boardOf( one.name, STYLES[ one.style ].sign ), list.length * 2 );
			list.forEach( ( [ e, up, n, ux, uy, wide ], i ) => { for ( const s of [ 1, - 1 ] ) {

				// (To the left of it and to the right, readable from each.)
				z.set( uy * s, 0, ux * s ); x.crossVectors( y, z ).normalize();
				matrix.makeBasis( x.clone().multiplyScalar( wide ), new Vector3( 0, 0.5, 0 ), z ).setPosition( - e + z.x * 0.06, up, n + z.z * 0.06 );
				mesh.setMatrixAt( i * 2 + ( s > 0 ? 0 : 1 ), matrix );

			} } );
			mesh.name = 'platform-names'; mesh.computeBoundingSphere();
			group.add( mesh );

		}

	}
	return { group, solid: cells.length ? solid : null, count, update( camera ) { for ( const { mesh, x, z, r } of cells ) mesh.visible = Math.hypot( x - camera.x, z - camera.z ) < FAR + r; } };

}
