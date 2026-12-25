// A hall full of people, heard for as long as the car's in there (the ball arena on Ceres, ball-roll.js; the round arena in New
// York, city/main-game.js): a murmur that swells to a roar. heard( loud, volume ): 0..1 each, every frame. Noise through
// filters, moving a little: no file, our own.
export function crowdSound( audio ) {

	const long = 4;
	const buffer = audio.createBuffer( 1, audio.sampleRate * long, audio.sampleRate );
	const data = buffer.getChannelData( 0 );
	let brown = 0;
	for ( let i = 0; i < data.length; i ++ ) {

		brown = brown * 0.97 + ( Math.random() * 2 - 1 ) * 0.2;
		// (Its ends brought together, so the loop has no click.)
		data[ i ] = brown * Math.min( 1, i / 4000, ( data.length - i ) / 4000 );

	}

	const out = audio.createGain();
	out.gain.value = 0;
	out.connect( audio.destination );
	const parts = [ [ 420, 0.9, 1, 0.6 ], [ 900, 1.4, 1.27, 0.5 ], [ 1700, 1.2, 0.83, 0.28 ] ].map( ( [ hz, q, rate, much ] ) => {

		const noise = audio.createBufferSource();
		noise.buffer = buffer;
		noise.loop = true;
		noise.playbackRate.value = rate;
		const band = audio.createBiquadFilter();
		band.type = 'bandpass';
		band.frequency.value = hz;
		band.Q.value = q;
		const gain = audio.createGain();
		gain.gain.value = much;
		noise.connect( band ).connect( gain ).connect( out );
		noise.start( 0, Math.random() * long );
		return { noise, band, hz };

	} );
	return {
		heard( loud, volume ) {

			const now = audio.currentTime;
			out.gain.setTargetAtTime( volume * ( 0.035 + loud * loud * 0.42 ), now, loud > 0.5 ? 0.12 : 0.5 );
			for ( const { band, hz } of parts ) band.frequency.setTargetAtTime( hz * ( 1 + loud * 0.45 ), now, 0.2 );

		},
		stop() {

			const now = audio.currentTime;
			out.gain.cancelScheduledValues( now );
			out.gain.setTargetAtTime( 0, now, 0.15 );
			for ( const { noise } of parts ) noise.stop( now + 1 );

		},
	};

}
