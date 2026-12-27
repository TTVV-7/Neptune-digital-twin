// World Drive's pages for what people search for rather than for a place or a world by name: driving
// your own street, a driving simulator on a real map, the mini games, cycling indoors. build.js makes
// each into a page at /<slug>/ (docs/world-drive.md, "Pages for what people search for").
//
// slug: its address (with a slash for one under another: 'games/moon-base'); under: the slug of the
// page it's under, for its breadcrumbs; crumb: its name there and in lists; title and description:
// its <title> and meta description (100 to 170 characters); heading: its <h1>, where that's not the
// title; lede: the line under it (HTML); find: true for the box that takes an address and opens City
// Drive there; go: its button, [ label, address ]; picture: one in drive/public/site/, { file, alt };
// body: sections of { h, html }, the html trusted.
//
// Everything here has to be true of the game as it is. What's free is City Drive (built from the open
// map, as often as you like) and the free worlds; the real 3D Earth, Google's map, is one free try and
// then the Supporter Pass. Say which one a page means. Other makers' names are only used to say plainly
// what World Drive isn't.

const FREE = 'City Drive is free, as often as you like, with nothing to download and no account.';

// What City Drive has, for the pages that send people there.
const IN_CITY = `<ul>
			<li><b>Real streets.</b> Roads, buildings, parks, bridges and tunnels where the open map has them, on the real shape of the ground.</li>
			<li><b>People and traffic.</b> People on the pavements, trains where there are tracks and, if you switch them on in the menu, cars that stop for red lights and stop signs.</li>
			<li><b>Things that break.</b> Knock over street furniture, smash windows and find the stunt ramps. Switch the police on in the menu, and they come after you when you do too much damage.</li>
			<li><b>Any hour, any weather.</b> Midday, sunset or midnight with the street lamps lit, in sun, rain, snow or fog.</li>
			<li><b>More than driving.</b> Take off and fly over the roofs, or get out and walk.</li>
		</ul>`;

export const TOPICS = [
	{
		slug: 'drive-anywhere',
		crumb: 'Drive anywhere',
		title: 'Drive Anywhere on Earth: Your Own Street in 3D, Free',
		description: 'Type any address, city or landmark and drive its real streets in 3D, free in your browser. Your own street works too. Nothing to download, no account needed.',
		lede: 'Type a place. World Drive builds its real streets in 3D while you wait, and you drive them. Your own street works too.',
		find: true,
		picture: { file: 'city-street.webp', alt: 'City Drive at night: a red go-kart on a lit city street with two police cars closing in' },
		body: [
			{ h: 'How it works', html: `<p>This is <b>City Drive</b>, World Drive's free way to drive the Earth. Pick a place and your browser fetches the open map of it, then builds the streets, the buildings and the ground as a 3D town you can drive round. A big city can take a minute or so, with a small game to play while it builds.</p>
		<p>${ FREE } It runs in the browser on a computer, a tablet or a phone.</p>` },
			{ h: 'What you can do there', html: IN_CITY },
			{ h: 'Can I drive down my own street?', html: `<p>Yes. Type your address with the town, and pick it from the list. If the search doesn't know your house number, try the street and the town, or paste a latitude and longitude such as <kbd>49.2827, -123.1207</kbd>.</p>
		<p>What you see is only as good as the open map there. In most cities every building is on it. In some towns and villages the roads are there and many houses aren't, so the street can look emptier than the real one. Buildings have the right place and shape, but their colours, doors and windows are made up, so your house won't be painted like your house.</p>` },
			{ h: 'Is there a photorealistic version?', html: `<p>Yes. World Drive can also drive you through Google's photorealistic 3D map, where buildings look like themselves. That map costs World Drive a little for every drive, so everyone gets <b>one free try</b> and after that it comes with the Supporter Pass. Pick a spot on <a href="/">the globe</a> to use yours. <a href="/google-maps-driving-simulator/">How the two compare</a>.</p>` },
			{ h: 'Good places to start', html: `<p>Not sure where to go? Try one of the <a href="/drive/">famous roads, bridges and squares</a>, or leave the planet and <a href="/space/">drive on the Moon or Mars</a>, which are free too.</p>` },
			{ h: 'Is this the WorldDrive game on Steam?', html: '<p>No. World Drive (worlddrive.app) is a browser game with no connection to the game called WorldDrive on Steam. There\'s nothing to install: this site is the whole game.</p>' },
		],
	},
	{
		slug: 'google-maps-driving-simulator',
		crumb: 'Google Maps driving simulator',
		title: 'Google Maps Driving Simulator: Drive the 3D Map',
		heading: 'A driving simulator on Google\'s 3D map',
		description: 'Drive a car through Google\'s photorealistic 3D map in your browser with World Drive. One free try, plus free unlimited driving on the open map anywhere.',
		lede: 'World Drive is a driving game that runs on the real map of the world. Drop a car into Google\'s photorealistic 3D cities, or drive any street on Earth on the open map for free.',
		go: [ 'Pick a place on the globe', '/' ],
		body: [
			{ h: 'Two maps, two ways to drive', html: `<div class="scroll"><table>
			<thead><tr><th></th><th>Real 3D Earth</th><th>City Drive</th></tr></thead>
			<tbody>
				<tr><th>The map</th><td>Google's photorealistic 3D map</td><td>Open map data, OpenStreetMap's included</td></tr>
				<tr><th>What it looks like</th><td>Like flying low over the real city: real walls, real trees</td><td>A clean 3D town with the real streets and building shapes</td></tr>
				<tr><th>Price</th><td>One free try, then the Supporter Pass</td><td>Free, as often as you like</td></tr>
				<tr><th>Traffic, people, police</th><td>Made-up traffic</td><td>All three (traffic and police are switches in the menu)</td></tr>
				<tr><th>Friends, challenges, leaderboards</th><td>Yes</td><td>No</td></tr>
				<tr><th>Best for</th><td>Seeing a famous place as it is</td><td>Driving streets for as long as you want</td></tr>
			</tbody>
		</table></div>
		<p>To start City Drive somewhere, <a href="/drive-anywhere/">type any address</a>.</p>` },
			{ h: 'Can you drive a car inside Google Maps?', html: `<p>Google Maps itself shows you places and gives you directions. It isn't a driving game, and Street View moves you between photographs rather than letting you steer. World Drive takes the 3D map that Google offers to app makers, puts a car on it, and adds the driving: crashes, boosts, drifting, a plane mode and a score.</p>` },
			{ h: 'Does it teach real driving?', html: `<p>No. It's an arcade game. The streets are real, but the handling is made for fun, there are no road signs to obey and nobody marks your parking. It's good for getting a feel for a city before you visit, and no use as driving practice.</p>` },
			{ h: 'Where does the 3D map work best?', html: `<p>Google has modelled the buildings of many big cities, and much of the countryside only as land with pictures draped over it. These places have been checked in the game: <a href="/drive/times-square/">Times Square</a>, <a href="/drive/monaco/">Monaco</a>, <a href="/drive/shibuya-crossing/">Shibuya Crossing</a>, <a href="/drive/golden-gate-bridge/">the Golden Gate Bridge</a> and <a href="/drive/">more</a>.</p>` },
			{ h: 'Is World Drive made by Google?', html: '<p>No. World Drive is an independent game. It isn\'t made, endorsed or sponsored by Google. Google Maps and Google Earth are Google\'s own products and trademarks.</p>' },
		],
	},
	{
		slug: 'virtual-cycling',
		crumb: 'Virtual cycling',
		title: 'Virtual Cycling on Real Roads in Your Browser',
		description: 'Connect a smart trainer over Bluetooth and ride real climbs in 3D, with real gradients and live wind. Runs in the browser, with .FIT files for Strava and Garmin.',
		lede: 'Put your bike on a smart trainer and ride the real world in 3D, straight from the browser. Your power moves the bike, and the hills are the real hills.',
		go: [ 'Open World Drive', '/' ],
		body: [
			{ h: 'What you need', html: `<ul>
			<li><b>The Supporter Pass.</b> Ride mode uses Google's photorealistic 3D map, so it's part of the pass and not free. A 24-hour pass is enough to try it.</li>
			<li><b>A Bluetooth smart trainer or power meter.</b> Heart rate straps connect too.</li>
			<li><b>A browser that can talk to Bluetooth.</b> Chrome or Edge on a computer or an Android phone. On an iPhone or iPad, Safari and Chrome can't connect to a trainer, so use the Bluefy browser.</li>
		</ul>` },
			{ h: 'Routes with real climbs', html: `<ul>
			<li><b>Twin Peaks, San Francisco:</b> 3 km, 202 m up, from the Castro to the top of the city.</li>
			<li><b>Golden Gate to Hawk Hill:</b> 5.8 km, 223 m up, over the bridge and up Conzelman Road.</li>
			<li><b>Lions Gate Bridge, Vancouver:</b> 3.6 km, 72 m up, through Stanley Park to the North Shore.</li>
			<li><b>Cypress Mountain, West Vancouver:</b> 13.4 km, 694 m up, from the highway to the ski hill.</li>
			<li><b>Flagstaff Mountain, Boulder:</b> 9 km, 692 m up, hairpins and all.</li>
		</ul>
		<p>On a route the bike steers itself, and you can see the climbs that are coming. Or ride anywhere else on Earth and steer as you like.</p>` },
			{ h: 'What makes it feel real', html: `<ul>
			<li><b>Your watts, your speed.</b> Speed comes from your power, your weight, the slope and the air. A smart trainer gets harder up the hills.</li>
			<li><b>Live wind.</b> With live weather on, the wind blowing there right now slows you down or helps you along.</li>
			<li><b>Your ride, saved.</b> Finish with a .FIT file you can upload to Strava or Garmin Connect.</li>
		</ul>` },
			{ h: 'What it doesn\'t have', html: `<p>No training plans, structured workouts or organised group races. If those are why you ride indoors, a dedicated cycling app will suit you better. World Drive is for riding somewhere real because you want to see it.</p>` },
		],
	},
	{
		slug: 'games',
		crumb: 'Space games',
		title: 'Free Space Games in Your Browser: Mars, Moon, Ceres',
		heading: 'Free space games on real worlds',
		description: 'Free browser games on real worlds: build a colony on Mars, run a base on the Moon, or play car football in an arena on Ceres. No download.',
		lede: 'Three games inside World Drive, each on real ground mapped by spacecraft. All free, all in the browser.',
		list: [ 'games/mars-tycoon', 'games/moon-base', 'games/ceres-ball' ],
		body: [
			{ h: 'Two more, seen from above', html: '<p><a href="/heist/highway/">Highway Heist</a> is a 2D getaway: drive the haul from one city to the next, dodge the traffic, lose the police, then spend the take on your car. <a href="/heist/">Hometown Heist</a> puts you on the real streets of any town you type. Both are free, in the browser.</p>' },
			{ h: 'And the driving', html: '<p>The first three sit inside a bigger game: <a href="/space/">driving the Moon, Mars and ten more worlds</a>, and <a href="/drive-anywhere/">driving anywhere on Earth</a>.</p>' },
		],
	},
	{
		slug: 'games/mars-tycoon',
		under: 'games',
		crumb: 'Mars Tycoon',
		title: 'Mars Tycoon: Build a Mars Colony, Free Browser Game',
		heading: 'Mars Tycoon: build your own colony',
		description: 'A free Mars colony tycoon in your browser. Build beside Jezero crater, mine ore by smashing rocks, make steel, house colonists and grow from outpost to city.',
		blurb: 'Build a colony near Jezero crater, from one lander to a city.',
		lede: 'You start with a lander, a little money and a truck, close to Jezero crater on the real Mars. What stands there in a month is up to you.',
		go: [ 'Play Mars Tycoon', '/?play=mars-tycoon' ],
		picture: { file: 'mars-tycoon.webp', alt: 'Mars Tycoon: a colony of domes, solar panels and a lander seen from above on Mars' },
		body: [
			{ h: 'How it plays', html: `<ul>
			<li><b>Build from above.</b> Pan and zoom over the colony, pick a building and a plot, and up it goes.</li>
			<li><b>Smash rocks for ore.</b> Drop into the truck, drive out, ram the boulders and haul the ore home.</li>
			<li><b>Set up the chain.</b> Ice becomes water, ore and water become steel, and steel builds everything else. Later come glass, machine parts and electronics.</li>
			<li><b>Bring people.</b> Colonists need homes, oxygen and food. Happy ones pay tax and run the factories.</li>
			<li><b>Watch the weather.</b> A dust storm cuts your solar power.</li>
		</ul>` },
			{ h: 'How long is it?', html: '<p>The first level takes minutes. The last ones take weeks, because the colony keeps working while you\'re away. It\'s made for short visits: come back, spend what it earned, build the next thing.</p>' },
			{ h: 'Is it the real Mars?', html: '<p>The ground is. It\'s built from NASA\'s height maps of the planet, and the colony stands near the ancient lake where the Perseverance rover landed. The colony, the prices and the small rocks are made up. <a href="/mars/jezero/">Read about Jezero</a>, or <a href="/mars/">drive the rest of Mars</a>.</p>' },
			{ h: 'Is it free?', html: '<p>Yes, with nothing to download.</p>' },
		],
	},
	{
		slug: 'games/moon-base',
		under: 'games',
		crumb: 'Moon base',
		title: 'Moon Base Tycoon: Free Idle Game on the Real Moon',
		heading: 'Moon base: an idle tycoon you drive around',
		description: 'Build a Moon base in your browser: greenhouses, ice drills and helium-3 on the real Sea of Tranquillity. It earns while you are away. Free, no download.',
		blurb: 'Greenhouses, ice drills and helium-3 on the Sea of Tranquillity.',
		lede: 'A garage on the Sea of Tranquillity, a car, and a lot of empty Moon. Build the base, let it earn while you\'re away, then drive round and collect.',
		go: [ 'Play Moon base', '/?play=moon-base' ],
		picture: { file: 'moon-base.webp', alt: 'A Moon base in World Drive: greenhouse domes, solar panels and a garage on grey lunar ground' },
		body: [
			{ h: 'How it plays', html: `<ul>
			<li><b>Grow.</b> Greenhouse domes make coins by the hour. Solar panels speed everything up.</li>
			<li><b>Drill.</b> Put an ice drill in a crater, load a tank on the roof of your car and drive it home to sell.</li>
			<li><b>Upgrade.</b> Take buildings from Mk I to Mk V and the base from an outpost to a Moon capital, with a spaceport and rocket launches.</li>
			<li><b>Rise.</b> The base log has 20 goals and a rank to go with them, from cadet to admiral.</li>
		</ul>
		<p>The coins are the game's own, not real money. You spend them on the base, and on rides and looks for the rest of World Drive.</p>` },
			{ h: 'An idle game with a steering wheel', html: '<p>Most idle games are menus. Here you drive to what you built, in a sixth of the Earth\'s gravity, with the Earth hanging in a black sky. The base is a short drive from <a href="/moon/tranquility-base/">Tranquility Base</a>, where Apollo 11 landed in 1969.</p>' },
			{ h: 'Is it free?', html: '<p>Yes. There\'s nothing to download, and <a href="/moon/">the rest of the Moon</a> is free to drive too.</p>' },
		],
	},
	{
		slug: 'games/ceres-ball',
		under: 'games',
		crumb: 'Car ball on Ceres',
		title: 'Car Ball: Free Car Football Game in Your Browser',
		heading: 'Car ball on Ceres',
		description: 'A free car football game in your browser: a giant ball, two goals, a rival car and an arena whose walls and ceiling you can drive on. No download needed.',
		blurb: 'A giant ball, two goals, and walls you can drive up.',
		lede: 'A ball taller than a van, two goals and a rival car, in a glass arena on the dwarf planet Ceres. You have three minutes.',
		go: [ 'Play car ball', '/?play=ceres-ball' ],
		picture: { file: 'ceres-ball.webp', alt: 'Car ball on Ceres: a car chasing a giant white ball across a dark arena floor' },
		body: [
			{ h: 'How it plays', html: `<ul>
			<li><b>Hit it in.</b> Score in the teal goal, keep the ball out of the amber one. Level at the end means the next goal wins.</li>
			<li><b>Drive on the walls.</b> The floor curves up into the walls and on to the ceiling. Keep your speed up and you stick.</li>
			<li><b>Jump twice.</b> Jump, then jump again in the air, or hold a direction to flip into the ball.</li>
			<li><b>Boost.</b> The tank refills by itself, and quicker when you hit the ball.</li>
		</ul>
		<p><kbd>Space</kbd> jump · <kbd>Shift</kbd> boost · <kbd>Q</kbd> or <kbd>E</kbd> power slide · <kbd>G</kbd> leave the arena. On a phone there are buttons on the screen.</p>` },
			{ h: 'Who do you play against?', html: '<p>A car the game drives. It eases off when you\'re losing and pushes when you\'re winning. Switch it off to practise shots on your own. There\'s no online match between players yet.</p>' },
			{ h: 'Why Ceres?', html: '<p>Ceres is the biggest thing in the asteroid belt, and its real gravity is about 3% of the Earth\'s. The arena has its own, stronger gravity so a match has some pace. Press <kbd>G</kbd> to leave it, and <a href="/ceres/">the real Ceres</a> is outside, with jumps that take their time coming down.</p>' },
			{ h: 'Is it free?', html: '<p>Yes, with nothing to download.</p>' },
		],
	},
];
