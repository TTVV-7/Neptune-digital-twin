// What a player without the Supporter Pass gets of the real 3D Earth (Google's tiles, which cost
// money a drive). THE ONE SWITCH, for the Worker (earth-try.js), the game and the site's pages:
//
//   true   one free try ever, then the pass (2026-12-21, and again since the evening of 2026-12-22,
//          to cut what Google's map costs)
//   false  one free drive a day (in between, for part of 2026-12-22: playtime fell with the one try)
//
// City Drive is free and the Earth's main button either way.

export const EARTH_ONCE = true;

// The site's pages and drive/index.html are written for the one try. With a drive a day they're
// served with these in its place (driveSite and sitePages, drive/site/build.js), the longest first.
// test-drive-seo.mjs looks for any left over: a new sentence about the free try needs a line here.
const DAILY_WORDS = [
	[ 'one free try and then with the Supporter Pass', 'one free drive a day, or 30 with the Supporter Pass' ],
	[ 'one free try, and then it comes with the Supporter Pass', 'one free drive a day, and the Supporter Pass makes it 30' ],
	[ 'one free try of it and then it comes with the Supporter Pass', 'one free drive on it a day, and there\'s more with the Supporter Pass' ],
	[ 'one free try, with a daily limit for everyone together, and then it comes with the Supporter Pass', 'one free drive a day, with a daily limit for everyone together, or 30 with the Supporter Pass' ],
	[ '<b>one free try</b> and after that it comes with the Supporter Pass', '<b>one free drive a day</b>, or 30 with the Supporter Pass' ],
	[ 'one free try, then it comes with the Supporter Pass', 'one free drive a day, or 30 with the Supporter Pass' ],
	[ 'one free try, then the Supporter Pass', 'one free drive a day, or 30 with the Supporter Pass' ],
	[ 'One free try, then the Supporter Pass', 'One free drive a day, or 30 with the Supporter Pass' ],
	[ 'one free try each, within a daily limit, and then part of the Supporter Pass', 'one free drive a day each, within a daily limit, or 30 with the Supporter Pass' ],
	[ 'three drop-ins on the free try', 'three drop-ins on the free drive' ],
	[ 'with one free try', 'with one free drive a day' ],
	[ 'One free try', 'One free drive a day' ],
	// The privacy policy's.
	[ 'One cookie remembers that this browser has had its free try of the real 3D Earth: it says only that, the same for everyone, and lasts up to 400 days. If you\'re signed in, your account keeps the same note.', 'Browsers that had a free try of the real 3D Earth on 21 or 22 December 2026 may still have a cookie saying only that, the same for everyone, for up to 400 days, and accounts signed in then have the same note. Neither is used while there\'s a free drive every day.' ],
	[ 'hand out the free tries of the real 3D Earth', 'hand out the free drives on the real 3D Earth' ],
	// The pages in other languages.
	[ 'tienes una prueba gratis y después forma parte del Supporter Pass, que es de pago', 'tienes un viaje gratis al día, y más con el Supporter Pass, que es de pago' ],
	[ 'Eine Fahrt zum Ausprobieren ist gratis, danach gehört sie zum kostenpflichtigen Supporter Pass', 'Eine Fahrt pro Tag ist gratis, mehr gibt es mit dem kostenpflichtigen Supporter Pass' ],
	[ 'un essai est offert, puis elle fait partie du Supporter Pass, qui est payant', 'un trajet est offert par jour, et davantage avec le Supporter Pass, qui est payant' ],
	[ 'você tem um teste grátis e depois ele faz parte do Supporter Pass, que é pago', 'você tem uma viagem grátis por dia, e mais com o Supporter Pass, que é pago' ],
	[ 'una prova è gratuita, poi fa parte del Supporter Pass, che è a pagamento', 'un viaggio al giorno è gratuito, e altri con il Supporter Pass, che è a pagamento' ],
	[ 'jedna próba jest darmowa, a potem mapa jest częścią płatnego Supporter Pass', 'jeden przejazd dziennie jest darmowy, a więcej daje płatny Supporter Pass' ],
];

export function earthWords( html, once = EARTH_ONCE ) {

	return once ? html : DAILY_WORDS.reduce( ( text, [ from, to ] ) => text.replaceAll( from, to ), html );

}
