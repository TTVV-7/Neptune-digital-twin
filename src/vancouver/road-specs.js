// What each city's own standards ask a new street to be built of, by class: read from the documents
// named here (docs/vancouver.md says how), never from memory or from another city's. They're minimums
// for new work on good ground; what's really under an old street can be anything.
//
// A layer is [ kind, mm, what it's called ], from the top down.

const asphalt = ( mm, what ) => [ 'asphalt', mm, what ];
const base = ( mm, what = 'crushed base' ) => [ 'base', mm, what ];
const subbase = ( mm, what = 'subbase' ) => [ 'subbase', mm, what ];

export const DOCUMENTS = {
	burnaby: { title: 'City of Burnaby Design Criteria Manual, July 2026', at: 'Table 6-11, p. 160', url: 'https://www.burnaby.ca/sites/default/files/acquiadam/2021-08/Engineering%20Design%20Criteria.pdf' },
	westminster: { title: 'City of New Westminster Design Criteria (Bylaw 7142 Schedule B), section 7 revised June 2023', at: 'Table 7.11, p. 7-21', url: 'https://www.newwestcity.ca/media/file/design-criteria' },
	district: { title: 'District of North Vancouver Development Servicing Bylaw 8145, consolidated to December 2025', at: 'Table 5d, p. 83', url: 'https://docs.dnv.org/documents/bylaw-8145.pdf' },
	northvan: { title: 'City of North Vancouver drawing R2S, Road Specifications, May 2019', at: 'R2S', url: 'https://www.cnv.org/-/media/City-of-North-Vancouver/Documents/Development-Application-Resources/Engineering-Standards/General/R2S-Road-Structure-Specifications.ashx' },
	surrey: { title: 'City of Surrey Supplementary Standard Drawings, 2026', at: 'SSD-G.5, PDF p. 163', url: 'https://surrey.ca/sites/default/files/media/documents/Final-SMMCD-2026.pdf#page=163' },
	province: { title: 'BC Ministry of Transportation Technical Circular T-01/15, Pavement Structure Design Guidelines', at: 'Tables 1 and 2, pp. 4 to 7', url: 'https://www2.gov.bc.ca/assets/gov/driving-and-transportation/transportation-infrastructure/engineering-standards-and-guidelines/technical-circulars/2015/t01-15.pdf' },
};

const heavy = [ asphalt( 50, 'surface course' ), asphalt( 100, 'lower course' ), base( 100 ), subbase( 300 ) ];
const flats = [ asphalt( 50, 'surface course' ), asphalt( 75, 'lower course' ), base( 100 ), subbase( 250 ) ];
const main = [ asphalt( 60, 'Superpave surface course' ), asphalt( 100, 'lower course' ), base( 100 ), subbase( 300 ) ];
const back = [ asphalt( 40, 'surface course' ), asphalt( 45, 'lower course' ), base( 100 ), subbase( 250 ) ];
const nw = ( top, low, b, s, what ) => [ asphalt( top, 'upper course' ), asphalt( low, 'lower course' ), base( b, '19 mm crushed base' ), subbase( s, `75 mm ${ what } subbase` ) ];
const dnv = ( top, low, s ) => [ asphalt( top, 'surface course' ), asphalt( low, 'base course' ), base( 150, 'granular base' ), subbase( s, 'granular subbase' ) ];
const cnv = ( top, low, s ) => [ asphalt( top, 'upper course' ), asphalt( low, 'lower course' ), base( 100, '19 mm crushed base' ), subbase( s, '75 mm crushed subbase' ) ];
const srr = ( top, a, low, b, base1, sub, what ) => [ asphalt( top, `upper course, ${ a }` ), asphalt( low, `lower course, ${ b }` ), base( base1, 'crushed granular base, 19 mm stone' ), subbase( sub, `${ what }granular subbase, 75 mm stone` ) ];

// By document, then by class: the layers, what else that class can be built as ([ for what, layers ]),
// and what the document says of the class.
const SPECS = {
	burnaby: {
		'major-arterial': { called: 'Major arterial', layers: main, traffic: '20,000 to 60,000 vehicles a day', width: '13.6 m paved for 4 lanes, 20.2 m for 6' },
		'minor-arterial': { called: 'Minor arterial', layers: main, traffic: '12,000 to 40,000 vehicles a day', width: '13.6 m paved' },
		'major-collector': { called: 'Major collector', layers: flats, sub: 'by multi-family homes', others: [ [ 'commercial, industrial or agricultural', heavy ] ], traffic: '12,000 to 40,000 vehicles a day', width: '13.6 m paved' },
		'minor-collector': { called: 'Minor collector', layers: flats, sub: 'by multi-family homes', others: [ [ 'commercial, industrial or agricultural', heavy ] ], traffic: '1,000 to 5,000 vehicles a day', width: '11.0 m paved' },
		local: { called: 'Local', layers: back, sub: 'residential', others: [ [ 'multi-family', flats ], [ 'commercial or industrial', heavy ] ], traffic: 'under 3,000 vehicles a day', width: '8.5 m paved' },
		lane: { called: 'Lane', layers: back, width: '5.2 m paved' },
	},
	westminster: {
		arterial: { called: 'Arterial', layers: nw( 50, 75, 150, 400, 'crushed' ), others: [ [ 'major arterial or Major Road Network', nw( 50, 100, 150, 500, 'crushed' ) ] ], width: '3.5 m lanes' },
		collector: { called: 'Collector', layers: nw( 40, 60, 125, 300, 'select' ), width: '3.2 to 3.3 m lanes' },
		local: { called: 'Local', layers: nw( 40, 45, 100, 300, 'select' ), width: '3.0 m lanes' },
		lane: { called: 'Lane', layers: nw( 40, 45, 100, 300, 'select' ), width: '6.0 m in all' },
	},
	district: {
		arterial: { called: 'Arterial', layers: dnv( 65, 85, 300 ), width: '3.3 to 3.5 m lanes' },
		collector: { called: 'Collector', layers: dnv( 50, 80, 300 ), traffic: '1,000 to 8,000 vehicles a day', width: '3.3 to 3.5 m lanes' },
		local: { called: 'Local', layers: dnv( 40, 60, 200 ), sub: 'residential', others: [ [ 'commercial or industrial', dnv( 40, 60, 300 ) ] ], traffic: 'under 1,500 vehicles a day', width: '3.0 m lanes, 3.5 m commercial' },
		lane: { called: 'Lane', layers: dnv( 40, 60, 200 ), sub: 'residential', others: [ [ 'commercial or industrial', dnv( 40, 60, 300 ) ] ], traffic: 'under 1,500 vehicles a day', width: '4.5 m one way, 6.0 m two' },
	},
	northvan: {
		arterial: { called: 'Arterial', layers: cnv( 50, 75, 200 ) },
		collector: { called: 'Collector', layers: cnv( 40, 60, 200 ), others: [ [ 'a truck route', cnv( 50, 75, 200 ) ] ] },
		local: { called: 'Local', layers: cnv( 40, 40, 200 ), others: [ [ 'a truck route', cnv( 50, 75, 200 ) ] ] },
		lane: { called: 'Lane', layers: cnv( 35, 40, 100 ), sub: 'residential', others: [ [ 'commercial', cnv( 40, 60, 100 ) ] ] },
	},
	surrey: {
		arterial: { called: 'Arterial', layers: srr( 50, '12.5 mm Superpave', 75, '19 mm Superpave', 150, 250, 'crushed ' ) },
		collector: { called: 'Collector', layers: srr( 40, 'UC#1', 60, 'LC#1', 100, 200, '' ) },
		local: { called: 'Local', layers: srr( 35, 'UC#2', 50, 'LC#2', 100, 200, '' ) },
		lane: { called: 'Lane', layers: srr( 35, 'UC#2', 40, 'LC#2', 100, 100, '' ) },
	},
	province: {
		highway: { called: 'Highway', layers: [ asphalt( 150, 'asphalt, 75 to 150 mm, more on the busiest' ), base( 300, '25 mm crushed base course' ), subbase( 300, 'select granular subbase' ) ] },
	},
};
// Each city (roads.gz's `cities`, by number): the document its classes are in, or, where its own
// hasn't been read, the neighbour's shown in its place and which of its classes stands for each.
const BY = [
	{ from: 'burnaby', instead: 'Vancouver', as: { arterial: 'major-arterial', secondary: 'minor-arterial', collector: 'major-collector', local: 'local', lane: 'lane' } },
	{ from: 'burnaby' },
	{ from: 'westminster' },
	{ from: 'district' },
	{ from: 'northvan' },
	{ from: 'district', instead: 'West Vancouver' },
	{ from: 'surrey' },
];

// What a street of a class ( `key`, one of `city`'s ) is to be built of: { layers, called, others, traffic,
// width, document, instead } or null where no standard says. `instead`: the city whose own standard isn't
// here, so these are its neighbour's, standing in.
export function specOf( city, key ) {

	if ( key === 'highway' ) return { ...SPECS.province.highway, document: DOCUMENTS.province, instead: null };
	const by = BY[ city ];
	const spec = key && by ? SPECS[ by.from ][ by.as ? by.as[ key ] : key ] : null;
	return spec ? { ...spec, document: DOCUMENTS[ by.from ], instead: by.instead ?? null } : null;

}

export const thickness = ( layers, kind = null ) => layers.reduce( ( sum, l ) => sum + ( ! kind || l[ 0 ] === kind ? l[ 1 ] : 0 ), 0 );

// The least cover a new water main needs over it (m), as published; [ m, where it says so ].
export const WATER_COVER = {
	1: [ 1.0, 'Burnaby Design Criteria Manual 3.10' ],
	2: [ 1.0, 'New Westminster Design Criteria, section 5' ],
	3: [ 1.2, 'District of North Vancouver Bylaw 8145, Schedule A' ],
	4: [ 1.0, 'Surrey Design Criteria Manual 3.3.2.4' ],
};
