// Venus's own pages (worlddrive.app/venus/<slug>/, built by build.js): one for each of Venus's start
// spots on the globe's panel (VENUS_SPOTS in src/drive-app/venus-places.js, by `spot`), and the words
// Venus's page (/venus/) and each of them share. As for the other worlds' (moon.js, mars.js, vesta.js,
// ceres.js, mercury.js), each says what the place is, in a few true sentences, and what there is to do
// there in the game, with a title and description of its own. Facts are kept to what's well sourced
// (NASA's and JPL's, NASA's catalogue NSSDCA, the USGS's, the IAU's gazetteer); where sources differ on
// a size, the gazetteer's is given.
//
// They're honest about the game too: World Drive's Venus has the real Venus's big shapes (Magellan's
// radar altimetry, an eighth of a degree apart, about 5.3 km at the equator, with its gaps filled in
// from round them) and its radar brightness (Magellan's radar mosaic, toned and tinted: nobody has ever
// seen most of Venus's ground, under its clouds), but everything smaller is made up. The heights and
// distances the pages give for the game were measured in drive/public/venus/height.bin, not taken from
// papers.
//
// The fields are the Moon's pages' (moon.js): slug, spot, name, called, region, title, description,
// about, todo and game.

export const VENUS_PAGES = [
	{
		slug: 'maxwell-montes',
		spot: 'venus-maxwell-montes',
		name: 'Maxwell Montes',
		region: 'The highest mountains on Venus · 11 km',
		title: 'Drive Maxwell Montes, the Highest Mountains on Venus, in 3D',
		description: 'Drive Maxwell Montes, the highest mountains on Venus, almost 11 km above its average, in 3D from NASA\'s Magellan radar maps, under an orange sky. Free in your browser.',
		about: [
			'Maxwell Montes are the highest mountains on Venus, rising almost 11 km above the planet\'s mean radius, on the eastern edge of the high plateau Lakshmi Planum in Ishtar Terra.',
			'They\'re named after James Clerk Maxwell, the physicist whose equations describe radio waves: the kind of waves the radar that mapped Venus through its clouds used.',
			'Their peaks are bright to radar, which may be a metallic "frost" that forms only high up on Venus.',
		],
		todo: [
			'Drop in high on the mountains, nearly 10 km over Venus\'s mean radius in World Drive: within 25 km the ground runs from about 9.3 km to 10.3 km.',
			'Search for "highest point" to drive to the very top, about 120 km away.',
			'Drive about 180 km to Cleopatra, a crater on the mountains\' eastern slope.',
		],
		game: 'In World Drive the mountains are a great massif, their top about 10.6 km over the mean radius, from Magellan\'s heights 5.3 km apart: broad slopes rather than sharp peaks.',
	},
	{
		slug: 'maat-mons',
		spot: 'venus-maat-mons',
		name: 'Maat Mons',
		region: 'The highest volcano on Venus',
		title: 'Drive Maat Mons, the Highest Volcano on Venus, in 3D',
		description: 'Drive Maat Mons, the highest volcano on Venus, 8 km above its average, where Magellan caught signs of an eruption in 1991, in 3D from NASA\'s radar maps. Free.',
		about: [
			'Maat Mons is the highest volcano on Venus: about 8 km above the planet\'s mean radius and nearly 5 km above the plains round it, near the equator in Atla Regio.',
			'Looking again at Magellan\'s radar pictures, scientists found a vent on its side that grew from about 2.2 to 4 km² in eight months of 1991: the first sign of a volcano erupting on Venus.',
			'It\'s named after Maat, the ancient Egyptian goddess of truth and justice.',
		],
		todo: [
			'Drop in on the volcano, about 7.8 km over Venus\'s mean radius in World Drive: within 25 km the ground runs from about 7 km to 8.8 km.',
			'Drive down its long flanks to the plains.',
			'Search for Ozza Mons, another great volcano, about 800 km away.',
		],
		game: 'In World Drive Maat Mons is a broad mountain of lava rising about 5 km over the plains round it, its slopes rounded off by heights 5.3 km apart.',
	},
	{
		slug: 'sapas-mons',
		spot: 'venus-sapas-mons',
		name: 'Sapas Mons',
		region: 'A volcano 400 km across',
		title: 'Drive Sapas Mons, a Great Volcano on Venus, in 3D',
		description: 'Drive Sapas Mons, a volcano about 400 km across on Venus, built of lava flows that broke out on its sides, in 3D from NASA\'s Magellan radar maps. Free in your browser.',
		about: [
			'Sapas Mons is a volcano about 400 km across in Atla Regio, built of lava flows that mostly broke out on its sides rather than at its top.',
		],
		todo: [
			'Drop in on the volcano, about 3.4 km over Venus\'s mean radius in World Drive: within 25 km the ground runs over about 1.2 km.',
			'Follow its lava flows down to the plains.',
			'Search for Maat Mons, the highest volcano on Venus, about 1,100 km away.',
		],
		game: 'In World Drive Sapas Mons is a broad, gentle mountain; its lava flows show as the bright and dark of Magellan\'s radar on the ground.',
	},
	{
		slug: 'lakshmi-planum',
		spot: 'venus-lakshmi-planum',
		name: 'Lakshmi Planum',
		region: 'A high plateau ringed by mountains',
		title: 'Drive Lakshmi Planum, the High Plateau of Venus, in 3D',
		description: 'Drive Lakshmi Planum, a plateau on Venus about 2,300 km across and nearly 4 km high, ringed by its highest mountains, in 3D from NASA\'s Magellan radar maps. Free.',
		about: [
			'Lakshmi Planum is a high plateau in Ishtar Terra, about 2,300 km across, ringed by the highest mountains on Venus: Maxwell Montes to the east, Freyja Montes to the north, Akna Montes to the west and Danu Montes to the south.',
			'Two great volcanic calderas sit on it, Colette Patera and Sacajawea Patera.',
		],
		todo: [
			'Drop in on the plateau, about 3.8 km over Venus\'s mean radius in World Drive, and drive: within 25 km it stays within about 300 m of flat.',
			'Drive about 480 km to Sacajawea Patera, a caldera.',
			'Search for Maxwell Montes to climb the highest mountains on Venus, about 1,000 km away.',
		],
		game: 'In World Drive Lakshmi Planum is a wide, high plain, with the mountain belts rising at its edges.',
	},
	{
		slug: 'cleopatra',
		spot: 'venus-cleopatra',
		name: 'Cleopatra',
		region: 'A 105 km crater on Maxwell\'s slope',
		title: 'Drive Cleopatra, the Crater on Venus\'s Highest Mountains',
		description: 'Drive Cleopatra, a crater about 105 km across on the slope of Maxwell Montes, the highest mountains on Venus, in 3D from NASA\'s Magellan radar maps. Free.',
		about: [
			'Cleopatra is a crater about 105 km across on the eastern slope of Maxwell Montes.',
			'It\'s named after Cleopatra, the last queen of ancient Egypt.',
		],
		todo: [
			'Drop in on the crater, about 4.7 km over Venus\'s mean radius in World Drive: within 25 km the ground climbs to about 6 km.',
			'Drive about 180 km west to Maxwell Montes.',
		],
		game: 'In World Drive Cleopatra is a hollow in the slope of the mountains, rounded off by heights 5.3 km apart.',
	},
	{
		slug: 'artemis-corona',
		spot: 'venus-artemis-corona',
		name: 'Artemis Corona',
		region: 'The biggest corona · 2,600 km',
		title: 'Drive Artemis Corona, the Biggest Corona on Venus, in 3D',
		description: 'Drive Artemis Corona, a vast ring of ridges and troughs on Venus over 2,000 km across, where hot rock pushed up from below, in 3D from NASA\'s Magellan radar maps. Free.',
		about: [
			'Coronae are rings of ridges and troughs found on Venus, thought to form where hot rock rose from deep inside and pushed the crust up.',
			'Artemis Corona is the biggest of them: about 2,100 km across by NASA, 2,600 km by the IAU\'s gazetteer, ringed by the deep trough Artemis Chasma.',
		],
		todo: [
			'Drop in inside the ring and drive: within 25 km the ground is gentle, within about 200 m.',
			'Head for Artemis Chasma, the trough round it, about 700 km away.',
			'Search for Diana Chasma, a deep rift about 2,800 km away.',
		],
		game: 'Artemis Corona is far bigger than anything you can see from the ground: drive out to its trough, or see its ring from the globe.',
	},
	{
		slug: 'diana-chasma',
		spot: 'venus-diana-chasma',
		name: 'Diana Chasma',
		region: 'A deep rift, often named Venus\'s lowest',
		title: 'Drive Diana Chasma, the Deep Rift on Venus, in 3D',
		description: 'Drive Diana Chasma, a deep rift in Venus\'s Aphrodite Terra, often named as the lowest place on the planet, in 3D from NASA\'s Magellan radar maps. Free in your browser.',
		about: [
			'Diana Chasma is a deep rift in Aphrodite Terra, the great highland along Venus\'s equator, and is often named as the lowest place on Venus, its floor about 2.9 km under the mean radius.',
		],
		todo: [
			'Drop in by the rift: within 25 km the ground runs from about 900 m under Venus\'s mean radius to 1.7 km over it.',
			'Follow the rift down: in World Drive its floor reaches 2.7 km under the mean radius about 200 km away.',
			'Search for Dali Chasma, another rift, about 1,300 km away.',
		],
		game: 'In World Drive Diana Chasma is a long, deep trough between high walls, rounded off by heights 5.3 km apart. The very lowest ground in Magellan\'s map is in Atla Regio\'s rifts instead, where the map has gaps.',
	},
	{
		slug: 'baltis-vallis',
		spot: 'venus-baltis-vallis',
		name: 'Baltis Vallis',
		region: 'The longest channel known · ~6,800 km',
		title: 'Drive Baltis Vallis, the Longest Channel in the Solar System',
		description: 'Drive along Baltis Vallis on Venus, the longest channel known in the solar system, about 6,800 km long and carved by lava, in 3D from NASA\'s Magellan radar maps. Free.',
		about: [
			'Baltis Vallis is the longest channel known in the solar system, about 6,800 km long by NASA (6,000 km by the IAU\'s gazetteer): longer than the Nile. Lava carved it, winding across the plains.',
			'Baltis was a Syrian name for the planet Venus.',
		],
		todo: [
			'Drop in on the plains of the channel, about 900 m under Venus\'s mean radius in World Drive, and drive.',
			'Search for Atalanta Planitia, low northern plains about 940 km away.',
		],
		game: 'The channel is only a kilometre or two wide, far narrower than World Drive\'s heights of Venus, 5.3 km apart, can show: you drive the plains it winds across.',
	},
	{
		slug: 'mead',
		spot: 'venus-mead',
		name: 'Mead',
		region: 'The biggest crater on Venus · 270 km',
		title: 'Drive Mead, the Biggest Crater on Venus, in 3D',
		description: 'Drive Mead, the biggest impact crater on Venus, about 270 km across, named after the anthropologist Margaret Mead, in 3D from NASA\'s Magellan radar maps. Free.',
		about: [
			'Mead is the biggest impact crater on Venus, about 270 km across by the IAU\'s gazetteer (275 km by NASA), with two rings.',
			'Venus has only about a thousand impact craters, few for a planet its size: lava has covered the older ones, and its thick air breaks up small bodies before they land.',
			'It\'s named after Margaret Mead, the American anthropologist.',
		],
		todo: [
			'Drop in on its floor, about 1 km under Venus\'s mean radius in World Drive, and drive for the rings.',
			'Search for Pavlova Corona, about 1,800 km away.',
		],
		game: 'In World Drive Mead\'s floor is a wide, flat plain, its rings softened by heights 5.3 km apart.',
	},
	{
		slug: 'seoritsu-farra',
		spot: 'venus-seoritsu-farra',
		name: 'Seoritsu Farra',
		region: 'Pancake domes · flat lava domes',
		title: 'Drive the Pancake Domes of Seoritsu Farra on Venus, in 3D',
		description: 'Drive among the pancake domes of Seoritsu Farra on Venus: flat-topped domes of lava too thick to flow far, in 3D from NASA\'s Magellan radar maps. Free in your browser.',
		about: [
			'Seoritsu Farra are pancake domes: flat-topped domes of lava, each tens of kilometres across, made of lava too thick and sticky to spread far.',
			'"Farra" is the name the IAU gives Venus\'s pancake domes.',
		],
		todo: [
			'Drop in among the domes and drive: within 25 km the ground is gentle, within about 200 m.',
			'Search for Alpha Regio, crumpled highlands about 1,100 km away.',
			'Search for Eve Corona, about 1,000 km away.',
		],
		game: 'The domes are under a kilometre high: World Drive\'s heights of Venus, 5.3 km apart, show them only softly, but their round shapes are there in Magellan\'s radar on the ground.',
	},
	{
		slug: 'venera-13',
		spot: 'venus-venera-13',
		name: 'Venera 13 landing site',
		called: 'Venera 13',
		region: 'Venera 13, 1982 · the first colour photos',
		title: 'Drive to the Venera 13 Landing Site on Venus, in 3D',
		description: 'Drive to where the Soviet Venera 13 landed on Venus in 1982 and sent back the first colour photos of its surface, at 457 °C, in 3D from NASA\'s Magellan maps. Free.',
		about: [
			'The Soviet lander Venera 13 landed here on 1 March 1982 and sent back the first colour photos from the surface of Venus.',
			'Built to last 32 minutes, it kept working for 127, at 457 °C and 89 times the Earth\'s air pressure.',
			'Its photos look orange because the clouds filter out blue light; the rocks themselves are grey.',
		],
		todo: [
			'Drop in at the landing site and drive.',
			'Search for Venera 14, its twin, which landed about 950 km away.',
			'Search for Phoebe Regio, highlands about 2,100 km away.',
		],
		game: 'The lander isn\'t drawn in World Drive; the ground round its site is Venus\'s real shape from Magellan, its rocks made up, under the orange light its photos showed.',
	},
	{
		slug: 'venera-9',
		spot: 'venus-venera-9',
		name: 'Venera 9 landing site',
		called: 'Venera 9',
		region: 'Venera 9, 1975 · the first photo from another planet',
		title: 'Drive to the Venera 9 Landing Site on Venus, in 3D',
		description: 'Drive to where the Soviet Venera 9 landed on Venus and took the first picture ever from the surface of another planet, in 1975, in 3D from NASA\'s Magellan maps. Free.',
		about: [
			'On 22 October 1975 the Soviet lander Venera 9 sent back the first picture ever taken on the surface of another planet, from here on the slopes of Beta Regio.',
		],
		todo: [
			'Drop in at the landing site and drive: within 25 km the ground runs over about 600 m.',
			'Search for Rhea Mons, a volcano in Beta Regio, about 860 km away.',
			'Search for Venera 10, which landed a few days later, about 1,700 km to the south.',
		],
		game: 'The lander isn\'t drawn in World Drive; the ground round its site is Venus\'s real shape from Magellan, its rocks made up.',
	},
];

// What every Venus page says about how World Drive's Venus is made, and what's made up.
export const VENUS_MADE = [
	'World Drive\'s Venus is the real Venus\'s shape: its heights are from the radar altimeter of NASA\'s Magellan, which mapped Venus through its clouds from 1990 to 1994, every eighth of a degree (about 5.3 km apart at the equator), so its mountains, volcanoes, rifts and plains are where they are. Magellan\'s map has gaps, about a twelfth of it (both poles among them), filled in here from the ground round them.',
	'Nobody can see Venus\'s ground from space, under its clouds, so its colours are from Magellan\'s radar mosaic, which shows how rough the ground is, not what colour it is: toned down and tinted the grey-brown of the rock in the Venera landers\' photos, under the orange light they saw. Everything smaller than the map is made up: the few craters, the rolls and the bumps of the lava plains, the same on every visit.',
];

// Driving there, as a list on each Venus page and Venus's own page.
export const VENUS_DRIVING = [
	'<b>Nearly the Earth\'s gravity.</b> 90% of it: jumps go almost as they do on the Earth.',
	'<b>An orange sky and no Sun.</b> Venus\'s clouds are so thick that the Sun can\'t be seen from the ground: the light comes from the whole sky, dim and orange, as the Venera landers\' photos show, and a haze hides the far hills.',
	'<b>Hot, heavy air.</b> The real Venus\'s ground is about 465 °C, hotter than Mercury\'s, under air about 93 times the Earth\'s pressure. No car would last a minute; yours is fine.',
	'<b>No water and no roads.</b> Bare lava rock to the horizon: plains, volcanoes, rifts and crumpled highlands.',
	'<b>With others.</b> See who\'s driving near you on Venus, in Venus\'s own rooms, or bring friends in a party, wherever each of you is: a friend on the Earth, the Moon, Mars, Vesta, Ceres or Mercury is a tap away. Venus\'s globe shows where others are driving now: those who let drivers nearby see them. Venus\'s daily allowance for driving with others is smaller than the Earth\'s, so on a busy day it\'s back after midnight UTC. Driving, air, drifts and tricks earn XP, and your best runs go on the leaderboard (the bonuses for new start spots and areas are the Earth\'s).',
];

// The rest of what Venus's pages say (build.js).
export const VENUS_SITE = {
	pages: VENUS_PAGES,
	made: VENUS_MADE,
	driving: VENUS_DRIVING,
	// Its page, /venus/.
	title: 'Venus Driving Game: Drive the Planet Venus in 3D, Free',
	description: 'A free driving game on Venus, under its orange sky: drive it in 3D from NASA\'s Magellan radar maps, to Maxwell Montes, Maat Mons and its great rifts and plains.',
	social: 'Drive on the Planet Venus in 3D',
	cardAlt: 'Venus from space in World Drive: pick anywhere on it, drop in and drive, free in your browser',
	lede: 'World Drive\'s globe turns to Venus, the Earth\'s neighbour and near twin in size, 12,104 km across: pick anywhere on it, drop in and drive, in 90% of the Earth\'s gravity under an orange sky. Its mountains, volcanoes and rifts are where the real ones are, from NASA\'s Magellan radar maps.',
	// Said of the first of its places, which its Drive on Venus pins.
	first: 'on Maxwell Montes, the highest mountains on Venus',
	data: 'It\'s the whole of Venus, from pole to pole, its heights from about 3 km under its mean radius to 10.6 km over it on Maxwell Montes, made in your browser from about 9 MB of data, so it needs no map service: the globe\'s search knows Venus\'s mountains, volcanoes, coronae, rifts and plains by name.',
	elsewhere: {
		heading: 'And the Earth, the Moon, Mars, Vesta, Ceres and Mercury',
		html: 'On the Earth, World Drive drops you into Google\'s photorealistic 3D map of the real world, anywhere: your own street, or <a href="/drive/">famous roads, bridges and cities</a> like the Golden Gate Bridge, Times Square and Monaco. And the globe turns to <a href="/moon/">the Moon</a>, <a href="/mars/">Mars</a>, <a href="/vesta/">Vesta</a>, <a href="/ceres/">Ceres</a> and <a href="/mercury/">Mercury</a> too.',
	},
	coordinates: 'planetocentric latitude and longitude, north and east positive',
	search: 'search for a volcano, a mountain or a crater by name',
	tagline: 'Maxwell Montes, Maat Mons and an orange sky',
	others: 'And to Venus, under its orange sky, from NASA\'s Magellan radar maps, in 90% of the Earth\'s gravity. <a href="/venus/">Drive on Venus</a>: Maxwell Montes, the volcano Maat Mons and the landing sites of the Venera landers.',
	credit: 'World Drive is a free arcade driving game. Its Venus is made from NASA\'s Magellan mission\'s maps (NASA/JPL): its radar altimetry and its radar mosaic, as the USGS\'s <a href="https://planetarymaps.usgs.gov/mosaic/">planetary maps</a> have them; World Drive isn\'t made or endorsed by NASA or the USGS.',
};
