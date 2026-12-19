import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace, Vector2 } from 'three';
import { Copies, frame } from './district.js';
import { loadPlaneArt, planeArt } from '../plane-art.js';
import { loadShipArt, shipArt } from '../ship-art.js';

// The harbour's own things, made up from what OpenStreetMap says of it (scripts/make-extras.py):
// - boats in the marinas: a sailing boat, a cruiser or a fishing boat moored bow-out at most of the
//   berths along each float (a narrow pier), where there's water for one;
// - a container ship alongside each quay that has ship-to-shore cranes, and freighters at anchor
//   out in the open water (the world's ships' own models, ship-art.js's);
// - helicopters on the helipads and float planes moored off a seaplane base's gates (the world's
//   planes' own models, plane-art.js's);
// - handrails round the wharves and piers, on the sides over the water;
// - chain-link fences round the port's terminals and yards.
// None of it is solid. The boats are instanced, a mesh per kind per square, shown by distance.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const BOATS_TO = TOUCH ? 350 : 700;
const SHIPS_TO = TOUCH ? 1500 : 4000;
const RAILS_TO = TOUCH ? 120 : 220;
const PAINTS = {
	sailing: [ { hull: 0xf4f4f2, band: 0x274b7a, top: 0xf4f4f2 }, { hull: 0x1f3a5c, band: 0xf4f4f2, top: 0xeeeeea }, { hull: 0xf0ede4, band: 0x8a2f2a, top: 0xf4f4f2 } ],
	pleasure: [ { hull: 0xf4f4f2, band: 0x274b7a, top: 0xdedfe2 }, { hull: 0xf2f2ee, band: 0x2f6b4f, top: 0xe6e6e2 }, { hull: 0x23272c, band: 0xf2f2ee, top: 0xe8e8e4 } ],
	fishing: [ { hull: 0x2b5c8a, band: 0xf0f0ec, top: 0xf0f0ec }, { hull: 0x7b1e1e, band: 0xf0f0ec, top: 0xe8e6de } ],
	cargo: [ { hull: 0x283a57, band: 0x7a2a22, top: 0xeeeeea }, { hull: 0x1d1d1d, band: 0x7a2a22, top: 0xeeeeea }, { hull: 0x2d5a3d, band: 0x7a2a22, top: 0xeeeeea } ],
	tanker: [ { hull: 0x7b1e1e, band: 0x1d1d1d, top: 0xeeeeea }, { hull: 0x1d1d1d, band: 0x7b1e1e, top: 0xeeeeea } ],
};
const LIVERIES = [ { body: 0xf4f4f2, tail: 0x1f4e8c, stripe: 0x1f4e8c }, { body: 0xf2c230, tail: 0x23272c, stripe: 0x23272c }, { body: 0xf4f4f2, tail: 0xb3261e, stripe: 0xb3261e }, { body: 0x2a6f8f, tail: 0xf4f4f2, stripe: 0xf4f4f2 } ];
const SIZES = { sailing: [ [ 9, 3 ], [ 12, 3.7 ] ], pleasure: [ [ 7.5, 2.7 ], [ 11, 3.6 ] ], fishing: [ [ 13, 4.3 ] ] };

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const points = ring => {

	const p = [];
	for ( let i = 0; i < ring.length; i += 2 ) p.push( new Vector2( ring[ i ] / 10, ring[ i + 1 ] / 10 ) );
	return p;

};

const inside = ( p, x, y ) => {

	let hit = false;
	for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) {

		if ( ( p[ i ].y > y ) !== ( p[ j ].y > y ) && x < ( p[ j ].x - p[ i ].x ) * ( y - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;

	}

	return hit;

};

// A chain-link panel, 3 m of it: the wire's diamonds, a rail along the top and a post.
function linkTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 256;
	canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	ctx.strokeStyle = '#aeb3b6';
	ctx.lineWidth = 2.2;
	for ( let k = - 16; k < 32; k ++ ) {

		ctx.beginPath(); ctx.moveTo( k * 16, 0 ); ctx.lineTo( k * 16 + 256, 256 ); ctx.stroke();
		ctx.beginPath(); ctx.moveTo( k * 16, 256 ); ctx.lineTo( k * 16 + 256, 0 ); ctx.stroke();

	}

	ctx.fillStyle = '#8d9396';
	ctx.fillRect( 0, 0, 256, 9 );
	ctx.fillRect( 0, 247, 256, 9 );
	ctx.fillRect( 0, 0, 9, 256 );
	const texture = new CanvasTexture( canvas );
	texture.wrapS = RepeatWrapping;
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 4;
	return texture;

}

/**
 * @param extras make-extras.py's file
 * @param at the ground's height at (east, north): the shore's, 0.8, over the sea
 * @param footprints build.js's
 * @param size the city's [ width, height ] (m)
 */
export function buildHarbour( extras, at, footprints, { skip = null, nearestRoad = () => null, built = () => false, size = [ 8000, 8000 ] } = {} ) {

	const group = new Group();
	group.name = 'harbour';
	const wet = ( e, n ) => at( e, n ) < 1;
	const cells = [];
	const count = { boats: 0, ships: 0, aircraft: 0, rails: 0, fences: 0 };

	// Where the piers are, in 30 m squares: their rings, and their lines' pieces with their widths.
	const rings = ( extras?.piers ?? [] ).map( points ).filter( p => p.length >= 3 );
	const floats = ( extras?.pier_lines ?? [] ).map( ( [ line, width ] ) => ( { p: points( line ), width } ) );
	const grid = new Map();
	const mark = ( x, y, item ) => {

		const key = `${ Math.floor( x / 30 ) },${ Math.floor( y / 30 ) }`;
		let list = grid.get( key );
		if ( ! list ) grid.set( key, list = new Set() );
		list.add( item );

	};

	for ( const p of rings ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) {

			x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );

		}

		const item = { ring: p };
		for ( let x = x0; x <= x1 + 30; x += 30 ) for ( let y = y0; y <= y1 + 30; y += 30 ) mark( x, y, item );

	}

	for ( const float of floats ) for ( let i = 0; i < float.p.length - 1; i ++ ) {

		const a = float.p[ i ], b = float.p[ i + 1 ], item = { a, b, width: float.width, float };
		const steps = Math.max( 1, Math.ceil( a.distanceTo( b ) / 15 ) );
		for ( let k = 0; k <= steps; k ++ ) mark( a.x + ( b.x - a.x ) * k / steps, a.y + ( b.y - a.y ) * k / steps, item );

	}

	// Whether a spot is on (or within `margin` of) a pier other than `but`.
	const onPier = ( x, y, margin, but = null ) => {

		const cx = Math.floor( x / 30 ), cy = Math.floor( y / 30 );
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const item of grid.get( `${ cx + dx },${ cy + dy }` ) ?? [] ) {

			if ( item.ring ) {

				if ( item.ring !== but && inside( item.ring, x, y ) ) return true;
				continue;

			}

			if ( item.float === but ) continue;
			const dxs = item.b.x - item.a.x, dys = item.b.y - item.a.y, l2 = dxs * dxs + dys * dys;
			const t = l2 ? Math.max( 0, Math.min( 1, ( ( x - item.a.x ) * dxs + ( y - item.a.y ) * dys ) / l2 ) ) : 0;
			if ( Math.hypot( x - item.a.x - dxs * t, y - item.a.y - dys * t ) < item.width / 2 + margin ) return true;

		}

		return false;

	};

	// --- fences and handrails (made now; the boats when their models have loaded) --------------
	const box = new BoxGeometry( 1, 1, 1 ).translate( 0, 0.5, 0 );
	const rails = new Copies( box, new MeshLambertMaterial( { vertexColors: false, color: 0xffffff } ), 150 );
	const RAIL = 0x5b6166;
	for ( const p of rings ) {

		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ];
			const length = a.distanceTo( b );
			if ( length < 1.5 ) continue;
			const ux = ( b.x - a.x ) / length, uy = ( b.y - a.y ) / length;
			// (The side away from the pier's own deck.)
			let nx = - uy, ny = ux;
			const mx = ( a.x + b.x ) / 2, my = ( a.y + b.y ) / 2;
			if ( inside( p, mx + nx * 0.6, my + ny * 0.6 ) ) {

				nx = - nx; ny = - ny;

			}

			const pieces = Math.max( 1, Math.round( length / 2.4 ) ), heading = Math.atan2( ux, uy );
			for ( let k = 0; k < pieces; k ++ ) {

				const t0 = k / pieces, t1 = ( k + 1 ) / pieces, tm = ( t0 + t1 ) / 2;
				const x = a.x + ( b.x - a.x ) * tm - nx * 0.12, y = a.y + ( b.y - a.y ) * tm - ny * 0.12;
				// Only over the water: not where the pier meets the land or another pier.
				const ox = x + nx * 1.6, oy = y + ny * 1.6;
				if ( ! wet( ox, oy ) || onPier( ox, oy, 0.2, p ) || built( x, y, null, 0.3 ) || skip?.( x, y ) ) continue;
				const piece = length / pieces;
				rails.add( x, 0.78 + 1.0, y, heading, 0, 0.06, 0.06, piece, RAIL );
				rails.add( x, 0.78 + 0.52, y, heading, 0, 0.04, 0.04, piece, RAIL );
				rails.add( a.x + ( b.x - a.x ) * t0 - nx * 0.12, 0.78, a.y + ( b.y - a.y ) * t0 - ny * 0.12, heading, 0, 0.08, 1.04, 0.08, RAIL );
				count.rails ++;

			}

		}

	}

	rails.build( group, cells, false, RAILS_TO );

	// Chain link round the terminals and yards: a strip of panels along each one's edge, not across
	// a street, through a building or out over the water.
	const position = [], uv = [], normal = [];
	for ( const [ ring, kind ] of extras?.industrial ?? [] ) {

		if ( kind !== 'containers' && kind !== 'port' ) continue;
		const p = points( ring );
		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ];
			const length = a.distanceTo( b );
			if ( length < 2 ) continue;
			const pieces = Math.max( 1, Math.round( length / 3 ) );
			const nx = ( b.y - a.y ) / length, nz = ( b.x - a.x ) / length;
			for ( let k = 0; k < pieces; k ++ ) {

				const q0 = a.clone().lerp( b, k / pieces ), q1 = a.clone().lerp( b, ( k + 1 ) / pieces );
				const mx = ( q0.x + q1.x ) / 2, my = ( q0.y + q1.y ) / 2, road = nearestRoad( mx, my, 25 );
				if ( skip?.( mx, my ) || wet( mx, my ) || onPier( mx, my, 0.5 ) || built( mx, my, null, 0.4 ) || road && Math.hypot( mx - road[ 0 ], my - road[ 1 ] ) < road[ 2 ] / 2 + 1.5 ) continue;
				const g0 = at( q0.x, q0.y ), g1 = at( q1.x, q1.y );
				position.push( - q0.x, g0, q0.y, - q1.x, g1, q1.y, - q1.x, g1 + 2.4, q1.y, - q0.x, g0, q0.y, - q1.x, g1 + 2.4, q1.y, - q0.x, g0 + 2.4, q0.y );
				uv.push( 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1 );
				for ( let n = 0; n < 6; n ++ ) normal.push( nx, 0.5, nz );
				count.fences ++;

			}

		}

	}

	if ( position.length && typeof document !== 'undefined' ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
		const fence = new Mesh( geometry, new MeshLambertMaterial( { map: linkTexture(), alphaTest: 0.35, side: DoubleSide } ) );
		fence.name = 'fences';
		group.add( fence );

	}

	// --- boats and ships -----------------------------------------------------------------
	const quays = ( extras?.cranes ?? [] ).map( ring => frame( points( ring ) ) ).filter( c => c && c.v1 - c.v0 < 42 && c.u1 - c.u0 > 60 );
	const afloat = () => {

		const material = new MeshLambertMaterial( { vertexColors: true } );
		const white = 0xffffff;
		const made = new Map();
		const fleet = ( kind, length, beam, paint, cell ) => {

			const key = `${ kind },${ length },${ paint }`;
			if ( ! made.has( key ) ) {

				const art = shipArt( { kind, length, beam }, PAINTS[ kind ][ paint ] );
				made.set( key, art ? new Copies( art.geometry, material, cell ) : null );

			}

			return made.get( key );

		};

		// The marinas: along each float, a berth every 4.6 m on both sides.
		for ( const [ index, float ] of floats.entries() ) {

			if ( float.width > 4.5 ) continue;
			let run = 0;
			for ( let i = 0; i < float.p.length - 1; i ++ ) {

				const a = float.p[ i ], b = float.p[ i + 1 ];
				const length = a.distanceTo( b );
				if ( length < 5 ) continue;
				const ux = ( b.x - a.x ) / length, uy = ( b.y - a.y ) / length;
				for ( let d = 3; d < length - 2; d += 4.6, run ++ ) for ( const side of [ - 1, 1 ] ) {

					const n = index * 311 + run * 7 + side;
					if ( hash( n, 1 ) > 0.62 ) continue;
					const roll = hash( n, 2 );
					const kind = roll < 0.5 ? 'sailing' : roll < 0.92 ? 'pleasure' : 'fishing';
					const sizes = SIZES[ kind ], [ long, beam ] = sizes[ Math.floor( hash( n, 3 ) * sizes.length ) ];
					const nx = uy * side, ny = - ux * side;
					const out = float.width / 2 + 0.5 + long / 2;
					const x = a.x + ux * d + nx * out, y = a.y + uy * d + ny * out;
					const far = [ x + nx * ( long / 2 + 1 ), y + ny * ( long / 2 + 1 ) ];
					if ( skip?.( x, y ) || ! wet( x, y ) || ! wet( ...far ) || onPier( x, y, beam / 2, float ) || onPier( ...far, beam / 2, float ) || onPier( x - nx * long * 0.3, y - ny * long * 0.3, beam / 2, float ) ) continue;
					const boats = fleet( kind, long, beam, Math.floor( hash( n, 4 ) * PAINTS[ kind ].length ), 300 );
					if ( ! boats ) continue;
					// (Bow out from the float, or stern out.)
					boats.add( x, 0, y, Math.atan2( nx, ny ) + ( hash( n, 5 ) < 0.7 ? 0 : Math.PI ), 0, 1, 1, 1, white );
					count.boats ++;

				}

			}

		}

		// A container ship alongside each quay with ship-to-shore cranes: out from the rails to the
		// first of the water, then half its beam more.
		for ( const [ index, c ] of quays.entries() ) {

			const mid = ( c.v0 + c.v1 ) / 2, um = ( c.u0 + c.u1 ) / 2;
			const spot = ( u, v ) => [ c.dir.x * u + c.across.x * v, c.dir.y * u + c.across.y * v ];
			for ( const side of [ 1, - 1 ] ) {

				let edge = null;
				for ( let v = ( c.v1 - c.v0 ) / 2; v < 70; v += 2 ) if ( wet( ...spot( um, mid + side * v ) ) ) {

					edge = v;
					break;

				}

				if ( edge === null ) continue;
				const beam = 32, long = Math.min( 250, Math.max( 120, ( c.u1 - c.u0 ) * 0.75 ) );
				const v = mid + side * ( edge + beam / 2 + 3 );
				const clear = [ - 0.5, - 0.25, 0, 0.25, 0.5 ].every( t => wet( ...spot( um + long * t, v ) ) && wet( ...spot( um + long * t, v + side * beam / 2 ) ) );
				if ( ! clear ) break;
				const [ x, y ] = spot( um, v );
				fleet( 'cargo', Math.round( long / 10 ) * 10, beam, index % PAINTS.cargo.length, 4000 )?.add( x, 0, y, Math.atan2( c.dir.x, c.dir.y ) + ( index % 2 ? Math.PI : 0 ), 0, 1, 1, 1, white );
				count.ships ++;
				break;

			}

		}

		// Freighters at anchor in the open water, all lying to the same wind.
		const [ width, height ] = size;
		let anchored = 0;
		for ( let gx = - width / 2 + 400; gx < width / 2 - 300 && anchored < 9; gx += 650 ) for ( let gy = - height / 2 + 400; gy < height / 2 - 300 && anchored < 9; gy += 650 ) {

			const x = gx + ( hash( gx, gy ) - 0.5 ) * 300, y = gy + ( hash( gy, gx ) - 0.5 ) * 300;
			if ( hash( gx + 1, gy ) > 0.6 || skip?.( x, y ) ) continue;
			let open = true;
			for ( let k = 0; k < 16 && open; k ++ ) {

				const r = k < 8 ? 300 : 150, angle = k * Math.PI / 4;
				open = wet( x + Math.cos( angle ) * r, y + Math.sin( angle ) * r ) && ! nearestRoad( x + Math.cos( angle ) * r, y + Math.sin( angle ) * r, 60 );

			}

			if ( ! open || ! wet( x, y ) ) continue;
			const tanker = hash( gx, gy + 2 ) < 0.3, kind = tanker ? 'tanker' : 'cargo';
			fleet( kind, tanker ? 180 : 220, tanker ? 30 : 32, Math.floor( hash( gx, gy + 3 ) * PAINTS[ kind ].length ), 4000 )?.add( x, 0, y, 1.9 + ( hash( gx, gy + 4 ) - 0.5 ) * 0.3, 0, 1, 1, 1, white );
			count.ships ++;
			anchored ++;

		}

		for ( const [ key, copies ] of made ) copies?.build( group, cells, true, /^(cargo|tanker)/.test( key ) ? SHIPS_TO : BOATS_TO );

	};

	// Helicopters on the pads (not a roof's: those would stand in the building), and float planes on
	// the water off each gate of a seaplane base.
	const aloft = () => {

		const material = new MeshLambertMaterial( { vertexColors: true } );
		const made = LIVERIES.map( livery => ( {
			heli: planeArt( { kind: 'heli', length: 13, span: 11 }, livery ),
			light: planeArt( { kind: 'light', length: 10, span: 14 }, livery ),
		} ) );
		const copies = new Map();
		const park = ( kind, n, x, y, height, heading ) => {

			const which = Math.floor( hash( n, 7 ) * made.length ), art = made[ which ][ kind ];
			if ( ! art ) return;
			const key = `${ kind },${ which }`;
			if ( ! copies.has( key ) ) copies.set( key, new Copies( art.geometry, material, 400 ) );
			copies.get( key ).add( x, height, y, heading, 0, 1, 1, 1, 0xffffff );
			count.aircraft ++;

		};

		for ( const [ index, [ x10, y10 ] ] of ( extras?.helipads ?? [] ).entries() ) {

			const x = x10 / 10, y = y10 / 10;
			if ( skip?.( x, y ) || built( x, y, null, 1 ) || hash( index, 8 ) < 0.25 ) continue;
			park( 'heli', index, x, y, Math.max( at( x, y ), onPier( x, y, 0 ) ? 0.78 : 0 ), hash( index, 9 ) * 6.283 );

		}

		for ( const [ index, [ x10, y10 ] ] of ( extras?.airgates ?? [] ).entries() ) {

			const x = x10 / 10, y = y10 / 10, moored = [];
			for ( let r = 22; r <= 70 && moored.length < 3; r += 16 ) for ( let k = 0; k < 12 && moored.length < 3; k ++ ) {

				const angle = k * Math.PI / 6 + index, px = x + Math.cos( angle ) * r, py = y + Math.sin( angle ) * r;
				if ( ! wet( px, py ) || onPier( px, py, 8 ) || ! [ 0, 1.6, 3.1, 4.7 ].every( a => wet( px + Math.cos( a ) * 9, py + Math.sin( a ) * 9 ) ) || moored.some( ( [ mx, my ] ) => Math.hypot( mx - px, my - py ) < 20 ) ) continue;
				moored.push( [ px, py ] );
				park( 'light', index * 13 + moored.length, px, py, 0.35, hash( index, moored.length ) * 6.283 );

			}

		}

		for ( const list of copies.values() ) list.build( group, cells, true, BOATS_TO );

	};

	loadPlaneArt().then( ok => ok && aloft() ).catch( err => console.warn( 'City Drive: no aircraft', err ) );
	loadShipArt().then( ok => ok && afloat() ).catch( err => console.warn( 'City Drive: no boats', err ) );
	group.updateMatrixWorld = () => {};

	return {
		group, count,
		update( camera ) {

			for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half;

		},
	};

}
