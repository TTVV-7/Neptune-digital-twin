// Churches, mosques and temples wherever the world map has one, built the way their part of the world builds them: a steeple in New
// England, an onion dome in Bavaria, a battlemented tower in England, twin bell towers in Mexico, pencil minarets in Turkey, stacked
// gables in Thailand. The map gives a footprint and what it is; this finds its nave, its crossing and its front in that, and says what
// stands on it. The big pieces are plain buildings (walls, roofs: build.js), the rest (windows, spires, domes) worship.js draws. Plain sums.

const hash = s => { let h = 2166136261; for ( const c of String( s ) ) h = Math.imul( h ^ c.charCodeAt( 0 ), 16777619 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );
const within = ( lat, lon, a, b, c, d ) => lat > a && lat < b && lon > c && lon < d;

const MOSQUE = /mosque|masjid|mesjid|masd?jed|\bcami(i|si)?\b|\bjam[ie]\b|мечеть|джамия|džamija|xhami|مسجد|جامع|清真寺|মসজিদ|मस्जिद/i;
const CHURCH = /church|chapel|cathedral|basilica|abbey|minster|église|eglise|chapelle|cathédrale|kirche|kapelle|münster\b|\bdom\b|iglesia|capilla|catedral|parroquia|igreja|capela|templo|chiesa|cappella|duomo|pieve|santuario|kerk\b|kościół|kosciol|kaplica|kostel|kostol|crkva|cerkev|cerkiew|biserica|kirke\b|kyrka|kyrkan|kirkko|церковь|церква|храм|собор|часовня|църква|εκκλησ|ναός|άγι|παναγ|教会|성당|교회|教堂|templom/i;
// (Not the church itself: its hall, its office, the priest's house, or the kind that looks like any other hall.)
const BESIDE = /kingdom hall|salle du royaume|\bhall\b|\bcent(re|er)\b|rectory|vicarage|parsonage|office|school|ministr|convent|monaster|presbyt|\bhouse\b|gemeindehaus|pfarrhaus|toilet|parking|garage|museum|youth|seminar|cemetery|fellowship|salvation army/i;

// (Names of other faiths' houses, which are no churches where most are: there's no kind of ours for them there.)
const OTHER = /buddh|taois|hindu|sikh|gurd?wara|gurudwara|mandir|synagogue|shul\b|jewish|jain\b|baha'?i|jamatkhana|kehill|tephil|\bbeth\b|b'?nai|chabad|zen (cent|temple)|vihara|scientolog|masonic|chùa|寺|宮|廟/i;

/** What a building is for worship, from the map's word for it and its name: 'church', 'mosque', 'temple', or null. */
export function faithOf( p, zone ) {

	const name = p[ '@name' ] ?? '', kind = p.class ?? '';
	if ( p.subtype && p.subtype !== 'religious' && ! /^(church|chapel|cathedral|mosque|temple|shrine)$/.test( kind ) ) return null;
	if ( /^(synagogue|monastery|presbytery|convent|library|shelter|school)$/.test( kind ) || BESIDE.test( name ) ) return null;
	if ( ! zone.temple && OTHER.test( name ) && ! CHURCH.test( name ) ) return null;
	if ( kind === 'mosque' || MOSQUE.test( name ) && p.subtype === 'religious' ) return 'mosque';
	if ( /^(church|chapel|cathedral)$/.test( kind ) ) return 'church';
	if ( /^(temple|shrine|pagoda)$/.test( kind ) ) return zone.temple && ! CHURCH.test( name ) ? 'temple' : /templo|church|iglesia/i.test( name ) || ! zone.temple && zone.faith === 'church' && name === '' && ! /^(steeple|quebec)$/.test( zone.church ) ? 'church' : zone.temple ? 'temple' : null;
	if ( p.subtype !== 'religious' ) return null;
	return CHURCH.test( name ) ? 'church' : name && zone.faith !== 'church' && zone.faith !== 'temple' ? null : zone.faith ?? null;

}

/** How churches, mosques and temples are built round a spot, and what a building only called religious is there. */
export function zoneOf( lat, lon ) {

	const at = ( ...box ) => within( lat, lon, ...box );
	// Asia, from the east.
	if ( at( 24, 46, 129.6, 146 ) && ! ( lat > 42.2 && lon < 139 ) ) return { church: 'simple', mosque: 'plain', temple: 'japan', faith: 'temple' };
	if ( at( 33, 43, 124.5, 129.7 ) ) return { church: 'redbrick', mosque: 'plain', temple: 'korea', faith: null };
	if ( at( 5, 19.5, 116.9, 127 ) && ! ( lat < 7 && lon < 119 ) ) return { church: 'mission', mosque: 'malay', temple: 'china', faith: 'church' };
	if ( at( - 11, 7.4, 95, 141 ) ) return { church: 'simple', mosque: 'malay', temple: lon < 114 || lon > 116 ? 'china' : null, faith: 'mosque' };
	if ( at( 8, 23.4, 104.8, 109.6 ) && ( lon > 106.3 || lat > 18 ) ) return { church: 'gothic', mosque: 'plain', temple: 'china', faith: null };
	if ( at( 7.4, 20.5, 98.2, 107.7 ) ) return { church: 'simple', mosque: 'malay', temple: 'thai', faith: null };
	if ( at( 10, 28.5, 92.3, 98.3 ) ) return { church: 'simple', mosque: 'mughal', temple: 'burma', faith: null };
	if ( at( 5, 10, 79.5, 82 ) && ! ( lat > 9 && lon < 79.8 ) ) return { church: 'mission', mosque: 'mughal', temple: 'burma', faith: null };
	if ( at( 20.5, 27, 88.1, 92.6 ) ) return { church: 'simple', mosque: 'mughal', temple: 'nagara', faith: 'mosque' };
	if ( at( 6, 36, 66, 92.6 ) ) return { church: 'simple', mosque: 'mughal', temple: lat < 19 ? 'dravida' : 'nagara', faith: lon < 73.5 && lat > 24.3 ? 'mosque' : null };
	if ( at( 38.8, 43.6, 40.5, 47 ) && ! ( lat < 40.2 && lon < 43.6 ) ) return { church: 'caucasus', mosque: 'plain', temple: null, faith: 'church' };
	if ( at( 25, 45, 44.5, 75 ) && ! ( lat < 30.2 && lon < 50.5 ) && ! ( lat < 26.4 && lon < 57 ) && ! ( lat > 42 && lon < 49 ) ) return { church: 'simple', mosque: 'persian', temple: null, faith: 'mosque' };
	if ( at( 18, 50, 97, 135 ) && ! ( lat > 43 && lon > 131 ) ) return { church: 'simple', mosque: 'plain', temple: 'china', faith: null };
	// The Muslim lands west of there.
	if ( at( 35.8, 42.1, 26, 45 ) && ! ( lat < 37 && lon > 36.7 ) && ! ( lat < 41 && lon < 26.3 ) && ! ( lat > 41.6 && lon < 28 ) && ! ( lat < 36.6 && lon < 28.4 ) ) return { church: 'greek', mosque: 'ottoman', temple: null, faith: 'mosque' };
	if ( at( 26, 37.4, - 13.5, 11.6 ) && ! ( lat > 35.95 && lon < - 1 ) && ! ( lat > 36.1 && lon < - 5 ) ) return { church: 'simple', mosque: 'moor', temple: null, faith: 'mosque' };
	if ( at( 34.4, 35.8, 32.2, 34.7 ) ) return { church: 'greek', mosque: 'ottoman', temple: null, faith: 'church' };
	if ( at( 12, 37.4, 11.6, 60 ) && ! ( lat > 34.3 && lon < 30 ) && ! ( lat < 15 && lon > 36 && lon < 43 ) ) return { church: 'simple', mosque: 'arab', temple: null, faith: 'mosque' };
	// Europe.
	if ( at( 49.8, 61, - 11, 1.85 ) && ! ( lat < 51 && lon > 1.45 ) ) return { church: 'parish', mosque: 'plain', temple: 'nagara', faith: 'church' };
	if ( at( 54.5, 72, 4, 31.6 ) && ! ( lat < 59.9 && lon > 20 ) && ! ( lat < 54.9 && lon < 14 ) && ! ( lat > 59 && lat < 60.4 && lon > 27.8 ) ) return { church: 'nordic', mosque: 'plain', temple: null, faith: 'church' };
	if ( at( 34.5, 41.75, 19.5, 28.4 ) ) return { church: 'greek', mosque: 'ottoman', temple: null, faith: 'church' };
	if ( at( 41.2, 48.3, 20.3, 30 ) && ! ( lat > 46.2 && lon < 21.5 ) ) return { church: 'balkan', mosque: 'ottoman', temple: null, faith: 'church' };
	if ( at( 41, 82, 23.4, 180 ) && ( lon > 27.4 || lat > 47.8 && lat < 51.6 ) ) return { church: 'orthodox', mosque: 'persian', temple: null, faith: 'church' };
	if ( at( 35.5, 46.4, 6.6, 19 ) && ! ( lat > 45.5 && lon > 13.8 ) && ! ( lat > 45.8 && lon < 8 ) && ! ( lat > 43.6 && lat < 44 && lon < 7.6 ) ) return { church: 'italy', mosque: 'ottoman', temple: null, faith: 'church' };
	if ( at( 27, 43.6, - 19, 4.4 ) && ! ( lat > 42.6 && lon > 0 ) ) return { church: 'iberia', mosque: 'moor', temple: null, faith: 'church' };
	if ( at( 45.4, 51.1, 9.4, 23.4 ) ) return { church: 'baroque', mosque: 'ottoman', temple: null, faith: 'church' };
	if ( at( 45.7, 47.7, 6, 9.5 ) ) return { church: 'swiss', mosque: 'plain', temple: null, faith: 'church' };
	if ( at( 50.6, 60, 2.4, 28 ) ) return { church: 'brickgothic', mosque: 'plain', temple: null, faith: 'church' };
	if ( at( 41.3, 51.2, - 5.2, 9.5 ) ) return { church: lat < 44.6 ? 'midi' : 'gothic', mosque: 'plain', temple: null, faith: 'church' };
	// The Americas.
	if ( at( 44.9, 50, - 76, - 66.8 ) ) return { church: 'quebec', mosque: 'plain', temple: null, faith: 'church' };
	const border = lon < - 114.7 ? 32.54 : lon < - 106.5 ? 31.4 : 31.7 - ( lon + 106.5 ) * 0.617;
	if ( lon < - 34 && lon > - 118 && lat < Math.max( 24.4, border ) ) return { church: 'mission', mosque: 'plain', temple: null, faith: 'church' };
	// (The old Spanish south-west: California's missions to El Paso.)
	if ( at( 29, 35.6, - 121.5, - 103.5 ) ) return { church: 'mission', mosque: 'plain', temple: null, faith: 'church' };
	if ( lon < - 30 && lat > 18 ) return { church: 'steeple', mosque: 'plain', temple: null, faith: 'church' };
	if ( at( - 48, - 10, 112, 180 ) || at( - 35, - 22, 16, 33 ) ) return { church: 'parish', mosque: 'plain', temple: null, faith: 'church', young: true };
	return { church: 'simple', mosque: 'plain', temple: null, faith: null };

}

// ---- Its shape ----

const areaOf = ring => { let a = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) a += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return a / 2; };
const inRing = ( ring, x, y ) => { let on = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) on = ! on; } return on; };

/**
 * A footprint's own frame: its nave (the longest full strip along it), its crossing if it has one, a tower that sticks out.
 * u runs from its front to its back, v to its left. All in metres from `at`; null for a shape there's no nave in.
 */
export function shapeOf( ring, { west = false, street = null } = {} ) {

	// Which way it lies: its walls' own direction, by their length.
	let sx = 0, sy = 0;
	ring.forEach( ( [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( u - x, v - y ), a = Math.atan2( v - y, u - x ) * 4; sx += Math.cos( a ) * l * l; sy += Math.sin( a ) * l * l; } );
	const a = Math.atan2( sy, sx ) / 4;
	let dir = [ Math.cos( a ), Math.sin( a ) ];
	const reach = d => { const t = ring.map( q => q[ 0 ] * d[ 0 ] + q[ 1 ] * d[ 1 ] ); return [ Math.min( ...t ), Math.max( ...t ) ]; };
	const r0 = reach( dir ), r1 = reach( [ - dir[ 1 ], dir[ 0 ] ] );
	if ( r1[ 1 ] - r1[ 0 ] > r0[ 1 ] - r0[ 0 ] ) dir = [ - dir[ 1 ], dir[ 0 ] ];
	const lay = d => {

		const left = [ - d[ 1 ], d[ 0 ] ], [ u0, u1 ] = reach( d ), [ v0, v1 ] = reach( left ), mid = ( v0 + v1 ) / 2, at = [ d[ 0 ] * u0 + left[ 0 ] * mid, d[ 1 ] * u0 + left[ 1 ] * mid ];
		return { dir: d, left, at, long: u1 - u0, wide: v1 - v0 };

	};
	let f = lay( dir );
	if ( f.wide < 3 || f.long > 170 ) return null;
	const cells = f => {

		const step = Math.max( 0.5, f.long / 90 ), nu = Math.round( f.long / step ), nv = Math.max( 2, Math.round( f.wide / step ) ), du = f.long / nu, dv = f.wide / nv, on = new Uint8Array( nu * nv );
		for ( let i = 0; i < nu; i ++ ) for ( let j = 0; j < nv; j ++ ) { const u = ( i + 0.5 ) * du, v = ( j + 0.5 ) * dv - f.wide / 2; if ( inRing( ring, f.at[ 0 ] + f.dir[ 0 ] * u + f.left[ 0 ] * v, f.at[ 1 ] + f.dir[ 1 ] * u + f.left[ 1 ] * v ) ) on[ i * nv + j ] = 1; }
		return { nu, nv, du, dv, on };

	};
	const wideAt = ( g, i ) => { let n = 0; for ( let j = 0; j < g.nv; j ++ ) n += g.on[ i * g.nv + j ]; return n * g.dv; };
	let g = cells( f );
	// Which end's its front: not the one that narrows to an apse; or the west one, in Europe; or the one on the street.
	const end = k => { const n = Math.max( 1, Math.round( g.nu * 0.06 ) ); let w = 0; for ( let i = 0; i < n; i ++ ) w += wideAt( g, k ? g.nu - 1 - i : i ); return w / n; };
	const e0 = end( 0 ), e1 = end( 1 ), corners = k => ring.filter( q => { const u = ( q[ 0 ] - f.at[ 0 ] ) * f.dir[ 0 ] + ( q[ 1 ] - f.at[ 1 ] ) * f.dir[ 1 ]; return k ? u > f.long * 0.82 : u < f.long * 0.18; } ).length;
	let back = null;
	if ( corners( 0 ) >= 7 && corners( 0 ) > corners( 1 ) + 1 && e0 < e1 ) back = 0; else if ( corners( 1 ) >= 7 && corners( 1 ) > corners( 0 ) + 1 && e1 < e0 ) back = 1;
	if ( back === null && west && Math.abs( f.dir[ 0 ] ) > 0.45 ) back = f.dir[ 0 ] > 0 ? 1 : 0;
	if ( back === null && street ) { const d0 = street( f.at[ 0 ], f.at[ 1 ] ), d1 = street( f.at[ 0 ] + f.dir[ 0 ] * f.long, f.at[ 1 ] + f.dir[ 1 ] * f.long ); back = d0 <= d1 ? 1 : 0; }
	if ( back === 0 ) { f = lay( [ - f.dir[ 0 ], - f.dir[ 1 ] ] ); g = cells( f ); }
	// The nave: the rows that are full for most of its length, the widest run of them.
	const rows = Array.from( { length: g.nv }, ( _, j ) => { let n = 0; for ( let i = 0; i < g.nu; i ++ ) n += g.on[ i * g.nv + j ]; return n / g.nu; } );
	let best = null;
	for ( const share of [ 0.7, 0.58 ] ) {

		for ( let j = 0; j < g.nv; j ++ ) { if ( rows[ j ] < share ) continue; let k = j; while ( k + 1 < g.nv && rows[ k + 1 ] >= share ) k ++; if ( ! best || k - j > best[ 1 ] - best[ 0 ] ) best = [ j, k ]; j = k; }
		if ( best && ( best[ 1 ] - best[ 0 ] + 1 ) * g.dv > Math.max( 3, f.wide * 0.3 ) ) break;

	}
	if ( ! best || ( best[ 1 ] - best[ 0 ] + 1 ) * g.dv < 2.8 ) return null;
	const [ j0, j1 ] = best, full = i => { let n = 0; for ( let j = j0; j <= j1; j ++ ) n += g.on[ i * g.nv + j ]; return n >= ( j1 - j0 + 1 ) * 0.92; };
	let i0 = 0, i1 = g.nu - 1;
	while ( i0 < i1 && ! full( i0 ) ) i0 ++;
	while ( i1 > i0 && ! full( i1 ) ) i1 --;
	const v0 = j0 * g.dv - f.wide / 2, v1 = ( j1 + 1 ) * g.dv - f.wide / 2, u0 = i0 * g.du, u1 = ( i1 + 1 ) * g.du;
	if ( u1 - u0 < 4 ) return null;
	let area = 0; for ( const c of g.on ) area += c; area *= g.du * g.dv;
	const nave = { u0, u1, v0, v1, w: v1 - v0, l: u1 - u0, v: ( v0 + v1 ) / 2 };
	// Its crossing: columns that go right across, a good deal wider than the nave is.
	let cross = null;
	if ( f.wide > nave.w * 1.3 ) { let run = null; for ( let i = i0; i <= i1 + 1; i ++ ) { if ( i <= i1 && wideAt( g, i ) > Math.max( f.wide * 0.86, nave.w * 1.25 ) ) { run ??= i; continue; } if ( run !== null ) { const l = ( i - run ) * g.du; if ( l > 3 && l < nave.l * 0.55 && ( ! cross || l > cross.u1 - cross.u0 ) ) cross = { u0: run * g.du, u1: i * g.du, v0: - f.wide / 2, v1: f.wide / 2 }; run = null; } } }
	// A tower that sticks out of the front: a square of its own before the nave.
	let tower = null;
	if ( u0 > 2.6 && u0 < 13 ) {

		let lo = Infinity, hi = - Infinity, n = 0;
		const i = Math.floor( i0 / 2 ); for ( let j = 0; j < g.nv; j ++ ) if ( g.on[ i * g.nv + j ] ) { lo = Math.min( lo, j ); hi = Math.max( hi, j ); n ++; }
		const w = n * g.dv;
		if ( n === hi - lo + 1 && w > 2.6 && w < 13 && w < u0 * 2.4 && u0 < w * 1.9 ) { const s = Math.min( w, u0 ), v = ( lo + hi + 1 ) / 2 * g.dv - f.wide / 2; tower = { u: u0 - s / 2, v, s }; }

	}
	// What's left behind it on its line: the choir, or an apse.
	let choir = null;
	if ( f.long - u1 > 2.6 ) {

		const i = Math.min( g.nu - 1, i1 + 1 + Math.floor( ( g.nu - 1 - i1 ) * 0.5 ) ), jm = Math.round( ( j0 + j1 ) / 2 );
		if ( g.on[ i * g.nv + jm ] ) { let a = jm, b = jm; while ( a > 0 && g.on[ i * g.nv + a - 1 ] ) a --; while ( b < g.nv - 1 && g.on[ i * g.nv + b + 1 ] ) b ++; const w = ( b - a + 1 ) * g.dv; if ( w > 2.4 && w <= nave.w * 1.02 ) choir = { u0: u1, u1: f.long, v0: a * g.dv - f.wide / 2, v1: ( b + 1 ) * g.dv - f.wide / 2 }; }

	}
	// Where its own wall is, on a line down its length at v: the first there from the front (or the last, from the back).
	const wall = ( v, back = false ) => {

		let best = back ? - Infinity : Infinity;
		ring.forEach( ( q, i ) => {

			const n = ring[ ( i + 1 ) % ring.length ], to = q => [ ( q[ 0 ] - f.at[ 0 ] ) * f.dir[ 0 ] + ( q[ 1 ] - f.at[ 1 ] ) * f.dir[ 1 ], ( q[ 0 ] - f.at[ 0 ] ) * f.left[ 0 ] + ( q[ 1 ] - f.at[ 1 ] ) * f.left[ 1 ] ], [ ua, va ] = to( q ), [ ub, vb ] = to( n );
			if ( ( va > v ) === ( vb > v ) ) return;
			const u = ua + ( ub - ua ) * ( v - va ) / ( vb - va ); best = back ? Math.max( best, u ) : Math.min( best, u );

		} );
		return Number.isFinite( best ) ? best : back ? u1 : u0;

	};
	return { ...f, nave, cross, choir, tower, area, wall, fill: area / ( f.long * f.wide ) };

}

// ---- What's built on it ----

const WHITE = 0xf3f1ea, GILT = 0xd9a73a, LEAD = 0x8c969b, COPPER = 0x7fae9c, SLATE = 0x4b5259, CLAY = 0xa85f45, DARKWOOD = 0x4d382a;
// Each part of the world's churches. walls and trim go together; `eave`: how high its walls are for its nave's width; `tower`: how wide
// for that, how high for its ridge, and what's on top (one of several).
const CHURCHES = {
	steeple: { walls: [ [ 0xf2f1ec, WHITE ], [ 0xf2f1ec, WHITE ], [ 0x96503c, 0xf0ece0 ], [ 0x8a4a3a, 0xf0ece0 ], [ 0xa9a294, 0xd9d3c4 ] ], roofs: [ 0x54585c, 0x5f5a55, 0x474c51 ], pitch: 1.05, eave: [ 0.5, 4.2, 8.5 ], win: 'arch', tower: [ 0.32, 2.6, 5.2, 1.12 ], tops: [ 'steeple', 'steeple', 'steeple', 'battlement', 'steeple' ], cap: [ 0x54585c, WHITE, 0x474c51 ] },
	quebec: { walls: [ [ 0xa39d90, 0xc9c4b7 ], [ 0x98938a, 0xc9c4b7 ], [ 0xf2f1ec, WHITE ] ], roofs: [ 0xb9c0c4, 0xa9443a, 0x8b9498 ], pitch: 1.3, eave: [ 0.55, 5, 11 ], win: 'arch', tower: [ 0.32, 3, 6, 1.15 ], tops: [ 'steeple' ], cap: [ 0xc3cace, 0xb4bbbf ] },
	parish: { walls: [ [ 0x9d9582, 0xb9b2a0 ], [ 0xada591, 0xc6bfad ], [ 0x8f8a7d, 0xb0ab9d ], [ 0xb09a78, 0xc9b89a ] ], roofs: [ 0x5b5f62, 0x6a5a50, 0x565b5e ], pitch: 1.05, eave: [ 0.55, 4, 11 ], win: 'lancet', buttress: true, tower: [ 0.55, 3.4, 8, 1.45 ], tops: [ 'battlement', 'spire', 'battlement', 'broach' ], cap: [ 0x9d9582, 0x6b6f70 ] },
	gothic: { walls: [ [ 0xc3b69c, 0xd9cfba ], [ 0xb5a88f, 0xcfc4ac ], [ 0xcabfa8, 0xddd4c1 ] ], roofs: [ 0x4e565e, 0x59616a, 0x8a5d48 ], pitch: 1.25, eave: [ 0.75, 5, 17 ], win: 'lancet', buttress: true, tower: [ 0.5, 3.4, 8.5, 1.3 ], tops: [ 'spire', 'broach', 'pyramid', 'spire' ], cap: [ 0x4e565e, 0x59616a ] },
	midi: { walls: [ [ 0xcdb992, 0xdccba8 ], [ 0xc4ab82, 0xd8c6a2 ], [ 0xd8c8a6, 0xe5d9bf ] ], roofs: [ 0xb0704f, 0xa96a4c ], pitch: 0.62, eave: [ 0.75, 5, 14 ], win: 'arch', tower: [ 0.42, 3, 6.5, 1.45 ], tops: [ 'pyramid', 'belfry', 'pyramid' ], cap: [ 0xb0704f, 0xc4ab82 ] },
	brickgothic: { walls: [ [ 0x94523d, 0xc9b79a ], [ 0x8a4a38, 0xc4b296 ], [ 0xa05c45, 0xd2c2a6 ] ], roofs: [ 0x9c5a44, 0x51585f, 0x8a5040 ], pitch: 1.3, eave: [ 0.72, 5, 17 ], win: 'lancet', buttress: true, tower: [ 0.5, 3.6, 9, 1.4 ], tops: [ 'spire', 'spire', 'broach', 'pyramid' ], cap: [ 0x51585f, 0x7fa595, 0x5a6066 ] },
	redbrick: { walls: [ [ 0x9a5340, 0xd8d2c4 ], [ 0x8f4b3a, 0xe0dbcf ] ], roofs: [ 0x54585c ], pitch: 1.1, eave: [ 0.6, 5, 13 ], win: 'lancet', tower: [ 0.4, 3.2, 6.5, 1.3 ], tops: [ 'spire' ], cap: [ 0x5b6166, 0x7fa595 ] },
	baroque: { walls: [ [ 0xf0ead8, 0xfaf7ee ], [ 0xe9d29a, 0xf6f0e0 ], [ 0xeadfc6, 0xfaf6ea ], [ 0xe6c9a4, 0xf6efe0 ] ], roofs: [ 0x9c5641, 0xa3604a, 0x6b4a40 ], pitch: 1.1, eave: [ 0.75, 5, 15 ], win: 'arch', tower: [ 0.42, 3.4, 7.5, 1.5 ], tops: [ 'onion', 'onion', 'onion', 'spire' ], cap: [ COPPER, 0x6f9f8d, 0x565b5f, COPPER ] },
	swiss: { walls: [ [ 0xf1eee5, 0xd8d2c4 ], [ 0xe9e4d6, 0xcfc8b8 ] ], roofs: [ 0x8a5444, 0x7a4c3f ], pitch: 1.1, eave: [ 0.65, 4.5, 11 ], win: 'arch', tower: [ 0.4, 3.2, 6, 1.5 ], tops: [ 'spire', 'onion', 'spire' ], cap: [ 0x5a5f63, 0x8a5444, COPPER ] },
	nordic: { walls: [ [ 0xf4f2ec, 0xffffff ], [ 0xf4f2ec, 0xffffff ], [ 0xa3564a, WHITE ], [ 0xe9dcb8, WHITE ] ], roofs: [ 0x45494d, 0x55504c, 0x7d4a3e ], pitch: 1.2, eave: [ 0.6, 4, 11 ], win: 'arch', tower: [ 0.42, 3, 6.5, 1.25 ], tops: [ 'spire', 'steeple', 'spire' ], cap: [ 0x3f4448, 0x7fa595, 0x45494d ] },
	italy: { walls: [ [ 0xdcc7a0, 0xeee2ca ], [ 0xe6d3b0, 0xf2e9d6 ], [ 0xd9b48c, 0xeedfc6 ], [ 0xc9a887, 0xe6d6bd ] ], roofs: [ 0xb06a4a, 0xa96346, 0xb8755a ], pitch: 0.6, eave: [ 0.85, 5.5, 18 ], win: 'arch', front: 'pediment', tower: [ 0.34, 3, 6, 1.75 ], aside: true, tops: [ 'pyramid', 'pyramid', 'cupola' ], cap: [ 0xb06a4a, 0xa96346 ], dome: 0.4 },
	iberia: { walls: [ [ 0xf1ecdf, 0xd2bf98 ], [ 0xcfb88c, 0xe0cfa8 ], [ 0xc4a878, 0xdac596 ], [ 0xf1ecdf, 0xcdb78c ] ], roofs: [ 0xb0704f, 0xa8674a ], pitch: 0.6, eave: [ 0.8, 5, 16 ], win: 'arch', front: 'pediment', tower: [ 0.4, 3.2, 7, 1.7 ], aside: true, tops: [ 'belfry', 'pyramid', 'cupola' ], cap: [ 0xb0704f, 0xa8674a ], dome: 0.3 },
	mission: { walls: [ [ 0xf4efe2, 0xe3c58a ], [ 0xecd08e, 0xf7f3e8 ], [ 0xe6b56e, 0xf6f0e2 ], [ 0xf4efe2, 0xb9604a ], [ 0xd9a08a, 0xf6f0e2 ], [ 0xcdbb98, 0xdfd0b2 ] ], roofs: [ 0xb0704f, 0xa8674a, 0xc4b8a0 ], pitch: 0.55, eave: [ 0.85, 5, 15 ], win: 'arch', front: 'mission', tower: [ 0.3, 2.8, 5.5, 1.5 ], twin: 0.6, tops: [ 'cupola' ], cap: [ 0xf4efe2, 0xd8a048, 0xb9604a, 0x4f86a8 ], dome: 0.75 },
	greek: { walls: [ [ 0xf6f5f0, 0xe6e2d6 ], [ 0xf1ece0, 0xc9a887 ], [ 0xd9c9a6, 0xe9dec4 ] ], roofs: [ 0xb0684a, 0xb87553 ], pitch: 0.6, eave: [ 0.7, 4, 11 ], win: 'arch', tower: [ 0.24, 2, 4, 1.3 ], bellcote: true, tops: [ 'pyramid' ], cap: [ 0xb0684a ], dome: 1, domed: [ 0xb0684a, 0xb87553, 0x3f78b0 ] },
	balkan: { walls: [ [ 0xf2ede0, 0xd9cdb4 ], [ 0xe6d6b4, 0xf4eee0 ], [ 0xc9886a, 0xefe3cc ] ], roofs: [ 0x8f9a9c, 0xa3604a, 0x7fa595 ], pitch: 0.75, eave: [ 0.8, 5, 13 ], win: 'arch', tower: [ 0.36, 3, 5.5, 1.35 ], tops: [ 'cupola', 'steeple' ], cap: [ 0x8f9a9c, 0x7fa595 ], dome: 1, domed: [ 0x8f9a9c, 0x7fa595, 0xa3604a ], cross: 'cross2' },
	caucasus: { walls: [ [ 0xc4a688, 0xd6bda2 ], [ 0xb39a80, 0xcbb59c ], [ 0xd1b894, 0xe0cdb0 ] ], roofs: [ 0x9a7f69, 0xa5604a ], pitch: 0.8, eave: [ 0.8, 5, 13 ], win: 'slit', tower: null, tops: [], cap: [], dome: 1, cone: true },
	orthodox: { walls: [ [ 0xf4f2ec, 0xffffff ], [ 0xf4f2ec, 0xe3d6b4 ], [ 0xe9cf8a, 0xfaf7ee ], [ 0xa9584a, 0xf4f0e6 ], [ 0x9fc0d2, 0xffffff ] ], roofs: [ 0x5f8f78, 0x8c969b, 0x4f7a9a ], pitch: 0.6, eave: [ 0.8, 5, 15 ], win: 'arch', tower: [ 0.42, 3, 7, 1.5 ], tops: [ 'tent', 'tent', 'onions' ], cap: [ 0x5f8f78, 0x4f7a9a, 0x8c969b ], onions: [ GILT, GILT, 0x3b6ea5, 0x4d8a6e ], cross: 'cross2' },
	simple: { walls: [ [ 0xefeadc, 0xffffff ], [ 0xe6d2a8, 0xf6f1e4 ], [ 0xb9a284, 0xd8c8ad ], [ 0xa8604a, 0xe6dccb ] ], roofs: [ 0x9c5a48, 0x7d8a90, 0x6a5a50 ], pitch: 0.75, eave: [ 0.6, 4, 10 ], win: 'arch', tower: [ 0.3, 2.4, 4.5, 1.3 ], bellcote: 0.5, tops: [ 'pyramid' ], cap: [ 0x9c5a48, 0x7d8a90 ] },
};

/**
 * One part of a church the map has in parts (a cathedral, mostly): its walls' and roof's colours, and what's on them.
 * @param ring its footprint (m); floor, top: metres over the ground; rise: how much of that is its roof, of shape `cap`
 * @return { wall, roof, k, things, bare }: `bare` when its roof is among the things (a dome)
 */
export function planPart( ring, faith, zone, { id, floor, top, rise, cap } ) {

	const style = zone[ faith ], c = ( faith === 'church' ? CHURCHES : MOSQUES )[ style ];
	if ( ! c ) return null;
	const [ wall, trim ] = c.walls[ ( id >>> 5 ) % c.walls.length ], roofs = c.roofs ?? c.dome, roof = roofs[ ( id >>> 9 ) % roofs.length ], things = [], area = Math.abs( areaOf( ring ) ), side = Math.sqrt( area ), high = top - rise - floor, ccw = areaOf( ring ) > 0;
	const out = { wall, roof, k: wallOf( wall, faith, style ), things, bare: false };
	if ( /^(dome|onion)$/.test( cap ) && side > 1.6 ) {

		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity; for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		const d = Math.min( x1 - x0, y1 - y0 ), hex = c.domed ? c.domed[ ( id >>> 11 ) % c.domed.length ] : c.dome && c.dome.length ? c.dome[ ( id >>> 9 ) % c.dome.length ] : c.cap?.[ 0 ] ?? COPPER;
		things.push( [ cap === 'onion' ? 'bulb' : 'dome', ( x0 + x1 ) / 2, ( y0 + y1 ) / 2, top - rise - 0.05, 0, d, Math.max( rise, d * 0.3 ), d, hex ] ); out.bare = true;

	}
	if ( high < 3 || area < 5 ) return out;
	const tower = side < 17 && high > side * 1.5, tall = c.win === 'lancet' ? 'lancet' : 'arch';
	ring.forEach( ( a, i ) => {

		const b = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( long < 1.8 ) return;
		const ux = ( b[ 0 ] - a[ 0 ] ) / long, uy = ( b[ 1 ] - a[ 1 ] ) / long, nx = ccw ? uy : - uy, ny = ccw ? - ux : ux, turn = Math.atan2( nx, ny );
		const row = ( what, w, h, y, n ) => { for ( let k = 0; k < n; k ++ ) { const t = ( k + 0.5 ) / n * long; things.push( [ what, a[ 0 ] + ux * t, a[ 1 ] + uy * t, y, turn, w, h, 0.34, trim ] ); } };
		if ( tower ) {

			// (Its bells behind louvres at the top, then a window or two down it.)
			const n = long > 6 ? 2 : 1, w = Math.min( long * ( n > 1 ? 0.26 : 0.44 ), 2.6 ), h = Math.min( high * 0.3, w * 3.4 ); row( 'louvre', w, h, top - rise - h * 1.14, n );
			for ( let y = top - rise - h * 2.5, k = 0; k < 4 && y > floor + 1.5; y -= h * 1.5, k ++ ) row( tall, w * 0.8, h * 0.9, y, n );

		} else {

			const n = Math.max( 1, Math.round( long / 5.6 ) ), w = clamp( long / n * 0.36, 0.7, 2.1 ), h = Math.min( high * 0.6, w * ( tall === 'lancet' ? 4.2 : 2.8 ) ); row( tall, w, h, floor + ( high - h ) * 0.55, n );

		}

	} );
	return out;

}

// What its walls are of, by their paint (walls.js's own): 13 cut stone, 14 brick, 15 painted boards, 16 limewash.
export function wallOf( hex, kind, style ) {

	const r = hex >> 16, g = hex >> 8 & 255, b = hex & 255;
	if ( kind === 'church' && /^(steeple|nordic|simple)$/.test( style ) && ( Math.min( r, g, b ) > 200 || style === 'nordic' ) ) return 15;
	if ( kind !== 'temple' && r - b > 55 && r > g * 1.45 ) return 14;
	return kind === 'temple' || Math.min( r, g, b ) > 185 || r - b > 62 ? 16 : 13;

}

/**
 * One place of worship.
 * @param ring its footprint (m); p the map's own properties; zone zoneOf()'s; high the map's height for it, if it has one
 * @return { masses: [ [ ring, floor, top, hex, roof ] ] (m; the first is its body, on the ground), things: [ [ shape, x, y, up, heading, sx, sy, sz, hex ] ], kind, style }, or null
 */
export function planWorship( ring, p, zone, { high = null, street = null } = {} ) {

	const faith = faithOf( p, zone ), area = Math.abs( areaOf( ring ) ), id = hash( p.id ?? `${ ring[ 0 ] }` );
	if ( ! faith || area < 24 || area > 9000 ) return null;
	const style = zone[ faith ];
	if ( ! style ) return null;
	const s = shapeOf( ring, { west: faith === 'church' && ! /^(steeple|quebec|mission|simple)$/.test( style ), street } );
	if ( ! s ) return null;
	const { nave } = s, masses = [], things = [];
	const spot = ( u, v ) => [ s.at[ 0 ] + s.dir[ 0 ] * u + s.left[ 0 ] * v, s.at[ 1 ] + s.dir[ 1 ] * u + s.left[ 1 ] * v ];
	const head = ( du, dv ) => Math.atan2( s.dir[ 0 ] * du + s.left[ 0 ] * dv, s.dir[ 1 ] * du + s.left[ 1 ] * dv );
	const block = ( u0, u1, v0, v1 ) => [ spot( u0, v0 ), spot( u1, v0 ), spot( u1, v1 ), spot( u0, v1 ) ];
	const mass = ( ring_, floor, top, hex, roof = null ) => masses.push( [ ring_, floor, top, hex, roof ] );
	// (A shape's own z is the way it faces: out of the wall it's on.)
	const put = ( shape, u, v, up, sx, sy, sz, hex, face = [ - 1, 0 ] ) => { const [ x, y ] = spot( u, v ); things.push( [ shape, x, y, up, head( ...face ), sx, sy, sz, hex ] ); };
	const pick = list => list[ ( id >>> 5 ) % list.length ], also = ( list, k ) => list[ ( id >>> k ) % list.length ];
	const kit = { ring, area, id, s, nave, spot, block, mass, put, pick, also, high, things, p };
	( faith === 'church' ? church : faith === 'mosque' ? mosque : temple )( kit, style, zone );
	return masses.length ? { masses, things, kind: faith, style } : null;

}

// Windows along each of a footprint's own walls: `what` shape, how wide and high, how far apart, from how high up. Between them `post`.
function windows( { ring, s, things }, { what, w, h, sill, every, hex, post = null, skip = null } ) {

	const ccw = areaOf( ring ) > 0;
	ring.forEach( ( a, i ) => {

		const b = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( long < Math.max( 2.4, w * 1.7 ) ) return;
		const ux = ( b[ 0 ] - a[ 0 ] ) / long, uy = ( b[ 1 ] - a[ 1 ] ) / long, nx = ccw ? uy : - uy, ny = ccw ? - ux : ux, turn = Math.atan2( nx, ny ), n = Math.max( 1, Math.round( long / every ) );
		const front = nx * - s.dir[ 0 ] + ny * - s.dir[ 1 ] > 0.8;
		for ( let k = 0; k < n; k ++ ) { const t = ( k + 0.5 ) / n * long, x = a[ 0 ] + ux * t, y = a[ 1 ] + uy * t; if ( skip?.( x, y, front ) ) continue; things.push( [ what, x, y, sill, turn, w, h, 0.34, hex ] ); }
		if ( post && ! front && long > every * 1.4 ) for ( let k = 0; k <= n; k ++ ) { const t = clamp( k / n * long, 0.35, long - 0.35 ); things.push( [ 'buttress', a[ 0 ] + ux * t, a[ 1 ] + uy * t, - 0.6, turn, post.w, post.h + 0.6, post.d, post.hex ] ); }

	} );

}

function church( kit, style, zone ) {

	const { ring, area, id, s, nave, block, mass, put, pick, also, high } = kit, c = CHURCHES[ style ], [ wall, trim ] = pick( c.walls ), roof = also( c.roofs, 9 ), W = nave.w;
	// (A hall wider than any nave: low, its steeple small on it.)
	const vast = area > 1500 && /^(steeple|simple)$/.test( style ), mapped = high && high > 4 ? high : null;
	let eave = clamp( W * c.eave[ 0 ], c.eave[ 1 ], c.eave[ 2 ] ) * ( 0.94 + ( id >>> 12 ) % 5 * 0.03 );
	if ( vast ) eave = Math.min( eave, 6.5 );
	if ( mapped && mapped < eave ) eave = Math.max( 3.2, mapped * 0.75 );
	const rise = Math.min( W / 2 * c.pitch, eave * 1.35, vast ? 6 : 14 ), ridge = eave + rise, cross = s.cross;
	// Its aisles lower than its nave, where it has them; its walls the footprint's own.
	const aisled = s.wide - W > 3 && ! cross || s.fill < 0.8 && W > 7, low = aisled ? Math.max( 3.2, eave * ( W > 9 ? 0.62 : 0.78 ) ) : eave;
	mass( ring, 0, low, wall );
	mass( block( nave.u0, nave.u1, nave.v0, nave.v1 ), low - 0.04, ridge, wall, [ 'gabled', rise, roof, [ - s.dir[ 0 ], - s.dir[ 1 ] ] ] );
	if ( cross ) { const l = cross.u1 - cross.u0, r = Math.min( rise, l / 2 * c.pitch ); mass( block( cross.u0, cross.u1, cross.v0, cross.v1 ), low - 0.04, eave + r, wall, [ 'gabled', r, roof, s.left ] ); }
	if ( s.choir ) { const { u0, u1, v0, v1 } = s.choir, r = Math.min( rise * 0.86, ( v1 - v0 ) / 2 * c.pitch ), inside = u1 - u0 > ( v1 - v0 ) * 0.9 ? 0 : 0.1; mass( block( u0 - Math.max( 0.05, ( v1 - v0 ) - ( u1 - u0 ) + 0.4 ), u1 - inside, v0, v1 ), low - 0.04, low + r, wall, [ 'hipped', r, roof, [ - s.dir[ 0 ], - s.dir[ 1 ] ] ] ); }
	const small = area < 110, big = W > 9, stone = !! c.buttress && ! small;
	const ww = clamp( W * 0.12, 0.8, 1.7 ), wh = Math.min( low * 0.62, ww * ( c.win === 'lancet' ? 3.4 : 2.6 ) ), sill = Math.max( 1, ( low - wh ) * 0.45 ), every = clamp( ww * 2.9, 3, 5.4 );
	// The front, its middle: on the footprint's own wall there.
	const T = c.tower, bare = T && ( small || c.bellcote === true || typeof c.bellcote === 'number' && ( id >>> 15 ) % 10 < c.bellcote * 10 );
	const mid = s.tower ? s.tower.v : nave.v, dw = clamp( W * 0.2, 1.3, 3 ), face = s.wall( mid );
	const doorAt = kit.spot( face, mid );
	windows( kit, { what: c.win, w: c.win === 'slit' ? 0.45 : ww, h: wh, sill, every, hex: trim, post: stone ? { w: 0.55, h: low * 0.82, d: clamp( W * 0.09, 0.6, 1.4 ), hex: wall } : null, skip: ( x, y, front ) => front && Math.hypot( x - doorAt[ 0 ], y - doorAt[ 1 ] ) < ( c.front || ! T ? W * 0.32 + 0.5 : Math.max( dw * 0.5, bare ? 0 : clamp( W * T[ 0 ], T[ 1 ], T[ 2 ] ) / 2 ) + ww * 0.5 + 0.3 ) } );
	if ( aisled && eave - low > 2.4 ) for ( let n = Math.max( 2, Math.round( nave.l / every ) ), k = 0; k < n; k ++ ) for ( const m of [ - 1, 1 ] ) { const u = nave.u0 + ( k + 0.5 ) / n * nave.l; if ( ! cross || u < cross.u0 - 1 || u > cross.u1 + 1 ) put( c.win === 'slit' ? 'slit' : 'arch', u, m < 0 ? nave.v0 : nave.v1, low + ( eave - low ) * 0.24, ww * 0.8, ( eave - low ) * 0.6, 0.34, trim, [ 0, m ] ); }
	put( 'door', face, mid, - 0.15, dw, dw * 1.75, 0.5, trim );
	put( 'box', face - 0.8, mid, - 0.9, dw + 1.4, 1.05, 1.8, 0xb5afa2 );
	const mark = c.cross ?? 'cross', topped = ( u, v, y, k = 1 ) => put( mark, u, v, y - 0.15, 1.1 * k, 1.7 * k, 1.1 * k, /^(steeple|parish|gothic|brickgothic)$/.test( style ) ? 0x5a5a58 : GILT );

	// One tower: its shaft, its bells' openings, what's on top. u, v: its middle.
	const tower = ( u, v, side, tall, kind, cap ) => {

		const h = side / 2, bell = Math.min( tall * 0.34, side * 1.5 );
		mass( block( u - h, u + h, v - h, v + h ), low - 0.04, tall, wall );
		for ( const f of [ [ - 1, 0 ], [ 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

			const n = side > 5 ? 2 : 1; for ( let k = 0; k < n; k ++ ) { const o = n > 1 ? ( k - 0.5 ) * side * 0.42 : 0; put( 'louvre', u + f[ 0 ] * h + ( f[ 0 ] ? 0 : o ), v + f[ 1 ] * h + ( f[ 1 ] ? 0 : o ), tall - bell * 0.98, side * ( n > 1 ? 0.28 : 0.42 ), bell * 0.8, 0.34, trim, f ); }

		}
		put( 'box', u, v, tall - bell * 1.12, side + 0.3, 0.28, side + 0.3, trim ); put( 'box', u, v, tall - 0.12, side + 0.5, 0.42, side + 0.5, trim );
		if ( tall - bell - ridge * 0.72 > 1.6 && ! small ) put( 'clock', u - h, v, Math.max( ridge * 0.72, tall - bell * 1.12 - side * 0.62 ), side * 0.44, side * 0.44, 0.24, trim );
		const y = tall + 0.3;
		if ( stone && kind !== 'pyramid' ) for ( const a of [ - 1, 1 ] ) for ( const b of [ - 1, 1 ] ) put( 'pinnacle', u + a * h, v + b * h, y - 0.1, side * 0.13, side * ( kind === 'battlement' ? 0.55 : 0.34 ), side * 0.13, wall );
		if ( kind === 'battlement' ) { put( 'battlement', u, v, y - 0.05, side + 0.35, side * 0.17, side + 0.35, wall ); if ( ( id >>> 18 ) % 3 === 0 ) put( 'rod', u, v, y, 0.09, side * 1.1, 0.09, 0xe9e9e4 ); }
		else if ( kind === 'steeple' ) { const b = side * 0.78, t = side * 0.75, l = side * ( 1.9 + ( id >>> 17 ) % 5 * 0.25 ); put( 'belfry8', u, v, y, b, t, b, trim ); put( 'spire', u, v, y + t - 0.05, b * 1.12, l, b * 1.12, cap ); topped( u, v, y + t + l, clamp( side * 0.24, 0.6, 1.3 ) ); }
		else if ( kind === 'spire' ) { const l = side * ( 1.7 + ( id >>> 17 ) % 5 * 0.28 ); put( 'spire', u, v, y, side * 1.02, l, side * 1.02, cap ); topped( u, v, y + l, clamp( side * 0.22, 0.6, 1.5 ) ); }
		else if ( kind === 'broach' ) { const l = side * ( 1.5 + ( id >>> 17 ) % 5 * 0.2 ); put( 'pyramid', u, v, y, side * 1.08, side * 0.7, side * 1.08, cap ); put( 'spire', u, v, y, side * 0.98, l, side * 0.98, cap ); topped( u, v, y + l, clamp( side * 0.22, 0.6, 1.5 ) ); }
		else if ( kind === 'pyramid' ) { const l = side * ( c.pitch > 0.8 ? 0.95 : 0.42 ); put( 'pyramid', u, v, y, side + 0.7, l, side + 0.7, cap ); topped( u, v, y + l, clamp( side * 0.22, 0.6, 1.3 ) ); }
		else if ( kind === 'belfry' ) { put( 'belfry8', u, v, y, side * 0.72, side * 0.7, side * 0.72, trim ); put( 'spire', u, v, y + side * 0.68, side * 0.86, side * 0.4, side * 0.86, cap ); topped( u, v, y + side * 1.08, clamp( side * 0.2, 0.6, 1.2 ) ); }
		else if ( kind === 'onion' ) { put( 'bulb', u, v, y - 0.05, side * 1.06, side * 1.95, side * 1.06, cap ); topped( u, v, y + side * 1.9, clamp( side * 0.22, 0.6, 1.4 ) ); }
		else if ( kind === 'cupola' ) { put( 'belfry8', u, v, y, side * 0.8, side * 0.55, side * 0.8, trim ); put( 'dome', u, v, y + side * 0.53, side * 0.84, side * 0.44, side * 0.84, cap ); put( 'drum', u, v, y + side * 0.94, side * 0.16, side * 0.2, side * 0.16, trim ); topped( u, v, y + side * 1.13, clamp( side * 0.2, 0.6, 1.1 ) ); }
		else if ( kind === 'tent' ) { put( 'belfry8', u, v, y, side * 0.86, side * 0.6, side * 0.86, trim ); const l = side * 1.25; put( 'spire', u, v, y + side * 0.58, side, l, side, cap ); drumOnion( u, v, y + side * 0.5 + l, side * 0.24 ); }
		else if ( kind === 'onions' ) drumOnion( u, v, y - 0.1, side * 0.56 );

	};
	const gild = c.onions ? also( c.onions, 20 ) : GILT;
	function drumOnion( u, v, y, r, tall = 1.7 ) { put( 'drum', u, v, y, r * 1.5, r * tall, r * 1.5, wall ); for ( let k = 0; r > 0.9 && k < 8; k ++ ) { const a = k / 8 * Math.PI * 2; put( 'slit', u + Math.cos( a ) * r * 0.74, v + Math.sin( a ) * r * 0.74, y + r * tall * 0.2, r * 0.26, r * tall * 0.6, 0.16, trim, [ Math.cos( a ), Math.sin( a ) ] ); } put( 'drum', u, v, y + r * tall - 0.1, r * 1.66, 0.22, r * 1.66, trim ); put( 'onion', u, v, y + r * tall + 0.08, r * 2.1, r * 2.6, r * 2.1, gild ); topped( u, v, y + r * ( tall + 2.62 ), clamp( r * 0.6, 0.55, 1.5 ) ); }

	// The front's own wall: a pediment over a cornice with a rose, or a mission's curved gable.
	if ( c.front && ! small && ! s.tower ) {

		if ( c.front === 'mission' ) { put( 'curved', face + 0.04, nave.v, eave - 0.3, W + 0.5, rise + W * 0.2, 0.7, wall ); put( 'curved', face - 0.14, nave.v, eave - 0.1, W * 0.94, rise + W * 0.14, 0.5, trim ); put( 'curved', face - 0.22, nave.v, eave - 0.1, W * 0.88, rise + W * 0.1, 0.5, wall ); }
		put( 'box', face - 0.05, nave.v, eave - 0.35, W + 0.5, 0.45, 0.6, trim );
		for ( const k of [ - 0.46, - 0.2, 0.2, 0.46 ] ) put( 'box', face - 0.02, nave.v + W * k, - 0.6, W * 0.055, eave + 0.3, 0.42, trim );
		put( 'rose', face, nave.v, Math.min( eave * 0.66, eave - W * 0.24 ), W * 0.2, W * 0.2, 0.36, trim );

	} else if ( ! s.tower && W > 5 && T === null ) put( 'rose', face, nave.v, eave * 0.72, W * 0.18, W * 0.18, 0.34, trim );

	// Its towers.
	const kinds = c.tops, cap = c.cap.length ? also( c.cap, 13 ) : roof;
	if ( T && ! bare ) {

		let side = clamp( W * T[ 0 ], T[ 1 ], T[ 2 ] ), tall = ridge * T[ 3 ] + ( id >>> 14 ) % 4 * 0.5;
		if ( vast ) { side = 3.2; tall = ridge + 1.2; }
		const kind = also( kinds, 7 );
		// (The map's own height is to the very top.)
		const over = { steeple: 3.2, spire: 2.3, broach: 1.9, onion: 2, tent: 3.2, onions: 2.2, cupola: 1.3, belfry: 1.2, pyramid: 0.7, battlement: 0.3 }[ kind ] * side;
		if ( mapped && mapped > ridge * 1.25 ) tall = clamp( mapped - over, ridge * 0.95, ridge * 2.6 );
		if ( s.tower ) tower( s.tower.u, s.tower.v, clamp( s.tower.s - 0.2, 2.4, 10 ), Math.max( tall, s.tower.s * 2 ), kind, cap );
		else if ( vast ) tower( nave.u0 + nave.l * 0.14, nave.v, side, tall, kind, cap );
		else if ( c.twin && ( id >>> 16 ) % 100 < c.twin * 100 && W > 7 ) { side = Math.min( side, W * 0.3 ); for ( const m of [ - 1, 1 ] ) tower( nave.u0 + side / 2 - 0.06, nave.v + m * ( ( W - side ) / 2 + 0.06 ), side, tall, kind, cap ); }
		else if ( c.aside || c.twin ) { side = Math.min( side, W * 0.42 ); tower( c.twin ? nave.u0 + side / 2 - 0.06 : nave.u1 - side / 2 - nave.l * 0.12, nave.v + ( id >>> 16 & 1 ? 1 : - 1 ) * ( ( W - side ) / 2 + 0.06 ), side, tall, kind, cap ); }
		else { side = Math.min( side, W * 0.72 ); tower( Math.max( face, nave.u0 - side * 0.6 ) + side / 2 - 0.45, nave.v, side, tall, kind, cap ); }
		// (Over its door, up its tower's front: a tall window.)
		if ( ! s.tower && ! vast && ! c.aside && ! c.twin && low > dw * 1.75 + 2 ) { const h = Math.min( low - dw * 1.75 - 0.9, side * 0.9 ); put( c.win, face - 0.05, mid, dw * 1.75 + 0.5, h * 0.42, h, 0.34, trim ); }

	} else if ( T ) {

		// (Too small for a tower: a bell in a little gable on its front.)
		const b = clamp( W * 0.2, 0.9, 2 ); put( 'bellcote', nave.u0 + 0.35, nave.v, ridge - b * 0.35, b, b * 1.7, 0.6, wall ); topped( nave.u0 + 0.35, nave.v, ridge + b * 1.3, 0.55 );

	}
	if ( ! small && ! s.tower && T && ( bare || c.aside || c.twin ) === false && big && ! s.choir ) put( 'rose', s.wall( nave.v, true ), nave.v, eave * 0.7, W * 0.16, W * 0.16, 0.34, trim, [ 1, 0 ] );
	else topped( nave.u1 - 0.1, nave.v, ridge, 0.5 );

	// Its dome, over the crossing or the middle.
	const cu = cross ? ( cross.u0 + cross.u1 ) / 2 : nave.u0 + nave.l * ( /^(mission|italy|iberia)$/.test( style ) ? 0.72 : 0.56 ), room = Math.min( W, nave.l ) * ( cross ? 0.9 : 0.72 );
	if ( c.onions ) {

		const r = clamp( room * 0.2, 1, 4 ), five = room > 9 && ( id >>> 21 ) % 3 > 0;
		drumOnion( cu, nave.v, ridge - rise * 0.35, r, 2.1 );
		if ( five ) for ( const a of [ - 1, 1 ] ) for ( const b of [ - 1, 1 ] ) drumOnion( cu + a * room * 0.32, nave.v + b * room * 0.32, eave + rise * 0.15, r * 0.56, 2.1 );

	} else if ( c.dome && ! ( small && c.dome < 1 ) && ( id >>> 22 ) % 100 < c.dome * 100 && ( c.dome === 1 || W > 8 && nave.l > 18 ) ) {

		const d = clamp( room * 0.72, 2.2, 15 ), tall = d * ( c.cone ? 0.72 : 0.46 ), y = ridge - rise * 0.55, hex = c.domed ? also( c.domed, 11 ) : cap, white = style === 'greek' && hex === 0x3f78b0;
		put( 'drum8', cu, nave.v, y, d, tall, d, wall );
		for ( let k = 0; k < 8; k ++ ) { const a = ( k + 0.5 ) / 8 * Math.PI * 2, q = [ Math.cos( a ), Math.sin( a ) ]; put( 'arch', cu + q[ 0 ] * d * 0.462, nave.v + q[ 1 ] * d * 0.462, y + rise * 0.35 + tall * 0.12, d * 0.11, ( tall - rise * 0.35 ) * 0.7, 0.24, trim, q ); }
		put( 'drum8', cu, nave.v, y + tall - 0.05, d * 1.07, 0.3, d * 1.07, trim );
		if ( c.cone ) { put( 'spire', cu, nave.v, y + tall + 0.2, d * 1.12, d * 0.72, d * 1.12, roof ); topped( cu, nave.v, y + tall + d * 0.9, clamp( d * 0.14, 0.6, 1.3 ) ); }
		else { put( 'dome', cu, nave.v, y + tall + 0.2, d * ( white ? 0.98 : 1.02 ), d * 0.48, d * ( white ? 0.98 : 1.02 ), hex ); if ( d > 5 && ! c.domed ) { put( 'drum8', cu, nave.v, y + tall + d * 0.46, d * 0.17, d * 0.2, d * 0.17, trim ); put( 'dome', cu, nave.v, y + tall + d * 0.65, d * 0.19, d * 0.1, d * 0.19, hex ); topped( cu, nave.v, y + tall + d * 0.76, clamp( d * 0.1, 0.6, 1.2 ) ); } else topped( cu, nave.v, y + tall + d * 0.49 + 0.2, clamp( d * 0.14, 0.6, 1.3 ) ); }

	}

}

const MOSQUES = {
	ottoman: { walls: [ [ 0xd9d0bc, 0xeee8da ], [ 0xc9beaa, 0xe2dac9 ], [ 0xf1ede2, 0xffffff ] ], dome: [ LEAD, 0x949da1, 0x868f94 ], shape: 'dome', high: 0.46 },
	arab: { walls: [ [ 0xdcc8a0, 0xeadfc4 ], [ 0xe6d8b8, 0xf4ecd8 ], [ 0xf2eee3, 0xe0d2b0 ], [ 0xcdb487, 0xe0cfa8 ] ], dome: [ 0xdcc8a0, 0x4f8f78, 0xe9e1cc, 0xc9a24a ], shape: 'dome', high: 0.58 },
	moor: { walls: [ [ 0xf3f0e6, 0xd8c49a ], [ 0xd9b083, 0xeaceaa ], [ 0xf3f0e6, 0x4f8f6e ], [ 0xc98f68, 0xe2bd98 ] ], dome: [ 0x3f7f5f ], shape: null },
	mughal: { walls: [ [ 0xf4f2ea, 0xdfe6dc ], [ 0xf4f2ea, 0x7fb09a ], [ 0xb5604a, 0xf4f0e4 ], [ 0xe9e3cf, 0x6fa58c ] ], dome: [ 0xf4f2ea, 0xf4f2ea, 0x5f9f86, 0xf4f2ea ], shape: 'onion', high: 1.02, three: true },
	malay: { walls: [ [ 0xf4f2ea, 0xe3d6b0 ], [ 0xe9efe6, 0x7fb09a ], [ 0xf1ead2, 0xc9a24a ] ], dome: [ 0xd0a33c, 0x3f8f8a, 0x4d8f5e, 0x4a7fb5 ], shape: 'onion', high: 0.98 },
	persian: { walls: [ [ 0xd3b688, 0x5fa3b0 ], [ 0xcaa877, 0x4f93a8 ], [ 0xdcc59c, 0x6fb0b4 ] ], dome: [ 0x3f9fae, 0x4aa6a8, 0x3a8fae ], shape: 'onion', high: 0.92, portal: true },
	plain: { walls: [ [ 0xefebe0, 0xd2cbb8 ], [ 0xb9795c, 0xefe6d4 ], [ 0xe3d8c0, 0xf6f1e6 ] ], dome: [ 0x4f8f78, 0xc9a24a, 0x8c969b ], shape: 'dome', high: 0.55 },
};

function mosque( kit, style ) {

	const { ring, area, id, s, nave, block, mass, put, pick, also, high, spot } = kit, c = MOSQUES[ style ], [ wall, trim ] = pick( c.walls ), hex = also( c.dome, 9 ), W = nave.w, room = Math.min( W, nave.l );
	const low = clamp( room * 0.42, 4, 13 ) * ( high && high < 7 ? 0.85 : 1 ), small = area < 90, cu = nave.u0 + nave.l * ( s.long > W * 1.7 ? 0.66 : 0.5 );
	mass( ring, 0, low, wall );
	const ww = clamp( room * 0.09, 0.8, 1.6 ), doorAt = spot( nave.u0, nave.v );
	windows( kit, { what: 'arch', w: ww, h: Math.min( low * 0.55, ww * 2.5 ), sill: low * 0.24, every: clamp( ww * 2.6, 2.8, 4.8 ), hex: trim, skip: ( x, y, front ) => front && Math.hypot( x - doorAt[ 0 ], y - doorAt[ 1 ] ) < W * 0.22 + 1 } );
	const dw = clamp( W * 0.14, 1.3, 2.8 );
	const moon = ( u, v, y, k ) => put( 'crescent', u, v, y - 0.1, k, k * 1.6, k, GILT );
	// (A great arch of a porch, higher than the walls; or a small one.)
	const pw = clamp( W * ( c.portal ? 0.36 : 0.26 ), 2.6, 11 ), ph = low * ( c.portal ? 1.5 : style === 'mughal' ? 1.18 : 1.04 );
	put( 'box', nave.u0 + 0.5, nave.v, - 0.6, pw, ph + 0.6, 1.7, wall ); put( 'box', nave.u0 + 0.5, nave.v, ph - 0.05, pw + 0.3, 0.3, 1.95, trim );
	put( 'iwan', nave.u0 - 0.32, nave.v, 0, pw * 0.66, ph * 0.8, 0.4, trim ); put( 'door', nave.u0 - 0.5, nave.v, - 0.15, dw, dw * 1.7, 0.3, trim );
	if ( style === 'moor' ) {

		// Morocco's and Algeria's: a green-tiled roof, and one square tower with a small one on it.
		put( 'battlement', nave.u0 + nave.l / 2, nave.v, low - 0.05, W, 0.7, nave.l, wall );
		if ( ! small ) { const l = Math.min( nave.l * 0.6, W * 1.6 ); mass( block( cu - l / 2, cu + l / 2, nave.v - W * 0.32, nave.v + W * 0.32 ), low - 0.2, low + 0.6 + W * 0.14, wall, [ 'hipped', W * 0.14, hex, null ] ); }

	} else if ( style === 'malay' && ( id >>> 11 ) % 5 < 2 ) {

		// Java's: three square roofs, one over another, like a pagoda.
		for ( const [ k, y, h ] of [ [ 1.08, 0, 0.2 ], [ 0.66, 0.19, 0.17 ], [ 0.36, 0.37, 0.24 ] ] ) { put( 'box', cu, nave.v, low + room * y - 0.6, room * k * 0.86, 1.1, room * k * 0.86, wall ); put( 'pyramid', cu, nave.v, low + room * y + 0.4, room * k, room * h, room * k, [ 0x9c5a44, 0x7d4a3c, 0x5f7f6a ][ ( id >>> 6 ) % 3 ] ); }
		moon( cu, nave.v, low + room * 0.61 + 0.3, clamp( room * 0.05, 0.6, 1.4 ) );

	} else {

		const three = c.three && nave.l < W * 3 && room > 6, d = clamp( room * ( three ? 0.4 : 0.64 ), 2.2, 26 ), drum = d * ( style === 'ottoman' ? 0.2 : 0.28 );
		const dome = ( u, v, y, d, tall ) => {

			put( 'drum', u, v, y, d * 0.98, tall + 0.2, d * 0.98, wall );
			if ( d > 3.4 ) for ( let n = 12, k = 0; k < n; k ++ ) { const a = ( k + 0.5 ) / n * Math.PI * 2, q = [ Math.cos( a ), Math.sin( a ) ]; put( 'arch', u + q[ 0 ] * d * 0.48, v + q[ 1 ] * d * 0.48, y + tall * 0.2, d * 0.075, tall * 0.65, 0.2, trim, q ); }
			put( 'drum', u, v, y + tall, d * 1.03, 0.22, d * 1.03, trim );
			put( c.shape === 'onion' ? 'bulge' : 'dome', u, v, y + tall + 0.15, d * ( c.shape === 'onion' ? 1.04 : 1 ), d * c.high, d * ( c.shape === 'onion' ? 1.04 : 1 ), hex );
			moon( u, v, y + tall + 0.1 + d * c.high, clamp( d * 0.1, 0.5, 1.8 ) );

		};
		if ( ! small && style === 'ottoman' && room > 11 ) {

			// Istanbul's: the great dome on a square block, half domes down each side of it, a small one at each corner.
			const b = d * 1.06; put( 'box', cu, nave.v, low - 0.2, b, d * 0.2, b, wall );
			for ( const q of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) put( 'dome', cu + q[ 0 ] * d * 0.42, nave.v + q[ 1 ] * d * 0.42, low, d * 0.62, d * 0.3, d * 0.62, hex );
			for ( const a of [ - 1, 1 ] ) for ( const e of [ - 1, 1 ] ) { const u = cu + a * room * 0.4, v = nave.v + e * room * 0.4; put( 'drum', u, v, low - 0.1, d * 0.25, d * 0.09, d * 0.25, wall ); put( 'dome', u, v, low + d * 0.08, d * 0.25, d * 0.12, d * 0.25, hex ); }
			dome( cu, nave.v, low + d * 0.2, d, drum );

		} else dome( cu, nave.v, low - 0.1, d, drum );
		if ( three ) for ( const m of [ - 1, 1 ] ) dome( cu, nave.v + m * Math.min( W * 0.34, d * 1.05 ), low - 0.1, d * 0.66, drum * 0.8 );
		if ( /^(arab|mughal|persian)$/.test( style ) ) put( 'battlement', nave.u0 + nave.l / 2, nave.v, low - 0.05, W, 0.6, nave.l, trim );

	}

	// Its minarets: inside the footprint's own front corners.
	const tall = clamp( high && high > low * 1.7 ? high : low * 2.1 + room * 0.45, 11, 62 ), t = clamp( tall * 0.075, 1.1, 4.2 ), pairs = c.three || c.portal || room > 22 ? 2 : 1;
	const minaret = ( u, v ) => {

		if ( style === 'moor' ) {

			const w = clamp( tall * 0.17, 2.2, 7 ), y = tall * 0.76; mass( block( u - w / 2, u + w / 2, v - w / 2, v + w / 2 ), low - 0.3, y, wall );
			for ( const f of [ [ - 1, 0 ], [ 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) { put( 'iwan', u + f[ 0 ] * w / 2, v + f[ 1 ] * w / 2, y * 0.68, w * 0.62, y * 0.22, 0.3, trim, f ); put( 'arch', u + f[ 0 ] * w / 2, v + f[ 1 ] * w / 2, y * 0.42, w * 0.2, w * 0.5, 0.3, trim, f ); }
			put( 'box', u, v, y * 0.945, w + 0.16, y * 0.045, w + 0.16, 0x4f8f6e ); put( 'battlement', u, v, y - 0.05, w + 0.1, w * 0.18, w + 0.1, wall );
			put( 'box', u, v, y - 0.2, w * 0.46, tall * 0.17, w * 0.46, wall ); put( 'dome', u, v, y + tall * 0.165, w * 0.44, w * 0.3, w * 0.44, wall ); put( 'rod', u, v, y + tall * 0.17 + w * 0.28, 0.12, w * 0.4, 0.12, GILT ); return;

		}
		const shaft = style === 'ottoman' ? 'drum' : 'drum8', foot = low * 0.9;
		put( 'box', u, v, low - 0.5, t * 1.5, tall * 0.05 + 0.5, t * 1.5, wall );
		const gallery = y => { put( 'corbel', u, v, y - t * 0.55, t * 1.75, t * 0.55, t * 1.75, trim ); put( 'drum8', u, v, y, t * 1.75, t * 0.42, t * 1.75, trim ); };
		if ( style === 'ottoman' ) { put( shaft, u, v, foot, t, tall * 0.86 - foot, t, wall ); gallery( tall * 0.68 ); if ( tall > 32 ) gallery( tall * 0.5 ); put( 'drum', u, v, tall * 0.86, t * 1.12, 0.2, t * 1.12, trim ); put( 'cone', u, v, tall * 0.86, t * 1.16, tall * 0.14, t * 1.16, hex ); moon( u, v, tall, 0.8 ); }
		else {

			put( shaft, u, v, foot, t * 1.12, tall * 0.62 - foot, t * 1.12, wall ); gallery( tall * 0.6 ); put( 'drum', u, v, tall * 0.62, t * 0.84, tall * 0.2, t * 0.84, wall ); gallery( tall * 0.8 );
			put( 'belfry8', u, v, tall * 0.82, t * 0.92, tall * 0.075, t * 0.92, trim ); put( style === 'arab' ? 'bulge' : 'onion', u, v, tall * 0.892, t * 1.02, tall * 0.095, t * 1.02, style === 'arab' ? wall : hex ); moon( u, v, tall * 0.985, 0.7 );

		}

	};
	const edge = ( style === 'moor' ? clamp( tall * 0.17, 2.2, 7 ) / 2 : t * 0.75 ) + 0.1, side = id >>> 16 & 1 ? 1 : - 1;
	if ( ! small || style === 'moor' || area > 50 ) for ( let k = 0; k < pairs; k ++ ) minaret( nave.u0 + edge, nave.v + ( k ? - side : side ) * ( W / 2 - edge ) );

}

function temple( kit, style ) {

	const { ring, area, id, s, nave, mass, put, pick, also, p, block, spot } = kit, W = nave.w, L = nave.l, u = nave.u0 + L / 2, name = p[ '@name' ] ?? '', turned = W > L;
	const around = ( w, h, every, what, hex, sill = 0.7, skip = null ) => windows( kit, { what, w, h, sill, every, hex, skip } );
	// A stupa: round or square on the map, or by its name.
	if ( /stupa|pagoda|chedi|zedi|dagoba|vihara maha/i.test( name ) && s.long < s.wide * 1.35 && /^(thai|burma)$/.test( style ) ) {

		const d = Math.min( W, L ), white = style === 'thai' && id & 1; mass( ring, 0, d * 0.12, 0xe9e2d0 );
		put( 'drum', u, nave.v, d * 0.1, d * 0.86, d * 0.09, d * 0.86, white ? WHITE : GILT ); put( 'stupa', u, nave.v, d * 0.18, d * 0.78, d * 1.05, d * 0.78, white ? 0xf0ede2 : 0xd9a73a ); return;

	}
	if ( style === 'japan' || style === 'china' || style === 'korea' ) {

		if ( s.fill < 0.55 ) return;
		const shrine = style === 'japan' && ( p.class === 'shrine' || /神社|宮|jinja|shrine/i.test( name ) );
		const wall = style === 'japan' ? shrine ? pick( [ 0x6b4a33, 0x8f3f2f, 0x5c4030 ] ) : pick( [ 0xe3dccb, 0x5f4634, 0xe9e3d4 ] ) : style === 'korea' ? 0x9a4a38 : pick( [ 0xa63f30, 0xb04a38, 0xc9b490 ] );
		const tile = style === 'japan' ? shrine ? also( [ 0x5d7d6e, 0x6b5747, 0x5a5f60 ], 9 ) : also( [ 0x74797e, 0x686d73, 0x80848a ], 9 ) : style === 'korea' ? 0x74787c : also( [ 0xc9963a, 0x777c7e, 0x4f7f62, 0x7c8184 ], 9 );
		const room = Math.min( W, L ), low = clamp( room * 0.3, 2.4, 6.5 ), out = clamp( room * 0.2, 0.7, 2.6 ), rise = clamp( room * ( style === 'japan' ? 0.5 : 0.42 ), 1.4, 11 );
		// (What sticks out from under its roof stays lower than its eaves.)
		if ( s.fill < 0.93 ) { mass( ring, 0, low * 0.72, wall ); mass( block( u - L / 2 + 0.05, u + L / 2 - 0.05, nave.v - W / 2 + 0.05, nave.v + W / 2 - 0.05 ), 0, low, wall ); } else mass( ring, 0, low, wall );
		around( clamp( room * 0.16, 1, 2.2 ), low * 0.72, clamp( room * 0.24, 1.8, 3.4 ), 'shoji', style === 'japan' ? 0xe6dfcb : style === 'korea' ? 0x5f8f7a : 0x8a3428, 0.15 );
		put( 'box', u, nave.v, low - 0.45, W + 0.3, 0.5, L + 0.3, style === 'korea' ? 0x4f8a78 : style === 'china' ? 0x4a7f8a : DARKWOOD );
		// (Its ridge along its longer side.)
		const face = turned ? [ 0, 1 ] : [ - 1, 0 ], a = ( turned ? W : L ) + out * 2, b = ( turned ? L : W ) + out * 2, roof = style === 'japan' || style === 'korea' ? 'irimoya' : 'upturned';
		const two = room > 15 && ( id >>> 8 ) % 3 > 0;
		if ( two ) {

			put( 'eaves', u, nave.v, low - 0.1, b, rise * 0.36, a, tile, face ); put( 'box', u, nave.v, low, b * 0.7, rise * 0.36 + low * 0.36, a * 0.66, wall, face );
			put( roof, u, nave.v, low + rise * 0.36 + low * 0.3, b * 0.86, rise * 0.86, a * 0.82, tile, face );

		} else put( roof, u, nave.v, low - 0.1, b, rise, a, tile, face );
		put( 'box', nave.u0 - 0.7, nave.v, - 0.5, clamp( W * 0.3, 1.6, 5 ), 0.75, 1.6, 0xa8a498 );
		if ( shrine && area > 40 ) put( 'torii', nave.u0 - 7, nave.v, 0, clamp( W * 0.4, 2.6, 5 ), clamp( W * 0.4, 2.6, 5 ), 1, ( id >>> 4 ) % 3 ? 0xc24a30 : 0xa39d92 );

	} else if ( style === 'thai' ) {

		if ( s.fill < 0.5 ) return;
		const low = clamp( W * 0.42, 2.8, 8.5 ), rise = W * 0.62, tile = also( [ 0xc4602f, 0xb8542c, 0xa84a30, 0x3f7a58 ], 9 ), rim = tile === 0x3f7a58 ? 0xc4602f : 0x3f7a58, grand = area > 170;
		mass( ring, 0, low, pick( [ 0xf4f1e8, 0xf4f1e8, 0xe9dcc0 ] ) );
		around( clamp( W * 0.09, 0.7, 1.4 ), low * 0.6, clamp( W * 0.26, 2.2, 4 ), 'gilt', GILT, low * 0.2 );
		// Roofs one inside another, each a little higher and shorter, with a band of green round it.
		const tiers = grand ? [ [ 1.04, 1.1, 0 ], [ 0.8, 0.86, 0.12 ], [ 0.56, 0.62, 0.24 ] ] : [ [ 1.03, 1.12, 0 ] ];
		tiers.forEach( ( [ l, w, y ] ) => { const up = low - 0.35 + rise * y; put( 'sweep', u, nave.v, up, ( W + 1.2 ) * w, rise, L * l + 0.8, rim ); put( 'sweep', u, nave.v, up + 0.1, ( W + 1.2 ) * w * 0.93, rise, L * l + 0.1, tile ); for ( const m of [ - 1, 1 ] ) { put( 'gilded', u + m * ( L * l + 0.86 ) / 2, nave.v, up + rise * 0.1, ( W + 1.2 ) * w * 0.72, rise * 0.78, 0.2, GILT, [ m, 0 ] ); put( 'finial', u + m * ( L * l + 0.7 ) / 2, nave.v, up + rise * 0.96, 0.5, clamp( W * 0.16, 0.9, 2.4 ), 0.9, GILT, [ m, 0 ] ); } } );
		put( 'door', nave.u0, nave.v, - 0.1, clamp( W * 0.16, 1.2, 2.4 ), low * 0.75, 0.4, GILT ); put( 'box', nave.u0 - 0.9, nave.v, - 0.5, W * 0.4, 0.8, 2, 0xd9d4c6 );

	} else if ( style === 'burma' ) {

		if ( s.fill < 0.5 ) return;
		const room = Math.min( W, L ), low = clamp( room * 0.32, 2.8, 7 ), wall = pick( [ 0xf1ead6, 0xe6d3a8, 0xf4f1e8 ] ); mass( ring, 0, low, wall );
		around( clamp( room * 0.1, 0.8, 1.5 ), low * 0.55, clamp( room * 0.25, 2.2, 4 ), 'arch', GILT, low * 0.2 );
		// Square roofs, one over another, to a gilt spire.
		let y = low - 0.1; for ( const k of [ 1.1, 0.8, 0.56, 0.36 ] ) { const w = room * k; put( 'pyramid', u, nave.v, y, w, w * 0.34, k === 1.1 && L > W ? L * 1.06 : w, also( [ 0xa84a30, 0x9c3f34 ], 6 ) ); if ( k > 0.36 ) put( 'box', u, nave.v, y + w * 0.14, w * 0.7, w * 0.2, w * 0.7, GILT ); y += w * 0.28; }
		put( 'stupa', u, nave.v, y - room * 0.02, room * 0.16, room * 0.42, room * 0.16, GILT );

	} else {

		// India's. The north: a tall curved spire over the shrine, a lower stepped roof before it; the south: a gate of carved and painted storeys.
		if ( s.fill < 0.4 ) return;
		const room = Math.min( W, L ), low = clamp( room * 0.4, 2.8, 7.5 ), wall = style === 'nagara' ? pick( [ 0xf1ebdd, 0xe3c39a, 0xd9a88a, 0xf4f1e8 ] ) : pick( [ 0xe6d3a8, 0xcbb892, 0xf1e6c8 ] ), trim = also( [ 0xc9623f, 0xd9a73a, 0xb5503c ], 9 );
		mass( ring, 0, low, wall ); around( clamp( room * 0.1, 0.8, 1.4 ), low * 0.5, clamp( room * 0.26, 2.2, 4 ), 'arch', trim, low * 0.25 );
		put( 'box', u, nave.v, low - 0.2, W + 0.35, 0.35, L + 0.35, trim );
		if ( style === 'nagara' ) {

			const d = clamp( room * 0.62, 2.2, 13 ), h = d * 1.75, back = nave.u1 - d * 0.62; put( 'box', back, nave.v, low - 0.1, d, d * 0.16, d, wall ); put( 'shikhara', back, nave.v, low + d * 0.14, d * 0.94, h, d * 0.94, wall ); put( 'drum', back, nave.v, low + d * 0.12 + h, d * 0.34, d * 0.1, d * 0.34, trim ); put( 'onion', back, nave.v, low + d * 0.2 + h, d * 0.12, d * 0.24, d * 0.12, GILT );
			put( 'rod', back + d * 0.1, nave.v, low + h, 0.09, d * 0.55, 0.09, 0x8a5a34 ); put( 'flag', back + d * 0.1, nave.v, low + h + d * 0.38, 0.9, 0.6, 1, 0xe0702c );
			if ( L > d * 1.8 ) { const m = Math.min( W * 0.8, nave.u1 - d * 1.24 - nave.u0 ); for ( let k = 0; k < 5; k ++ ) put( 'box', nave.u0 + m * 0.56, nave.v, low + k * m * 0.075, m * ( 0.94 - k * 0.17 ), m * 0.08, m * ( 0.94 - k * 0.17 ), k & 1 ? trim : wall ); put( 'onion', nave.u0 + m * 0.56, nave.v, low + m * 0.37, m * 0.16, m * 0.26, m * 0.16, GILT ); }

		} else {

			const PAINT = [ 0x5f9fb0, 0xd98a5a, 0xe3c25a, 0x7fae7a, 0xcf7f8a, 0xe6d3a8 ], tiers = clamp( Math.round( room / 2.4 ), 3, 8 ), w = clamp( W * 0.62, 3, 18 ), d = w * 0.62, step = clamp( w * 0.19, 0.9, 2.8 ); let y = low;
			for ( let k = 0; k < tiers; k ++ ) { const f = 1 - k / tiers * 0.52; put( 'box', nave.u0 + d / 2, nave.v, y - 0.1, w * f, step * 0.72, d * f, PAINT[ ( k + id ) % 6 ] ); put( 'niches', nave.u0 + d / 2, nave.v, y + step * 0.02, w * f + 0.16, step * 0.66, d * f + 0.16, PAINT[ ( k * 2 + 3 + id ) % 6 ] ); put( 'box', nave.u0 + d / 2, nave.v, y + step * 0.6, w * f + 0.3, step * 0.18, d * f + 0.3, 0xe9ddc0 ); y += step * 0.78; }
			put( 'vault', nave.u0 + d / 2, nave.v, y - 0.05, w * 0.5, w * 0.17, d * 0.44, trim ); for ( const m of [ - 2, - 1, 0, 1, 2 ] ) put( 'onion', nave.u0 + d / 2, nave.v + m * w * 0.1, y + w * 0.155, 0.4, 1, 0.4, GILT );
			if ( L > d * 2.4 ) { const r = clamp( room * 0.34, 2, 7 ), back = nave.u1 - r * 0.8; for ( let k = 0; k < 3; k ++ ) put( 'box', back, nave.v, low - 0.1 + k * r * 0.24, r * ( 1 - k * 0.2 ), r * 0.25, r * ( 1 - k * 0.2 ), k & 1 ? trim : wall ); put( 'dome', back, nave.v, low + r * 0.71, r * 0.62, r * 0.4, r * 0.62, trim ); put( 'onion', back, nave.v, low + r * 1.08, r * 0.14, r * 0.3, r * 0.14, GILT ); }

		}
		put( 'door', nave.u0, nave.v, - 0.1, clamp( W * 0.16, 1.1, 2.6 ), low * 0.72, 0.4, trim );

	}
	void block; void spot;

}
