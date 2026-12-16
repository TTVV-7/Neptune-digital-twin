import { AdditiveBlending, CanvasTexture, MeshBasicMaterial, NormalBlending, SRGBColorSpace } from 'three';

// Particle effects made with three.quarks (MIT licence, since 2026-12-15): every system drawn in
// one batch (a draw call per look, however many particles), simulated on the CPU but cheap, and
// fetched as a lazy chunk the first time a world that uses it is driven (the Moon, Mars): the Earth
// never loads it. What uses it:
// - Mars's dust devils (mars-weather.js): grit and clumps of dust whirled round each devil's foot,
//   lifted up its column and flung out at the top (devilDebris).
// - The Moon's meteorite strikes (moon-strikes.js): molten droplets thrown out with the flash,
//   each drawing a glowing streak as it arcs and falls back at the Moon's gravity (strikeSparks).
// The boost's flame, smoke and fire trail stay drive-fx.js's (their Blender-made look, 2026-12-15).
//
// Fewer particles on a phone: each system's rate and cap are times `detail()` (the effects' detail,
// 0.6 on a touch screen), and nothing's simulated while nothing's being shown.

// A soft round puff: the dust and the sparks' heads.
function puffTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const c = canvas.getContext( '2d' );
	const g = c.createRadialGradient( 32, 32, 0, 32, 32, 32 );
	g.addColorStop( 0, 'rgba(255,255,255,1)' );
	g.addColorStop( 0.35, 'rgba(255,255,255,0.65)' );
	g.addColorStop( 1, 'rgba(255,255,255,0)' );
	c.fillStyle = g;
	c.fillRect( 0, 0, 64, 64 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// The dust devils' debris: per devil, at most this many particles (times the detail), so many a
// second, living this long (s).
const DEBRIS = { most: 220, rate: 40, life: [ 4, 8 ] };
// A strike's droplets: how many (times the detail), how fast (m/s), how long they glow (s), and the
// streak each draws (its length, in the particle's own samples).
const SPARKS = { count: 90, speed: [ 25, 70 ], life: [ 2.5, 5 ], trail: 14 };

// scene: where the batch is drawn. detail(): the effects' detail (0..1).
export function createQuarksFx( { scene, detail = () => 1 } ) {

	let lib = null;
	let loading = null;
	let batch = null;
	let texture = null;
	const systems = new Set();

	// three.quarks, loaded once (resolves to null if it can't be: the effects then just don't show).
	function load() {

		loading ??= import( 'three.quarks' ).then( module => {

			lib = module;
			batch = new lib.BatchedRenderer();
			batch.name = 'particles';
			scene.add( batch );
			texture = puffTexture();
			return lib;

		} ).catch( error => {

			console.warn( 'World Drive: no particles here', error );
			return null;

		} );
		return loading;

	}

	function add( system ) {

		batch.addSystem( system );
		systems.add( system );
		return system;

	}

	function remove( system ) {

		if ( ! system || ! systems.has( system ) ) return;
		systems.delete( system );
		batch.deleteSystem( system );
		system.emitter.removeFromParent();
		system.dispose?.();

	}

	const scaled = n => Math.max( 1, Math.round( n * Math.min( 1, detail() ) ) );

	// A dust devil's debris, in its column's own frame (y up, its foot at 0), as a child of `parent`:
	// returns { emitter, set( radius, height, spin, strength ) } or null till three.quarks is here.
	function devilDebris( parent, colour ) {

		if ( ! lib ) return null;
		const { ParticleSystem, ConstantValue, IntervalValue, ColorRange, Vector4, Vector3, ConeEmitter, RenderMode,
			OrbitOverLife, ApplyForce, SizeOverLife, ColorOverLife, Gradient, PiecewiseBezier, Bezier } = lib;
		// Lit dust: a little darker to a little lighter than the ground's.
		const dark = colour.clone().multiplyScalar( 1 ), light = colour.clone().multiplyScalar( 1.3 );
		const rate = new ConstantValue( DEBRIS.rate );
		const system = new ParticleSystem( {
			duration: 5,
			looping: true,
			prewarm: true,
			worldSpace: false,
			startLife: new IntervalValue( ...DEBRIS.life ),
			// Thrown up and out from the ring at its foot.
			shape: new ConeEmitter( { radius: 10, angle: 0.2, thickness: 0.5 } ),
			startSpeed: new IntervalValue( 2, 6 ),
			startSize: new IntervalValue( 2.5, 9 ),
			startRotation: new IntervalValue( 0, Math.PI * 2 ),
			startColor: new ColorRange( new Vector4( dark.r, dark.g, dark.b, 0.3 ), new Vector4( light.r, light.g, light.b, 0.5 ) ),
			emissionOverTime: rate,
			material: new MeshBasicMaterial( { map: texture, transparent: true, depthWrite: false, blending: NormalBlending } ),
			renderMode: RenderMode.BillBoard,
			renderOrder: 1,
		} );
		system.maxParticle = scaled( DEBRIS.most );
		// Whirled round the column (its spin's way), lifted up it, the big clumps fading as they go.
		const spin = new ConstantValue( 1.2 ), up = new ConstantValue( 6 );
		// (The emitter's own +z is the column's up: three.quarks shapes emit along z.)
		system.addBehavior( new OrbitOverLife( spin, new Vector3( 0, 0, 1 ) ) );
		system.addBehavior( new ApplyForce( new Vector3( 0, 0, 1 ), up ) );
		system.addBehavior( new SizeOverLife( new PiecewiseBezier( [ [ new Bezier( 0.5, 1.1, 1.6, 2.2 ), 0 ] ] ) ) );
		system.addBehavior( new ColorOverLife( new Gradient( [ [ new Vector3( 1, 1, 1 ), 0 ], [ new Vector3( 1, 1, 1 ), 1 ] ], [ [ 0, 0 ], [ 1, 0.15 ], [ 0.8, 0.7 ], [ 0, 1 ] ] ) ) );
		system.emitter.name = 'dust-devil-debris';
		system.emitter.rotation.x = - Math.PI / 2;
		system.emitter.raycast = () => {};
		parent.add( system.emitter );
		add( system );
		system.pause();
		system.emitter.visible = false;
		return {
			emitter: system.emitter,
			system,
			// Drawn and moving, or neither (a slot with no devil costs nothing).
			show( on ) {

				if ( system.emitter.visible === on ) return;
				system.emitter.visible = on;
				if ( on ) system.play();
				else system.pause();

			},
			// The devil's size now (m), the way it turns (±1) and how strong it is (0..1).
			set( radius, height, turn, strength ) {

				system.emitterShape.radius = radius * 0.9;
				// Faster round a small, tight devil; lifted further up a tall one.
				spin.value = ( turn < 0 ? - 1 : 1 ) * Math.min( 2.2, 14 / Math.max( 4, radius ) );
				up.value = Math.min( 8, 1.5 + height / 200 );
				rate.value = scaled( DEBRIS.rate ) * strength;
				system.maxParticle = scaled( DEBRIS.most );

			},
		};

	}

	// A strike's molten droplets, thrown from `parent`'s origin (the crater, y up) once, falling at
	// `gravity` m/s²: they burn out by themselves, and the system's taken away after.
	function strikeSparks( parent, { size = 1, gravity = 1.62 } = {} ) {

		if ( ! lib ) return null;
		const { ParticleSystem, ConstantValue, IntervalValue, ColorRange, Vector4, Vector3, HemisphereEmitter, RenderMode,
			ApplyForce, ColorOverLife, Gradient, WidthOverLength, PiecewiseBezier, Bezier, SizeOverLife } = lib;
		const count = scaled( SPARKS.count * Math.min( 2, 0.6 + size ) );
		const system = new ParticleSystem( {
			duration: 1,
			looping: false,
			autoDestroy: false,
			// In the crater's own frame (the emitter's +z its up), so the Moon's down is -z.
			worldSpace: false,
			startLife: new IntervalValue( ...SPARKS.life ),
			shape: new HemisphereEmitter( { radius: 2 * size, thickness: 1 } ),
			startSpeed: new IntervalValue( SPARKS.speed[ 0 ] * ( 0.7 + 0.3 * size ), SPARKS.speed[ 1 ] * ( 0.7 + 0.3 * size ) ),
			startSize: new IntervalValue( 0.5, 1.4 ),
			startLength: new ConstantValue( SPARKS.trail ),
			startColor: new ColorRange( new Vector4( 1, 0.95, 0.8, 1 ), new Vector4( 1, 0.6, 0.25, 1 ) ),
			emissionOverTime: new ConstantValue( 0 ),
			emissionBursts: [ { time: 0, count: new ConstantValue( count ), cycle: 1, interval: 0.01, probability: 1 } ],
			material: new MeshBasicMaterial( { map: texture, transparent: true, depthWrite: false, blending: AdditiveBlending } ),
			renderMode: RenderMode.Trail,
			rendererEmitterSettings: { startLength: new ConstantValue( SPARKS.trail ), followLocalOrigin: false },
			renderOrder: 2,
		} );
		system.maxParticle = count;
		system.addBehavior( new ApplyForce( new Vector3( 0, 0, - 1 ), new ConstantValue( gravity ) ) );
		// White-hot to orange to a dull red, gone.
		system.addBehavior( new ColorOverLife( new Gradient(
			[ [ new Vector3( 1, 1, 0.9 ), 0 ], [ new Vector3( 1, 0.55, 0.15 ), 0.35 ], [ new Vector3( 0.7, 0.12, 0.04 ), 1 ] ],
			[ [ 1, 0 ], [ 0.9, 0.5 ], [ 0, 1 ] ],
		) ) );
		system.addBehavior( new WidthOverLength( new PiecewiseBezier( [ [ new Bezier( 1, 0.6, 0.25, 0 ), 0 ] ] ) ) );
		system.addBehavior( new SizeOverLife( new PiecewiseBezier( [ [ new Bezier( 1, 0.9, 0.6, 0.3 ), 0 ] ] ) ) );
		system.emitter.name = 'strike-sparks';
		// (Its hemisphere's the emitter's +z: turned to the crater's up.)
		system.emitter.rotation.x = - Math.PI / 2;
		system.emitter.raycast = () => {};
		parent.add( system.emitter );
		system.emitter.updateMatrixWorld( true );
		add( system );
		const done = SPARKS.life[ 1 ] + 1.5;
		return { system, emitter: system.emitter, done };

	}

	return {

		load,
		devilDebris,
		strikeSparks,
		remove,

		// Each frame: the particles moved on (only while any are shown).
		update( dt ) {

			if ( ! batch || ! systems.size ) return;
			batch.update( Math.min( dt, 0.1 ) );

		},

		// How many systems there are, and particles alive in them (the tests).
		get count() {

			let particles = 0;
			for ( const system of systems ) particles += system.particleNum ?? 0;
			return { systems: systems.size, particles };

		},

		get loaded() {

			return !! lib;

		},

	};

}
