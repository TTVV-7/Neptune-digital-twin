import { hornAudio } from './horns.js';

// The recorded sounds (drive/public/sounds/, docs/world-drive.md "Recorded sounds"): crashes, rewards,
// water, landings and weather, on top of what the game makes in code (engine-sound.js). Each file is
// fetched and decoded the first time the page can make a sound, so none of them holds a place up;
// one that isn't there yet, or won't decode, is just not heard.

const FOLDER = '/sounds/';

// name → how loud it is (the files aren't level with each other) and the shortest time (s) from one
// to the next of the same, so a row of bins isn't a drum roll.
export const SOUNDS = {
	wall: { level: 0.6, gap: 0.25 },
	window: { level: 0.7, gap: 0.3 },
	building: { level: 0.8, gap: 0.6 },
	bins: { level: 0.6, gap: 0.18 },
	wreck: { level: 0.75, gap: 2 },
	coin: { level: 0.8, gap: 0.3 },
	discovery: { level: 0.55, gap: 1 },
	trick: { level: 0.55, gap: 0.5 },
	goal: { level: 0.9, gap: 1 },
	levelup: { level: 0.45, gap: 2 },
	splash: { level: 0.6, gap: 1 },
	landing: { level: 0.55, gap: 0.3 },
	thunder: { level: 0.8, gap: 3 },
	rain: { level: 0.55, gap: 0 },
};

const LOUDEST = 0.7;

// heard(): whether there's anything to hear just now (driving or walking, the sounds switched on).
export function createSfx( { heard = () => true, context = hornAudio, load = url => fetch( url ) } = {} ) {

	const buffers = new Map(), last = new Map();
	let audio = null, out = null, rain = null;

	// A tab put away draws no frames to fade the rain out on: it's stopped there and then.
	globalThis.document?.addEventListener( 'visibilitychange', () => {

		if ( document.hidden && rain ) { rain.node.stop(); rain = null; }

	} );

	// The context, once a click or a key has let it make a sound, with every file asked for.
	function ready() {

		const found = context();
		if ( ! found ) return null;
		if ( found.state === 'suspended' ) found.resume?.();
		if ( found.state !== 'running' ) return null;
		if ( found !== audio ) {

			audio = found;
			out = audio.createGain();
			out.gain.value = LOUDEST;
			out.connect( audio.destination );
			for ( const name of Object.keys( SOUNDS ) ) fetchSound( name );

		}

		return audio;

	}

	async function fetchSound( name ) {

		try {

			const answer = await load( `${ FOLDER }${ name }.mp3` );
			if ( ! answer.ok ) return;
			buffers.set( name, await audio.decodeAudioData( await answer.arrayBuffer() ) );

		} catch { /* not heard */ }

	}

	function source( buffer, level ) {

		const node = audio.createBufferSource(), gain = audio.createGain();
		node.buffer = buffer;
		gain.gain.value = level;
		node.connect( gain );
		gain.connect( out );
		return { node, gain };

	}

	return {

		// Play `name` once, `loud` (0 to 1) of its level, `after` s from now. Returns whether it did.
		play( name, loud = 1, after = 0 ) {

			const sound = SOUNDS[ name ];
			if ( ! sound || ! heard() || ! ready() ) return false;
			const buffer = buffers.get( name ), at = audio.currentTime + after;
			if ( ! buffer || at - ( last.get( name ) ?? - Infinity ) < sound.gap ) return false;
			last.set( name, at );
			source( buffer, sound.level * Math.min( 1, Math.max( 0, loud ) ) ).node.start( at );
			return true;

		},

		// The rain, on and on while `loud` is over nothing. Called every frame.
		rain( loud ) {

			const want = loud > 0.02 && heard();
			if ( ! want && ! rain ) return;
			if ( ! ready() ) return;
			if ( ! rain ) {

				const buffer = buffers.get( 'rain' );
				if ( ! buffer ) return;
				rain = source( buffer, 0 );
				rain.node.loop = true;
				rain.node.start();

			}

			rain.gain.gain.setTargetAtTime( want ? SOUNDS.rain.level * Math.min( 1, loud ) : 0, audio.currentTime, 0.3 );
			if ( want ) rain.quiet = null;
			else {

				// Faded away, it's stopped.
				rain.quiet ??= audio.currentTime;
				if ( audio.currentTime - rain.quiet > 1.5 ) { rain.node.stop(); rain = null; }

			}

		},

	};

}
