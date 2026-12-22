import { BoxGeometry, CanvasTexture, Color, DoubleSide, Euler, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three';

// What a crash leaves behind: cracked, dented patches on the walls driven into, scuffs along the
// ones scraped, and the car's own damage, which smokes as it mounts, wrecks the car at its worst
// (stopped a moment, the score's multiplier lost, then mended) and is put right at a gas station.
// The marks are flat patches just off the wall, a few hundred at most, the oldest going first.
// A wall met hard (SMASH m/s and over) loses chunks too: a ragged hole knocked in it (a dark patch:
// the walls themselves are one merged mesh, left as built) and pieces of it thrown out across the
// street, tumbling, bouncing and lying there a while.

const MARKS = 220, SCUFFS = 260, PUFFS = 22, HOLES = 70, CHUNKS = 180, PANES = 60, SHARDS = 320;
// A wall met at this (m/s) or more breaks the window over it.
export const GLASS = 7;
export const SMASH = 9;
// What the pieces are made of: concrete, brick, stone, and a few of glass.
const RUBBLE = [ 0x9a968e, 0x8a857c, 0xb3ada2, 0x7d5a4a, 0xa3725c, 0xc9c2b4, 0x6f7f8c, 0x9db7c4 ];
// A wall met at this (m/s) or more marks it and hurts the car.
export const HARD = 5;

function crackTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	const glow = ctx.createRadialGradient( 128, 128, 6, 128, 128, 120 );
	glow.addColorStop( 0, 'rgba(18,16,14,0.92)' );
	glow.addColorStop( 0.35, 'rgba(30,27,24,0.55)' );
	glow.addColorStop( 1, 'rgba(30,27,24,0)' );
	ctx.fillStyle = glow;
	ctx.fillRect( 0, 0, 256, 256 );
	// Cracks out from the middle, forking, and a ring or two round it as broken glass has.
	let seed = 11;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	ctx.lineCap = 'round';
	for ( let i = 0; i < 15; i ++ ) {

		let angle = i / 15 * Math.PI * 2 + random() * 0.3, x = 128, y = 128;
		ctx.beginPath();
		ctx.moveTo( x, y );
		const reach = 60 + random() * 60;
		for ( let d = 0; d < reach; d += 12 ) {

			angle += ( random() - 0.5 ) * 0.5;
			x += Math.cos( angle ) * 12; y += Math.sin( angle ) * 12;
			ctx.lineTo( x, y );

		}

		ctx.strokeStyle = i % 3 ? 'rgba(12,11,10,0.85)' : 'rgba(235,240,245,0.7)';
		ctx.lineWidth = 1 + random() * 2;
		ctx.stroke();

	}

	for ( const r of [ 34, 62 ] ) { ctx.beginPath(); ctx.arc( 128, 128, r, random() * 6, random() * 6 + 4 ); ctx.strokeStyle = 'rgba(225,232,238,0.45)'; ctx.lineWidth = 1.5; ctx.stroke(); }
	return new CanvasTexture( canvas );

}

// A hole knocked in a wall: ragged, dark inside, the broken edge lighter round it.
function holeTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	let seed = 23;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	const ragged = ( reach, rough ) => {

		ctx.beginPath();
		for ( let i = 0; i <= 26; i ++ ) {

			const a = i / 26 * Math.PI * 2, r = reach * ( 1 - rough + random() * rough * 2 );
			ctx[ i ? 'lineTo' : 'moveTo' ]( 128 + Math.cos( a ) * r, 128 + Math.sin( a ) * r * 0.9 );

		}

		ctx.closePath();

	};

	ragged( 104, 0.16 );
	ctx.fillStyle = 'rgba(196,188,174,0.95)';
	ctx.fill();
	ragged( 90, 0.2 );
	ctx.fillStyle = 'rgba(92,84,76,1)';
	ctx.fill();
	ragged( 74, 0.22 );
	const dark = ctx.createRadialGradient( 128, 128, 10, 128, 128, 90 );
	dark.addColorStop( 0, 'rgba(8,8,9,1)' );
	dark.addColorStop( 1, 'rgba(30,28,26,1)' );
	ctx.fillStyle = dark;
	ctx.fill();
	// Bent bars across it.
	ctx.strokeStyle = 'rgba(120,96,80,0.8)';
	ctx.lineWidth = 2;
	for ( let i = 0; i < 4; i ++ ) {

		const y = 80 + i * 30 + random() * 10;
		ctx.beginPath();
		ctx.moveTo( 60 + random() * 20, y );
		ctx.quadraticCurveTo( 128, y + ( random() - 0.5 ) * 40, 196 - random() * 20, y + ( random() - 0.5 ) * 14 );
		ctx.stroke();

	}

	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// A window with its glass broken out: dark inside, a frame round it, shards still stuck in the
// frame's edges.
function paneTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	let seed = 41;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	// (No frame of its own: the wall's window has one. The room behind dim, not black.)
	const dark = ctx.createLinearGradient( 0, 20, 0, 236 );
	dark.addColorStop( 0, 'rgba(26,28,31,0.94)' );
	dark.addColorStop( 1, 'rgba(46,42,38,0.94)' );
	ctx.fillStyle = dark;
	ctx.fillRect( 22, 22, 212, 212 );
	// Jagged glass left in the frame, along each side, and a crack or two through it.
	ctx.fillStyle = 'rgba(120,146,156,0.6)';
	const teeth = ( x0, y0, dx, dy, nx, ny ) => {

		ctx.beginPath();
		ctx.moveTo( x0, y0 );
		for ( let t = 0; t <= 1.0001; t += 0.08 ) {

			const deep = random() ** 2 * 46;
			ctx.lineTo( x0 + dx * t + nx * deep, y0 + dy * t + ny * deep );

		}

		ctx.lineTo( x0 + dx, y0 + dy );
		ctx.closePath();
		ctx.fill();

	};
	teeth( 22, 22, 212, 0, 0, 1 );
	teeth( 22, 234, 212, 0, 0, - 1 );
	teeth( 22, 22, 0, 212, 1, 0 );
	teeth( 234, 22, 0, 212, - 1, 0 );
	ctx.strokeStyle = 'rgba(200,222,230,0.55)';
	ctx.lineWidth = 1.5;
	for ( let i = 0; i < 7; i ++ ) {

		ctx.beginPath();
		const side = i % 4, t = 22 + random() * 212;
		let x = side === 0 ? t : side === 1 ? 234 : side === 2 ? t : 22, y = side === 0 ? 22 : side === 1 ? t : side === 2 ? 234 : t;
		ctx.moveTo( x, y );
		for ( let k = 0; k < 2; k ++ ) { x += ( 128 - x ) * 0.12 + ( random() - 0.5 ) * 20; y += ( 128 - y ) * 0.12 + ( random() - 0.5 ) * 20; ctx.lineTo( x, y ); }
		ctx.stroke();

	}

	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

function scuffTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 256; canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	let seed = 5;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	for ( let i = 0; i < 9; i ++ ) {

		const y = 8 + random() * 48;
		const line = ctx.createLinearGradient( 0, 0, 256, 0 );
		line.addColorStop( 0, 'rgba(20,18,16,0)' );
		line.addColorStop( 0.2 + random() * 0.2, `rgba(20,18,16,${ 0.35 + random() * 0.4 })` );
		line.addColorStop( 0.7 + random() * 0.2, `rgba(20,18,16,${ 0.3 + random() * 0.3 })` );
		line.addColorStop( 1, 'rgba(20,18,16,0)' );
		ctx.fillStyle = line;
		ctx.fillRect( 0, y, 256, 1.5 + random() * 3 );

	}

	return new CanvasTexture( canvas );

}

function puffTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	const glow = ctx.createRadialGradient( 32, 32, 2, 32, 32, 30 );
	glow.addColorStop( 0, 'rgba(255,255,255,0.9)' );
	glow.addColorStop( 1, 'rgba(255,255,255,0)' );
	ctx.fillStyle = glow;
	ctx.fillRect( 0, 0, 64, 64 );
	return new CanvasTexture( canvas );

}

function patches( texture, most, name ) {

	const mesh = new InstancedMesh( new PlaneGeometry( 1, 1 ), new MeshBasicMaterial( { map: texture, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 4, polygonOffsetUnits: - 4 } ), most );
	mesh.count = 0;
	mesh.name = name;
	mesh.frustumCulled = false;
	let next = 0;
	const m = new Matrix4(), q = new Quaternion(), turn = new Quaternion(), out = new Vector3(), size = new Vector3(), front = new Vector3( 0, 0, 1 );
	return {
		mesh,
		// At a spot on a wall facing `normal`, `wide` by `high` m, turned `roll` about the wall's own way out.
		add( at, normal, wide, high, roll = 0 ) {

			q.setFromUnitVectors( front, out.copy( normal ).normalize() ).multiply( turn.setFromAxisAngle( front, roll ) );
			mesh.setMatrixAt( next, m.compose( at, q, size.set( wide, high, 1 ) ) );
			mesh.instanceMatrix.needsUpdate = true;
			next = ( next + 1 ) % most;
			mesh.count = Math.min( most, mesh.count + 1 );

		},
	};

}

export function startDamage() {

	const group = new Group();
	group.name = 'damage';
	const marks = patches( crackTexture(), MARKS, 'wall-marks' ), scuffs = patches( scuffTexture(), SCUFFS, 'wall-scuffs' );
	const holes = patches( holeTexture(), HOLES, 'wall-holes' );
	const panes = patches( paneTexture(), PANES, 'wall-panes' );
	panes.mesh.renderOrder = 2;
	group.add( panes.mesh );
	// (Holes over the cracks, which reach out round them.)
	holes.mesh.renderOrder = 1;
	group.add( holes.mesh, marks.mesh, scuffs.mesh );
	// The pieces knocked out: boxes, each its own size, colour, speed and spin. And glass from the
	// window over where it was hit: thin, clear shards, many more of them, falling as a shower.
	const pool = ( mesh, cap ) => {

		mesh.count = 0;
		mesh.frustumCulled = false;
		group.add( mesh );
		return { mesh, cap, bits: [], next: 0 };

	};
	const chunks = pool( new InstancedMesh( new BoxGeometry( 1, 1, 1 ), new MeshLambertMaterial(), CHUNKS ), CHUNKS );
	chunks.mesh.name = 'wall-chunks';
	chunks.mesh.castShadow = true;
	const shards = pool( new InstancedMesh( new BoxGeometry( 1, 0.04, 1 ), new MeshLambertMaterial( { color: 0xcfe6ee, emissive: 0x24343a, transparent: true, opacity: 0.62, depthWrite: false } ), SHARDS ), SHARDS );
	shards.mesh.name = 'glass-shards';
	const _m = new Matrix4(), _q = new Quaternion(), _e = new Euler(), _s = new Vector3(), _colour = new Color(), _side = new Vector3();
	function throwChunks( at, normal, into ) {

		const many = Math.min( 22, Math.round( 5 + ( into - SMASH ) * 0.9 ) );
		_side.set( - normal.z, 0, normal.x );
		for ( let i = 0; i < many; i ++ ) {

			const size = 0.12 + Math.random() ** 2 * 0.4;
			const out = 1.5 + Math.random() * Math.min( 9, into * 0.45 ), along = ( Math.random() - 0.5 ) * 7;
			const index = add( chunks, {
				p: new Vector3().copy( at ).addScaledVector( normal, 0.3 ).addScaledVector( _side, ( Math.random() - 0.5 ) * 1.6 ).add( _s.set( 0, Math.random() * 1.4, 0 ) ),
				v: new Vector3().copy( normal ).multiplyScalar( out ).addScaledVector( _side, along ).add( _s.set( 0, 2 + Math.random() * 5.5, 0 ) ),
				r: new Vector3( Math.random() * 6, Math.random() * 6, Math.random() * 6 ),
				w: new Vector3( ( Math.random() - 0.5 ) * 12, ( Math.random() - 0.5 ) * 12, ( Math.random() - 0.5 ) * 12 ),
				s: new Vector3( size * ( 0.6 + Math.random() * 0.9 ), size * ( 0.4 + Math.random() * 0.6 ), size * ( 0.6 + Math.random() * 0.9 ) ),
			} );
			chunks.mesh.setColorAt( index, _colour.set( RUBBLE[ Math.floor( Math.random() * RUBBLE.length ) ] ) );

		}

		if ( chunks.mesh.instanceColor ) chunks.mesh.instanceColor.needsUpdate = true;

	}

	// A pane broken over `at` (its middle `high` m up the wall): shards from all over it, a few
	// thrown out with the car's blow, most dropping where they were.
	function throwGlass( at, normal, into, high ) {

		const many = Math.min( 46, Math.round( 14 + into * 1.3 ) );
		_side.set( - normal.z, 0, normal.x );
		for ( let i = 0; i < many; i ++ ) {

			const size = 0.06 + Math.random() ** 1.6 * 0.3;
			const out = Math.random() < 0.3 ? 1 + Math.random() * Math.min( 6, into * 0.3 ) : Math.random() * 1.2;
			add( shards, {
				p: new Vector3().copy( at ).addScaledVector( normal, 0.15 ).addScaledVector( _side, ( Math.random() - 0.5 ) * 2.4 ).add( _s.set( 0, high + ( Math.random() - 0.5 ) * 1.6, 0 ) ),
				v: new Vector3().copy( normal ).multiplyScalar( out ).addScaledVector( _side, ( Math.random() - 0.5 ) * 2 ).add( _s.set( 0, Math.random() * 1.5, 0 ) ),
				r: new Vector3( Math.random() * 6, Math.random() * 6, Math.random() * 6 ),
				w: new Vector3( ( Math.random() - 0.5 ) * 16, ( Math.random() - 0.5 ) * 16, ( Math.random() - 0.5 ) * 16 ),
				s: new Vector3( size * ( 0.5 + Math.random() ), 1, size * ( 0.5 + Math.random() ) ),
			} );

		}

	}

	function add( into, bit ) {

		const index = into.next;
		into.next = ( into.next + 1 ) % into.cap;
		into.mesh.count = Math.min( into.cap, into.mesh.count + 1 );
		bit.age = 0;
		bit.still = false;
		into.bits[ index ] = bit;
		return index;

	}

	// The pieces fall, bounce and come to rest on `floor( x, z )` (the scene's), and go after LIE s.
	const LIE = 16;
	function moveChunks( { mesh, bits }, dt, floor ) {

		let moved = false;
		for ( let i = 0; i < bits.length; i ++ ) {

			const b = bits[ i ];
			if ( ! b || b.gone ) continue;
			b.age += dt;
			if ( ! b.still ) {

				b.v.y -= 9.8 * dt;
				b.p.addScaledVector( b.v, dt );
				b.r.addScaledVector( b.w, dt );
				const ground = ( floor?.( b.p.x, b.p.z ) ?? 0 ) + b.s.y / 2 * ( mesh === shards.mesh ? 0.04 : 1 );
				if ( b.p.y <= ground ) {

					b.p.y = ground;
					if ( Math.abs( b.v.y ) < 1.4 ) { b.still = true; b.r.x = b.r.z = 0; } else {

						b.v.y *= - 0.32;
						b.v.x *= 0.6; b.v.z *= 0.6;
						b.w.multiplyScalar( 0.5 );

					}

				}

			}

			const left = Math.min( 1, ( LIE - b.age ) / 1.5 );
			if ( left <= 0 ) { b.gone = true; _s.setScalar( 0 ); } else _s.copy( b.s ).multiplyScalar( left );
			if ( b.still && left >= 1 && b.set ) continue;
			b.set = b.still;
			mesh.setMatrixAt( i, _m.compose( b.p, _q.setFromEuler( _e.set( b.r.x, b.r.y, b.r.z ) ), _s ) );
			moved = true;

		}

		if ( moved ) mesh.instanceMatrix.needsUpdate = true;

	}

	const puffs = [];
	const smoke = puffTexture();
	for ( let i = 0; i < PUFFS; i ++ ) {

		const sprite = new Sprite( new SpriteMaterial( { map: smoke, transparent: true, depthWrite: false, opacity: 0 } ) );
		sprite.visible = false;
		group.add( sprite );
		puffs.push( { sprite, age: 9, life: 1 } );

	}

	const state = { car: 0, wrecked: 0, marks: 0, holes: 0, windows: 0, get chunks() { return chunks.bits.filter( b => b && ! b.gone ).length; }, get shards() { return shards.bits.filter( b => b && ! b.gone ).length; } };
	let puffIn = 0, lastScuff = null;
	const spot = new Vector3();
	return {
		group, state,
		// A wall driven into at `into` m/s, at `at` on it (the scene's), facing `normal`; `glass` if it's
		// a building's, with windows to break.
		wall( at, normal, into, glass = true ) {

			const wide = Math.min( 3.6, 0.7 + into * 0.11 );
			marks.add( spot.copy( at ).addScaledVector( normal, 0.05 ), normal, wide, wide, Math.random() * 6 );
			state.marks ++;
			if ( glass && into >= GLASS ) {

				// The window over it gone: an empty, jagged-edged frame where the glass was, and the glass
				// on the pavement. (Its middle about head height on the ground floor, a shop's window.)
				const high = 1.9 + Math.random() * 0.5, up = spot.copy( at ).addScaledVector( normal, 0.06 );
				up.y += high - 0.9;
				panes.add( up, normal, 2.3, 1.9, 0 );
				throwGlass( at, normal, into, high - 0.9 );
				state.windows ++;

			}

			if ( into < SMASH ) return;
			// Hard enough to break it: a hole where it was hit, and its pieces across the street.
			const hole = Math.min( 2.4, 1.1 + ( into - SMASH ) * 0.08 );
			holes.add( spot.copy( at ).addScaledVector( normal, 0.07 ), normal, hole * 1.15, hole, ( Math.random() - 0.5 ) * 0.5 );
			throwChunks( at, normal, into );
			state.holes ++;

		},
		// A wall gone through at `into` m/s: only its pieces, thrown on ahead, and its glass.
		through( at, normal, into ) {

			throwChunks( at, normal, Math.max( SMASH, into ) );
			throwGlass( at, normal, into, 1.2 );

		},
		// Scraped along one: a scuff every stride.
		scrape( at, normal ) {

			if ( lastScuff && lastScuff.distanceTo( at ) < 0.9 ) return;
			lastScuff = ( lastScuff ?? new Vector3() ).copy( at );
			scuffs.add( spot.copy( at ).addScaledVector( normal, 0.04 ), normal, 1.5, 0.45, ( Math.random() - 0.5 ) * 0.12 );

		},
		// The car's own: `by` of all it can take. True when that wrecks it.
		hurt( by ) {

			if ( state.wrecked > 0 ) return false;
			state.car = Math.min( 1, state.car + by );
			if ( state.car < 1 ) return false;
			state.wrecked = 2.6;
			return true;

		},
		mend() { state.car = 0; },
		// Each frame: the smoke off the car, by how hurt it is. True in the frame a wreck is mended.
		update( dt, car, middle, floor = null ) {

			let mended = false;
			moveChunks( chunks, dt, floor );
			moveChunks( shards, dt, floor );
			if ( state.wrecked > 0 ) {

				state.wrecked -= dt;
				if ( state.wrecked <= 0 ) { state.car = 0; mended = true; }

			}

			puffIn -= dt;
			if ( car.active && state.car > 0.35 && puffIn <= 0 ) {

				puffIn = 0.22 - 0.15 * state.car;
				const puff = puffs.find( p => p.age >= p.life );
				if ( puff ) {

					puff.age = 0;
					puff.life = 0.9 + Math.random() * 0.6;
					puff.sprite.position.copy( middle ).add( spot.set( ( Math.random() - 0.5 ) * 0.5, 0.5, ( Math.random() - 0.5 ) * 0.5 ) );
					puff.sprite.material.color.setScalar( state.car > 0.75 ? 0.12 : 0.55 - state.car * 0.4 );
					puff.sprite.visible = true;

				}

			}

			for ( const puff of puffs ) {

				if ( puff.age >= puff.life ) { puff.sprite.visible = false; continue; }
				puff.age += dt;
				const t = puff.age / puff.life;
				puff.sprite.position.y += ( 1.6 + state.car ) * dt;
				puff.sprite.scale.setScalar( 0.5 + t * 2.2 );
				puff.sprite.material.opacity = 0.55 * ( 1 - t ) * Math.min( 1, t * 6 );

			}

			return mended;

		},
	};

}
