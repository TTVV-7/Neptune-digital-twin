// Poly sheeting drawn in the scene (poly-sheet.js has its numbers): 6 mil polyethylene draped over
// stockpiles with Poly cover on, and lining excavations' floors and walls, lapped at its seams and
// held down by sandbags or tires along its edges and seams. Each sheet follows the ground the
// terrain piled or dug (its surface, a few centimetres up), and is made again when that changes.

import { BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { CELL } from './terrain.js';
import { outlines, pitToEnu, planExcavation, toPit } from './excavation-design.js';
import { COLOURS, POLY, WEIGHTS, along, drapeTriangles, hasPoly, lineLength, rollsForStrips, smoothLoop, stripLayout, stripPieces } from './poly-sheet.js';

// How far above the ground the sheet lies, and its seams above it (m).
const LIFT = 0.03;
const SEAM_LIFT = 0.045;
// Along a seam, a point every this far (m).
const SEAM_STEP = 0.25;
// Made again at most this often while the ground under it changes (a pour, a dig), s.
const REBUILD_EVERY = 0.2;
// Where a pit counts as dug (below its rim by this much, m) and its floor (within this of its
// deepest, m).
const CUT_BELOW = 0.02;
const FLOOR_WITHIN = 0.05;

// A sandbag, 0.6 × 0.4 m and 0.15 m high, and a car tire lying flat, 0.7 m across (tool defaults).
const SANDBAG = new BoxGeometry( 0.6, 0.15, 0.4, 2, 1, 2 );
roundOff( SANDBAG, 0.06 );
const TIRE = new TorusGeometry( 0.29, 0.1, 8, 18 ).rotateX( Math.PI / 2 );
const SANDBAG_MATERIAL = new MeshStandardMaterial( { color: 0xb59a6a, roughness: 0.95 } );
const TIRE_MATERIAL = new MeshStandardMaterial( { color: 0x1b1b1b, roughness: 0.85 } );
const WEIGHT_SHAPES = { sandbags: { geometry: SANDBAG, material: SANDBAG_MATERIAL, half: 0.06 }, tires: { geometry: TIRE, material: TIRE_MATERIAL, half: 0.08 } };

// The sheet's look in each colour (poly-sheet.js COLOURS), and its seams', where two layers lap: a
// shade darker (lighter on black).
const SEAM_COLOURS = { white: 0xc4c9cc, clear: 0xb9c9d1, black: 0x3c3f42 };
const sheetMaterials = new Map();
function sheetMaterial( colour, seam = false ) {

	const key = `${ colour }${ seam ? ':seam' : '' }`;
	if ( ! sheetMaterials.has( key ) ) {

		const { colour: hex, opacity } = COLOURS[ colour ] ?? COLOURS.white;
		const tint = new Color( seam ? SEAM_COLOURS[ colour ] ?? SEAM_COLOURS.white : hex );
		sheetMaterials.set( key, new MeshStandardMaterial( {
			color: tint,
			roughness: 0.35,
			metalness: 0,
			transparent: true,
			opacity: seam ? Math.min( 1, opacity + 0.1 ) : opacity,
			// White and black hide what's under them; clear lets it show through.
			depthWrite: colour !== 'clear',
			side: DoubleSide,
			polygonOffset: true,
			polygonOffsetFactor: seam ? - 3 : - 2,
			polygonOffsetUnits: seam ? - 3 : - 2,
		} ) );

	}

	return sheetMaterials.get( key );

}

// designs: entry -> its design in the terrain (earthworks.js), whose bounds, rim and frame say
// where to look; refresh( entry ) brings its P panel's readouts up to date once its sheet's made. Returns { root, shown, sheetOf( entry ) }: sheetOf gives what was last drawn for
// it ({ area in m², edge and seams in m, weights and rolls counted }), or null.
export function setUpPoly( { scene, terrain, models, layers, designs, onUpdate, refresh, kinds: { pile, pit } } ) {

	const root = new Group();
	root.name = 'poly sheeting';
	scene.add( root );
	const shown = new Map(); // entry -> { group, bounds, sheet }
	const dirty = new Set();
	let drawn = true;
	let untouched = false;
	let wait = 0;
	let rebuilding = false;

	const wanted = entry => ( entry.kind === pile || entry.kind === pit ) && hasPoly( entry.params ) && ! models.isHidden?.( entry ) && designs.has( entry );
	const remove = entry => {

		const item = shown.get( entry );
		if ( ! item ) return;
		root.remove( item.group );
		item.group.traverse( o => {

			if ( o.isInstancedMesh ) o.dispose();
			else if ( o.geometry && o.geometry !== SANDBAG && o.geometry !== TIRE ) o.geometry.dispose();

		} );
		shown.delete( entry );
		// The Show panel's count (made again in update, which counts once).
		if ( ! rebuilding ) layers.update?.();

	};
	const build = entry => {

		remove( entry );
		if ( ! wanted( entry ) ) return;
		const made = entry.kind === pile ? pileSheet( entry ) : pitSheet( entry );
		if ( ! made ) return;
		shown.set( entry, made );
		root.add( made.group );

	};
	const mark = entry => {

		if ( entry.kind !== pile && entry.kind !== pit ) return;
		if ( wanted( entry ) ) dirty.add( entry );
		else {

			dirty.delete( entry );
			remove( entry );

		}

	};

	// --- a stockpile: over the nodes it's on top at, and a skirt round its toe -----------------

	function pileSheet( entry ) {

		const design = designs.get( entry );
		const reach = POLY.skirt + 3 * CELL;
		const nodes = gridOver( design.bounds(), reach );
		if ( ! nodes ) return null;
		// How far a node is from the nearest the pile is on top at, through its skirt: positive out
		// to POLY.skirt beyond the pile's toe (half a cell out from the last node it's on top at).
		const on = new Uint8Array( nodes.count );
		for ( let n = 0; n < nodes.count; n ++ ) on[ n ] = terrain.pileAt( nodes.x[ n ], nodes.z[ n ] ) === entry ? 1 : 0;
		if ( ! on.some( Boolean ) ) return null;
		const covered = spreadOut( nodes, on, POLY.skirt + CELL / 2 );
		const params = entry.params;
		const rad = entry.state.heading * Math.PI / 180;
		// Rolls laid across a cone east to west, so its seams run east-west; along a ridge.
		const dir = params.shape === 'ridge' ? ( params.length >= params.width ? [ - Math.sin( rad ), Math.cos( rad ) ] : [ - Math.cos( rad ), - Math.sin( rad ) ] ) : [ 1, 0 ];
		return sheet( entry, nodes, covered, dir );

	}

	// --- an excavation: its floor, its walls and an anchor strip past their tops --------------

	function pitSheet( entry ) {

		const design = designs.get( entry );
		if ( ! design?.frame || ! Number.isFinite( design.rim ) ) return null;
		const which = entry.params.poly;
		const nodes = gridOver( design.bounds(), POLY.anchor + 3 * CELL );
		if ( ! nodes ) return null;
		const { geom } = planExcavation( entry.params );
		const shored = shoredFace( geom );
		const depth = new Float32Array( nodes.count );
		let deepest = 0;
		for ( let n = 0; n < nodes.count; n ++ ) {

			const h = design.height( nodes.x[ n ], nodes.z[ n ] );
			depth[ n ] = Number.isFinite( h ) ? design.rim - h : - Infinity;
			deepest = Math.max( deepest, depth[ n ] );

		}

		if ( deepest < CUT_BELOW ) return null;
		// Each node: 1 lined floor, 2 a lined wall, 0 a floor not lined, 3 a wall not lined (a shored
		// face, or not chosen), -1 not dug.
		const lining = new Int8Array( nodes.count );
		for ( let n = 0; n < nodes.count; n ++ ) {

			if ( ! ( depth[ n ] > CUT_BELOW ) ) {

				lining[ n ] = - 1;
				continue;

			}

			const floor = depth[ n ] >= deepest - FLOOR_WITHIN;
			if ( floor ) lining[ n ] = which === 'floor' || which === 'both' ? 1 : 0;
			else {

				const [ u, v ] = toPit( design.frame, nodes.x[ n ], nodes.z[ n ] );
				lining[ n ] = ( which === 'walls' || which === 'both' ) && ! shored( u, v ) ? 2 : 3;

			}

		}

		// Covered: the lined nodes, and out over the ground POLY.anchor past the top of each lined
		// wall (from the last node dug, half a cell short of the top the ground's triangles draw).
		const anchor = new Uint8Array( nodes.count );
		for ( let n = 0; n < nodes.count; n ++ ) anchor[ n ] = lining[ n ] === 2 ? 1 : 0;
		const out = spreadOut( nodes, anchor, POLY.anchor + CELL / 2 );
		const covered = new Float32Array( nodes.count );
		for ( let n = 0; n < nodes.count; n ++ ) {

			// A lined floor stops where the face beside it, if that isn't lined, is 2 FLOOR_WITHIN up
			// (the floor's own nodes are within FLOOR_WITHIN), not halfway up to the next node.
			if ( lining[ n ] === 2 ) covered[ n ] = 1;
			else if ( lining[ n ] === 1 || lining[ n ] === 3 ) covered[ n ] = 2 * FLOOR_WITHIN - ( deepest - depth[ n ] );
			else if ( lining[ n ] === 0 ) covered[ n ] = - 1;
			else covered[ n ] = out[ n ];

		}

		// Rolls laid along the pit's longer way.
		const shape = outlines( geom );
		const longer = shape.topSize.width >= shape.topSize.length ? [ 1, 0 ] : [ 0, 1 ];
		const o = pitToEnu( design.frame, 0, 0 );
		const p = pitToEnu( design.frame, ...longer );
		const dir = [ - ( p.east - o.east ), p.north - o.north ];
		return sheet( entry, nodes, covered, dir );

	}

	// Whether a point (u, v in the pit's frame) on a pit's face is on a shored one: the face of the
	// side or edge nearest it.
	function shoredFace( geom ) {

		const shoredSide = side => side.method === 'wall' || side.method === 'trench';
		if ( geom.polygon ) {

			if ( ! geom.edges?.some( shoredSide ) ) return () => false;
			return ( u, v ) => {

				let best = null;
				let near = Infinity;
				for ( const edge of geom.edges ) {

					const d = segmentDistance( u, v, edge.a, edge.b );
					if ( d < near ) [ best, near ] = [ edge, d ];

				}

				return shoredSide( best );

			};

		}

		if ( ! geom.sides.some( shoredSide ) ) return () => false;
		const top = outlines( geom ).top;
		return ( u, v ) => {

			// Sides 1-4: front (v1), right (u1), back (v0), left (u0).
			const gaps = [ Math.abs( top.v1 - v ), Math.abs( top.u1 - u ), Math.abs( v - top.v0 ), Math.abs( u - top.u0 ) ];
			return shoredSide( geom.sides[ gaps.indexOf( Math.min( ...gaps ) ) ] );

		};

	}

	// --- the sheet, its seams and its weights -------------------------------------------------

	// The terrain's nodes over bounds and `pad` m round them, as drapeTriangles takes them, or null
	// for none (or too many).
	function gridOver( { minX, maxX, minZ, maxZ }, pad ) {

		const i0 = Math.floor( ( minX - pad ) / CELL );
		const j0 = Math.floor( ( minZ - pad ) / CELL );
		const ni = Math.ceil( ( maxX + pad ) / CELL ) - i0 + 1;
		const nj = Math.ceil( ( maxZ + pad ) / CELL ) - j0 + 1;
		if ( ! ( ni > 1 && nj > 1 ) || ni * nj > 2e6 ) return null;
		const count = ni * nj;
		const x = new Float32Array( count );
		const z = new Float32Array( count );
		for ( let n = 0; n < count; n ++ ) {

			x[ n ] = ( i0 + n % ni ) * CELL;
			z[ n ] = ( j0 + Math.floor( n / ni ) ) * CELL;

		}

		return { ni, nj, count, x, z };

	}

	// From the nodes marked in `from` out over the others: `reach` less how far each is from the
	// nearest marked one (positive within reach), `reach` on the marked ones.
	function spreadOut( { ni, nj, count, x, z }, from, reach ) {

		const out = new Float32Array( count ).fill( - CELL );
		const r = Math.ceil( reach / CELL ) + 1;
		for ( let n = 0; n < count; n ++ ) {

			if ( ! from[ n ] ) continue;
			const [ i, j ] = [ n % ni, Math.floor( n / ni ) ];
			for ( let dj = - r; dj <= r; dj ++ ) for ( let di = - r; di <= r; di ++ ) {

				const [ a, b ] = [ i + di, j + dj ];
				if ( a < 0 || b < 0 || a >= ni || b >= nj ) continue;
				const m = b * ni + a;
				const value = reach - Math.hypot( x[ m ] - x[ n ], z[ m ] - z[ n ] );
				if ( value > out[ m ] ) out[ m ] = value;

			}

		}

		return out;

	}

	// The sheet over the nodes covered (above 0), rolls laid along dir ([ x, z ], unit), lapped
	// at the seams between them; weights along its edges and seams.
	function sheet( entry, nodes, covered, dir ) {

		const { params } = entry;
		const heightAt = ( x, z ) => {

			const y = terrain.surfaceAt( x, z );
			return y === null ? NaN : y + LIFT;

		};
		const drape = drapeTriangles( nodes, covered, heightAt );
		if ( drape.positions.length === 0 ) return null;
		const group = new Group();
		group.name = `poly: ${ entry.state.name ?? entry.kind }`;
		const flat = new BufferGeometry();
		flat.setAttribute( 'position', new Float32BufferAttribute( drape.positions, 3 ) );
		// Corners shared, so it's shaded smooth, as a sheet lies, not in facets.
		const geometry = mergeVertices( flat, 1e-4 );
		flat.dispose();
		geometry.computeVertexNormals();
		const mesh = new Mesh( geometry, sheetMaterial( params.polyColour ) );
		mesh.name = 'poly sheet';
		mesh.renderOrder = 2;
		group.add( mesh );

		// The seams: a lap across the sheet every roll's width less its lap, the rolls centred on it.
		const across = [ - dir[ 1 ], dir[ 0 ] ];
		const field = sampler( nodes, covered );
		let [ s0, s1, t0, t1 ] = [ Infinity, - Infinity, Infinity, - Infinity ];
		for ( let n = 0; n < nodes.count; n ++ ) {

			if ( ! ( covered[ n ] > 0 ) ) continue;
			const s = nodes.x[ n ] * across[ 0 ] + nodes.z[ n ] * across[ 1 ];
			const t = nodes.x[ n ] * dir[ 0 ] + nodes.z[ n ] * dir[ 1 ];
			[ s0, s1, t0, t1 ] = [ Math.min( s0, s ), Math.max( s1, s ), Math.min( t0, t ), Math.max( t1, t ) ];

		}

		const layout = stripLayout( s0 - CELL, s1 + CELL, params.polyRoll );
		const lap = POLY.lap;
		const seams = [];
		for ( let k = 1; k < layout.count; k ++ ) {

			const s = layout.start + k * layout.spacing + lap / 2;
			let run = [];
			for ( let t = t0 - CELL; t <= t1 + CELL; t += SEAM_STEP ) {

				const x = across[ 0 ] * s + dir[ 0 ] * t;
				const z = across[ 1 ] * s + dir[ 1 ] * t;
				if ( field( x, z ) > 0 && Number.isFinite( heightAt( x, z ) ) ) run.push( [ x, z ] );
				else if ( run.length ) {

					if ( run.length > 1 ) seams.push( run );
					run = [];

				}

			}

			if ( run.length > 1 ) seams.push( run );

		}

		if ( seams.length ) {

			const strips = seamStrips( seams, across, lap, ( x, z ) => heightAt( x, z ) - LIFT + SEAM_LIFT );
			const seam = new Mesh( strips, sheetMaterial( params.polyColour, true ) );
			seam.name = 'poly seams';
			seam.renderOrder = 3;
			group.add( seam );

		}

		// Weights: along each edge, and along each seam.
		const weights = WEIGHTS[ params.polyWeights ] ?? WEIGHTS.sandbags;
		const edges = drape.loops.map( loop => smoothLoop( loop ) );
		const places = [];
		for ( const loop of edges ) places.push( ...along( loop, weights.edge ) );
		const seamLines = seams.map( run => run.map( ( [ x, z ] ) => [ x, z, heightAt( x, z ) ] ) );
		// (Not where one along an edge already holds the end of a seam.)
		const edgePlaces = places.length;
		for ( const run of seamLines ) {

			for ( const place of along( run, weights.seam, false ) ) {

				if ( ! places.slice( 0, edgePlaces ).some( p => Math.hypot( p.x - place.x, p.z - place.z ) < weights.edge * 0.6 ) ) places.push( place );

			}

		}
		const shape = WEIGHT_SHAPES[ params.polyWeights ] ?? WEIGHT_SHAPES.sandbags;
		const bags = new InstancedMesh( shape.geometry, shape.material, Math.max( 1, places.length ) );
		bags.name = `poly ${ params.polyWeights === 'tires' ? 'tires' : 'sandbags' }`;
		bags.count = places.length;
		const matrix = new Matrix4();
		const [ ax, up, az, at ] = [ new Vector3(), new Vector3(), new Vector3(), new Vector3() ];
		places.forEach( ( place, k ) => {

			// Lying on the ground's slope there, its long side along the edge.
			const ground = ( x, z ) => {

				const y = terrain.surfaceAt( x, z );
				return y === null ? place.y - LIFT : y;

			};
			const e = 0.3;
			up.set( ground( place.x - e, place.z ) - ground( place.x + e, place.z ), 2 * e, ground( place.x, place.z - e ) - ground( place.x, place.z + e ) ).normalize();
			ax.set( Math.cos( place.angle ), 0, Math.sin( place.angle ) );
			ax.addScaledVector( up, - ax.dot( up ) ).normalize();
			az.crossVectors( ax, up );
			at.set( place.x, ground( place.x, place.z ) + LIFT, place.z ).addScaledVector( up, shape.half );
			matrix.makeBasis( ax, up, az ).setPosition( at );
			bags.setMatrixAt( k, matrix );

		} );
		bags.instanceMatrix.needsUpdate = true;
		bags.computeBoundingSphere();
		group.add( bags );
		group.traverse( o => o.raycast = () => {} );

		const edge = edges.reduce( ( sum, loop ) => sum + lineLength( loop ), 0 );
		const seamLength = seamLines.reduce( ( sum, run ) => sum + lineLength( run, false ), 0 );
		// The rolls: each strip's pieces as laid over the ground, cut from them.
		const strips = stripPieces( { covered: field, heightAt, dir, layout, t0: t0 - CELL, t1: t1 + CELL, roll: params.polyRoll } );
		const { rolls } = rollsForStrips( strips, params.polyRoll );
		// The ground it lies over (the grid's), for when that changes.
		const bounds = { minX: nodes.x[ 0 ], maxX: nodes.x[ nodes.count - 1 ], minZ: nodes.z[ 0 ], maxZ: nodes.z[ nodes.count - 1 ] };
		return { group, bounds, sheet: { area: drape.area, edge, seams: seamLength, weights: places.length, rolls } };

	}

	const update = () => {

		const count = shown.size;
		rebuilding = true;
		for ( const entry of dirty ) {

			build( entry );
			refresh?.( entry );

		}

		rebuilding = false;
		dirty.clear();
		root.visible = drawn && ! untouched;
		// The Show panel's count.
		if ( shown.size !== count ) layers.update?.();

	};
	onUpdate( dt => {

		wait -= dt;
		if ( dirty.size === 0 || wait > 0 ) return;
		wait = REBUILD_EVERY;
		update();

	} );

	models.addEventListener( 'add', ( { entry } ) => mark( entry ) );
	models.addEventListener( 'change', ( { entry } ) => mark( entry ) );
	models.addEventListener( 'remove', ( { entry } ) => {

		dirty.delete( entry );
		remove( entry );

	} );
	const markAll = () => models.entries.forEach( mark );
	models.addEventListener( 'hide', markAll );
	models.addEventListener( 'visibility', markAll );
	// The ground under a sheet changed: its own pile poured or pit dug, or another pile, a flatten
	// area or a dig on the ground it lies over (only those: dragging something across the site
	// doesn't make every sheet again).
	terrain.addEventListener( 'change', ( { designs: changed, areas = [] } ) => {

		for ( const key of changed ) if ( shown.has( key ) || designs.has( key ) ) mark( key );
		for ( const [ entry, { bounds } ] of shown ) {

			if ( areas.some( a => a.minX <= bounds.maxX && a.maxX >= bounds.minX && a.minZ <= bounds.maxZ && a.maxZ >= bounds.minZ ) ) dirty.add( entry );

		}

	} );
	terrain.addEventListener( 'zones', markAll );
	layers.onBeforeAfter( before => {

		untouched = before;
		root.visible = drawn && ! untouched;

	} );
	layers.addLayer( 'poly', {
		name: 'Poly sheeting',
		count: () => shown.size,
		setShown: on => {

			drawn = on;
			root.visible = drawn && ! untouched;

		},
	} );
	markAll();

	const api = { root, shown, sheetOf: entry => shown.get( entry )?.sheet ?? null, update };
	if ( window.twin ) window.twin.poly = api;
	return api;

}

// A field's value anywhere over the nodes (bilinear between them), -1 outside.
function sampler( { ni, nj, x, z }, values ) {

	const [ x0, z0 ] = [ x[ 0 ], z[ 0 ] ];
	return ( px, pz ) => {

		const fi = ( px - x0 ) / CELL;
		const fj = ( pz - z0 ) / CELL;
		const [ i, j ] = [ Math.floor( fi ), Math.floor( fj ) ];
		if ( i < 0 || j < 0 || i >= ni - 1 || j >= nj - 1 ) return - 1;
		const [ fx, fz ] = [ fi - i, fj - j ];
		const k = j * ni + i;
		const top = values[ k ] * ( 1 - fx ) + values[ k + 1 ] * fx;
		const bottom = values[ k + ni ] * ( 1 - fx ) + values[ k + ni + 1 ] * fx;
		return top * ( 1 - fz ) + bottom * fz;

	};

}

// Strips `width` wide along each run of points ([ x, z ]), across them along `across`, at the
// heights heightAt gives.
function seamStrips( runs, across, width, heightAt ) {

	const positions = [];
	const half = width / 2;
	for ( const run of runs ) {

		const ends = run.map( ( [ x, z ] ) => {

			const a = [ x - across[ 0 ] * half, z - across[ 1 ] * half ];
			const b = [ x + across[ 0 ] * half, z + across[ 1 ] * half ];
			return [ [ a[ 0 ], heightAt( ...a ), a[ 1 ] ], [ b[ 0 ], heightAt( ...b ), b[ 1 ] ] ];

		} );
		for ( let k = 0; k < ends.length - 1; k ++ ) {

			const [ [ a, b ], [ c, d ] ] = [ ends[ k ], ends[ k + 1 ] ];
			if ( [ a, b, c, d ].some( p => ! Number.isFinite( p[ 1 ] ) ) ) continue;
			positions.push( ...a, ...c, ...b, ...b, ...c, ...d );

		}

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	geometry.computeVertexNormals();
	return geometry;

}

// How far (u, v) is from the segment a-b.
function segmentDistance( u, v, a, b ) {

	const [ dx, dy ] = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ];
	const t = Math.max( 0, Math.min( 1, ( ( u - a[ 0 ] ) * dx + ( v - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
	return Math.hypot( u - a[ 0 ] - t * dx, v - a[ 1 ] - t * dy );

}

// A box's corners pulled in, so it reads as a sack rather than a crate.
function roundOff( geometry, by ) {

	geometry.computeBoundingBox();
	const { max } = geometry.boundingBox;
	const position = geometry.attributes.position;
	for ( let k = 0; k < position.count; k ++ ) {

		const [ x, y, z ] = [ position.getX( k ), position.getY( k ), position.getZ( k ) ];
		const edge = ( Math.abs( x ) / max.x ) * ( Math.abs( z ) / max.z );
		position.setY( k, y * ( 1 - 0.5 * edge ) );
		position.setX( k, x * ( 1 - by * ( Math.abs( y ) / max.y ) ) );
		position.setZ( k, z * ( 1 - by * ( Math.abs( y ) / max.y ) ) );

	}

	geometry.computeVertexNormals();

}
