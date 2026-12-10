// World Drive Build's how-to guides (/build/<slug>/, made by build-pages.js): what people search for
// when they have a site to plan, answered with what Build really does (docs/build.md,
// docs/earthworks.md, docs/equipment.md, docs/cad-import.md, the README's Rows). Every feature named
// here is in the editor; every figure is the editor's own (its defaults and limits) or the
// catalogue's. Nothing made up: no testimonials, no numbers of users, no claims about anyone's
// rules being met. Keep them true when the editor changes.
//
// Each guide: slug (its address), title (the <title>, before " – World Drive Build"), h1, crumb,
// description (100 to 170 characters), lede, body (trusted HTML: sections with h2s), faq ([ question,
// answer ] in plain words, shown on the page and as FAQPage structured data), items (library ids
// shown as "Equipment for this", those with pictures first) and categories (library categories
// linked).

const BUILD = '/build/';

export const GUIDES = [
	{
		slug: 'site-logistics-plan',
		title: 'Site Logistics Plan on a 3D Map of the Real Site',
		h1: 'Make a site logistics plan on a 3D map of the real site',
		crumb: 'Site logistics plan',
		description: 'Draw a construction site logistics plan on a 3D map of the real address: fencing, gates, site trailers, laydown, cranes and waste at real scale, printed to scale.',
		lede: 'A site logistics plan shows how a site will work while it\'s built: where the fence and gates go, where trucks come in, where the offices, toilets, laydown and bins sit, and where the crane stands. World Drive Build lets you draw one on a 3D map of the real address, with the buildings, roads and trees around it, so you can see what fits before anyone gets there.',
		body: `
	<section>
		<h2>Why plan logistics on a 3D map</h2>
		<p>Logistics plans are usually drawn in 2D over a site plan or an aerial photo. That works, but a flat drawing hides things you only notice on site: a neighbour's wall right where the gate swings, a street too narrow for a truck to wait in, a tree over the spot picked for the office trailer. In Build you open the site on Google's photorealistic 3D map and place everything at its real size, so you can walk round it, look from the street, switch to a top-down plan view (<kbd>O</kbd>) and measure.</p>
		<p>Everything you place is a real-scale model from the <a href="/build/library/">equipment library</a>: more than {{ITEMS}} trucks, machines, trailers, containers, fences, barriers, signs and site services, each with its length, width and height.</p>
	</section>
	<section>
		<h2>How to draw a site logistics plan, step by step</h2>
		<ol class="steps">
			<li><b>Find the site.</b> On <a href="/build/">World Drive Build</a>, type the address and pick the result. The editor opens on the 3D map there. No address yet? Start on a blank site instead: plain ground with a metre grid, north up.</li>
			<li><b>Mark out the zones.</b> Under <i>Tools</i> in the library (<kbd>L</kbd>), <b>Laydown area</b> draws a coloured rectangle on the ground with its name, size and a note ("Rebar and formwork"). Its panel (<kbd>P</kbd>) gives its area, perimeter and how many items are inside it. A <b>Flatten area</b> makes a level or graded pad and can be surfaced in gravel, asphalt or concrete.</li>
			<li><b>Fence the boundary and set the gates.</b> Pick <a href="/build/library/fence-panel/">temporary fence panels</a> and use <b>Row</b> to draw the fence line: click the corners and the panels are placed end to end, 10 ft apart, sharing a foot at each joint. Add gates, hoarding or barriers where they're needed (<a href="/build/site-fencing-traffic-plan/">the fencing and traffic guide</a> has more).</li>
			<li><b>Place the site compound.</b> <a href="/build/library/site-trailers-containers/">Site office trailers, welfare units and containers</a> come at their real sizes, from an 8 × 20 ft office to a 24 × 60 ft double-wide, with their stairs. Add <a href="/build/library/site-services/">toilets, wash stations and signs</a>.</li>
			<li><b>Position the crane.</b> A tower crane shows its reach circle and tail swing on the ground; mobile cranes are set up for work with their outriggers out. See <a href="/build/crane-placement/">crane placement</a>.</li>
			<li><b>Check deliveries.</b> Place the trucks you expect, from a pickup to a tri-tri or a lowboy with an excavator on it, at the gate and in the street to see if they fit. You can also get into a vehicle (<kbd>V</kbd>) and drive it round as a rough check; it isn't a swept-path analysis.</li>
			<li><b>Plan waste and the environment.</b> <a href="/build/library/waste/">Roll-off bins and skips</a>, concrete washouts, silt fence and a stabilized construction entrance from <a href="/build/library/environmental-erosion-control/">environmental and erosion control</a>.</li>
			<li><b>Mark it up.</b> Dimensions, arrows and notes (red for hazards, amber for caution, blue for information). Put phases on drawing layers in the Show panel and switch them on and off, and lock what's settled.</li>
			<li><b>Print it and share it.</b> <b>Print</b> makes a PDF at a true scale (1:50 to 1:1000 on A3, A1, Arch D or Tabloid) with a title block, north arrow and scale bar. With the Supporter Pass or Build Pro you can send a view-only link that opens without an account.</li>
		</ol>
	</section>
	<section>
		<h2>Tips for a plan that works on the day</h2>
		<ul>
			<li><b>Measure, don't guess.</b> <kbd>M</kbd> measures a distance, a path, an area or an offset, and snaps to corners and edges of what's placed, so you can check a gate opening or the gap between a trailer and the fence.</li>
			<li><b>Bring in the drawings.</b> Lay the architect's or surveyor's site plan over the map as a DXF, DWG or vector PDF and trace over it (<a href="/build/dwg-viewer-online/">how</a>).</li>
			<li><b>Remember when the map was made.</b> Google's 3D map shows the place as it was captured, which may not be how it is today. Press <kbd>B</kbd> to flip between the site as captured and your plan.</li>
			<li><b>Think in stages.</b> A plan for the dig looks different from one for the frame. Copy and paste a layout, or keep each stage on its own drawing layer.</li>
		</ul>
	</section>
	<section>
		<h2>What it is, and isn't</h2>
		<p>Build is a planning aid: a fast way to work out and show where things go. It doesn't check a plan against your local rules, permits or a site's engineering, and its sizes are for planning, so check the real equipment's dimensions before you rely on a tight fit.</p>
	</section>`,
		faq: [
			[ 'Is World Drive Build free?', 'You can start free: sign in with Google for one saved project, 35 everyday items (fence panels, barriers, cones, site trailers, a container, toilets, bins, a pickup, a dump truck and a few earthmoving machines) and 15 3D map views a month. World Drive\'s Supporter Pass adds the whole library and sets, 5 projects, 50 map views a month and share links; Build Pro adds more.' ],
			[ 'Can I print a site logistics plan to scale?', 'Yes. Print makes a PDF at a true scale, from 1:50 to 1:1000, on A3, A1, Arch D or Tabloid paper, with a title block, a north arrow, a scale bar and any sections you pick. 10 m at 1:100 measures 100 mm on the page.' ],
			[ 'Can I use my own site plan drawing?', 'Yes. Import a DXF, a DWG (converted to DXF for you) or a vector PDF and it is laid over the map as an underlay, with its layers, so you can plan and trace over it.' ],
			[ 'What if the site has no address yet?', 'Start on a blank site: plain ground with a metre grid and north up, flat or on a gentle slope. Everything else works the same, and you can move the project to a real address later.' ],
			[ 'Who can see my plan?', 'Projects are saved to your account. With the Supporter Pass or Build Pro you can share a view-only link; whoever opens it needs no account and can\'t change anything.' ],
		],
		items: [ 'office-trailer-10x40', 'container-20', 'porta-potty', 'fence-panel', 'rolloff-20', 'tower-crane', 'dump-truck-tandem', 'light-tower' ],
		categories: [ 'Site trailers & containers', 'Barriers & fencing', 'Site services', 'Waste', 'Vehicles' ],
	},
	{
		slug: 'dwg-viewer-online',
		title: 'Open DWG, DXF and PDF Drawings on a 3D Site Map',
		h1: 'Open DWG, DXF and PDF drawings on the real site, online',
		crumb: 'DWG, DXF and PDF on the map',
		description: 'Open a DWG, DXF or vector PDF site drawing in your browser and lay it over a 3D map of the real site, with its layers, snaps and scale. No CAD software to install.',
		lede: 'World Drive Build opens AutoCAD drawings in your browser and lays them over a 3D map of the site they\'re for. Bring in a site plan, a survey or a services layout as a DXF, a DWG or a PDF plotted from CAD, line it up with the real place, and plan over it.',
		body: `
	<section>
		<h2>What it does (and what it doesn't)</h2>
		<p>A drawing comes in as an <b>underlay</b>: its lines are drawn on the 3D map, under what you place, draped over the ground or flat at a level. Each of its layers becomes a layer you can switch off, lock or recolour, and its corners and lines can be snapped to, so excavations, trenches, fences and dimensions can be drawn straight over it.</p>
		<p>It's a way to see a drawing on the real site, not a CAD editor: you don't change the drawing's own lines, and nothing is written back to your file. It's for checking a design against what's really there and planning the work around it.</p>
	</section>
	<section>
		<h2>The formats it reads</h2>
		<ul>
			<li><b>DXF</b>, AutoCAD's open format: ASCII DXF from R12 on (in AutoCAD, <i>Save As &gt; AutoCAD 2018 DXF</i>). A binary DXF is refused.</li>
			<li><b>DWG</b>, AutoCAD's own format: you need to be signed in. A DWG is converted to DXF on World Drive's server by a third-party conversion service (CloudConvert, or Autodesk's cloud), which takes up to a minute, and then opens like any DXF. A file can be up to 50 MB. New conversions have a daily limit for each account and for everyone together, counted per UTC day; converting the same file again comes back at once and isn't counted. If conversion isn't available, the editor says so and how to save the drawing as DXF instead.</li>
			<li><b>Vector PDF</b>: a sheet plotted to PDF from CAD, with real linework. You give its scale (1:100 to start, or an imperial scale such as 1/4" = 1'-0"), and its first page is read. A scanned or raster PDF has no lines to read and is refused, as is an encrypted one.</li>
		</ul>
	</section>
	<section>
		<h2>How to put a drawing on the site</h2>
		<ol class="steps">
			<li><b>Open the site.</b> Find its address on <a href="/build/">World Drive Build</a>, or open your project.</li>
			<li><b>Import the file.</b> Open the library (<kbd>L</kbd>) and press <b>Import</b>, or drop the file anywhere on the page.</li>
			<li><b>Check the import card.</b> It shows a preview in the drawing's colours, its <b>units</b> (read from the drawing, or guessed from its size, and changeable later), <b>where it goes</b> (its middle in the middle of the view, its coordinates as metres east and north of the site point for a drawing surveyed from it, or a point of it on the site point), its <b>turn</b>, whether it's <b>draped on the ground</b> or <b>flat at a level</b>, and its <b>layers</b>, to untick what you don't need.</li>
			<li><b>Line it up.</b> Its panel (<kbd>P</kbd>) sets the units, scale and base point, picks a base point on the drawing, and zooms to it. <b>Replace drawing</b> swaps in a revision, keeping its layers' colours and states.</li>
			<li><b>Plan over it.</b> Object snaps find its endpoints, midpoints, centres and crossings ("Endpoint: plan · C-PIT"), so a pit or a trench traced over it lands on its lines.</li>
			<li><b>Print it.</b> On a print sheet its lines and text are vectors in their layers' colours, under the plan.</li>
		</ol>
	</section>
	<section>
		<h2>Getting a drawing ready</h2>
		<ul>
			<li><b>Bind xrefs</b> first, or they won't be in the file.</li>
			<li><b>Make it smaller.</b> A project keeps a drawing to about 750 kB, simplified to the millimetre; a big one loses hatch outlines first, then text, then detail, and says so. Freeze or delete layers you don't need, <code>PURGE</code> and <code>OVERKILL</code>, or <code>WBLOCK</code> just the part you need.</li>
			<li><b>3D solids, surfaces and meshes</b> aren't drawn; <code>FLATSHOT</code> or explode them to lines if you need them.</li>
			<li><b>No AutoCAD?</b> The free ODA File Converter, LibreCAD, DraftSight, BricsCAD and most CAD programs save DXF.</li>
		</ul>
	</section>
	<section>
		<h2>Your files</h2>
		<p>What's saved with the project is the underlay made from the drawing, never the DWG itself. A DWG is sent to the conversion service through World Drive's server, without your name or account, and deleted there once it's converted; the converted DXF is kept for 30 days by a fingerprint of the file, not with your account, so the same file isn't converted twice. The <a href="/build/privacy/">Privacy Policy</a> has the details.</p>
		<p>Next: lay out the <a href="/build/site-logistics-plan/">site logistics</a> or the <a href="/build/earthworks-stockpile-layout/">earthworks</a> over the drawing.</p>
	</section>`,
		faq: [
			[ 'Can I open a DWG file without AutoCAD?', 'Yes. Sign in and import the DWG: it is converted to DXF by a third-party conversion service and opened on the map in your browser. Conversions take up to a minute, files can be up to 50 MB, and there is a daily limit on new conversions.' ],
			[ 'Can I edit the DWG in World Drive Build?', 'No. The drawing is shown as an underlay to plan over: you can switch its layers off, lock them, recolour them and snap to its lines, but its own lines aren\'t edited and nothing is written back to your file.' ],
			[ 'Which DXF files work?', 'ASCII DXF from R12 on, as AutoCAD writes with Save As DXF. Binary DXF is refused. 3D solids, surfaces and meshes aren\'t drawn, and xrefs need to be bound first.' ],
			[ 'Can I import a scanned PDF?', 'No. A PDF has to be plotted from CAD with vector linework. A scanned or raster page has no lines to read, and an encrypted PDF is refused too.' ],
			[ 'Is my drawing kept?', 'The project keeps the underlay made from it. A DWG itself isn\'t saved: it is deleted by the conversion service once converted, and the converted DXF is kept for 30 days by the file\'s fingerprint, not with your account.' ],
		],
		items: [ 'total-station-tripod', 'prism-pole-bipod', 'rotating-laser-tripod', 'gnss-base-station-tripod', 'monitoring-total-station' ],
		categories: [ 'Utilities', 'Site services', 'Shoring' ],
	},
	{
		slug: 'crane-placement',
		title: 'Crane Placement Planning on a 3D Site Map',
		h1: 'Plan where the crane goes, on a 3D map of the site',
		crumb: 'Crane placement',
		description: 'Plan tower and mobile crane positions on a 3D map of the real site: reach circle, tail swing, outrigger room and clearances to the buildings around it. In your browser.',
		lede: 'Where the crane stands decides a lot: what the hook reaches, what the counter-jib swings over, where deliveries wait and how much room the outriggers need. World Drive Build puts the crane on a 3D map of the real site, at its real size, so you can try positions against the buildings and streets around it.',
		body: `
	<section>
		<h2>The cranes in the library</h2>
		<p><a href="/build/library/cranes-lifts/">Cranes &amp; lifts</a> has tower cranes and mobile cranes set up for work, with their booms raised and outriggers out:</p>
		<ul>
			<li><b>An adjustable hammerhead <a href="/build/library/tower-crane/">tower crane</a></b>: its height under the hook (10 to 90 m) and jib working radius (20 to 80 m) are set in its panel, and the mast, counter-jib and counterweights follow. There's also a luffing jib tower crane and a self-erecting tower crane.</li>
			<li><b>Mobile cranes</b>: all-terrain, crawler (lattice boom), rough-terrain and truck cranes, boom trucks, carry-deck cranes and a spider crane, several of them both set up and stowed for travel.</li>
			<li><b>Around the lift</b>: crane mats and outrigger pads, spreader bars, a man basket, a material cage, test water bags, and tower crane mast sections and counterweight blocks laid down.</li>
		</ul>
		<p>Sizes include the boom as it's set up, so place a mobile crane by its carrier or tracks, not by its box.</p>
	</section>
	<section>
		<h2>How to plan a crane position, step by step</h2>
		<ol class="steps">
			<li><b>Open the site</b> on <a href="/build/">World Drive Build</a> and mark the pick and drop points first: a laydown area for deliveries, the footprint of the building, the pour.</li>
			<li><b>Place the crane.</b> From <i>Cranes &amp; lifts</i>, click the tower crane and put it down. Its heading is the way the jib points: turn it with the round handle or <kbd>R</kbd>.</li>
			<li><b>Set it up.</b> In its panel (<kbd>P</kbd>), set the <b>height under hook</b> and the <b>jib working radius</b>. The readouts give the reach area, the tail swing (the counter-jib's radius) and the overall height. <i>Hook radius</i> and <i>hook height</i> move the trolley and hook.</li>
			<li><b>Read the circles.</b> The <b>reach circle</b>, an orange disc on the ground at the working radius, shows what the hook can reach; a fainter ring shows the <b>tail swing</b>. It drapes over the ground and follows the crane as you move it, so you can slide the crane until the circle takes in the picks and the tail stays off the neighbours and the street.</li>
			<li><b>Check heights and clearances.</b> The view cube gives straight elevations (<kbd>1</kbd> to <kbd>6</kbd>), and the Measure tool (<kbd>M</kbd>) reads heights between points snapped to what's placed. A section line cuts a 2D drawing through the crane and whatever is beside it.</li>
			<li><b>Room for a mobile crane.</b> Place the mobile crane set up as it will work and check its outriggers against excavations, kerbs and the street. <b>Offset</b> in the Measure tool gives the distance from a pit's edge to an outrigger. Add crane mats or outrigger pads, and a flatten area for a level crane pad.</li>
			<li><b>Mark it up and share it.</b> Add a note for the exclusion zone, a swing-radius sign from the library, and dimensions; print a sheet to scale or share a view-only link.</li>
		</ol>
	</section>
	<section>
		<h2>Things to check on the real crane</h2>
		<ul>
			<li><b>Capacity.</b> There's no load chart in Build. The reach circle is the jib's radius, not what can be lifted there: check the real crane's chart, with whoever plans the lift.</li>
			<li><b>Foundations and ties.</b> The tower crane stands on a drawn pad, not a designed foundation, tie-in or climbing arrangement. On a slope, set its height by hand (turn off <i>snap to ground</i>).</li>
			<li><b>The map's accuracy.</b> Buildings and ground come from Google's 3D map, which can be off by a few tenths of a metre and shows the place as it was captured. Treat clearances to neighbours as a first check, not a survey.</li>
			<li><b>Overhead lines.</b> Power lines may not show on the map at all; place the library's <a href="/build/library/power-line-goalpost/">overhead power line goalpost</a> or a note where they really run.</li>
		</ul>
		<p>For the rest of the site around the crane, see the <a href="/build/site-logistics-plan/">site logistics plan</a> guide.</p>
	</section>`,
		faq: [
			[ 'Does World Drive Build check crane capacity?', 'No. It shows the crane at real size with its reach circle and tail swing, but there is no load chart. Check what the real crane can lift at a radius on its own chart, with the person planning the lift.' ],
			[ 'Can I change the tower crane\'s height and jib length?', 'Yes. Height under hook goes from 10 to 90 m and the jib working radius from 20 to 80 m. The mast, counter-jib and counterweights are rebuilt to suit, and the reach circle follows.' ],
			[ 'Can I see where the tail swings?', 'Yes. Alongside the reach circle, a fainter ring on the ground marks the tail swing, the radius of the counter-jib, so you can see what it passes over.' ],
			[ 'Are mobile cranes shown with outriggers out?', 'The cranes are set up for work: booms raised and outriggers set, and several are also in the library stowed for travel. Their sizes include the boom, so place them by the carrier or tracks.' ],
			[ 'Can I check the jib clears the buildings next door?', 'As a first check, yes: look at the crane in an elevation from the view cube and measure heights between points on it and the buildings on the map. The map can be off by a few tenths of a metre, so confirm tight clearances on site.' ],
		],
		items: [ 'tower-crane', 'crane-all-terrain', 'crane-crawler', 'crane-rough-terrain-40t', 'crane-truck-50t', 'crane-spider-3t', 'crane-mat-4x16', 'outrigger-pads-4x4' ],
		categories: [ 'Cranes & lifts', 'Material handling' ],
	},
	{
		slug: 'site-fencing-traffic-plan',
		title: 'Site Fencing and Traffic Control Plan on a 3D Map',
		h1: 'Lay out site fencing and traffic control on a 3D map',
		crumb: 'Fencing and traffic plan',
		description: 'Lay out construction fencing, gates, barriers, cones and traffic control signs on a 3D map of the real street, at real scale, with rows that space them for you.',
		lede: 'A fence line, a gate, a row of barriers between people and plant, and the cones and signs on the road outside: World Drive Build lays them out on a 3D map of the real street, placing each panel, barrier and cone at its real size along the lines you draw.',
		body: `
	<section>
		<h2>Rows: fences, barriers and cones along a line</h2>
		<p>Every item in the library can be placed as a <b>Row</b>. Press Row on its card, click points along the ground (corners and all), and double-click or press <kbd>Enter</kbd> to finish; click the first point again to close a loop round a compound. As you draw, the row shows how many copies there are and how long the line is, and for barriers and lock blocks what they weigh in all.</p>
		<ul>
			<li><b>End to end</b>: each copy runs its real length along the line. <a href="/build/library/fence-panel/">Fence panels</a> go 10 ft apart, sharing a foot at each joint as they do on site; barriers and hoarding touch.</li>
			<li><b>Every X m</b>: no further apart than you say. Cones and drums start at 3 m, bollards at 1.5 m and light towers at 30 m. <i>From the ends</i> puts one on every point you clicked (the start and end of a taper) and spaces the rest evenly between.</li>
			<li><b>Line up</b> along the line or across it, and change it all later: drag a row's points, add or remove points, swap the item (a row of barriers becomes lock blocks) or break it apart into single items.</li>
		</ul>
	</section>
	<section>
		<h2>How to lay out the fencing and traffic control</h2>
		<ol class="steps">
			<li><b>Open the street.</b> Find the address on <a href="/build/">World Drive Build</a>. Walk round as a worker, or press <kbd>O</kbd> for a top-down plan view with a metre grid.</li>
			<li><b>Fence the boundary.</b> Draw a row of temporary fence panels, screened fence runs or plywood hoarding along the boundary. Tree protection fence goes round what's being kept.</li>
			<li><b>Set the gates and the entrance.</b> Add a double swing gate, a barrier arm or a turnstile, and a stabilized construction entrance, wheel wash or rumble grid where trucks leave, from <a href="/build/library/barriers-fencing/">barriers &amp; fencing</a> and <a href="/build/library/environmental-erosion-control/">environmental &amp; erosion control</a>.</li>
			<li><b>Keep people and plant apart.</b> Rows of concrete jersey barriers, lock blocks, water-filled barriers or pedestrian barricades, and bollards where vehicles must not go.</li>
			<li><b>Lay out the work zone.</b> From <a href="/build/library/traffic-control/">traffic control</a>: cones, drums, Type III barricades, signs on portable stands, an arrow board or message board trailer, a portable traffic signal or AFAD, flaggers, and a truck-mounted attenuator.</li>
			<li><b>Check lane widths.</b> A dimension (aligned, or linear east-west or north-south) measures a lane or a footway; the Measure tool reads lengths along a path, such as a taper.</li>
			<li><b>Mark it up.</b> Arrows for the way traffic and people go, notes in red for hazards and amber for caution, and each stage of the work on its own drawing layer.</li>
			<li><b>Print or share.</b> A print sheet at 1:100 or 1:200 with a title block, or a view-only link with the Supporter Pass or Build Pro.</li>
		</ol>
	</section>
	<section>
		<h2>Good practice</h2>
		<ul>
			<li><b>Use your local manual for the numbers.</b> Taper lengths, sign spacing and buffer zones come from the traffic control manual where the work is. Build places what you draw; it doesn't work those numbers out or check them.</li>
			<li><b>Check the street as it is.</b> The 3D map shows the place when it was captured: parked cars, street furniture and road markings may have changed.</li>
			<li><b>Show the stages.</b> Before and after (<kbd>B</kbd>) compares the street with and without your work; drawing layers switch each stage on and off.</li>
		</ul>
		<p>Fencing is one part of a full <a href="/build/site-logistics-plan/">site logistics plan</a>; if there's a crane, see <a href="/build/crane-placement/">crane placement</a> too.</p>
	</section>`,
		faq: [
			[ 'Can World Drive Build design a traffic control plan to my local standard?', 'No. It lays out the devices you choose, at real size, where you draw them. Taper lengths, sign spacing and the plan\'s approval come from the traffic control manual and authority where the work is.' ],
			[ 'How do I place a long fence line?', 'Use Row on the fence panel\'s card and click the corners of the line. Panels are placed end to end 10 ft apart, sharing a foot at each joint, and a line that ends where it started closes round the compound.' ],
			[ 'Can I space cones every few metres?', 'Yes. Choose Every X m when drawing a row: cones and drums start at 3 m apart, and From the ends puts one on each point you clicked, such as the start and end of a taper.' ],
			[ 'Does it count the fence panels or barriers?', 'Yes. While you draw a row it shows how many copies there are and how long the line is, and for barriers and lock blocks how much they weigh together.' ],
			[ 'Can I change a fence line after placing it?', 'Yes. Select the row and drag its points, add or remove points, change the spacing, swap the item, or break it apart into single items. Each change can be undone.' ],
		],
		items: [ 'fence-panel', 'jersey-barrier', 'water-barrier', 'barricade-bike-rack', 'traffic-cone', 'traffic-drum', 'arrow-board-trailer', 'barricade-type-3-road-closed' ],
		categories: [ 'Barriers & fencing', 'Traffic control', 'Environmental & erosion control' ],
	},
	{
		slug: 'earthworks-stockpile-layout',
		title: 'Earthworks and Stockpile Layout on the Real Ground',
		h1: 'Plan earthworks and stockpiles on the real ground',
		crumb: 'Earthworks and stockpiles',
		description: 'Dig excavations, grade pads and place stockpiles on a 3D map of the real ground, then read cut, loose volume, tonnes and truck loads. A planning aid, in your browser.',
		lede: 'World Drive Build digs and piles on the ground of the real site, as Google\'s 3D map has it: excavations and trenches, graded pads and stockpiles, with their volumes and truck loads read off as you change them.',
		body: `
	<section>
		<h2>The earthworks tools</h2>
		<p>They're under <i>Tools</i> at the top of the library (<kbd>L</kbd>):</p>
		<ul>
			<li><b>Flatten area</b>: a pad pressed flat or graded: level, following the ground smoothed, one slope, crowned, a swale, terraces, or your own heights at its points, meeting the ground on batters. It can be surfaced in gravel, asphalt or concrete, and fenced.</li>
			<li><b>Excavation</b>: drag a rectangle for the floor of the pit (or draw any shape by its points). It digs 2 m deep to start, its sides sloped out; change the depth, and make the sides sloped, stepped (benched), shored, or different on each side.</li>
			<li><b>Trench</b> and <b>Manhole</b>: services trenches with their boxes, bedding, pipe and spoil pile, and manholes with their rim and invert.</li>
			<li><b>Stockpile</b>: click for a cone of 50 m³, or drag a rectangle for a ridge that fills it.</li>
		</ul>
	</section>
	<section>
		<h2>How to lay out earthworks and stockpiles</h2>
		<ol class="steps">
			<li><b>Open the site</b> on <a href="/build/">World Drive Build</a>. Press <kbd>B</kbd> at any time to flip between the ground as captured and your work.</li>
			<li><b>Make the pad.</b> Draw a flatten area where the building, compound or crane pad goes and pick how the finished ground slopes.</li>
			<li><b>Dig.</b> Draw the excavation's floor, then set its depth and sides in its panel (<kbd>P</kbd>). The panel reads the <b>cut</b> (bank m³, as it was in the ground), the <b>loose</b> volume (×1.25), <b>truck loads</b> (tandem dump loads of 10 m³ loose), the floor and the top of the cut, the area the pit takes up on site.</li>
			<li><b>Put the spoil somewhere.</b> Drag a ridge stockpile big enough for the loose volume and pick its material. Measure's <b>Offset</b> (<kbd>M</kbd>) gives the distance from the pit's edge to the pile.</li>
			<li><b>Bring in the plant.</b> Excavators, loaders, dozers and dump trucks from <a href="/build/library/heavy-equipment/">heavy equipment</a> and <a href="/build/library/vehicles/">vehicles</a>, at real size, to check the room to load and turn.</li>
			<li><b>Cut a section.</b> Draw a section line (A-A) across the dig and open a 2D section drawing to scale, with a vertical exaggeration if you want one.</li>
			<li><b>Print it.</b> Put the plan and its sections on a print sheet at a true scale.</li>
		</ol>
	</section>
	<section>
		<h2>Stockpile materials</h2>
		<p>A stockpile's sides stand at its material's angle of repose, and its panel gives its volume (m³ loose), weight in tonnes, height, base and truck loads. For example, 50 m³ of gravel is a cone about 3.0 m high and 8 m across, weighing 80 t. The figures Build uses:</p>
		<table class="figures">
			<thead><tr><th scope="col">Material</th><th scope="col">Angle of repose</th><th scope="col">Loose density</th></tr></thead>
			<tbody>
				<tr><td>Gravel 20 mm</td><td>37°</td><td>1.6 t/m³</td></tr>
				<tr><td>Sand</td><td>33°</td><td>1.55 t/m³</td></tr>
				<tr><td>Topsoil</td><td>35°</td><td>1.3 t/m³</td></tr>
				<tr><td>Excavated soil</td><td>34°</td><td>1.5 t/m³</td></tr>
				<tr><td>Road base / crushed rock</td><td>38°</td><td>1.7 t/m³</td></tr>
				<tr><td>Riprap</td><td>40°</td><td>1.6 t/m³</td></tr>
				<tr><td>Coal</td><td>38°</td><td>0.85 t/m³</td></tr>
				<tr><td>Potash</td><td>32°</td><td>1.1 t/m³</td></tr>
			</tbody>
		</table>
	</section>
	<section>
		<h2>How far to trust the numbers</h2>
		<ul>
			<li><b>The sums are close.</b> Volumes are worked out on a 0.5 m grid and come within about 1% of the textbook figure for the shape.</li>
			<li><b>The ground is the map's.</b> They're measured from the ground as Google's 3D map has it, which can be off by a few tenths of a metre; over a large area that adds up. Use them for planning, not for quantities you'll be paid on.</li>
			<li><b>Excavations are a planning aid.</b> The slopes, benches and shoring are rules of thumb for laying out a site and talking to suppliers and engineers, with WorkSafeBC's figures flagged. They aren't engineering design or a compliance check: walls and deep or difficult excavations need a professional engineer's design.</li>
		</ul>
		<p>Plan the rest of the site around the dig in a <a href="/build/site-logistics-plan/">site logistics plan</a>, or lay the engineer's drawing under it as a <a href="/build/dwg-viewer-online/">DWG, DXF or PDF</a>.</p>
	</section>`,
		faq: [
			[ 'How accurate are the excavation volumes?', 'The sums come within about 1% of the textbook figure for the shape, but they are measured from Google\'s 3D map of the ground, which can be off by a few tenths of a metre. Use them for planning, not for pay quantities.' ],
			[ 'How are truck loads worked out?', 'The cut is swollen by a quarter (×1.25) to a loose volume and divided into tandem dump truck loads of 10 m³ loose, rounded up. Stockpiles give their truck loads the same way.' ],
			[ 'What materials can a stockpile be?', 'Gravel 20 mm, sand, topsoil, excavated soil, road base or crushed rock, riprap, coal and potash, each with its own angle of repose and loose density, so the pile\'s shape and weight follow.' ],
			[ 'Does it design shoring or check an excavation is safe?', 'No. Sloped, benched and shored sides are shown as a planning aid, with WorkSafeBC\'s figures flagged. Walls and deep or difficult excavations need a professional engineer\'s design.' ],
			[ 'Can I see a cross-section of the dig?', 'Yes. Draw a section line across it and open the section: a 2D drawing to scale of everything the line cuts, which can go on a print sheet beside the plan.' ],
		],
		items: [ 'excavator-20t', 'wheel-loader', 'crawler-dozer-d6', 'dump-truck-tandem', 'articulated-dump-truck', 'tri-tri', 'trench-box-8x20', 'roller-smooth-drum' ],
		categories: [ 'Heavy equipment', 'Vehicles', 'Shoring', 'Dewatering & water treatment' ],
	},
];

export const GUIDE_PATH = slug => `${ BUILD }${ slug }/`;
