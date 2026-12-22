// City Drive's pages for cities: /cities/ lists them and each has its own at /cities/<slug>/ (build.js;
// docs/world-drive.md, "Pages for what people search for"). City Drive builds any city, so these are the
// few that were driven, looked at and photographed for their page. A new one needs the same, and
// something of its own to say: search engines drop pages that are one text with the name changed.
//
// slug, name, country; title (its <h1> too) and description (100 to 170 characters); lede; line: what
// the list says of it; ask: the search box's example; start: a point on a road there and which way to
// face (degrees from north), { name, lat, lon, heading }, with at for
// metres east and north of it where the point itself is in the way; picture: one in drive/public/site/,
// { file, alt }, taken in City Drive (never of Google's map); body: sections of { h, html }, the html
// trusted.
//
// City Drive draws few landmarks as themselves (src/drive-app/city/landmarks.js); the rest are the open
// map's outline and height with made-up walls. Promise only what's there.
export const CITIES = [
	{
		slug: 'paris',
		name: 'Paris',
		country: 'France',
		title: 'Drive Around Paris in 3D, Free',
		description: 'Drive up the Champs-Élysées to the Arc de Triomphe in 3D, free in your browser. Real Paris streets with traffic, people and police. Nothing to download.',
		lede: 'Start on the Champs-Élysées with the Arc de Triomphe at the top of the road, and go wherever you like from there.',
		line: 'Up the Champs-Élysées to the Arc de Triomphe.',
		ask: 'Rue de Rivoli, Montmartre',
		start: { name: 'the Champs-Élysées', lat: 48.87315, lon: 2.2971, heading: 296 },
		picture: { file: 'city-paris.webp', alt: 'City Drive in Paris: driving up the tree-lined Champs-Élysées towards the Arc de Triomphe' },
		body: [
			{ h: 'A first drive', html: `<p>Keep going uphill between the trees and you come to the Arc de Triomphe and its roundabout, where twelve avenues meet. Go round once, or several times, then leave by any of them: Avenue Kléber takes you down to the Trocadéro, and across the river from there is the Eiffel Tower.</p>
		<p>The arch and the tower are two of the few landmarks City Drive draws as themselves. Everything else stands where it stands in Paris, at its real height as far as the open map knows it, with walls and windows the game makes up. The streets are Paris; the façades aren't.</p>` },
			{ h: 'Good to know', html: '<p>Paris is a dense city, so it can take longer to build than most. There\'s a small game to play while you wait.</p>' },
			{ h: 'Paris with real photographs', html: '<p>World Drive also has Google\'s photorealistic 3D Paris: one free try, then the Supporter Pass. See <a href="/drive/arc-de-triomphe/">the Arc de Triomphe</a> and <a href="/drive/eiffel-tower/">the Eiffel Tower</a> for where it drops you.</p>' },
		],
	},
	{
		slug: 'london',
		name: 'London',
		country: 'United Kingdom',
		title: 'Drive Around London in 3D, Free',
		description: 'Drive across Westminster Bridge and along the Thames in 3D, free in your browser. Real London streets with traffic, people and trains. No download.',
		lede: 'Start on Westminster Bridge with the Thames on both sides, the London Eye behind you and Westminster ahead.',
		line: 'Over Westminster Bridge and along the Thames.',
		ask: 'Abbey Road, Tower Bridge',
		start: { name: 'Westminster Bridge', lat: 51.50087, lon: -0.1215, heading: 273 },
		picture: { file: 'city-london.webp', alt: 'City Drive in London: crossing Westminster Bridge at sunset towards the towers of Westminster' },
		body: [
			{ h: 'A first drive', html: `<p>Cross the bridge, turn right at the far end and you're on Victoria Embankment, with the river on one side and trees on the other. Follow it as far as you like: it's one of the longest easy runs in the middle of London. Turn left instead and you're among the towers of Westminster.</p>
		<p>Look across the water for the London Eye, which City Drive draws as itself. The other buildings have their real place and shape from the open map, with made-up walls, so Big Ben's tower is there at its height but without its clock.</p>` },
			{ h: 'Do you drive on the left?', html: '<p>No. City Drive\'s traffic keeps to the right everywhere, London included. If you want to practise driving on the left, this isn\'t the place. If you want to get away with driving on the wrong side of Westminster Bridge, it is.</p>' },
			{ h: 'London with real photographs', html: '<p>World Drive also has Google\'s photorealistic 3D London: one free try, then the Supporter Pass. <a href="/drive/piccadilly-circus/">Piccadilly Circus</a> is a good place to spend it.</p>' },
		],
	},
	{
		slug: 'san-francisco',
		name: 'San Francisco',
		country: 'United States',
		title: 'Drive San Francisco and the Golden Gate Bridge, Free',
		description: 'Drive across the Golden Gate Bridge in 3D, free in your browser, then turn back for San Francisco\'s real streets and hills. Nothing to download.',
		lede: 'Start on the Golden Gate Bridge, with the red cables going up beside you and the hills of Marin ahead.',
		line: 'Across the Golden Gate Bridge, under the red towers.',
		ask: 'Lombard Street, Fisherman\'s Wharf',
		start: { name: 'the Golden Gate Bridge', lat: 37.8165, lon: -122.4782, at: [ 4, 0 ], heading: 354 },
		picture: { file: 'city-san-francisco.webp', alt: 'City Drive on the Golden Gate Bridge: red cables and a tower over the traffic, with the hills of Marin ahead' },
		body: [
			{ h: 'A first drive', html: `<p>The bridge has its towers, its cables and its real length, a little under three kilometres from end to end with the approaches. Drive north for the Marin hills, or turn round for the city. Take off as a plane and you can fly round the towers.</p>` },
			{ h: 'The hills are real', html: '<p>City Drive lays its streets on the measured shape of the ground, and San Francisco has some of the steepest there are. Type "Lombard Street" or "Filbert Street" in the box below to try them. Cars slow down going up and pick up speed going down.</p>' },
			{ h: 'The bridge with real photographs', html: '<p>World Drive also has Google\'s photorealistic 3D map of the bridge: one free try, then the Supporter Pass. See <a href="/drive/golden-gate-bridge/">the Golden Gate Bridge</a>.</p>' },
		],
	},
	{
		slug: 'toronto',
		name: 'Toronto',
		country: 'Canada',
		title: 'Drive Around Toronto in 3D, Free',
		description: 'Drive downtown Toronto in 3D, free in your browser: streetcars, glass towers and the CN Tower, on the city\'s real streets. Nothing to download, no account.',
		lede: 'Start on the waterfront beside the streetcar tracks, with the glass towers of downtown on both sides.',
		line: 'Beside the streetcars on the waterfront, then up into downtown.',
		ask: 'Yonge Street, Kensington Market',
		start: { name: 'Queens Quay', lat: 43.64028, lon: -79.37917, heading: 246 },
		picture: { file: 'city-toronto.webp', alt: 'City Drive in Toronto: driving beside a streetcar on the waterfront, with glass towers behind' },
		body: [
			{ h: 'A first drive', html: `<p>Streetcars run on the tracks beside you here, as they do in the real city. Go along the water, then turn up any street into downtown, where the towers close in.</p>
		<p>The CN Tower is one of the few landmarks City Drive draws as itself, so you can steer by it from most of the city, or fly up and round it.</p>` },
			{ h: 'Try it in the snow', html: '<p>Press <kbd>N</kbd>, or tap the weather chip on a phone, until it snows. The roads get slippery and stopping takes much longer.</p>' },
		],
	},
	{
		slug: 'new-york',
		name: 'New York',
		country: 'United States',
		title: 'Drive Around New York in 3D, Free',
		description: 'Drive the avenues of Manhattan in 3D, free in your browser: the real street grid with traffic, lights, people and police. Nothing to download, no account.',
		lede: 'Start on Fifth Avenue in Midtown Manhattan, with a wall of towers on both sides and miles of avenue ahead.',
		line: 'Down Fifth Avenue between the towers of Midtown.',
		ask: 'Wall Street, Brooklyn Bridge',
		start: { name: 'Fifth Avenue and 42nd Street', lat: 40.75347, lon: -73.98092, heading: 210 },
		picture: { file: 'city-new-york.webp', alt: 'City Drive in New York: driving down Fifth Avenue in Midtown Manhattan, with traffic lights, blossom and towers on both sides' },
		body: [
			{ h: 'A first drive', html: `<p>Manhattan's grid is the easiest city there is to drive without a map: avenues run up and down the island, streets cross it. Pick an avenue and see how many green lights you can catch, or run the reds and weave through the cross traffic.</p>
		<p>The Statue of Liberty is one of the few landmarks City Drive draws as itself. Type its name in the box below, start there and take off for a look at it from the air. The towers of Midtown have their real place and height from the open map, with made-up walls, and Times Square has no billboards here.</p>` },
			{ h: 'At night', html: '<p>Press <kbd>L</kbd>, or tap the clock chip on a phone, to change the hour. After dark the street lamps, shop fronts and headlights come on, and Midtown is at its best.</p>' },
			{ h: 'New York with real photographs', html: '<p>For the billboards, World Drive also has Google\'s photorealistic 3D map: one free try, then the Supporter Pass. See <a href="/drive/times-square/">Times Square</a>.</p>' },
		],
	},
	{
		slug: 'lisbon',
		name: 'Lisbon',
		country: 'Portugal',
		title: 'Drive Around Lisbon in 3D, Free',
		description: 'Drive over the Ponte 25 de Abril and into Lisbon in 3D, free in your browser. Real streets, hills and trams, with traffic and people. Nothing to download.',
		lede: 'Start high above the Tagus on the Ponte 25 de Abril, between its red cables, with Lisbon behind you.',
		line: 'High over the Tagus on the Ponte 25 de Abril.',
		ask: 'Alfama, Praça do Comércio',
		start: { name: 'the Ponte 25 de Abril', lat: 38.692, lon: -9.1775, at: [ -27.1, 103.5 ], heading: 170 },
		picture: { file: 'city-lisbon.webp', alt: 'City Drive in Lisbon: driving the Ponte 25 de Abril between its red suspension cables, high over the Tagus' },
		body: [
			{ h: 'A first drive', html: `<p>The bridge has its red towers, its cables and its height over the river. Drive south to Almada, or turn round and come down into the city. It looks a lot like the Golden Gate, and City Drive has <a href="/cities/san-francisco/">that one too</a>, if you want to compare them.</p>` },
			{ h: 'The old town', html: '<p>For the opposite of a suspension bridge, type "Alfama" in the box below. The streets there are narrow, steep and bent, on the real shape of Lisbon\'s hills, and a small car or a scooter suits them better than anything fast. Where the map has tram tracks, trams run on them.</p>' },
			{ h: 'Real streets, made-up walls', html: '<p>City Drive takes the streets, the buildings\' outlines and the ground from the open map. It doesn\'t know a building\'s tiles or its colour, so it makes up the walls and windows.</p>' },
		],
	},
	{
		slug: 'vancouver',
		name: 'Vancouver',
		country: 'Canada',
		title: 'Drive Around Vancouver in 3D, Free',
		description: 'Drive downtown Vancouver in 3D, free in your browser: glass towers, the waterfront and mountains behind, on the city\'s real streets. Nothing to download.',
		lede: 'Start downtown among the glass towers, with the harbour a few blocks away and the mountains behind it.',
		line: 'Downtown, the harbour and the mountains behind.',
		ask: 'Granville Island, Kitsilano',
		start: { name: 'West Georgia Street', lat: 49.28335, lon: -123.11939, heading: 315 },
		picture: { file: 'city-vancouver.webp', alt: 'City Drive in Vancouver: driving West Georgia Street behind a bus, with a lawn on one side and glass towers ahead' },
		body: [
			{ h: 'A first drive', html: `<p>City Drive started as a drive round downtown Vancouver before it could build anywhere else. Head for the water, then follow it west to Stanley Park and the <a href="/drive/lions-gate-bridge/">Lions Gate Bridge</a>.</p>` },
			{ h: 'In the rain', html: '<p>It wouldn\'t be Vancouver without it. Press <kbd>N</kbd>, or tap the weather chip on a phone, until it rains: the road turns dark and wet, and the tyres hold less.</p>' },
			{ h: 'Real streets, made-up walls', html: '<p>The streets, the shape of the ground, and the place and height of the buildings come from the open map. Their walls, doors and windows are made up, so you\'ll know the corner but not the shop on it.</p>' },
		],
	},
];
