// Charon's own pages (worlddrive.app/charon/<slug>/, built by build.js): one for each of Charon's start
// spots on the globe's panel (CHARON_SPOTS in src/drive-app/charon-places.js, by `spot`), and the words
// Charon's page (/charon/) and each of them share. As for the other worlds' (moon.js, ..., pluto.js),
// each says what the place is, in a few true sentences, and what there is to do there in the game,
// with a title and description of its own. Facts are kept to what's well sourced (NASA's, the New
// Horizons team's, the USGS's, the IAU's gazetteer); where sources differ on a size, the gazetteer's
// is given.
//
// They're honest about the game too: World Drive's Charon has the real Charon's heights and pictures
// from New Horizons (the USGS's maps, 300 m apart, averaged to a grid about 1.3 km apart), but it saw
// only the side facing Pluto well and the far south not at all, so the ground there is smoothed over,
// and everything smaller than the grid is made up. The heights and distances the pages give for the
// game were measured in drive/public/charon/height.bin, not taken from papers: over a 606 km sphere.
//
// The fields are the Moon's pages' (moon.js): slug, spot, name, called, region, title, description,
// about, todo and game.

export const CHARON_PAGES = [
	{
		slug: 'sub-pluto',
		spot: 'charon-sub-pluto',
		name: 'Under Pluto',
		called: 'the point under Pluto',
		region: 'Pluto overhead, 7° across, for good',
		title: 'Drive Under Pluto on Charon, with Pluto Overhead, in 3D',
		description: 'Drive the point on Charon straight under Pluto, which hangs overhead about 7° across and never moves, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Charon and Pluto always keep the same faces to each other, turning together once every 6.4 days. This point is in the middle of the face Charon turns to Pluto: Pluto is straight overhead, and never moves from there.',
			'Pluto is about 2,380 km across and about 19,000 km above this point, so it looks about 7° across: fourteen times as wide as the full Moon from the Earth.',
		],
		todo: [
			'Drop in and look up: Pluto hangs overhead, its bright heart turned away, as big as it looks from Charon.',
			'Drive about 90 km to Clarke Montes, the mountains in the southern plains.',
			'Fly about 330 km east to Kubrick Mons, the mountain standing in a moat.',
		],
		game: 'In World Drive Pluto hangs where it really is in Charon\'s sky, as wide as it really looks, showing the face it turns to Charon. The ground here is New Horizons\'s heights of Charon\'s smooth southern plains.',
	},
	{
		slug: 'kubrick-mons',
		spot: 'charon-kubrick-mons',
		name: 'Kubrick Mons',
		region: 'A mountain standing in a moat',
		title: 'Drive Kubrick Mons, Charon\'s Mountain in a Moat, in 3D',
		description: 'Drive Kubrick Mons on Charon, a mountain standing in a moat in the southern plains, named after Stanley Kubrick, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Kubrick Mons is a mountain a few kilometres high standing alone in Charon\'s southern plains, ringed by a moat sunk into the plain round it.',
			'One idea is that it\'s a block of Charon\'s crust that was caught up as icy lava flooded the plains, its weight pressing the moat down round it.',
			'It\'s named after Stanley Kubrick, who made 2001: A Space Odyssey: Charon\'s places are named after fictional travellers and their ships, and the people who made them.',
		],
		todo: [
			'Drop in on top, about 2.7 km over Charon\'s mean radius in World Drive, and drive down into its moat: within 80 km the ground falls over 5 km.',
			'Drive about 160 km south-east to Butler Mons, another mountain in a moat.',
			'Drive about 190 km north to Revati, a 40 km crater.',
		],
		game: 'In World Drive Kubrick Mons and its moat are where they are in New Horizons\'s heights, which saw them well.',
	},
	{
		slug: 'butler-mons',
		spot: 'charon-butler-mons',
		name: 'Butler Mons',
		region: 'A mountain standing in a moat',
		title: 'Drive Butler Mons, a Mountain in a Moat on Charon, in 3D',
		description: 'Drive Butler Mons on Charon, a mountain standing in a moat, named after the writer Octavia E. Butler, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Butler Mons is one of the mountains standing alone in Charon\'s southern plains, each in a moat, like Kubrick Mons to its north-west.',
			'It\'s named after Octavia E. Butler, the American writer of Kindred and the Xenogenesis books.',
		],
		todo: [
			'Drop in on the mountain, about 1 km under Charon\'s mean radius in World Drive.',
			'Drive about 160 km north-west to Kubrick Mons, the higher of the two.',
			'Fly about 340 km west to Clarke Montes.',
		],
		game: 'In World Drive Butler Mons is where it is in New Horizons\'s heights; it\'s lower than the real one looks in pictures, as the grid smooths it.',
	},
	{
		slug: 'clarke-montes',
		spot: 'charon-clarke-montes',
		name: 'Clarke Montes',
		region: 'Mountains in the southern plains',
		title: 'Drive Clarke Montes, Mountains on Charon, in 3D',
		description: 'Drive Clarke Montes on Charon, mountains in its southern plains just under Pluto, named after Arthur C. Clarke, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Clarke Montes are a group of mountains in Charon\'s smooth southern plains, close to the point straight under Pluto.',
			'They\'re named after Arthur C. Clarke, who wrote 2001: A Space Odyssey with Stanley Kubrick, after whom Kubrick Mons is named.',
		],
		todo: [
			'Drop in among the mountains, about half a kilometre under Charon\'s mean radius in World Drive: within 80 km the ground rises to 1.8 km over it and falls to 3.8 km under.',
			'Drive about 90 km to the point under Pluto, and look up.',
			'Fly about 270 km east to Kubrick Mons.',
		],
		game: 'In World Drive Clarke Montes are where they are in New Horizons\'s heights, with Pluto all but overhead.',
	},
	{
		slug: 'argo-chasma',
		spot: 'charon-argo-chasma',
		name: 'Argo Chasma',
		region: 'A great canyon · 355 km long',
		title: 'Drive Argo Chasma, a Great Canyon on Charon, in 3D',
		description: 'Drive Argo Chasma, a canyon 355 km long in Charon\'s belt of canyons, named after Jason\'s ship Argo, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Argo Chasma is a canyon 355 km long in the belt of canyons and cliffs that runs right round Charon, between its rough north and its smooth southern plains.',
			'New Horizons saw it on Charon\'s edge, against the dark of space; the New Horizons team reckoned it may be as much as 9 km deep in places. Charon is thought to have cracked open like this as a sea under its crust froze and swelled.',
			'It\'s named after the Argo, the ship of Jason and the Argonauts.',
		],
		todo: [
			'Drop in in the canyon, about 4.6 km under Charon\'s mean radius in World Drive: within 80 km it\'s nearly 7 km down.',
			'Fly about 440 km north-west to Dorothy, Charon\'s biggest crater.',
		],
		game: 'In World Drive Argo Chasma is the canyon in New Horizons\'s heights, which saw it at a slant from far off, so it\'s softer than the real one.',
	},
	{
		slug: 'mandjet-chasma',
		spot: 'charon-mandjet-chasma',
		name: 'Mandjet Chasma',
		region: 'A canyon 385 km long',
		title: 'Drive Mandjet Chasma, a Canyon on Charon, in 3D',
		description: 'Drive Mandjet Chasma, a canyon 385 km long on Charon, named after the boat of the Egyptian sun god Ra, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Mandjet Chasma is a canyon 385 km long in the belt of canyons that runs round Charon, on its western side.',
			'It\'s named after Mandjet, the boat the Egyptian sun god Ra sailed across the sky in each morning.',
		],
		todo: [
			'Drop in in the canyon, about 3.7 km under Charon\'s mean radius in World Drive: within 80 km it falls over 5 km and rises to nearly 3 km over it.',
			'Fly about 260 km north-east to Nasreddin, a 30 km crater.',
			'Fly about 300 km south-east to Nemo, a 44 km crater.',
		],
		game: 'In World Drive Mandjet Chasma is the canyon in New Horizons\'s heights, which saw this side of Charon from farther off, so it\'s softer than the canyons facing Pluto.',
	},
	{
		slug: 'caleuche-chasma',
		spot: 'charon-caleuche-chasma',
		name: 'Caleuche Chasma',
		region: 'The deepest canyon, by the north pole',
		title: 'Drive Caleuche Chasma, Charon\'s Deepest Canyon, in 3D',
		description: 'Drive Caleuche Chasma, Charon\'s deepest canyon, by its red north pole, named after a ghost ship of Chilean legend, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Caleuche Chasma is a canyon near Charon\'s north pole, about 400 km long, and the deepest known on Charon: by the New Horizons team\'s measure, about 13 km at its deepest.',
			'That\'s over seven times as deep as the Grand Canyon, on a world about a sixth the Earth\'s size.',
			'It\'s named after the Caleuche, a ghost ship of the legends of Chiloé, in Chile, that sails the seas at night.',
		],
		todo: [
			'Drop in in the canyon, about 9 km under Charon\'s mean radius in World Drive, and drive its floor.',
			'Drive about 160 km to McCaffrey Dorsum, a ridge 420 km long.',
			'Fly about 240 km to Neverland Regio, Charon\'s red north pole.',
		],
		game: 'In World Drive Caleuche Chasma is the lowest ground on Charon, as in New Horizons\'s heights; its very bottom is cut off a little, as are the highest peaks, to keep the odd wild point out.',
	},
	{
		slug: 'dorothy',
		spot: 'charon-dorothy',
		name: 'Dorothy',
		called: 'Dorothy crater',
		region: 'The biggest crater · 260 km',
		title: 'Drive Dorothy, Charon\'s Biggest Crater, in 3D',
		description: 'Drive Dorothy, the biggest crater on Charon, about 260 km across, named after Dorothy Gale of The Wizard of Oz, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Dorothy is the biggest crater known on Charon, about 260 km across, on the edge of its red north polar region.',
			'It\'s named after Dorothy Gale, who was carried off to Oz by a cyclone in L. Frank Baum\'s The Wonderful Wizard of Oz.',
		],
		todo: [
			'Drop in in the crater, about 0.8 km under Charon\'s mean radius in World Drive: within 80 km the ground climbs to over 3 km over it.',
			'Drive about 280 km north to Neverland Regio, the red north pole.',
			'Fly about 440 km south-east to Argo Chasma.',
		],
		game: 'In World Drive Dorothy is the crater in New Horizons\'s heights, which saw it near Charon\'s edge, so it\'s softer than the real one.',
	},
	{
		slug: 'neverland-regio',
		spot: 'charon-neverland-regio',
		name: 'Neverland Regio',
		called: 'Neverland Regio, Charon\'s red north pole',
		region: 'The red north pole',
		title: 'Drive Neverland Regio, Charon\'s Red North Pole, in 3D',
		description: 'Drive Neverland Regio, the dark red cap on Charon\'s north pole, once nicknamed Mordor, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Charon\'s north pole wears a dark red cap, nicknamed Mordor when New Horizons first saw it in 2015.',
			'The New Horizons team think it\'s made of gas escaping from Pluto: methane drifts across to Charon and freezes at its pole in the long, cold winter night, and sunlight turns it red, into tholins, when spring comes.',
			'It\'s named after Neverland, the island Peter Pan flies to in J. M. Barrie\'s stories.',
		],
		todo: [
			'Drop in on the red cap, near Charon\'s north pole.',
			'Drive about 200 km to McCaffrey Dorsum, a ridge 420 km long.',
			'Drive about 280 km south to Dorothy, the biggest crater.',
		],
		game: 'In World Drive the cap is dark red, coloured after New Horizons\'s colour pictures, over New Horizons\'s heights.',
	},
	{
		slug: 'mccaffrey-dorsum',
		spot: 'charon-mccaffrey-dorsum',
		name: 'McCaffrey Dorsum',
		region: 'A ridge 420 km long',
		title: 'Drive McCaffrey Dorsum, a Ridge on Charon, in 3D',
		description: 'Drive McCaffrey Dorsum, a ridge 420 km long in Charon\'s rough north, named after Anne McCaffrey, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'McCaffrey Dorsum is a ridge 420 km long in Charon\'s rough northern lands, near its north pole.',
			'It\'s named after Anne McCaffrey, the writer of the Dragonriders of Pern books.',
		],
		todo: [
			'Drop in on the ridge, about 1.8 km under Charon\'s mean radius in World Drive.',
			'Drive about 160 km to Caleuche Chasma, Charon\'s deepest canyon.',
			'Drive about 200 km to Neverland Regio, the red north pole.',
		],
		game: 'In World Drive McCaffrey Dorsum is the ridge in New Horizons\'s heights, with deep canyons and high ground all round it.',
	},
	{
		slug: 'pirx',
		spot: 'charon-pirx',
		name: 'Pirx',
		called: 'Pirx crater',
		region: 'A 90 km crater',
		title: 'Drive Pirx Crater on Charon in 3D',
		description: 'Drive Pirx, a crater about 90 km across in Charon\'s north, named after Stanisław Lem\'s space pilot Pirx, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Pirx is a crater about 90 km across in Charon\'s rough north.',
			'It\'s named after Pirx, the space pilot of Stanisław Lem\'s stories.',
		],
		todo: [
			'Drop in in the crater, about 0.3 km under Charon\'s mean radius in World Drive.',
			'Drive about 190 km to Caleuche Chasma, Charon\'s deepest canyon.',
		],
		game: 'In World Drive Pirx is the crater in New Horizons\'s heights, which saw this side of Charon from farther off, so it\'s softer than the real one.',
	},
	{
		slug: 'nasreddin',
		spot: 'charon-nasreddin',
		name: 'Nasreddin',
		called: 'Nasreddin crater',
		region: 'A 30 km crater',
		title: 'Drive Nasreddin Crater on Charon in 3D',
		description: 'Drive Nasreddin, a crater about 30 km across on Charon, named after the wandering wise fool of folk tales, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Nasreddin is a crater about 30 km across on Charon\'s western side.',
			'It\'s named after Nasreddin, the wandering wise fool of folk tales told from Turkey to China.',
		],
		todo: [
			'Drop in in the crater, at about Charon\'s mean radius in World Drive.',
			'Fly about 260 km south-west to Mandjet Chasma, a canyon 385 km long.',
		],
		game: 'In World Drive Nasreddin is where it is in New Horizons\'s heights, which saw this side of Charon from farther off, so it\'s softer than the real one.',
	},
];

// What every Charon page says about how World Drive's Charon is made, and what's made up.
export const CHARON_MADE = [
	'World Drive\'s Charon is built from NASA\'s New Horizons, which flew past it in July 2015: its heights are the stereo model made from its cameras, 300 m apart, averaged into a grid about 1.3 km apart, so its canyons, mountains and craters are where they are. Its colours are New Horizons\'s mosaic of it, coloured after its colour pictures: grey water ice, and the red cap on its north pole.',
	'New Horizons saw the side of Charon facing Pluto well, the rest from farther off, and the far south not at all, as it was in winter\'s night: there the ground is smoothed over from round it.',
	'Everything smaller than the grid is made up: the small craters and the rocks, the same on every visit.',
];

// Driving there, as a list on each Charon page and Charon's own page.
export const CHARON_DRIVING = [
	'<b>Very low gravity.</b> Charon\'s pull is about 0.29 m/s², a thirty-fourth of the Earth\'s: a rise in the ice throws you very high, and a jump off a canyon\'s edge lasts a long time.',
	'<b>Slippery ice.</b> Charon\'s ground is water ice: the tail swings out on a long hold, and your tracks stay for good.',
	'<b>Pluto in the sky.</b> On the side that faces Pluto, Pluto hangs still in the sky, about 7° across at the point under it; on the far side it never rises. The Sun is a dazzling star, 34 times as far off as from the Earth.',
	'<b>The Supporter Pass.</b> Charon is one of the worlds that come with the Supporter Pass.',
	'<b>With others.</b> See who\'s driving near you on Charon, in Charon\'s own rooms, or bring friends in a party, wherever each of you is. Driving, air, drifts and tricks earn XP, and your best runs go on the leaderboard (the bonuses for new start spots and areas are the Earth\'s).',
];

// The rest of what Charon's pages say (build.js).
export const CHARON_SITE = {
	pages: CHARON_PAGES,
	made: CHARON_MADE,
	driving: CHARON_DRIVING,
	// Where its maps are from (build.js's "The real Charon, from ..." heading).
	from: 'NASA New Horizons\'s maps',
	// Its page, /charon/.
	title: 'Charon Driving Game: Drive Pluto\'s Moon in 3D',
	description: 'A driving game on Charon, Pluto\'s biggest moon: drive its great canyons, mountains in moats and red north pole in 3D from NASA New Horizons\'s maps, with Pluto overhead.',
	social: 'Drive on Charon in 3D, with Pluto Overhead',
	cardAlt: 'Charon in World Drive, its canyons and Pluto in its sky: pick anywhere on it, drop in and drive',
	lede: 'World Drive\'s globe turns to Charon, Pluto\'s biggest moon: pick anywhere on it, drop in and drive, from its great canyons to its mountains standing in moats and the red cap on its north pole, with Pluto hanging huge in the sky on the side that faces it. Its ground is where the real ground is, from NASA\'s New Horizons, which flew past in 2015.',
	// Said of the first of its places, which its Drive on Charon pins.
	first: 'the point under Pluto',
	data: 'It\'s the whole of Charon, made in your browser from about 8.5 MB of data, so it needs no map service: the globe\'s search knows Charon\'s canyons, mountains and craters by name.',
	elsewhere: {
		heading: 'And the Earth, the Moon, Mars and the rest',
		html: 'On the Earth, City Drive builds the real streets of almost anywhere in 3D from the open map, free: your own street, or <a href="/drive/">famous roads, bridges and cities</a> like the Golden Gate Bridge, Times Square and Monaco (Google\'s photorealistic 3D map is there too, as part of the Supporter Pass). And the globe turns to <a href="/pluto/">Pluto</a>, <a href="/moon/">the Moon</a>, <a href="/mars/">Mars</a>, <a href="/mercury/">Mercury</a>, <a href="/venus/">Venus</a>, <a href="/phobos/">Phobos</a>, <a href="/vesta/">Vesta</a> and <a href="/ceres/">Ceres</a> too.',
	},
	coordinates: 'planetocentric latitude and longitude, north and east positive',
	search: 'search for a canyon, a mountain or a crater by name',
	tagline: 'Its great canyons, red north pole and Pluto overhead',
	gravity: 'A thirty-fourth of the Earth\'s gravity',
	others: 'And to Charon, Pluto\'s biggest moon, from NASA New Horizons\'s maps, with Pluto hanging overhead. <a href="/charon/">Drive on Charon</a>: its great canyons, its mountains in moats and its red north pole.',
	credit: 'World Drive is a free arcade driving game. Its Charon is made from the stereo model and the mosaic made from NASA\'s New Horizons (NASA/JHUAPL/SwRI), as the USGS\'s <a href="https://astrogeology.usgs.gov/search/map/charon_new_horizons_lorri_mvic_global_dem_300m">planetary maps</a> have them; World Drive isn\'t made or endorsed by NASA, JHUAPL, SwRI or the USGS.',
};
