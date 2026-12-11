import { DRIVES_HELD } from './coins-rules.js';

// What a buy that didn't happen says (coins.js's buy's reasons, and its chaseStorm's).
export function coinWhy( reason ) {

	switch ( reason ) {

		case 'nickname': return 'Pick a nickname first, so what you buy is kept (the leaderboard\'s, or Account & settings).';
		case 'poor': return 'Not enough coins yet. Drive on: new areas, start spots and Discoveries pay the most.';
		case 'owned': return 'You have that already.';
		case 'full': return `You have ${ DRIVES_HELD } bonus Earth drives waiting already. Use one first.`;
		case 'needs': return 'Build what it needs first.';
		case 'level': return 'Your base isn\'t big enough for that yet: build more to level it up.';
		case 'cap': return 'The Moon market has bought all it will today. What\'s left waits in storage till tomorrow (UTC).';
		case 'early': return 'That tank can\'t have got home that fast. Drive it back to your garage.';
		case 'empty': return 'Nothing to collect yet.';
		case 'gone': return 'That storm has moved on in the latest report.';
		case 'far': return 'Drive deeper in, nearer its eye.';
		case 'offline': return 'Couldn\'t reach the game\'s server. Try again in a moment.';
		default: return typeof reason === 'string' && reason.length < 120 && reason !== 'error' && reason !== 'unknown' ? reason : 'That didn\'t work. Try again in a moment.';

	}

}
