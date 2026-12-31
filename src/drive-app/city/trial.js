// A change tried on half of iPhones against the usual, to tell by the counts whether it helps: City Drive's
// page was closed as its first picture came up (city_killed_at), and no other machine shows an iPhone's
// limit. 'light' starts with a lighter picture, which quality.js gives back as frames stay smooth.
// The half is picked once and kept in the browser. None (null) where nothing can be kept.
const KEY = 'world-drive.city-trial';
export const ARMS = [ 'usual', 'light' ];
// The quality steps the lighter half starts with taken (main.js's PHONE_STEPS: all but the last, which blurs).
export const LIGHT_STEPS = 5;

export function trialArm( { system, storage, random = Math.random } ) {

	if ( system !== 'iphone' ) return null;
	try {

		const kept = storage.getItem( KEY );
		if ( ARMS.includes( kept ) ) return kept;
		const arm = ARMS[ random() < 0.5 ? 0 : 1 ];
		storage.setItem( KEY, arm );
		return arm;

	} catch { return null; }

}
