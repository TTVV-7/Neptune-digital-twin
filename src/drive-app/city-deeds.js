// City Drive's other boards, the real 3D Earth's too (docs/world-drive.md, "The leaderboard"): how many of its tasks
// (city/goals.js) and of its landmarks (city/sights.js, each once) a player's done, and how much of
// its streets. Shared by the page
// (city/deeds.js, leaderboard.js) and the Worker (worker/drive/deeds.js); nothing is imported.

export const DEEDS = {
	tasks: { one: 'task done', many: 'tasks done', note: 'How many tasks each driver has done, in City Drive and on the real 3D Earth. One comes up at a time while you drive.' },
	landmarks: { one: 'landmark found', many: 'landmarks found', note: 'How many different landmarks each driver has reached, in City Drive and on the real 3D Earth. Press Sights to find the ones near you.' },
	// (Counted in metres; posted by itself: city-streets.js.)
	streets: { one: 'streets driven', many: 'streets driven', note: 'How much of the world\'s streets each driver has driven in City Drive. Each street counts once, and flying over it doesn\'t.' },
};
// The most in one post, and the least time (s) between posts.
export const MOST = { tasks: 50, landmarks: 20 };
export const GAP = 10;

export const deedWords = ( kind, n ) => DEEDS[ kind ][ n === 1 ? 'one' : 'many' ];

// How many a post may add, `seconds` after the player's last one (or since the visit began): the next
// task comes 3 s after one's done; landmarks can stand together, but not many of them.
export const room = seconds => ( {
	tasks: Math.min( MOST.tasks, 1 + Math.floor( Math.max( 0, seconds ) / 3 ) ),
	landmarks: Math.min( MOST.landmarks, 3 + Math.floor( Math.max( 0, seconds ) / 5 ) ),
} );
