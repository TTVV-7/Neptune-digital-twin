// Mercury's own pages (worlddrive.app/mercury/<slug>/, built by build.js): one for each of Mercury's
// start spots on the globe's panel (MERCURY_SPOTS in src/drive-app/mercury-places.js, by `spot`), and
// the words Mercury's page (/mercury/) and each of them share. As for the other worlds' (moon.js,
// mars.js, vesta.js, ceres.js), each says what the place is, in a few true sentences, and what there
// is to do there in the game, with a title and description of its own. Facts are kept to what's well
// sourced (NASA's, Johns Hopkins APL's, the IAU's gazetteer); where sources differ on a size, the
// gazetteer's is given.
//
// They're honest about the game too: World Drive's Mercury has the real Mercury's big shapes (the
// USGS's elevation model from MESSENGER's stereo pictures, an eighth of a degree apart, about 5.3 km
// at the equator) and its greys (MESSENGER's colour mosaic, toned down), but everything smaller is
// made up. The heights and distances the pages give for the game were measured in
// drive/public/mercury/height.bin, not taken from papers.
//
// The fields are the Moon's pages' (moon.js): slug, spot, name, called, region, title, description,
// about, todo and game.

export const MERCURY_PAGES = [
	{
		slug: 'caloris-montes',
		spot: 'mercury-caloris-montes',
		name: 'Caloris Montes',
		region: 'Caloris basin\'s rim · the great basin',
		title: 'Drive the Rim of the Caloris Basin on Mercury, in 3D',
		description: 'Drive the mountains on the rim of Caloris, Mercury\'s great impact basin, about 1,500 km across, in 3D, in 38% of the Earth\'s gravity. With the Supporter Pass.',
		about: [
			'Caloris Montes are the mountains ringing the Caloris basin, one of the biggest impact basins in the Solar System: about 1,500 km across by the IAU\'s gazetteer, 1,550 km by NASA\'s MESSENGER team.',
			'Caloris means "hot": this side of Mercury faces the Sun when the planet is closest to it.',
			'Mariner 10 saw only half of the basin in 1974; MESSENGER photographed the whole of it on its first flyby, in January 2008.',
		],
		todo: [
			'Drop in on the rim and drive: within 25 km the ground runs from about 450 m under Mercury\'s reference sphere to 1.4 km over it.',
			'Head west into the basin: its smooth plains, Caloris Planitia, are hundreds of kilometres across.',
			'Search for Pantheon Fossae to drop in on the Spider in the basin\'s middle.',
		],
		game: 'In World Drive the rim is a band of low, rolling mountains about 700 m over the reference sphere where you drop in; the basin\'s floor lies to the west.',
	},
	{
		slug: 'pantheon-fossae',
		spot: 'mercury-pantheon-fossae',
		name: 'Pantheon Fossae',
		region: 'Caloris basin\'s floor · "the Spider"',
		title: 'Drive the Spider, Pantheon Fossae, in Mercury\'s Caloris Basin',
		description: 'Drive Pantheon Fossae, "the Spider": over 200 troughs radiating from the middle of Mercury\'s Caloris basin, in 3D from NASA\'s MESSENGER maps. With the Supporter Pass.',
		about: [
			'Pantheon Fossae, nicknamed "the Spider", are more than 200 troughs radiating from near the middle of the Caloris basin, found by MESSENGER on its first flyby in 2008.',
			'They\'re named after Rome\'s Pantheon, whose dome has panels radiating from a round opening in its middle.',
			'Apollodorus, a crater 41 km across, sits near where the troughs meet; whether the impact that made it had anything to do with them isn\'t known.',
		],
		todo: [
			'Drop in on the Spider and drive 22 km to Apollodorus.',
			'Cross the basin\'s floor: within 25 km it runs from about 2 km under the reference sphere to just over it.',
			'Search for Caloris Montes to drive the basin\'s rim, about 800 km to the east.',
		],
		game: 'The troughs themselves are far narrower than World Drive\'s heights of Mercury, 5.3 km apart, can show: you drive the basin\'s floor round them, with Apollodorus nearby.',
	},
	{
		slug: 'enterprise-rupes',
		spot: 'mercury-enterprise-rupes',
		name: 'Enterprise Rupes',
		region: 'Mercury\'s biggest cliff',
		title: 'Drive Enterprise Rupes, the Biggest Cliff on Mercury, in 3D',
		description: 'Drive Enterprise Rupes, Mercury\'s biggest cliff, about 1,000 km long with more than 3 km of relief, made as the planet shrank, in 3D. With the Pass.',
		about: [
			'Enterprise Rupes is the biggest cliff on Mercury: about 1,000 km long by NASA, with more than 3 km of relief (the IAU\'s gazetteer gives its length as 822 km).',
			'As Mercury\'s insides cooled the planet shrank, and its crust buckled along thrust faults into long cliffs like this one, called lobate scarps.',
			'It\'s named after USS Enterprise, a steamship that explored the Amazon and sailed round the world on a survey.',
		],
		todo: [
			'Drop in by the cliff: within 25 km the ground runs from about 1.1 km under the reference sphere to 1.2 km over it.',
			'Drive along it: it runs for hundreds of kilometres.',
			'Search for Rembrandt, a great basin it cuts through, about 430 km away.',
		],
		game: 'In World Drive the cliff is there in the shape of the ground, a long step of more than 2 km, but rounded off by heights 5.3 km apart: a long steep slope rather than a sheer wall.',
	},
	{
		slug: 'discovery-rupes',
		spot: 'mercury-discovery-rupes',
		name: 'Discovery Rupes',
		region: 'A cliff 410 km long',
		title: 'Drive Discovery Rupes, a 410 km Cliff on Mercury, in 3D',
		description: 'Drive Discovery Rupes, a cliff about 410 km long in Mercury\'s southern hemisphere, named after Captain Cook\'s ship, in 3D from NASA\'s MESSENGER maps. With the Pass.',
		about: [
			'Discovery Rupes is a cliff about 410 km long in Mercury\'s southern hemisphere, one of the lobate scarps raised as the planet shrank.',
			'It\'s named after Discovery, the ship of Captain Cook\'s last Pacific voyage, 1776 to 1780.',
		],
		todo: [
			'Drop in near the cliff\'s foot: within 25 km the ground climbs from about 2.2 km under the reference sphere to 700 m over it.',
			'Drive up and over it, then follow it along.',
			'Search for Chao Meng-Fu to drive to the south pole, about 1,500 km away.',
		],
		game: 'In World Drive the cliff is a long rise of nearly 3 km within 25 km, gentler than the real one with heights 5.3 km apart.',
	},
	{
		slug: 'beagle-rupes',
		spot: 'mercury-beagle-rupes',
		name: 'Beagle Rupes',
		region: 'A cliff through Sveinsdóttir crater',
		title: 'Drive Beagle Rupes, the Cliff Through a Crater on Mercury',
		description: 'Drive Beagle Rupes, a cliff on Mercury that pushed up half of Sveinsdóttir crater\'s floor, named after Darwin\'s HMS Beagle, in 3D. With the Pass.',
		about: [
			'Beagle Rupes is a lobate scarp, a cliff raised along a thrust fault as Mercury shrank. It runs through Sveinsdóttir crater, 213 km across, and pushed up the east side of its floor by almost a kilometre.',
			'It\'s named after HMS Beagle, the ship Charles Darwin sailed on as naturalist from 1831 to 1836.',
		],
		todo: [
			'Drop in by the cliff and drive 25 km to Sveinsdóttir\'s middle.',
			'Cross from the lower side of the crater\'s floor to the raised side: within 25 km the ground runs over more than 2.5 km.',
			'Search for Enterprise Rupes, the biggest cliff of all, about 1,700 km away.',
		],
		game: 'In World Drive the cliff and the crater are there in the shape of the ground, rounded off by heights 5.3 km apart.',
	},
	{
		slug: 'hokusai',
		spot: 'mercury-hokusai',
		name: 'Hokusai',
		region: 'Bright rays · 114 km across',
		title: 'Drive Hokusai, the Bright-Rayed Crater on Mercury, in 3D',
		description: 'Drive Hokusai, a young crater 114 km across whose bright rays run a thousand kilometres or more across Mercury, in 3D from NASA\'s MESSENGER maps. With the Supporter Pass.',
		about: [
			'Hokusai is a crater 114 km across in Mercury\'s northern hemisphere, with bright rays of thrown-out rock running a thousand kilometres or more across the planet.',
			'Bright rays are a sign of a young crater: in time they darken in space and fade.',
			'It\'s named after Katsushika Hokusai, the Japanese artist of The Great Wave off Kanagawa.',
		],
		todo: [
			'Drop in and drive the crater: within 25 km the ground runs over about 1.3 km.',
			'Follow the bright rays out across the plains.',
			'Search for Borealis Planitia, the great northern plains, about 500 km away.',
		],
		game: 'Hokusai\'s rays are bright on World Drive\'s ground, as they are in MESSENGER\'s pictures of Mercury that colour it, and the ground where they lie is the fine powder of a ray.',
	},
	{
		slug: 'rachmaninoff',
		spot: 'mercury-rachmaninoff',
		name: 'Rachmaninoff',
		region: 'A double-ring basin · 305 km across',
		title: 'Drive Rachmaninoff, the Lowest Place on Mercury, in 3D',
		description: 'Drive Rachmaninoff, a double-ring basin on Mercury whose floor holds the planet\'s lowest place, 5.38 km down, in 3D from NASA\'s MESSENGER maps. With the Supporter Pass.',
		about: [
			'Rachmaninoff is a double-ring basin: an outer rim about 306 km across round an inner ring of peaks about 140 km wide.',
			'Smooth volcanic plains cover its middle, cracked as they cooled, and it may hold some of the youngest volcanic plains on Mercury.',
			'Its floor holds the lowest place on Mercury, 5.38 km under the average, by MESSENGER\'s global elevation model.',
		],
		todo: [
			'Drop in on the floor, about 5.3 km under the reference sphere in World Drive, the lowest you can drive on Mercury.',
			'Drive out to the ring of peaks and on to the rim.',
			'Search for "lowest point" to drop in on the very lowest place, 13 km away.',
		],
		game: 'In World Drive Rachmaninoff\'s floor is a wide, flat plain about 5.3 km under the reference sphere, with the ground rising toward its ring of peaks and its rim.',
	},
	{
		slug: 'chao-meng-fu',
		spot: 'mercury-chao-meng-fu',
		name: 'Chao Meng-Fu',
		region: 'The south pole · ice in the shadows',
		title: 'Drive Chao Meng-Fu, the Icy Crater at Mercury\'s South Pole',
		description: 'Drive Chao Meng-Fu, a crater at Mercury\'s south pole whose never-lit shadows likely hide ice, on the planet nearest the Sun, in 3D. With the Pass.',
		about: [
			'Chao Meng-Fu is a crater at Mercury\'s south pole, 141 km across by the IAU\'s gazetteer.',
			'Mercury barely tilts, so parts of polar craters like this one never see the Sun at all; radar from the Earth found bright deposits in its shadows that are likely water ice.',
			'It\'s named after Chao Meng-Fu, a Chinese painter and calligrapher (1254 to 1322).',
		],
		todo: [
			'Drop in at the south pole and drive.',
			'Search for Bach, a basin about 800 km away.',
			'Search for Prokofiev to see the north pole\'s icy craters, half the planet away.',
		],
		game: 'World Drive\'s sun is fixed low in the sky wherever you drive, so it doesn\'t show which ground is in shadow for good; the ice is too thin to show.',
	},
	{
		slug: 'prokofiev',
		spot: 'mercury-prokofiev',
		name: 'Prokofiev',
		region: 'Near the north pole · ice in the shadows',
		title: 'Drive Prokofiev, the Crater with Ice Near Mercury\'s North Pole',
		description: 'Drive Prokofiev, the biggest crater near Mercury\'s north pole with ice in its shadows, 112 km across, in 3D from NASA\'s MESSENGER maps. With the Supporter Pass.',
		about: [
			'Prokofiev is a crater 112 km across near Mercury\'s north pole, the biggest there with radar-bright deposits in it.',
			'In its never-lit shadows, water ice lies right on the surface, on the planet closest to the Sun.',
		],
		todo: [
			'Drop in on its floor, about 3 km under the reference sphere, and drive for the rim: within 25 km the ground rises nearly 3 km.',
			'Drive about 100 km to Kandinsky, another polar crater.',
			'Search for Tolkien, a crater nearer the pole.',
		],
		game: 'World Drive\'s sun is fixed low in the sky, so it doesn\'t show which ground is in shadow for good; the ice is too thin to show.',
	},
	{
		slug: 'kertesz',
		spot: 'mercury-kertesz',
		name: 'Kertész',
		region: 'Bright hollows · a crater in Caloris',
		title: 'Drive Kertész, the Crater of Bright Hollows on Mercury',
		description: 'Drive Kertész, a crater in Mercury\'s Caloris basin whose floor is bright with hollows, shallow pits seen only on Mercury, in 3D from NASA\'s MESSENGER maps. With the Pass.',
		about: [
			'Kertész is a crater in the Caloris basin whose bright floor is covered in hollows: shallow, bright pits seen only on Mercury.',
			'It\'s named after André Kertész, the Hungarian-born American photographer.',
		],
		todo: [
			'Drop in on its floor and drive for the rim, about 1.7 km higher within 25 km.',
			'Search for Caloris Planitia to drive the great basin\'s plains, about 600 km away.',
		],
		game: 'Kertész\'s floor is bright on World Drive\'s ground, from MESSENGER\'s pictures, but the hollows themselves are far too small to show.',
	},
	{
		slug: 'messenger',
		spot: 'mercury-messenger',
		name: 'MESSENGER impact site',
		region: 'MESSENGER, 2015 · near Janáček',
		title: 'Drive to Where MESSENGER Crashed on Mercury, in 3D',
		description: 'Drive to where NASA\'s MESSENGER spacecraft ended its mission, crashing into Mercury on 30 April 2015 after four years in orbit, in 3D from its own maps. With the Pass.',
		about: [
			'MESSENGER was the first spacecraft to orbit Mercury, from March 2011. Out of fuel, it crashed into the planet on 30 April 2015 at 3.91 km/s.',
			'It came down on a gentle slope of about 8.5° and made a crater about 16 m across, about 130 km from the crater Janáček.',
			'Its stereo pictures are what World Drive\'s heights of Mercury, and its camera\'s mosaic what its colours, are made from.',
		],
		todo: [
			'Drop in where MESSENGER came down and drive.',
			'Drive about 130 km to Janáček, a crater 47 km across.',
			'Search for Shakespeare, a basin about 280 km away.',
		],
		game: 'MESSENGER\'s crater is far too small to show in World Drive, and nothing of the spacecraft is in it.',
	},
	{
		slug: 'raditladi',
		spot: 'mercury-raditladi',
		name: 'Raditladi',
		region: 'A young peak-ring basin · 258 km',
		title: 'Drive Raditladi, a Young Peak-Ring Basin on Mercury, in 3D',
		description: 'Drive Raditladi, a basin on Mercury with a smooth floor and a crisp ring of peaks, perhaps under a billion years old, in 3D from NASA\'s MESSENGER maps. With the Pass.',
		about: [
			'Raditladi is a peak-ring basin 258 km across, with a smooth floor and a crisp inner ring of peaks: young for a basin, perhaps under a billion years old.',
			'It\'s named after Leetile Disang Raditladi, a playwright and poet from Botswana.',
		],
		todo: [
			'Drop in on the floor and drive for the ring of peaks.',
			'Search for Kertész, about 1,000 km away, to drive among bright hollows.',
		],
		game: 'In World Drive Raditladi\'s floor is a smooth plain, its ring of peaks and rim rising round it.',
	},
];

// What every Mercury page says about how World Drive's Mercury is made, and what's made up.
export const MERCURY_MADE = [
	'World Drive\'s Mercury is the real Mercury\'s shape: its heights are from the USGS\'s elevation model made from the stereo pictures of NASA\'s MESSENGER, which orbited it from 2011 to 2015, every eighth of a degree (about 5.3 km apart at the equator), so its basins, craters and cliffs are where they are; and its greys from MESSENGER\'s colour mosaic of the whole planet, its colours toned down to about what an eye would see.',
	'Everything smaller than that is made up: the craters you drive among, from a few kilometres across down to a few metres, and the gentle rolls of the ground, the same on every visit. MESSENGER ended its mission by crashing into Mercury in 2015: its Discovery marks where, but its crater, about 16 m across, is far too small for the map, and there\'s no spacecraft in it.',
];

// Driving there, as a list on each Mercury page and Mercury's own page.
export const MERCURY_DRIVING = [
	'<b>38% of the gravity.</b> The same as Mars: a jump lasts about two and a half times as long as on the Earth, so there\'s time for more spins and flips (each is worth fewer points, to be fair to the Earth\'s).',
	'<b>A black sky and a huge Sun.</b> No air, so the stars are out by day, with the Sun low in the sky wherever you drive. From Mercury the real Sun looks over twice as wide as from the Earth. Mercury has no moons.',
	'<b>Grey ground, bright rays.</b> Mercury\'s ground is a dark grey-brown, with bright young craters and their rays, smooth volcanic plains and old, battered highlands.',
	'<b>No water and no roads.</b> Dust and rock to the horizon: crater floors, rims, basins and the long cliffs.',
	'<b>With others.</b> See who\'s driving near you on Mercury, in Mercury\'s own rooms, or bring friends in a party, wherever each of you is: a friend on the Earth, the Moon, Mars, Venus, Vesta or Ceres is a tap away. Mercury\'s globe shows where others are driving now: those who let drivers nearby see them. Mercury\'s daily allowance for driving with others is smaller than the Earth\'s, so on a busy day it\'s back after midnight UTC. Driving, air, drifts and tricks earn XP, and your best runs go on the leaderboard (the bonuses for new start spots and areas are the Earth\'s).',
];

// The rest of what Mercury's pages say (build.js).
export const MERCURY_SITE = {
	pages: MERCURY_PAGES,
	made: MERCURY_MADE,
	driving: MERCURY_DRIVING,
	// Its page, /mercury/.
	title: 'Mercury Driving Game: Drive the Planet Mercury in 3D',
	description: 'A driving game on Mercury, the planet closest to the Sun: drive it in 3D from NASA\'s MESSENGER maps, to the Caloris basin, its giant cliffs and its icy craters.',
	social: 'Drive on the Planet Mercury in 3D',
	cardAlt: 'Mercury from space in World Drive: pick anywhere on it, drop in and drive, with the Supporter Pass',
	lede: 'World Drive\'s globe turns to Mercury, the planet closest to the Sun, 4,879 km across: pick anywhere on it, drop in and drive, in 38% of the Earth\'s gravity under a black sky. Its basins, craters and cliffs are where the real ones are, from NASA\'s MESSENGER mission.',
	// Said of the first of its places, which its Drive on Mercury pins.
	first: 'on the rim of the great Caloris basin',
	data: 'It\'s the whole of Mercury, from pole to pole, its heights from 5.4 km under its reference sphere in Rachmaninoff to about 4.4 km over it, made in your browser from about 10 MB of data, so it needs no map service: the globe\'s search knows Mercury\'s great basins, craters, plains and cliffs by name.',
	elsewhere: {
		heading: 'And the Earth, the Moon, Mars, Vesta, Ceres and Venus',
		html: 'On the Earth, City Drive builds the real streets of almost anywhere in 3D from the open map, free: your own street, or <a href="/drive/">famous roads, bridges and cities</a> like the Golden Gate Bridge, Times Square and Monaco (Google\'s photorealistic 3D map is there too, as part of the Supporter Pass). And the globe turns to <a href="/moon/">the Moon</a>, <a href="/mars/">Mars</a>, <a href="/vesta/">Vesta</a>, <a href="/ceres/">Ceres</a> and <a href="/venus/">Venus</a> too.',
	},
	coordinates: 'planetocentric latitude and longitude, north and east positive',
	search: 'search for a basin, a crater or a cliff by name',
	tagline: 'The Caloris basin, giant cliffs and polar ice',
	others: 'And to Mercury, the planet closest to the Sun, from NASA\'s MESSENGER maps, in 38% of the Earth\'s gravity. <a href="/mercury/">Drive on Mercury</a>: the great Caloris basin, the cliff Enterprise Rupes and the icy craters at its poles.',
	credit: 'World Drive is a free arcade driving game. Its Mercury is made from NASA\'s MESSENGER mission\'s maps (NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington): the USGS\'s global elevation model from its stereo pictures and its camera\'s colour mosaic, as the USGS\'s <a href="https://planetarymaps.usgs.gov/mosaic/">planetary maps</a> have them; World Drive isn\'t made or endorsed by NASA or the USGS.',
};
