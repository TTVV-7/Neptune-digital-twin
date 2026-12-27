import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, BoxGeometry, Color, SRGBColorSpace } from 'three';
import { crossAt, ease, layRoad, ROOF, UNDER } from './drive-roads.js';
import { besideMaterial, driveMaterial } from './ground-materials.js';

// Draws a famous road or race track (drive-roads.js) from one end to the other, over the squares built from the map and the
// country past them alike, so that it's there to drive on however fast it's driven: its asphalt and paint, its kerbs and
// run-off, its rails, stone walls and boards, and the bridges it crosses. All of what's drawn is what's driven on.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The road's cut into lengths (m) so only what's in view is drawn, and none of it past so far.
const LENGTH = 260, SEEN = TOUCH ? 1700 : 3200, POSTS = TOUCH ? 220 : 420;

// A shape put together a quad at a time, each facing the way it's told.
class Shape {

	constructor( extra = {} ) { this.position = []; this.normal = []; this.index = []; this.extra = Object.fromEntries( Object.keys( extra ).map( k => [ k, [] ] ) ); this.sizes = extra; }
	get count() { return this.position.length / 3; }
	point( [ e, y, n ], [ ne, ny, nn ], more = {} ) {

		this.position.push( - e, y, n );
		this.normal.push( - ne, ny, nn );
		for ( const k in this.extra ) this.extra[ k ].push( ...more[ k ] );
		return this.count - 1;

	}
	// (a, b, c, d round it; turned over if that's not the way its first point faces.)
	quad( a, b, c, d ) {

		const p = this.position, v = ( i, k ) => p[ i * 3 + k ], ux = v( b, 0 ) - v( a, 0 ), uy = v( b, 1 ) - v( a, 1 ), uz = v( b, 2 ) - v( a, 2 ), wx = v( d, 0 ) - v( a, 0 ), wy = v( d, 1 ) - v( a, 1 ), wz = v( d, 2 ) - v( a, 2 );
		const n = this.normal, dot = ( uy * wz - uz * wy ) * n[ a * 3 ] + ( uz * wx - ux * wz ) * n[ a * 3 + 1 ] + ( ux * wy - uy * wx ) * n[ a * 3 + 2 ];
		if ( dot >= 0 ) this.index.push( a, b, c, a, c, d ); else this.index.push( a, c, b, a, d, c );

	}
	// Flat, with corners of its own.
	face( corners, facing, more ) { this.quad( ...corners.map( ( q, i ) => this.point( q, facing, more?.( i ) ) ) ); }
	mesh( material, name ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( Int8Array.from( this.normal, v => Math.round( Math.max( - 1, Math.min( 1, v ) ) * 127 ) ), 3, true ) );
		for ( const k in this.extra ) geometry.setAttribute( k, this.sizes[ k ][ 1 ] ? new BufferAttribute( Uint8Array.from( this.extra[ k ], v => Math.round( v * 255 ) ), this.sizes[ k ][ 0 ], true ) : new BufferAttribute( new Float32Array( this.extra[ k ] ), this.sizes[ k ][ 0 ] ) );
		geometry.setIndex( this.count > 65535 ? this.index : new BufferAttribute( new Uint16Array( this.index ), 1 ) );
		geometry.computeBoundingSphere();
		const mesh = new Mesh( geometry, material );
		mesh.name = name;
		mesh.userData.square = true;
		return mesh;

	}

}

const SURFACE = { way: [ 3 ], what: [ 4, true ] }, STONE = { uv: [ 2 ] }, PAINTED = { uv: [ 2 ], color: [ 3, true ] };
const ASPHALT = 0, SHOULDER = 1 / 255, KERB = 2 / 255, SLABS = 3 / 255, GRAVEL = 4 / 255;

/**
 * @param road unpackRoad()'s; wonder: which (its `drive`, `arches`, `masonry`)
 * @param origin, cos the place it's drawn in; natural( east, north ): how high the wonder's own land is there (m over its level; the place's metres)
 */
export function buildDrive( road, wonder, { origin, cos, natural } ) {

	const laid = layRoad( road, wonder, origin, cos ), { x, y } = laid, n = road.count, { high, half, turn, bank, along, loop } = road, kind = wonder.drive, race = kind === 'race', { slopes } = laid;
	const group = new Group(), solid = new Group(), lengths = [];
	group.name = 'drive';
	solid.name = 'drive-solid';
	group.add( solid );
	const i_ = i => loop ? ( i % n + n ) % n : Math.max( 0, Math.min( n - 1, i ) );
	const nx = new Float32Array( n ), ny = new Float32Array( n ), slope = new Float32Array( n );
	for ( let i = 0; i < n; i ++ ) {

		const a = i_( i - 1 ), b = i_( i + 1 ), dx = x[ b ] - x[ a ], dy = y[ b ] - y[ a ], l = Math.hypot( dx, dy ) || 1;
		nx[ i ] = - dy / l; ny[ i ] = dx / l; slope[ i ] = ( high[ b ] - high[ a ] ) / l;

	}

	// A spot `across` m to the left of the road at a point, `up` over its surface there (past its edge: over the edge's).
	const spot = ( i, across, up = 0 ) => [ x[ i ] + nx[ i ] * across, high[ i ] + crossAt( road, i, Math.max( - half[ i ], Math.min( half[ i ], across ) ) ) + up, y[ i ] + ny[ i ] * across ];
	const upward = i => { const l = Math.hypot( bank[ i ], slope[ i ], 1 ); return [ ( nx[ i ] * bank[ i ] - ny[ i ] * slope[ i ] ) / l, 1 / l, ( ny[ i ] * bank[ i ] + nx[ i ] * slope[ i ] ) / l ]; };
	// How high the ground is beside it (drive-roads.js's setLand has the squares' so).
	const ground = ( i, across ) => {

		const side = across > 0 ? 1 : - 1, off = Math.max( 0, Math.abs( across ) - half[ i ] - ( side > 0 ? road.left : road.right )[ i ] - 3 ), own = natural( x[ i ] + nx[ i ] * across, y[ i ] + ny[ i ] * across );
		if ( road.bridge[ i ] ) return own;
		const bed = high[ i ] - UNDER - Math.abs( bank[ i ] ) * half[ i ] - road.bowl[ i ];
		return Math.min( Math.max( own, bed - off * slopes.bank ), bed + off * slopes.cut );

	};

	// How it's driven: where across it (- 1 right to 1 left), and how hard they brake.
	const line = new Float32Array( n ), brake = new Float32Array( n );
	if ( race ) {

		const speed = new Float32Array( n ), wide = new Float32Array( n );
		for ( let i = 0; i < n; i ++ ) speed[ i ] = Math.min( 76, Math.sqrt( 15 / Math.max( 1e-4, Math.abs( turn[ i ] ) ) ) );
		for ( let i = 2 * n - 1; i >= 0; i -- ) { const a = i % n, b = i_( a + 1 ), gap = Math.max( 1, Math.hypot( x[ b ] - x[ a ], y[ b ] - y[ a ] ) ), most = Math.sqrt( speed[ b ] ** 2 + 2 * 11 * gap ); if ( speed[ a ] > most ) { speed[ a ] = most; brake[ a ] = 1; } }
		for ( let i = 0; i < n; i ++ ) { let sum = 0, all = 0; for ( let k = - 16; k <= 16; k ++ ) { const w = 17 - Math.abs( k ); sum += w * turn[ i_( i + k ) ]; all += w; } wide[ i ] = sum / all; }
		for ( let i = 0; i < n; i ++ ) line[ i ] = Math.max( - 1, Math.min( 1, turn[ i ] * 75 - wide[ i ] * 38 ) );
		for ( let pass = 0; pass < 6; pass ++ ) for ( const list of [ line, brake ] ) { const was = list.slice(); for ( let i = 0; i < n; i ++ ) list[ i ] = ( was[ i_( i - 1 ) ] + was[ i ] * 2 + was[ i_( i + 1 ) ] ) / 4; }

	}

	// Its kerbs: inside each bend, and outside where it's left (how wide, m, to the left and to the right).
	const kerbs = [ new Float32Array( n ), new Float32Array( n ) ];
	if ( race ) {

		for ( let i = 0; i < n; i ++ ) if ( Math.abs( turn[ i ] ) > 1 / 210 && ! road.bridge[ i ] ) {

			kerbs[ turn[ i ] > 0 ? 0 : 1 ][ i ] = 1;
			const next = i_( i + 4 );
			if ( Math.abs( turn[ next ] ) < Math.abs( turn[ i ] ) * 0.75 ) for ( let k = 0, gone = 0; gone < 34; k ++ ) { const j = i_( i + k ); kerbs[ turn[ i ] > 0 ? 1 : 0 ][ j ] = 1; gone += Math.max( 1, along[ i_( j + 1 ) ] - along[ j ] ); if ( ! loop && j === n - 1 ) break; }

		}
		for ( const list of kerbs ) for ( let pass = 0; pass < 2; pass ++ ) { const was = list.slice(); for ( let i = 0; i < n; i ++ ) list[ i ] = Math.min( was[ i ], ( was[ i_( i - 1 ) ] + was[ i ] + was[ i_( i + 1 ) ] ) / 3 ); }

	}

	// What keeps a car on it: which side's open to a drop (0 left, 1 right), or a rail all round a track.
	const drop = [ 1, - 1 ].map( side => Float32Array.from( { length: n }, ( _, i ) => high[ i ] - Math.min( ...[ 5, 9, 14 ].map( off => ground( i, side * ( half[ i ] + off ) ) + ( off - 5 ) * 0.12 ) ) ) );
	const kept = [ 0, 1 ].map( s => {

		const out = new Uint8Array( n );
		for ( let i = 0; i < n; i ++ ) out[ i ] = road.bore[ i ] ? 0 : race || road.bridge[ i ] || drop[ s ][ i ] > ( kind === 'pass' ? 1.7 : 2.6 ) && ( s ? road.right : road.left )[ i ] < 4 ? 1 : 0;
		// (No gaps of a few metres in it, nor scraps.)
		for ( const [ fill, least ] of [ [ 1, 18 ], [ 0, 22 ] ] ) for ( let i = 0; i < n; ) { let j = i; while ( j < n && out[ j ] === out[ i ] ) j ++; if ( out[ i ] !== fill && along[ Math.min( n - 1, j ) ] - along[ i ] < least && i > 0 && j < n ) out.fill( fill, i, j ); i = Math.max( j, i + 1 ); }
		for ( let i = 0; i < n; i ++ ) if ( road.bore[ i ] ) out[ i ] = 0;
		return out;

	} );

	const surface = driveMaterial( kind ), stone = besideMaterial( 'stone', wonder.stone ? { color: new Color().setRGB( ...wonder.stone ) } : {} ), metal = besideMaterial( 'metal', { vertexColors: true, ...! TOUCH && { roughness: 0.55, metalness: 0.35 } } ), concrete = besideMaterial( 'concrete', { vertexColors: true } );
	// (A steel beam's folds lean too far to stop a car, so what does is a plain upright face along it, never drawn.)
	const unseen = new MeshBasicMaterial( { visible: false, side: DoubleSide } );
	const posts = [];
	const end = loop ? n : n - 1;
	for ( let from = 0; from < end; ) {

		let to = from + 1;
		while ( to < end && along[ to ] - along[ from ] < LENGTH ) to ++;
		if ( end - to < 8 ) to = end;
		const top = new Shape( SURFACE ), wall = new Shape( STONE ), rail = new Shape( PAINTED ), cast = new Shape( PAINTED ), guard = new Shape();
		roadBetween( top, from, to );
		for ( const s of [ 0, 1 ] ) beside( s, from, to, wall, rail, cast, guard );
		const parts = [ [ top, surface, 'roads' ], [ wall, stone, 'drive-walls' ], [ rail, metal, 'drive-rails' ], [ cast, concrete, 'drive-concrete' ], [ guard, unseen, 'drive-guard' ] ].filter( ( [ shape ] ) => shape.index.length ).map( ( [ shape, material, name ] ) => shape.mesh( material, name ) );
		solid.add( ...parts );
		const { center, radius } = parts[ 0 ].geometry.boundingSphere;
		lengths.push( { parts, x: center.x, z: center.z, radius } );
		from = to;

	}

	// --- the road ---
	function roadBetween( shape, from, to ) {

		const rows = [];
		for ( let k = from; k <= to; k ++ ) {

			const i = i_( k ), up = upward( i ), h = half[ i ], s = k === n && loop ? road.long : along[ i ], row = [];
			const start = race && ( s < 2.4 || s > road.long - 0.1 ) ? 1 : 0;
			const what = part => [ part, brake[ i ], line[ i ] * 0.5 + 0.5, start && part === ASPHALT ? 1 : 0 ];
			const put = ( across, part, lift = 0, facing = up ) => shape.point( spot( i, across, lift ), facing, { way: [ across, s, h ], what: what( part ) } );
			const gutter = road.bowl[ i ] > 0.05 ? Math.sign( turn[ i ] ) : 0;
			// (Seven across, closer together where it's hollowed out.)
			const cuts = gutter ? [ - 1, - 0.5, 0.05, 0.2, 0.45, 0.7, 1 ].map( v => v * gutter * h ).sort( ( a, b ) => a - b ) : [ - 1, - 0.66, - 0.33, 0, 0.33, 0.66, 1 ].map( v => v * h );
			row.push( cuts.map( across => put( across, gutter && across * gutter > 0.04 * h ? SLABS : ASPHALT ) ) );
			// Its edges: the shoulder down to the ground, and on under it; the kerb over that.
			for ( const side of [ 1, - 1 ] ) {

				if ( road.bridge[ i ] ) { row.push( null, null ); continue; }
				const beyond = side > 0 ? road.left[ i ] : road.right[ i ], trap = beyond > ( race ? 4.4 : 3 ) && kind !== 'pass' ? beyond : 0, part = race ? GRAVEL : SHOULDER, bed = ground( i, side * ( h + beyond ) ) - spot( i, side * h )[ 1 ];
				const flat = trap ? Math.max( 0.6, trap - 0.6 ) : 0.55, low = trap ? Math.max( bed + 0.1, - 0.3 ) : - 0.05;
				row.push( [ put( side * h, trap ? part : SHOULDER, - 0.012 ), put( side * ( h + flat * 0.5 ), trap ? part : SHOULDER, low * 0.5 ), put( side * ( h + flat ), trap ? part : SHOULDER, low ), put( side * ( h + flat + 0.7 ), SHOULDER, Math.min( low - 0.5, - 0.55 ) ), put( side * ( h + flat + 0.8 ), SHOULDER, - 2.2, [ nx[ i ] * side, 0.2, ny[ i ] * side ] ) ] );
				const w = kerbs[ side > 0 ? 0 : 1 ][ i ];
				row.push( w > 0.02 ? [ put( side * h, KERB, 0.004 ), put( side * ( h + 0.3 * w ), KERB, 0.05 * w ), put( side * ( h + 0.95 * w ), KERB, 0.075 * w ), put( side * ( h + 1.15 * w ), KERB, - 0.12 ) ] : null );

			}
			rows.push( row );

		}
		for ( let r = 1; r < rows.length; r ++ ) for ( let k = 0; k < rows[ r ].length; k ++ ) { const a = rows[ r - 1 ][ k ], b = rows[ r ][ k ]; if ( a && b ) for ( let c = 1; c < a.length; c ++ ) whole( shape, [ a[ c - 1 ], a[ c ], b[ c ], b[ c - 1 ] ] ); }

	}

	// (All of a piece is made of one thing: where two meet, it has corners of its own.)
	function whole( shape, corners ) {

		const { what, way } = shape.extra, parts = corners.map( v => what[ v * 4 ] ), least = Math.min( ...parts ), take = ( list, v, size ) => list.slice( v * size, v * size + size );
		if ( parts.some( v => v !== least ) ) corners = corners.map( v => { const [ px, py, pz ] = take( shape.position, v, 3 ), [ fx, fy, fz ] = take( shape.normal, v, 3 ); return shape.point( [ - px, py, pz ], [ - fx, fy, fz ], { way: take( way, v, 3 ), what: [ least, ...take( what, v, 4 ).slice( 1 ) ] } ); } );
		shape.quad( ...corners );

	}

	// A run of a shape's outline ([ m out, m up ]...) carried along one side of the road, over `foot` there; faces: the way each side of it looks ([ out, up ]).
	function carry( shape, side, from, to, outline, faces, foot, more ) {

		for ( let c = 1; c < outline.length; c ++ ) {

			let was = null;
			for ( let k = from; k <= to; k ++ ) {

				const i = i_( k ), s = k === n && loop ? road.long : along[ i ], [ out, up ] = faces[ c - 1 ], facing = [ nx[ i ] * side * out, up, ny[ i ] * side * out ], [ base, off ] = foot( i );
				const now = [ outline[ c - 1 ], outline[ c ] ].map( ( [ o, u ], e ) => { const [ px, , py ] = spot( i, side * ( off + o ) ); return shape.point( [ px, base + u, py ], facing, more( s, u, o, c, e, i ) ); } );
				if ( was ) shape.quad( was[ 0 ], was[ 1 ], now[ 1 ], now[ 0 ] );
				was = now;

			}

		}

	}

	// --- what stands beside it ---
	function beside( s, from, to, wall, rail, cast, guard ) {

		const side = s ? - 1 : 1, beyond = s ? road.right : road.left, runs = ( test, make ) => { for ( let k = from; k < to; ) { if ( ! test( i_( k ) ) || ! test( i_( k + 1 ) ) ) { k ++; continue; } let j = k + 1; while ( j < to && test( i_( j + 1 ) ) ) j ++; make( k, j ); k = j; } };
		const edge = i => spot( i, side * half[ i ] )[ 1 ];
		// Over a bridge: its deck and its parapet.
		runs( i => road.bridge[ i ], ( a, b ) => bridgeSide( cast, side, a, b ) );
		if ( kind === 'pass' ) {

			// A low wall of squared stone along the drop, and what holds the road up below it.
			const foot = i => [ edge( i ) - 0.04, half[ i ] + 0.45 ];
			runs( i => kept[ s ][ i ] && ! road.bridge[ i ], ( a, b ) => {

				const stoneAt = ( m, u, o, c ) => ( { uv: [ m, c === 2 ? o + 5 : u ] } );
				carry( wall, side, a, b, [ [ 0, - 0.3 ], [ 0, 0.72 ], [ 0.42, 0.72 ], [ 0.5, - 3.4 ] ], [ [ - 1, 0 ], [ 0, 1 ], [ 1, 0 ] ], foot, stoneAt );
				for ( const [ k, way ] of [ [ a, - 1 ], [ b, 1 ] ] ) { const i = i_( k ), [ base, off ] = foot( i ), at = ( o, u ) => { const [ px, , py ] = spot( i, side * ( off + o ) ); return [ px, base + u, py ]; }; wall.face( [ at( 0, - 0.3 ), at( 0, 0.72 ), at( 0.42, 0.72 ), at( 0.42, - 0.3 ) ], [ ny[ i ] * way, 0, - nx[ i ] * way ], e => ( { uv: [ e > 1 ? 0.42 : 0, e % 3 ? 0.72 : - 0.3 ] } ) ); }

			} );
			// And the foot of the slope over it.
			const over = i => ! road.bridge[ i ] && ! road.bore[ i ] && ! kept[ s ][ i ] && natural( x[ i ] + nx[ i ] * side * ( half[ i ] + 5 ), y[ i ] + ny[ i ] * side * ( half[ i ] + 5 ) ) > high[ i ] + 2.2;
			runs( over, ( a, b ) => carry( wall, side, a, b, [ [ 0, - 0.6 ], [ 0.16, 1.15 ], [ 0.6, 1.2 ], [ 1.1, - 0.4 ] ], [ [ - 1, 0.1 ], [ 0, 1 ], [ 1, 0.3 ] ], i => [ edge( i ), half[ i ] + 0.8 ], ( m, u, o, c ) => ( { uv: [ m, c === 2 ? o + 5 : u ] } ) ) );
			return;

		}

		// Steel rails on posts: two beams, one over the other, round a track; one on wooden posts along the coast.
		const steel = [ 0.42, 0.44, 0.45 ], foot = i => { const off = half[ i ] + ( race ? beyond[ i ] + 0.5 : 0.95 ); return [ Math.max( ground( i, side * off ), edge( i ) - ( race ? 1.2 : 0.35 ) ), off ]; };
		runs( i => kept[ s ][ i ] && ! road.bridge[ i ], ( a, b ) => {

			for ( const base of race ? [ 0.42, 0.78 ] : [ 0.42 ] ) carry( rail, side, a, b, [ [ 0.02, base ], [ - 0.05, base + 0.07 ], [ 0.03, base + 0.155 ], [ - 0.05, base + 0.24 ], [ 0.02, base + 0.31 ] ], [ [ - 0.8, - 0.6 ], [ - 0.8, 0.6 ], [ - 0.8, - 0.6 ], [ - 0.8, 0.6 ] ], foot, m => ( { uv: [ m, 0 ], color: steel } ) );
			carry( guard, side, a, b, [ [ - 0.05, - 0.8 ], [ - 0.05, race ? 1.35 : 1.2 ] ], [ [ - 1, 0 ] ], foot, () => ( {} ) );
			let next = Math.ceil( along[ i_( a ) ] / 4 ) * 4;
			for ( let k = a; k < b; k ++ ) { const i = i_( k ), j = i_( k + 1 ), s0 = along[ i ], s1 = k + 1 === n && loop ? road.long : along[ j ]; for ( ; next < s1; next += 4 ) { const t = ( next - s0 ) / ( s1 - s0 ), f0 = foot( i ), f1 = foot( j ), p = spot( i, side * ( f0[ 1 ] + 0.12 ) ), q = spot( j, side * ( f1[ 1 ] + 0.12 ) ); posts.push( { x: - ( p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t ), y: f0[ 0 ] + ( f1[ 0 ] - f0[ 0 ] ) * t, z: p[ 2 ] + ( q[ 2 ] - p[ 2 ] ) * t, turn: Math.atan2( nx[ i ], ny[ i ] ) } ); } }

		} );

	}

	// One side of a bridge: the parapet on it, its edge, and half of what's under it.
	function bridgeSide( cast, side, a, b ) {

		const pale = [ 0.60, 0.58, 0.54 ], deep = kind === 'coast' ? 1.3 : 0.9, foot = i => [ spot( i, side * half[ i ] )[ 1 ], half[ i ] ], more = ( m, u, o, c, e, i ) => ( { uv: [ m, u + o ], color: pale } );
		if ( kind !== 'coast' ) { carry( cast, side, a, b, [ [ 0.35, - 0.1 ], [ 0.35, 0.95 ], [ 0.65, 0.95 ], [ 0.65, - deep ], [ - half[ i_( a ) ], - deep ] ], [ [ - 1, 0 ], [ 0, 1 ], [ 1, 0 ], [ 0, - 1 ] ], foot, more ); return; }
		// (Big Sur's: a walk's width of kerb, then an open rail of concrete, arches between its posts.)
		carry( cast, side, a, b, [ [ 0, - 0.05 ], [ 0, 0.2 ], [ 0.55, 0.22 ], [ 0.55, 0.34 ], [ 0.85, 0.34 ], [ 0.85, - deep ], [ - half[ i_( a ) ], - deep ] ], [ [ - 1, 0 ], [ 0, 1 ], [ - 1, 0 ], [ 0, 1 ], [ 1, 0 ], [ 0, - 1 ] ], foot, more );
		carry( cast, side, a, b, [ [ 0.52, 0.86 ], [ 0.52, 1.06 ], [ 0.88, 1.06 ], [ 0.88, 0.86 ], [ 0.52, 0.86 ] ], [ [ - 1, 0 ], [ 0, 1 ], [ 1, 0 ], [ 0, - 1 ] ], foot, more );
		for ( let m = Math.ceil( along[ i_( a ) ] / 0.75 ) * 0.75, k = a; k < b; k ++ ) for ( const i = i_( k ), j = i_( k + 1 ); m < along[ j ]; m += 0.75 ) {

			const t = ( m - along[ i ] ) / ( along[ j ] - along[ i ] ), p = spot( i, side * ( half[ i ] + 0.7 ) ), q = spot( j, side * ( half[ j ] + 0.7 ) ), big = Math.round( m / 0.75 ) % 8 === 0;
			block( cast, p.map( ( v, c ) => v + ( q[ c ] - v ) * t + ( c === 1 ? 0.3 : 0 ) ), i, big ? 0.24 : 0.11, big ? 0.24 : 0.12, big ? 0.9 : 0.58, pale );

		}

	}

	// An upright block standing on a spot, square to the road there: half its length along and across it, its height.
	function block( shape, [ e, h, no ], i, long, wide, tall, colour, stretch = 1 ) {

		const ax = [ ny[ i ], - nx[ i ] ], cr = [ nx[ i ], ny[ i ] ], at = ( a, c, u ) => [ e + ax[ 0 ] * a * ( u ? 1 : stretch ) + cr[ 0 ] * c * ( u ? 1 : stretch ), h + u, no + ax[ 1 ] * a * ( u ? 1 : stretch ) + cr[ 1 ] * c * ( u ? 1 : stretch ) ];
		for ( const [ p, q, f ] of [ [ [ - long, wide ], [ long, wide ], cr ], [ [ long, - wide ], [ - long, - wide ], cr.map( v => - v ) ], [ [ long, wide ], [ long, - wide ], ax ], [ [ - long, - wide ], [ - long, wide ], ax.map( v => - v ) ] ] ) shape.face( [ at( ...p, 0 ), at( ...q, 0 ), at( ...q, tall ), at( ...p, tall ) ], [ f[ 0 ], 0, f[ 1 ] ], c => ( { uv: [ ( c === 0 || c === 3 ? p : q )[ 0 ] + ( c === 0 || c === 3 ? p : q )[ 1 ], h + ( c > 1 ? tall : 0 ) ], color: colour } ) );
		shape.face( [ at( - long, - wide, tall ), at( long, - wide, tall ), at( long, wide, tall ), at( - long, wide, tall ) ], [ 0, 1, 0 ], () => ( { uv: [ e, no ], color: colour } ) );

	}

	// What holds the longer bridges up: an arch where they have one (wonders.js: `arches`, by the bridge's number), and columns.
	road.spans.forEach( ( [ a, b ], number ) => {

		const total = along[ b ] - along[ a ];
		if ( wonder.masonry ) return stoneBridge( a, b, wonder.arches?.[ number ] );
		if ( total < 24 ) return;
		const arch = wonder.arches?.[ number ], shape = new Shape( PAINTED ), pale = [ 0.62, 0.60, 0.555 ], under = kind === 'coast' ? 1.25 : 0.9;
		const at = m => { let k = a; while ( k < b - 1 && along[ k + 1 ] < m ) k ++; const t = Math.max( 0, Math.min( 1, ( m - along[ k ] ) / ( along[ k + 1 ] - along[ k ] ) ) ); return { i: k, t, on: ( across, up ) => { const p = spot( k, across, up ), q = spot( k + 1, across, up ); return p.map( ( v, c ) => v + ( q[ c ] - v ) * t ); } }; };
		const land = m => { const s = at( m ), p = s.on( 0, 0 ); return Math.min( natural( p[ 0 ], p[ 2 ] ), p[ 1 ] - 2 ); };
		let middle = ( along[ a ] + along[ b ] ) / 2;
		if ( arch ) { let low = Infinity; for ( let m = along[ a ] + arch.wide * 0.5; m < along[ b ] - arch.wide * 0.5; m += 2 ) { const v = land( m ) + Math.abs( m - ( along[ a ] + along[ b ] ) / 2 ) * 0.15; if ( v < low ) { low = v; middle = m; } } if ( arch.shift !== undefined ) middle = ( along[ a ] + along[ b ] ) / 2 + arch.shift; }
		const rib = m => { const u = ( m - middle ) / ( arch.wide / 2 ); return - under - 1.3 - arch.rise * ( Math.abs( u ) ** 2.15 ); }, across = [ - 1, 1 ].map( v => v * ( half[ a ] - 0.9 ) );
		if ( arch ) {

			const pieces = 36, thick = m => 1.5 + 1.5 * Math.abs( ( m - middle ) / ( arch.wide / 2 ) ) ** 1.5;
			for ( const c of across ) for ( const [ o0, o1, u0, u1, f ] of [ [ - 0.75, 0.75, 1, 1, [ 0, 1 ] ], [ - 0.75, 0.75, 0, 0, [ 0, - 1 ] ], [ - 0.75, - 0.75, 0, 1, [ - 1, 0 ] ], [ 0.75, 0.75, 0, 1, [ 1, 0 ] ] ] ) {

				let was = null;
				for ( let k = 0; k <= pieces; k ++ ) {

					const m = middle + ( k / pieces - 0.5 ) * arch.wide, s = at( m ), y1 = rib( m ), y0 = y1 - thick( m ), facing = [ nx[ s.i ] * f[ 0 ], f[ 1 ], ny[ s.i ] * f[ 0 ] ];
					const now = [ [ o0, u0 ], [ o1, u1 ] ].map( ( [ o, u ] ) => shape.point( s.on( c + o, u ? y1 : y0 ), facing, { uv: [ m, u ? y1 : y0 ], color: pale } ) );
					if ( was ) shape.quad( was[ 0 ], was[ 1 ], now[ 1 ], now[ 0 ] );
					was = now;

				}

			}
			// (Ties between the two, and the great piers it springs from.)
			for ( const u of [ - 0.8, - 0.55, - 0.3, 0.3, 0.55, 0.8 ] ) { const m = middle + u * arch.wide / 2, s = at( m ); block( shape, s.on( 0, rib( m ) - 1.5 ), s.i, 0.4, half[ a ] - 1.5, 0.9, pale ); }
			for ( const u of [ - 1, 1 ] ) { const m = middle + u * ( arch.wide / 2 + 1 ), s = at( m ), p = s.on( 0, - under ), base = Math.min( land( m ) - 3, p[ 1 ] + rib( m ) - 4 ); block( shape, [ p[ 0 ], base, p[ 2 ] ], s.i, 2.1, half[ a ] + 0.1, p[ 1 ] - base, pale, 1.12 ); }

		}
		// The columns, in pairs, with a beam across their tops.
		const gap = arch?.gap ?? 14;
		for ( let u = - Math.ceil( total / gap ); u <= Math.ceil( total / gap ); u ++ ) {

			const m = middle + ( u + ( arch ? 0.5 : 0 ) ) * gap;
			if ( m < along[ a ] + 4 || m > along[ b ] - 4 ) continue;
			const s = at( m ), over = arch && Math.abs( m - middle ) < arch.wide / 2 - 1, near = arch && Math.abs( Math.abs( m - middle ) - arch.wide / 2 ) < 4;
			if ( near ) continue;
			for ( const c of across ) { const p = s.on( c, - under ), base = over ? p[ 1 ] + under + rib( m ) - 0.4 : natural( p[ 0 ], p[ 2 ] ) - 2; if ( p[ 1 ] - base > 1 ) block( shape, [ p[ 0 ], base, p[ 2 ] ], s.i, 0.55, 0.6, p[ 1 ] - base, pale ); }
			block( shape, s.on( 0, - under - 0.9 ), s.i, 0.6, half[ a ] + 0.4, 0.9, pale );

		}
		const mesh = shape.mesh( concrete, 'drive-concrete' );
		solid.add( mesh );

	} );

	for ( const bore of road.bores ) throughRock( bore );

	const boards = putBoards();
	// The rails' posts: near ones only, moved along with the car.
	const wooden = kind === 'coast', post = posts.length ? new InstancedMesh( new BoxGeometry( wooden ? 0.2 : 0.07, wooden ? 1.7 : 2, wooden ? 0.2 : 0.12 ).translate( 0, wooden ? - 0.1 : 0.1, 0 ), new MeshLambertMaterial( { color: wooden ? 0x6b5a48 : 0x8d9194 } ), Math.min( posts.length, 700 ) ) : null;
	if ( post ) { post.name = 'drive-posts'; post.frustumCulled = false; post.raycast = () => {}; post.count = 0; group.add( post ); }
	const matrix = new Matrix4();
	let last = null;

	return {
		group, solid, laid, posts: posts.length, lengths,
		heightAt: ( e, no ) => laid.heightAt( e, no ),
		update( camera ) {

			const { x: cx, z: cz } = camera.position;
			if ( last && Math.hypot( last[ 0 ] - cx, last[ 1 ] - cz ) < 25 ) return;
			last = [ cx, cz ];
			for ( const { parts, x: px, z: pz, radius } of lengths ) { const seen = Math.hypot( px - cx, pz - cz ) - radius < SEEN; for ( const part of parts ) part.visible = seen; }
			for ( const board of boards ) board.visible = Math.hypot( board.userData.at[ 0 ] - cx, board.userData.at[ 1 ] - cz ) < 700;
			if ( ! post ) return;
			let count = 0;
			for ( const p of posts ) if ( count < post.instanceMatrix.count && Math.abs( p.x - cx ) < POSTS && Math.abs( p.z - cz ) < POSTS ) post.setMatrixAt( count ++, matrix.makeRotationY( - p.turn ).setPosition( p.x, p.y, p.z ) );
			post.count = count;
			post.instanceMatrix.needsUpdate = true;

		},
		dispose() { group.traverse( o => { o.geometry?.dispose(); } ); group.removeFromParent(); },
	};

	// A bridge of squared stone: walls down to the ground, open at a round arch (or a few, side by side), each edged with a ring of paler stones.
	function stoneBridge( a, b, arch ) {

		const from = along[ a ], to = along[ b ], total = to - from, wall = new Shape( STONE ), ring = new Shape( PAINTED ), pale = wonder.ring ?? [ 0.60, 0.54, 0.42 ], out = half[ a ] + 0.62;
		const at = m => { let k = a; while ( k < b - 1 && along[ k + 1 ] < m ) k ++; const t = ( m - along[ k ] ) / ( along[ k + 1 ] - along[ k ] ); return { i: k, on: ( across, up ) => { const p = spot( k, across, up ), q = spot( k + 1, across, up ); return p.map( ( v, c ) => v + ( q[ c ] - v ) * t ); } }; };
		const land = ( m, across ) => { const p = at( m ).on( across, 0 ); return natural( p[ 0 ], p[ 2 ] ) - p[ 1 ]; };
		// How deep it is under the road, and so how big its arches can be.
		let deep = 0, low = ( from + to ) / 2;
		for ( let m = from + 1; m < to; m += 1 ) { const v = - Math.min( land( m, out ), land( m, - out ), land( m, 0 ) ) - Math.abs( m - ( from + to ) / 2 ) * 0.1; if ( v > deep ) { deep = v; low = m; } }
		const many = arch ? 1 : Math.max( 1, Math.round( total / 19 ) ), radius = arch ? arch.wide / 2 : Math.min( total / many * 0.36, Math.max( 1.6, ( deep - 2 ) * 0.7 ) ), crown = - 1.9, spring = crown - radius;
		const centres = many === 1 ? [ Math.max( from + radius + 1.5, Math.min( to - radius - 1.5, arch?.shift !== undefined ? ( from + to ) / 2 + arch.shift : low ) ) ] : Array.from( { length: many }, ( _, k ) => from + total * ( k + 0.5 ) / many );
		// (Where its walls are cut: every 1.5 m, and round each arch.)
		const cuts = new Set( [ from - 0.4, to + 0.4 ] ), STEPS = 20;
		for ( let m = from; m < to; m += 1.5 ) if ( ! centres.some( c => Math.abs( m - c ) < radius + 0.2 ) ) cuts.add( m );
		for ( const c of centres ) for ( let k = 0; k <= STEPS; k ++ ) cuts.add( c - radius * Math.cos( Math.PI * k / STEPS ) );
		const list = [ ...cuts ].sort( ( p, q ) => p - q );
		for ( const side of [ 1, - 1 ] ) {

			for ( let k = 1; k < list.length; k ++ ) {

				const m0 = list[ k - 1 ], m1 = list[ k ], mid = ( m0 + m1 ) / 2, c = centres.find( v => Math.abs( mid - v ) < radius ), i = at( mid ).i, facing = [ nx[ i ] * side, 0, ny[ i ] * side ];
				const foot = m => c !== undefined ? spring + Math.sqrt( Math.max( 0, radius ** 2 - ( m - c ) ** 2 ) ) : Math.min( - 2.5, land( m, side * out ) - 2.5 ), put = ( m, up ) => wall.point( at( m ).on( side * out, up ), facing, { uv: [ m, at( m ).on( 0, up )[ 1 ] ] } );
				wall.quad( put( m0, - 0.6 ), put( m1, - 0.6 ), put( m1, foot( m1 ) ), put( m0, foot( m0 ) ) );

			}
			for ( const c of centres ) for ( let k = 0; k < STEPS; k ++ ) {

				const i = at( c ).i, facing = [ nx[ i ] * side, 0, ny[ i ] * side ], wide = Math.min( 1, 0.45 + radius * 0.05 );
				const put = ( q, r ) => { const w = Math.PI * q / STEPS, m = c - Math.cos( w ) * r; return ring.point( at( m ).on( side * ( out + 0.07 ), spring + Math.sin( w ) * r ), facing, { uv: [ q * 0.9, r ], color: pale } ); };
				ring.quad( put( k, radius - 0.02 ), put( k + 1, radius - 0.02 ), put( k + 1, radius + wide ), put( k, radius + wide ) );

			}

		}

		// The inside of each arch, from one side to the other, and its legs down to the ground.
		for ( const c of centres ) {

			const i = at( c ).i, ax = [ ny[ i ], - nx[ i ] ];
			for ( let k = 0; k < STEPS; k ++ ) {

				const put = ( q, across ) => { const w = Math.PI * q / STEPS, m = c - Math.cos( w ) * radius, p = at( m ).on( across, spring + Math.sin( w ) * radius ); return wall.point( p, [ ax[ 0 ] * Math.cos( w ), - Math.sin( w ), ax[ 1 ] * Math.cos( w ) ], { uv: [ across, w * radius ] } ); };
				wall.quad( put( k, - out ), put( k + 1, - out ), put( k + 1, out ), put( k, out ) );

			}
			for ( const way of [ - 1, 1 ] ) { const m = c + way * radius, foot = Math.min( spring - 0.5, land( m, 0 ) - 3, land( m, out ) - 3, land( m, - out ) - 3 ), facing = [ - ax[ 0 ] * way, 0, - ax[ 1 ] * way ]; wall.face( [ [ - out, spring ], [ out, spring ], [ out, foot ], [ - out, foot ] ].map( ( [ o, u ] ) => at( m ).on( o, u ) ), facing, q => ( { uv: [ q === 0 || q === 3 ? - out : out, q < 2 ? spring : foot ] } ) ); }

		}

		solid.add( wall.mesh( stone, 'drive-walls' ), ring.mesh( concrete, 'drive-concrete' ) );

	}

	// A tunnel through a spur of the cliff: the rock over the road (the land itself lies open there, under the road), and the bore through it.
	function throughRock( { from: a, to: b, roof } ) {

		const from = along[ a ] - 1, to = along[ b ] + 1, shape = new Shape( PAINTED ), rows = Math.max( 4, Math.ceil( ( to - from ) / 3 ) );
		const at = m => { let k = Math.max( 0, a - 1 ); while ( k < Math.min( n - 2, b + 1 ) && along[ k + 1 ] < m ) k ++; const t = ( m - along[ k ] ) / ( along[ k + 1 ] - along[ k ] ); return { i: k, on: ( across, up ) => { const p = spot( k, across, up ), q = spot( k + 1, across, up ); return p.map( ( v, c ) => v + ( q[ c ] - v ) * t ); } }; };
		const rough = ( ...v ) => { const w = Math.sin( v[ 0 ] * 12.9898 + v[ 1 ] * 78.233 ) * 43758.5453; return ( w - Math.floor( w ) ) * 2 - 1; }, over = ( o, m ) => {

			// The hill's own height over the road there, and the rock left standing over the bore where the map's hill is worn down.
			const j = Math.max( a, Math.min( b, at( m ).i ) ) - a; let c = 0;
			while ( c < ROOF.length - 2 && ROOF[ c + 1 ] > o ) c ++;
			const t = ( ROOF[ c ] - o ) / ( ROOF[ c ] - ROOF[ c + 1 ] ), hill = Math.min( roof[ c ][ j ] + ( roof[ c + 1 ][ j ] - roof[ c ][ j ] ) * t, 34 ), up = roof[ 3 ][ j ] > roof[ 7 ][ j ] ? 1 : - 1;
			const mid = 1 - Math.abs( ( m - from ) / ( to - from ) * 2 - 1 ), off = o * up;
			return Math.max( hill, 10 + 3 * Math.sqrt( mid ) - ( off > 12 ? ( off - 12 ) * 0.5 : off < - 9 ? ( - 9 - off ) * 1.2 : 0 ) );

		};

		const W = half[ a ] + 0.85, HIGH = 6.2, SIDE = 3.4, inside = [], N = 14;
		for ( let k = 0; k <= N; k ++ ) { const w = Math.PI * k / N; inside.push( [ W * Math.cos( w ), SIDE + ( HIGH - SIDE ) * Math.sin( w ) ] ); }
		const arch = o => Math.abs( o ) >= W ? - 5 : SIDE + ( HIGH - SIDE ) * Math.sqrt( 1 - ( o / W ) ** 2 );
		const spots = [ ...new Set( [ 30, 26, 22, 18.5, 15, 12, 9, 6.5, W + 0.01, ...inside.slice( 1, - 1 ).map( q => q[ 0 ] ), - W - 0.01, - 6.5, - 9, - 12, - 15, - 18.5, - 22, - 26, - 30 ] ) ].sort( ( p, q ) => q - p );
		const rock = ( up, seed ) => { const v = 0.92 + 0.16 * rough( seed, 3 ), g = up > 0.75 ? 1 : 0, c = g ? [ 0.24, 0.26, 0.14 ] : [ 0.345, 0.325, 0.29 ]; return c.map( q => Math.min( 1, q * v ) ); };
		// (Flat faces, each of its own shade, as broken rock is.)
		const facet = ( corners, toward, seed, dark ) => {

			for ( const [ p, q, r ] of [ [ corners[ 0 ], corners[ 1 ], corners[ 2 ] ], [ corners[ 0 ], corners[ 2 ], corners[ 3 ] ] ] ) {

				const u = q.map( ( v, c ) => v - p[ c ] ), w = r.map( ( v, c ) => v - p[ c ] ), f = [ u[ 1 ] * w[ 2 ] - u[ 2 ] * w[ 1 ], u[ 2 ] * w[ 0 ] - u[ 0 ] * w[ 2 ], u[ 0 ] * w[ 1 ] - u[ 1 ] * w[ 0 ] ], l = Math.hypot( ...f );
				if ( l < 1e-4 ) continue;
				const s = f[ 0 ] * toward[ 0 ] + f[ 1 ] * toward[ 1 ] + f[ 2 ] * toward[ 2 ] < 0 ? - 1 / l : 1 / l, facing = f.map( v => v * s ), colour = ( dark ?? rock( facing[ 1 ], seed ) ), corner = v => shape.point( v, facing, { uv: [ v[ 0 ] + v[ 2 ], v[ 1 ] ], color: colour } );
				// (Turned to face out, whichever way round it came: x goes west in the scene.)
				const [ i0, i1, i2 ] = [ corner( p ), corner( q ), corner( r ) ];
				if ( s > 0 ) shape.index.push( i0, i2, i1 ); else shape.index.push( i0, i1, i2 );

			}

		};

		// (The land there, over the road: what the rock comes down to.)
		const under = ( m, o ) => { const p = at( m ).on( o, 0 ); return natural( p[ 0 ], p[ 2 ] ) - p[ 1 ]; }, skin = [];
		for ( let r = 0; r <= rows; r ++ ) {

			const m = from + ( to - from ) * r / rows, end = r === 0 || r === rows;
			skin.push( spots.map( ( o, c ) => {

				const edge = Math.abs( o ) >= 29, tall = edge ? Math.min( over( o, m ) - 5, under( m, o ) - 4 ) : over( o, m ), wild = edge ? 0 : 0.9, k = r * 31 + c;
				const lean = end ? ( r ? - 1 : 1 ) * Math.min( 2.4, Math.max( 0, tall - arch( o ) ) * 0.16 + 0.5 * rough( k, 5 ) + 0.5 ) : 0;
				return at( m + lean ).on( o + wild * 0.5 * rough( k, 1 ), Math.max( tall + wild * rough( k, 2 ), Math.abs( o ) < W + 1 ? HIGH + 1.2 : - 90 ) );

			} ) );

		}
		for ( let r = 1; r <= rows; r ++ ) for ( let c = 1; c < spots.length; c ++ ) facet( [ skin[ r - 1 ][ c - 1 ], skin[ r - 1 ][ c ], skin[ r ][ c ], skin[ r ][ c - 1 ] ], [ 0, 1, 0 ], r * 17 + c );
		// Its two faces, round the mouths.
		for ( const [ r, way ] of [ [ 0, - 1 ], [ rows, 1 ] ] ) {

			const m = r ? to : from, here = at( m ), i = here.i, toward = [ ny[ i ] * way, 0.1, - nx[ i ] * way ], foot = o => here.on( o, Math.abs( o ) > W ? Math.min( - 5, under( m, o ) - 3 ) : arch( o ) );
			for ( let c = 1; c < spots.length; c ++ ) {

				const o0 = spots[ c - 1 ], o1 = spots[ c ], base = [ foot( o0 ), foot( o1 ) ];
				if ( Math.abs( o0 ) > W && Math.abs( o1 ) < W ) base[ 0 ] = here.on( o0, SIDE );
				if ( Math.abs( o0 ) < W && Math.abs( o1 ) > W ) base[ 1 ] = here.on( o1, SIDE );
				const top = [ skin[ r ][ c - 1 ], skin[ r ][ c ] ], mid = top.map( ( t, e ) => t.map( ( v, q ) => ( v + base[ e ][ q ] ) / 2 + ( q === 1 ? 0 : 0.35 * rough( c + e, r + q ) ) ) );
				if ( Math.min( top[ 0 ][ 1 ] - base[ 0 ][ 1 ], top[ 1 ][ 1 ] - base[ 1 ][ 1 ] ) < 0.2 && Math.max( top[ 0 ][ 1 ] - base[ 0 ][ 1 ], top[ 1 ][ 1 ] - base[ 1 ][ 1 ] ) < 0.2 ) continue;
				facet( [ base[ 0 ], base[ 1 ], mid[ 1 ], mid[ 0 ] ], toward, c + 40 );
				facet( [ mid[ 0 ], mid[ 1 ], top[ 1 ], top[ 0 ] ], toward, c + 61 );

			}

		}

		// A ring of squared stone round each mouth.
		for ( const [ m, way ] of [ [ from, - 1 ], [ to, 1 ] ] ) {

			const here = at( m ), i = here.i, front = [ ny[ i ] * way, 0, - nx[ i ] * way ], out = 0.55, round = [ [ W, - 1 ], ...inside, [ - W, - 1 ] ], wider = ( [ o, u ] ) => [ o + Math.sign( o ) * 0.8 * Math.min( 1, Math.abs( o ) / W * 1.6 ), u + ( u > SIDE ? ( u - SIDE ) / ( HIGH - SIDE ) * 0.85 : 0 ) ];
			const put = ( [ o, u ], off ) => { const p = here.on( o, u ); return [ p[ 0 ] + front[ 0 ] * off, p[ 1 ], p[ 2 ] + front[ 2 ] * off ]; };
			for ( let c = 1; c < round.length; c ++ ) {

				const p = round[ c - 1 ], q = round[ c ], shade = [ 0.42, 0.38, 0.30 ].map( v => v * ( 1 + 0.12 * rough( c, 9 ) ) );
				facet( [ put( p, out ), put( q, out ), put( wider( q ), out ), put( wider( p ), out ) ], front, 0, shade );
				facet( [ put( wider( p ), out ), put( wider( q ), out ), put( wider( q ), - 1 ), put( wider( p ), - 1 ) ], [ nx[ i ] * ( p[ 0 ] + q[ 0 ] ), p[ 1 ] + q[ 1 ], ny[ i ] * ( p[ 0 ] + q[ 0 ] ) ], 0, shade );
				facet( [ put( p, out ), put( q, out ), put( q, - 0.2 ), put( p, - 0.2 ) ], [ - nx[ i ] * ( p[ 0 ] + q[ 0 ] ), - Math.max( 0, p[ 1 ] + q[ 1 ] - 2 * SIDE ), - ny[ i ] * ( p[ 0 ] + q[ 0 ] ) ], 0, shade );

			}

		}

		// The bore: rough walls and a vault, darker further in.
		const ring = [ [ W, - 3 ], ...inside, [ - W, - 3 ] ];
		for ( let r = 0; r < rows; r ++ ) {

			const m0 = from + ( to - from ) * r / rows, m1 = from + ( to - from ) * ( r + 1 ) / rows, deep = Math.min( ( m0 + m1 ) / 2 - from, to - ( m0 + m1 ) / 2 ), lit = 0.16 + 0.34 * Math.exp( - deep / 7 ), i = at( m0 ).i;
			for ( let c = 1; c < ring.length; c ++ ) {

				const [ o0, u0 ] = ring[ c - 1 ], [ o1, u1 ] = ring[ c ], p = at( m0 ), q = at( m1 ), v = lit * ( 1 + 0.12 * rough( c, r ) );
				facet( [ p.on( o0, u0 ), p.on( o1, u1 ), q.on( o1, u1 ), q.on( o0, u0 ) ], [ - nx[ i ] * ( o0 + o1 ), - Math.max( 0, u0 + u1 - 2 * SIDE ), - ny[ i ] * ( o0 + o1 ) ], 0, [ v, v * 0.96, v * 0.88 ] );

			}

		}
		solid.add( shape.mesh( besideMaterial( 'rock', { vertexColors: true } ), 'drive-rock' ) );

	}

	// Boards by the road: a bend's name coming up to it, a hairpin's number at its outside, a bridge's or a pass's name.
	function putBoards() {

		if ( typeof document === 'undefined' ) return [];
		const said = [];
		if ( race ) for ( const [ i, name ] of road.names ) { let k = i, back = 0; while ( back < 45 && k > 0 ) { k --; back = along[ i ] - along[ k ]; } said.push( { i: k, side: 1, words: [ name ], off: road.left[ k ] + 1.6 } ); }
		if ( kind === 'pass' && wonder.top ) {

			let best = 0;
			for ( let i = 0; i < n; i ++ ) if ( high[ i ] > high[ best ] ) best = i;
			const pins = [];
			for ( let i = 1; i < best; i ++ ) if ( Math.abs( turn[ i ] ) > 0.05 && Math.abs( turn[ i ] ) >= Math.abs( turn[ i - 1 ] ) ) { let k = i, sum = 0; while ( k < best && Math.abs( turn[ k ] ) > 0.03 ) { sum += Math.abs( turn[ k ] ) * ( along[ k + 1 ] - along[ k ] ); k ++; } if ( sum > 1.6 ) pins.push( Math.round( ( i + k ) / 2 ) ); i = Math.max( i, k + 3 ); }
			pins.forEach( ( i, k ) => said.push( { i, side: - Math.sign( turn[ i ] ), words: [ String( pins.length - k ), `${ Math.round( high[ i ] + wonder.level ) } m` ], off: 1.1, square: true, up: 0.9 } ) );
			said.push( { i: best, side: 1, words: [ wonder.top ?? wonder.name, `${ Math.round( high[ best ] + wonder.level ) } m` ], off: 2.2, brown: true } );

		}
		for ( const [ number, name ] of Object.entries( wonder.bridges ?? {} ) ) { const [ a, b ] = road.spans[ number ]; for ( const [ i, side ] of [ [ a - 3, - 1 ], [ b + 3, 1 ] ] ) said.push( { i: i_( i ), side, words: [ name ], off: 1.9, both: false, green: ! wonder.masonry, brown: !! wonder.masonry, back: side > 0 } ); }
		if ( ! said.length ) return [];
		// All their faces on one picture.
		const columns = 4, rows = Math.ceil( said.length / columns ), W = TOUCH ? 192 : 384, H = W / 4, canvas = document.createElement( 'canvas' );
		canvas.width = W * columns; canvas.height = H * rows;
		const g = canvas.getContext( '2d' );
		said.forEach( ( { words, brown, green }, k ) => {

			const px = k % columns * W, py = Math.floor( k / columns ) * H, back = brown ? '#5b3a1e' : green ? '#1d5b3a' : '#f3f1ea', ink = brown || green ? '#f6f4ee' : '#17191c';
			g.fillStyle = back; g.fillRect( px, py, W, H );
			g.strokeStyle = ink; g.lineWidth = H * 0.035; g.strokeRect( px + H * 0.07, py + H * 0.07, W - H * 0.14, H - H * 0.14 );
			g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
			const text = words.join( '   ' );
			let size = H * 0.6;
			do { g.font = `600 ${ size }px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; size *= 0.94; } while ( g.measureText( text ).width > W * 0.88 );
			g.fillText( text, px + W / 2, py + H * 0.53 );

		} );
		const picture = new CanvasTexture( canvas );
		picture.colorSpace = SRGBColorSpace;
		picture.anisotropy = 4;
		const face = new MeshLambertMaterial( { map: picture } ), plain = new MeshLambertMaterial( { color: 0x7d8286, side: DoubleSide } ), out = [];
		said.forEach( ( { i, side, off, up = 1.5, back }, k ) => {

			const [ e, , no ] = spot( i, side * ( half[ i ] + off + 0.8 ) ), base = Math.max( ground( i, side * ( half[ i ] + off + 0.8 ) ), spot( i, side * half[ i ] )[ 1 ] - 1.5 ), wide = 2.1, tall = wide / 4, way = back ? 1 : - 1;
			const cx = k % columns, cy = Math.floor( k / columns ), panel = new Shape( { uv: [ 2 ] } ), rest = new Shape();
			// (It faces who's coming: back down the road, turned in a little.)
			const f = [ ny[ i ] * way - nx[ i ] * side * 0.25, - nx[ i ] * way - ny[ i ] * side * 0.25 ], l = Math.hypot( ...f ), fx = f[ 0 ] / l, fy = f[ 1 ] / l, rx = - fy, ry = fx;
			const at = ( r, u, d = 0 ) => [ e + rx * r * wide / 2 + fx * d, base + up + u * tall, no + ry * r * wide / 2 + fy * d ];
			// (rx, ry: to the right of who's reading it.)
			panel.face( [ at( - 1, 0 ), at( 1, 0 ), at( 1, 1 ), at( - 1, 1 ) ], [ fx, 0, fy ], c => ( { uv: [ ( cx + ( c === 1 || c === 2 ? 1 : 0 ) ) / columns, 1 - ( cy + ( c > 1 ? 0 : 1 ) ) / rows ] } ) );
			rest.face( [ at( - 1, 0, - 0.03 ), at( 1, 0, - 0.03 ), at( 1, 1, - 0.03 ), at( - 1, 1, - 0.03 ) ], [ - fx, 0, - fy ] );
			for ( const r of [ - 0.8, 0.8 ] ) rest.face( [ at( r - 0.035, 0, - 0.05 ), at( r + 0.035, 0, - 0.05 ), at( r + 0.035, 1, - 0.05 ), at( r - 0.035, 1, - 0.05 ) ].map( ( [ a, b, c ], q ) => [ a, q < 2 ? base - 0.4 : b, c ] ), [ fx, 0, fy ] );
			const board = new Group();
			board.name = 'drive-board';
			board.userData.at = [ - e, no ];
			board.add( panel.mesh( face, 'drive-board' ), rest.mesh( plain, 'drive-board' ) );
			board.traverse( o => { if ( o.isMesh ) o.raycast = () => {}; } );
			group.add( board );
			out.push( board );

		} );
		return out;

	}

}

export { ease };
