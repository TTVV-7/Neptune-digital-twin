// Hometown Heist's sounds, made here in the browser (the engine, tyres, sirens, bangs and tills), and
// its music, a recording (drive/public/sounds/heist-music.mp3) fetched at the first run.

const MUSIC = '/sounds/heist-music.mp3';
const MUSIC_LEVEL = 0.45;

export function createSound() {

	let ctx = null, out, music = null, musicAt = 0, engine, engine2, engineGain, filter, tyres, siren, sirenGain, noise, muted = false;
	try { muted = localStorage.getItem( 'hometown-heist.muted' ) === '1'; } catch { /* nowhere to keep it */ }
	function wake() {

		if ( ctx ) { ctx.resume(); return; }
		const Audio = window.AudioContext ?? window.webkitAudioContext;
		if ( ! Audio ) return;
		ctx = new Audio();
		out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect( ctx.destination );
		noise = ctx.createBuffer( 1, ctx.sampleRate, ctx.sampleRate );
		const d = noise.getChannelData( 0 );
		for ( let i = 0; i < d.length; i ++ ) d[ i ] = Math.random() * 2 - 1;
		filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 500;
		engineGain = ctx.createGain(); engineGain.gain.value = 0;
		engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine2 = ctx.createOscillator(); engine2.type = 'square';
		engine.connect( filter ); engine2.connect( filter ); filter.connect( engineGain ); engineGain.connect( out ); engine.start(); engine2.start();
		const hiss = ctx.createBufferSource(); hiss.buffer = noise; hiss.loop = true;
		const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 3;
		tyres = ctx.createGain(); tyres.gain.value = 0; hiss.connect( band ); band.connect( tyres ); tyres.connect( out ); hiss.start();
		siren = ctx.createOscillator(); siren.type = 'triangle'; sirenGain = ctx.createGain(); sirenGain.gain.value = 0; siren.connect( sirenGain ); sirenGain.connect( out ); siren.start();
		loadMusic();

	}
	// The track, round and round under the rest (through `out`, so SOUND OFF has it too); it's there for a
	// run and quiet between them. Not fetched, or not decoded: the run goes without.
	async function loadMusic() {

		try {

			const answer = await fetch( MUSIC );
			if ( ! answer.ok ) return;
			const track = ctx.createBufferSource();
			track.buffer = await ctx.decodeAudioData( await answer.arrayBuffer() );
			track.loop = true;
			music = ctx.createGain(); music.gain.value = 0;
			track.connect( music ); music.connect( out ); track.start();

		} catch { /* no music */ }

	}
	const tone = ( f, at, long, loud, type = 'square' ) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime( loud, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + long ); o.connect( g ); g.connect( out ); o.start( t ); o.stop( t + long ); };
	let last = 0;
	return {
		wake,
		get muted() { return muted; },
		mute( on ) { muted = on; if ( out ) out.gain.value = on ? 0 : 0.5; try { localStorage.setItem( 'hometown-heist.muted', on ? '1' : '0' ); } catch { /* nowhere to keep it */ } },
		run( { speed, gas, slip, chase, time, on } ) {

			if ( ! ctx ) return;
			if ( music && musicAt !== ( on ? MUSIC_LEVEL : 0 ) ) music.gain.setTargetAtTime( musicAt = on ? MUSIC_LEVEL : 0, ctx.currentTime, on ? 0.6 : 0.25 );
			const t = ctx.currentTime, gear = speed < 0.5 ? 0 : speed % 11 / 11, f = 42 + gear * 62 + Math.min( speed, 40 ) * 0.9;
			engine.frequency.setTargetAtTime( f, t, 0.05 ); engine2.frequency.setTargetAtTime( f / 2, t, 0.05 ); filter.frequency.setTargetAtTime( 260 + f * 5 + gas * 500, t, 0.08 );
			engineGain.gain.setTargetAtTime( on ? 0.1 + gas * 0.07 : 0, t, 0.08 );
			tyres.gain.setTargetAtTime( on ? Math.min( 0.22, slip * 0.03 ) : 0, t, 0.05 );
			siren.frequency.setTargetAtTime( 760 + 260 * Math.sin( time * 5.2 ), t, 0.03 ); sirenGain.gain.setTargetAtTime( on ? chase * 0.055 : 0, t, 0.2 );

		},
		bang( hard = 1 ) {

			if ( ! ctx || ctx.currentTime - last < 0.05 ) return;
			last = ctx.currentTime;
			const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), t = ctx.currentTime;
			s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime( 2600, t ); f.frequency.exponentialRampToValueAtTime( 120, t + 0.35 ); g.gain.setValueAtTime( Math.min( 0.9, 0.25 + hard * 0.5 ), t ); g.gain.exponentialRampToValueAtTime( 0.001, t + 0.25 + hard * 0.3 );
			s.connect( f ); f.connect( g ); g.connect( out ); s.start( t, Math.random() * 0.5 ); s.stop( t + 0.7 );
			tone( 90, 0, 0.18, 0.3 * hard, 'sine' );

		},
		shot() { if ( ctx ) { tone( 240, 0, 0.05, 0.16 ); tone( 95, 0, 0.09, 0.2, 'triangle' ); } },
		rocket() { if ( ctx ) { [ 900, 620, 420, 260 ].forEach( ( f, i ) => tone( f, i * 0.05, 0.22, 0.12, 'sawtooth' ) ); this.bang( 0.5 ); } },
		drip() { if ( ctx ) [ 300, 190 ].forEach( ( f, i ) => tone( f, i * 0.06, 0.12, 0.2, 'sine' ) ); },
		boing() { if ( ctx ) [ 180, 260, 380, 540 ].forEach( ( f, i ) => tone( f, i * 0.045, 0.12, 0.16, 'triangle' ) ); },
		whoomp() { if ( ctx ) { [ 150, 105, 70, 48 ].forEach( ( f, i ) => tone( f, i * 0.05, 0.3, 0.32, 'sine' ) ); this.bang( 0.9 ); } },
		pop( n = 1 ) { if ( ctx ) tone( 420 + Math.min( n, 12 ) * 70, 0, 0.09, 0.09 ); },
		till() { if ( ctx ) [ 660, 880, 1320 ].forEach( ( f, i ) => tone( f, i * 0.07, 0.22, 0.13 ) ); },
		star() { if ( ctx ) [ 330, 330, 494 ].forEach( ( f, i ) => tone( f, i * 0.09, 0.14, 0.11, 'sawtooth' ) ); },
		over() { if ( ctx ) [ 392, 330, 262, 196 ].forEach( ( f, i ) => tone( f, i * 0.16, 0.32, 0.14, 'sawtooth' ) ); },
	};

}
