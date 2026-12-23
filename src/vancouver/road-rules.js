// The rules that go with a street by its class: how fast, how wide, where you may park, which trucks may use
// it, and what it takes to dig it up and put it back. Read from the city's own by-law and standards, each
// rule with the clause it's from; what they don't say is said to be not published, never filled in from
// another city's or from memory (docs/surrey.md says how they were read).
//
// Only for a city whose documents have been read: Surrey, so far. No three.js, for the tests.

const BYLAW = 'https://surrey.ca/city-government/bylaws/13007';
const MANUAL = 'https://www.surrey.ca/sites/default/files/media/documents/Final-DCM-2026.pdf';
const DRAWINGS = 'https://surrey.ca/sites/default/files/media/documents/Final-SMMCD-2026.pdf';
export const RULE_DOCUMENTS = [
	{ title: 'Highway and Traffic By-law 13007, consolidated to April 13, 2026', url: BYLAW },
	{ title: 'Design Criteria Manual 2026', url: MANUAL },
	{ title: 'Supplementary Specifications and Standard Drawings 2026', url: DRAWINGS },
];

// Where a rule's from: [ what to call it, the link ].
const bylaw = at => [ `By-law 13007 ${ at }`, BYLAW ];
const manual = ( at, page ) => [ `Design Criteria ${ at }`, `${ MANUAL }#page=${ page }` ];
const drawing = ( at, page ) => [ at, `${ DRAWINGS }#page=${ page }` ];
// Table 2.2.2 is on two pages.
const TABLE = manual( 'Table 2.2.2', 17 );
const TABLE_2 = manual( 'Table 2.2.2', 18 );

const SPEED = {
	arterial: [ 'New ones are designed for 70 km/h and usually signed 50 or 60 (70 in the Agricultural Land Reserve).', TABLE ],
	collector: [ 'New ones are designed for 60 km/h and usually signed 50. Neighbourhood collectors: 30 at school zones and activated parks.', TABLE ],
	local: [ 'New through locals are designed for 50 km/h and usually signed 50 (30 at school zones and activated parks); limited locals for 30, signed 30.', TABLE ],
};
const SHAPE = {
	arterial: [
		[ 'Traffic to design for: 20,000 vehicles a day, or the city\'s latest count if that\'s more.', TABLE ],
		[ 'Road allowance: 24 to 42 m, with a centre lane or median.', TABLE ],
		[ 'Lanes: 3.3 m at the curb, 3.2 m inside, 3.2 m to turn left.', TABLE_2 ],
		[ 'In the Agricultural Land Reserve, 3.3 m inside too.', manual( 'drawing DCMD-R.4', 173 ) ],
		[ 'Sidewalks: both sides, none in the Agricultural Land Reserve and rural areas (RA, R1).', TABLE ],
	],
	collector: [
		[ 'Traffic to design for: 12,000 vehicles a day for a city collector, 3,000 to 6,000 for a neighbourhood collector, or the city\'s latest count if that\'s more.', TABLE ],
		[ 'Road allowance: 24 m for a city collector, 21 m for a neighbourhood collector.', TABLE ],
		[ 'Pavement 11.4 m wide: two 3.5 m lanes and parking on both sides.', TABLE_2 ],
		[ 'A city collector with its bike lanes on the street has 1.5 m more each side.', manual( 'drawing DCMD-R.2', 171 ) ],
		[ 'Sidewalks: both sides, none in the Agricultural Land Reserve and rural areas (RA, R1).', TABLE ],
	],
	local: [
		[ 'Traffic to design for: 3,000 vehicles a day for a through local, 1,000 for a limited local, or the city\'s latest count if that\'s more.', TABLE ],
		[ 'Road allowance, through local: 18 m (R2, R2-O and R3 zones) or 20 m. Limited local: 17 m (those zones) or 16.5 m (the Agricultural Land Reserve and rural areas).', TABLE ],
		[ 'Pavement: 11.0 m wide by industry and shops, 8.5 m in R2, R2-O and R3 zones, 10.5 m in other residential zones, 6.0 m in the Agricultural Land Reserve and rural areas. Lanes 3 m.', TABLE_2 ],
		[ 'But the drawing has 11.0 m on any 20 m allowance, and the manual says the drawing holds: ask the city.', manual( 'drawing DCMD-R.3', 172 ) ],
		[ 'Sidewalks: both sides of a through local, one side of a limited local in R2, R2-O and R3 zones, none in the Agricultural Land Reserve and rural areas (RA, R1).', TABLE ],
	],
	lane: [ [ 'Allowance 6.0 m with a 5.4 m roadway behind homes; 8.0 m with 7.0 m behind shops and industry.', manual( 'drawing DCMD-R.9', 178 ) ] ],
};
const PARKING = {
	arterial: [ 'Designed with no parking lanes, except in designated transit-oriented development areas: 2.2 m wide, 3.3 m on rapid bus corridors.', TABLE_2 ],
	collector: [ 'Designed with a 2.2 m parking lane each side.', TABLE_2 ],
	local: [ 'Designed with a 2.0 m parking lane each side. The narrow ones haven\'t room for that and two lanes: 8.5 m of pavement leaves 4.5 m between parked cars, and 6.0 m leaves 2.0 m.', TABLE_2 ],
	lane: [ 'Nothing over 6 m long may stop or park in a lane. Nor stop or park across from a driveway, or within 1.5 m either side of that.', bylaw( 'ss. 69, 88(1)' ) ],
};
const SPACING = manual( 'Table 6.5.1', 127 );
const ACCESS = {
	arterial: [
		[ 'No driveway to a home where there\'s another way readily available, unless the city\'s engineer allows it.', bylaw( 's. 81' ) ],
		[ 'Driveways to anything but homes and gas stations: 35 m at least from the next driveway or corner.', bylaw( 's. 81' ) ],
		[ '50 m on new ones designed for 70 km/h.', SPACING ],
		[ 'No traffic calming.', TABLE_2 ],
	],
	collector: [
		[ 'City collector: no driveway to a home (R1 to R6 zones) that can use a local road or a lane. Farms, shops, industry and institutions may have one. Neighbourhood collector: driveways allowed.', manual( '6.5.3', 128 ) ],
		[ '25 m between driveways, and from a corner.', SPACING ],
		[ 'Traffic calming: not on a city collector, allowed on a neighbourhood collector.', TABLE_2 ],
	],
	local: [
		[ 'Driveways allowed. Traffic calming where the city\'s engineer finds it warranted.', TABLE_2 ],
		[ '9 m between driveways, and from a corner.', SPACING ],
	],
	lane: [ [ '9 m between driveways, and from a corner.', SPACING ] ],
};
const PUT_BACK = drawing( 'SSD-G.2', 160 );
const TRENCH = drawing( 'SSD-G.4', 162 );
const REPAIR = drawing( 'Specification 31 23 01, 3.6', 77 );
const FEES = bylaw( 'Schedule B' );
const BUSY = new Set( [ 'arterial', 'collector' ] );
const BACKFILL = { arterial: 'crushed granular subbase', collector: 'select granular subbase', local: 'pit run gravel', lane: 'pit run gravel' };
const OBSTRUCT = { arterial: [ '$615', '$980' ], collector: [ '$615', '$980' ], local: [ '$300', '$400' ] };
const LANE_FEE = { arterial: '$8.00 (off the Major Road Network)', collector: '$5.00', local: '$3.75' };

const TRUCKS = [
	[ 'Not a truck route in the city\'s data.' ],
	[ 'A truck route.' ],
	[ 'A truck route with restrictions: see its signs, and the by-law\'s list.' ],
	[ 'A truck route, and a dangerous goods route.' ],
	[ 'No heavy trucks.' ],
];

// The speed limit where the city's data or its by-law gives one: { kmh, from } or null. (The data has a
// lane's as the street's next to it; the by-law sets every lane's.)
export function speedOf( road ) {

	if ( road.key === 'lane' && road.city === 6 ) return { kmh: 20, from: 'By-law 13007 s. 41(3)' };
	return road.speed ? { kmh: road.speed, from: 'the city\'s data' } : null;

}

// The rules for a street ( RoadIndex's ): [ { title, rules: [ [ text, [ where from, url ] | null ] ] } ], or null
// where its city's haven't been read.
export function rulesOf( road ) {

	if ( road.cityName !== 'City of Surrey' ) return null;
	const { key } = road;
	if ( key === 'highway' ) return [ { title: 'Whose rules', rules: [
		[ 'A provincial highway. The city\'s permits for using a road, oversize and overweight loads, and holding up traffic don\'t cover it.', bylaw( 'ss. 85(3), 86.1(5)' ) ],
		[ 'What the Province asks of work on it isn\'t in here: ask its Ministry of Transportation and Transit.', null ],
	] } ];
	if ( ! SHAPE[ key ] ) return [ { title: 'Whose rules', rules: [ [ 'A private road, or one with no class published: the city\'s rules by class don\'t say.', null ] ] } ];

	const lane = key === 'lane';
	const list = [];
	list.push( { title: 'Speed', rules: lane ? [ [ '20 km/h in any lane.', bylaw( 's. 41(3)' ) ] ] : [
		[ '50 km/h unless signed otherwise.', bylaw( 's. 41' ) ],
		[ '30 km/h where signed: past schools 8 am to 5 pm on school days, past playgrounds dawn to dusk.', bylaw( 'ss. 42, 43' ) ],
		SPEED[ key ],
	] } );
	list.push( { title: 'What a new one has to be', rules: SHAPE[ key ] } );
	if ( ACCESS[ key ].length ) list.push( { title: 'Driveways and calming', rules: ACCESS[ key ] } );
	list.push( { title: 'Parking', rules: [
		PARKING[ key ],
		[ 'No stopping or parking, even to unload, within 5 m of a hydrant; 1.5 m of a driveway or lane entrance; 3 m of a walkway\'s; 6 m of the end of a corner\'s curb; 6 m before a stop sign, signal or flashing beacon; 15 m before or 6 m after a crosswalk away from a corner; 20 m before or 10 m after a bus stop sign; 15 m of a railway crossing. Nor beside or across from a dig, where it blocks traffic.', bylaw( 's. 69' ) ],
		[ '72 hours at most in one place. 24 hours for anything but a passenger vehicle up to 2.2 m high and 6.4 m long, unless the city permits more.', bylaw( 'ss. 70, 88.1' ) ],
		[ 'Commercial vehicles over 5,000 kg licensed weight: not from 7 pm to 7 am, and not at all in a residential district, without the city\'s parking permit ($110 a month each). No trailer left without its truck.', bylaw( 'ss. 88, 88.2, Schedule B' ) ],
	] } );
	list.push( { title: 'Trucks and loads', rules: [
		[ TRUCKS[ road.truck ?? 0 ][ 0 ], [ 'the city\'s road data', 'https://gisservices.surrey.ca/arcgis/rest/services/OpenData/MapServer/151' ] ],
		[ 'Trucks over 11,800 kg licensed weight keep to truck routes, except by the shortest way to a delivery or a job and back, or with a permit.', bylaw( 'ss. 87, 87.4' ) ],
		...[ 1, 2, 3 ].includes( road.truck ) ? [] : [ [ 'As it isn\'t a truck route, in a residential district they can\'t be on it from 7 pm to 7 am, except for work on the street or its utilities and some essential services.', bylaw( 's. 89' ) ] ],
		[ 'Size and weight limits are the Province\'s Commercial Transport Regulations, division 7. Over them needs a permit: oversize $100 a trip, or $500 a year in special cases; overweight has its own.', bylaw( 'ss. 83, 85, Schedule B' ) ],
		[ 'No permit lets you over a limit signed on the street or a bridge.', bylaw( 's. 87.2(3)' ) ],
	] } );
	list.push( { title: 'Digging it up', rules: [
		[ 'A City Road and Right-of-Way Use Permit first: $95, plus $350 for up to 3 inspections and $150 for each re-inspection, before tax. The city may ask for a deposit.', bylaw( 'ss. 84 to 86, Schedule B' ) ],
		OBSTRUCT[ key ] ? [ `A traffic obstruction permit to hold up traffic: ${ OBSTRUCT[ key ][ 0 ] }, or ${ OBSTRUCT[ key ][ 1 ] } under a servicing agreement; closing one direction is $500 and $350 a day, for 14 days at most. Work that reaches a bigger class of road pays that road's. Starting without one doubles it.`, bylaw( 's. 86.1, Schedule B' ) ] : [ 'It takes a traffic obstruction permit to hold up traffic. What that costs on a lane isn\'t published.', bylaw( 's. 86.1' ) ],
		...LANE_FEE[ key ] ? [ [ `Taking up a travel lane to build on a site beside it: ${ LANE_FEE[ key ] } a m² a week, double after 8 weeks.`, FEES ] ] : [],
		[ 'Pavement cut fee on the trench\'s width: $150 a m² if the city repairs it, $40 if you do, $800 at least.', FEES ],
		[ 'Pipe cover 1.0 m at least.', TRENCH ],
		[ 'New storm sewers under a roadway or driveway: 1.2 m, unless the city\'s engineer approves less.', manual( '5.3.2.3', 91 ) ],
		[ 'Trench as wide as the pipe plus 450 to 600 mm, 300 mm above it, and plus 1,000 mm at most at the top. Shored or sloped as WorkSafeBC requires.', TRENCH ],
		[ `From 300 mm above the pipe up to the road's own layers, fill with 75 mm ${ BACKFILL[ key ] }, packed to 95% Modified Proctor.`, TRENCH ],
	] } );
	list.push( { title: 'Putting it back', rules: [
		...BUSY.has( key ) ? [
			[ 'Temporary pavement within 72 hours of digging, with steel plates over it till then.', REPAIR ],
			[ 'Plates need the city\'s permission, a Professional Engineer\'s design, and pinning down.', drawing( 'Specification 31 23 01, 1.8', 75 ) ],
		] : [ [ 'Patched within 5 calendar days of digging, and by the end of each work week. Till then level gravel: 75 mm at least of 19 mm minus, packed to 95% Modified Proctor.', REPAIR ] ],
		[ 'Permanent pavement within 60 days of the patch, once the trench has passed its compaction tests, weather allowing.', REPAIR ],
		[ 'Asphalt to match what was there, no thinner than the layers above and no thicker than 125 mm.', drawing( 'SSD-G.5', 163 ) ],
		[ 'Pave the full width of each lane cut, line to line, or to the edge of the pavement with no lines. A cut straight across: 2.0 m at least along the road.', PUT_BACK ],
		[ 'Cut along the road: 600 mm past each end, and any gap under 3.0 m between patches too. Asphalt under 70 mm thick: mill the lane its full depth.', PUT_BACK ],
		[ 'In an intersection, pave the whole quarter if your cut is 25% or more of it, or old and new cuts together are half or more.', drawing( 'SSD-G.3 and G.2', 161 ) ],
	] } );
	return list;

}
