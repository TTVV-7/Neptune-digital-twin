import { CanvasTexture, DoubleSide, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Sprite, SpriteMaterial, Vector3 } from 'three';

// What a crash leaves behind: cracked, dented patches on the walls driven into, scuffs along the
// ones scraped, and the car's own damage, which smokes as it mounts, wrecks the car at its worst
// (stopped a moment, the score's multiplier lost, then mended) and is put right at a gas station.
// The marks are flat patches just off the wall, a few hundred at most, the oldest going first.

const MARKS = 220, SCUFFS = 260, PUFFS = 22;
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
	group.add( marks.mesh, scuffs.mesh );
	const puffs = [];
	const smoke = puffTexture();
	for ( let i = 0; i < PUFFS; i ++ ) {

		const sprite = new Sprite( new SpriteMaterial( { map: smoke, transparent: true, depthWrite: false, opacity: 0 } ) );
		sprite.visible = false;
		group.add( sprite );
		puffs.push( { sprite, age: 9, life: 1 } );

	}

	const state = { car: 0, wrecked: 0, marks: 0 };
	let puffIn = 0, lastScuff = null;
	const spot = new Vector3();
	return {
		group, state,
		// A wall driven into at `into` m/s, at `at` on it (the scene's), facing `normal`.
		wall( at, normal, into ) {

			const wide = Math.min( 3.6, 0.7 + into * 0.11 );
			marks.add( spot.copy( at ).addScaledVector( normal, 0.05 ), normal, wide, wide, Math.random() * 6 );
			state.marks ++;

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
		update( dt, car, middle ) {

			let mended = false;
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
