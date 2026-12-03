// Faces cast against existing work or the earth: a pour's `against` (its faces by number, or 'all')
// takes the forms off those faces. Its faces are its outline's edges in order, as pourShape gives the
// outline: an open strip's or wall's right side leg by leg (right looking from its first point to its
// last), its far end, its left side back and its near end; a loop's outside ring then its inside; a
// slab's edges round it. A pad's or a rectangular column's: 1 its front (the way its heading faces),
// 2 its right, 3 its back, 4 its left, clockwise seen from above (north, east, south, west placed
// facing north); one saved before that order (faceOrder 'south', concrete-design.js faceOrderOf)
// keeps the old one, 1 back, 2 right, 3 front, 4 left. The P panel numbers them so.
//
// applyAgainst takes a forms plan (formwork-design.js, falsework-design.js) and leaves out every member
// on an against face (its sheathing, studs, walers, kickers, stakes, braces, side boards, panels, a
// slab's edge forms and their brackets), the spreaders and ties that cross to it, a column's clamps
// (they can't wrap it); the contact area drops by the faces' area and the quantities are counted
// again from what's left. A face may be covered only part of its height (existing work lower or
// shorter than the pour: `covered`, each face's spans up from the pour's bottom): the contact drops
// by the part covered, the members wholly within it come out and those running past it (sheathing,
// studs, panels) are cut back to the part left (the form above or below it stays). A face with nothing known behind it (typed by number, or the earth) is covered all the way
// up. A wall (or a ply-formed strip) left formed on one side only has no ties: it's a single-sided
// form, flagged for a single-sided bracing system and an engineer's design; one cast against on
// every face has no forms at all. A round column is cast against all round ('all') or not at all.
// facesTouching finds the faces lying on another outline (an existing structure's, a pour's) within
// TOUCHING, for `against: <index>` and the editor's Faces against existing work.
//
// No scene, no DOM and no three.js: the editor (concrete.js), the MCP server and the tests use it.

import { SHEET_SIZE } from './concrete-sizes.js';
import { COLUMN, FOOTING, SLAB, againstOf, parseFaces, pourShape } from './concrete-design.js';

export { againstOf, parseFaces };
import { insidePolygon } from './polygon.js';
import { jobBuiltSummary, lumberSummary } from './formwork-design.js';

// A face lies on another outline within this (m): 25 mm.
export const TOUCHING = 0.025;
// A member belongs to the face it's outside of, this far out at most (m: a brace's head, a kicker's
// stake), and this far past the face's ends (round a corner).
const REACH_OUT = 2.5;
const PAST_ENDS = 0.4;
const SOURCE = 'ACI 347R-14; WorkSafeBC Part 20 (formwork and falsework); CSA S269.1';

// As the P panel writes it: "1, 3", "all" or "".
export function facesText( against ) {

	return against === 'all' ? 'all' : ( against ?? [] ).join( ', ' );

}

// A pour's faces in its frame: [ { n, a, b, dir, out (away from the concrete), length, height } ].
export function pourFaces( kind, params ) {

	const shape = pourShape( kind, params );
	const rings = shape.outline;
	const inside = ( x, y ) => rings.reduce( ( odd, ring ) => insidePolygon( ring, x, y ) ? ! odd : odd, false );
	const faces = [];
	for ( const ring of rings ) {

		for ( let i = 0; i < ring.length; i ++ ) {

			const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
			const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			if ( length < 1e-6 ) continue;
			const dir = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];
			const right = [ dir[ 1 ], - dir[ 0 ] ];
			const mid = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
			const out = ( inside( mid[ 0 ] + right[ 0 ] * 0.005, mid[ 1 ] + right[ 1 ] * 0.005 ) ? [ - right[ 0 ], - right[ 1 ] ] : right ).map( v => v + 0 );
			faces.push( { n: faces.length + 1, a, b, dir, out, length, height: shape.height } );

		}

	}

	// A pad's or rectangular column's faces front first, clockwise (its outline runs back, right,
	// front, left): 1 and 3 swapped, unless it keeps the old order.
	if ( frontFirst( kind, params ) && faces.length === 4 ) {

		for ( const face of faces ) face.n = SWAP[ face.n ];
		faces.sort( ( p, q ) => p.n - q.n );

	}

	return faces;

}

const SWAP = { 1: 3, 2: 2, 3: 1, 4: 4 };
const boxy = ( kind, params ) => ( kind === COLUMN && params.section !== 'round' ) || ( kind === FOOTING && params.shape === 'pad' );
const frontFirst = ( kind, params ) => boxy( kind, params ) && params.faceOrder !== 'south';

// A pad's or column's faces as the P panel and add_concrete name them now: what its against (and
// faces typed in the old order) become in the front-first order, { against, faceOrder: 'front' },
// and its dowelFace with them where it had faces in the old order; unchanged for any other pour. `against`: faces in the order params has.
export function inFrontOrder( kind, params, against = params.against ) {

	if ( ! boxy( kind, params ) ) return { against };
	const old = params.faceOrder === 'south';
	const out = { against: old && Array.isArray( against ) ? againstOf( against.map( n => SWAP[ n ] ?? n ) ) : against, faceOrder: 'front' };
	// Its dowels' faces likewise, numbered in the order it had.
	if ( old && Array.isArray( params.dowelFace ) && params.dowelFace.length ) out.dowelFace = [ ...new Set( params.dowelFace.map( n => SWAP[ n ] ?? n ) ) ].sort( ( a, b ) => a - b );
	return out;

}

// The way each of a pour's faces faces on the site, by number: { [ n ]: 'north' ... } (8 points),
// heading its own (degrees clockwise from north).
export function facesCompass( kind, params, heading = 0 ) {

	const names = [ 'north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west' ];
	const r = heading * Math.PI / 180;
	return Object.fromEntries( pourFaces( kind, params ).map( face => {

		const [ e, n ] = [ face.out[ 0 ] * Math.cos( r ) + face.out[ 1 ] * Math.sin( r ), - face.out[ 0 ] * Math.sin( r ) + face.out[ 1 ] * Math.cos( r ) ];
		return [ face.n, names[ Math.round( ( ( Math.atan2( e, n ) * 180 / Math.PI + 360 ) % 360 ) / 45 ) % 8 ] ];

	} ) );

}

// Whether a pour is a round column given faces by number (it has none: 'all' or nothing).
export const roundByNumber = ( kind, params ) => kind === COLUMN && params.section === 'round' && Array.isArray( params.against ) && params.against.length > 0;

// The faces a pour's against names.
export function againstFaces( kind, params ) {

	const against = params.against ?? [];
	if ( against !== 'all' && ! against.length ) return [];
	if ( roundByNumber( kind, params ) ) return [];
	const faces = pourFaces( kind, params );
	return against === 'all' ? faces : faces.filter( face => against.includes( face.n ) );

}

// Where a plan point is from a face: { t (along it, m from a), d (out from it, m) }.
function fromFace( face, p ) {

	const [ x, y ] = [ p[ 0 ] - face.a[ 0 ], p[ 1 ] - face.a[ 1 ] ];
	return { t: x * face.dir[ 0 ] + y * face.dir[ 1 ], d: x * face.out[ 0 ] + y * face.out[ 1 ] };

}

// The face a member stands outside of (of all the pour's faces), or null: the nearest it's outside,
// within REACH_OUT out and PAST_ENDS past its ends, its own out the same way where it has one.
function faceOf( faces, p, out = null ) {

	let best = null;
	for ( const face of faces ) {

		const { t, d } = fromFace( face, p );
		if ( d < - 0.02 || d > REACH_OUT || t < - PAST_ENDS || t > face.length + PAST_ENDS ) continue;
		if ( out && out[ 0 ] * face.out[ 0 ] + out[ 1 ] * face.out[ 1 ] < 0.7 ) continue;
		// Past an end counts as further out.
		const off = Math.max( 0, - t, t - face.length );
		const score = Math.max( 0, d ) + off;
		if ( ! best || score < best.score ) best = { face, score };

	}

	return best?.face ?? null;

}

// Whether a plan point is on a face (within tol of it, between its ends).
function onFace( face, p, tol = 0.03 ) {

	const { t, d } = fromFace( face, p );
	return Math.abs( d ) <= tol && t >= - tol && t <= face.length + tol;

}

const planPoint = m => m.at ?? ( m.a && m.b ? [ ( m.a[ 0 ] + m.b[ 0 ] ) / 2, ( m.a[ 1 ] + m.b[ 1 ] ) / 2 ] : m.head ? m.head.slice( 0, 2 ) : m.from ? m.from.slice( 0, 2 ) : null );
const span = m => Math.hypot( m.b[ 0 ] - m.a[ 0 ], m.b[ 1 ] - m.a[ 1 ] );

// Spans [ y0, y1 ] clipped to [ 0, top ], sorted and merged where they touch.
function mergeSpans( spans, top ) {

	const clipped = spans.map( ( [ a, b ] ) => [ Math.max( 0, a ), Math.min( top, b ) ] ).filter( ( [ a, b ] ) => b - a > 1e-6 ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
	const out = [];
	for ( const span of clipped ) {

		const last = out.at( - 1 );
		if ( last && span[ 0 ] <= last[ 1 ] + 1e-6 ) last[ 1 ] = Math.max( last[ 1 ], span[ 1 ] );
		else out.push( [ ...span ] );

	}

	return out;

}

// A member's height, up from the pour's bottom: [ low, high ] (a kicker along the bottom at 0).
function heightOf( m ) {

	if ( m.y0 !== undefined && m.y1 !== undefined ) return [ Math.min( m.y0, m.y1 ), Math.max( m.y0, m.y1 ) ];
	if ( m.y !== undefined ) return [ m.y, m.y ];
	if ( m.top !== undefined && m.bottom !== undefined ) return [ m.bottom, m.top ];
	if ( m.head && m.foot ) return [ Math.min( m.head[ 2 ], m.foot[ 2 ] ), Math.max( m.head[ 2 ], m.foot[ 2 ] ) ];
	if ( m.from && m.to ) return [ Math.min( m.from[ 2 ], m.to[ 2 ] ), Math.max( m.from[ 2 ], m.to[ 2 ] ) ];
	return [ 0, 0 ];

}

const TOL = 0.01;
// The forms' own checks (formwork-design.js, falsework-design.js), left out where nothing's formed.
const FORM_CHECKS = [ 'clamp-size', 'clamp-load', 'no-spacing', 'pressure-high', 'tie-load', 'panel-rating', 'tube-size', 'tube-check', 'braces', 'engineer', 'strip-time', 'boards-deep', 'kickers', 'stakes' ];
const CLAMP_CHECKS = [ 'clamp-size', 'clamp-load', 'no-spacing' ];

// A forms plan with the forms off the pour's against faces: { ...plan, members, quantities, contact,
// summary, flags, against: { faces, area }, oneSided }. `what`: what they're cast against, in words;
// `covered`: { [ n ]: [ [ y0, y1 ], ... ] }, where on each face (m up from the pour's bottom) the work
// it's cast against is (a face left out of it is covered all the way up). Unchanged where none are
// against (and for existing or demo concrete, which has no forms).
export function applyAgainst( plan, kind, params, { what = 'existing work or the earth', covered = null } = {} ) {

	if ( plan.system !== 'none' && roundByNumber( kind, params ) ) {

		return { ...plan, flags: [ ...plan.flags, { id: 'against-round', level: 'note', text: `A round column is cast against all round or not at all: its face numbers (${ params.against.join( ', ' ) }) are left out. Give all to cast it against all round.`, source: 'tool default' } ] };

	}

	if ( plan.system === 'none' || ! againstFaces( kind, params ).length ) return plan;
	const faces = pourFaces( kind, params );
	// How tall a face is: a slab's edge its thickness.
	const top = face => kind === SLAB ? params.thickness : face.height;
	const named = params.against === 'all' ? faces : faces.filter( face => params.against.includes( face.n ) );
	// Each face's covered spans; a face sharing no height with what's behind it left out.
	const spans = new Map();
	for ( const face of named ) {

		const list = mergeSpans( covered?.[ face.n ] ?? [ [ - Infinity, Infinity ] ], top( face ) );
		if ( list.length ) spans.set( face, list );

	}

	const against = named.filter( face => spans.has( face ) );
	if ( ! against.length ) return plan;
	const full = face => {

		const list = spans.get( face );
		return list.length === 1 && list[ 0 ][ 0 ] <= TOL && list[ 0 ][ 1 ] >= top( face ) - TOL;

	};
	// Whether a height on a face (a member's, clipped to the face) lies within what covers it there.
	const coveredAt = ( face, [ lo, hi ] ) => {

		if ( full( face ) ) return true;
		const clip = y => Math.max( 0, Math.min( y, top( face ) ) );
		const [ a, b ] = [ clip( lo ), clip( hi ) ];
		return spans.get( face ).some( ( [ y0, y1 ] ) => a >= y0 - TOL && b <= y1 + TOL );

	};
	const onAgainst = ( face, m ) => !! face && spans.has( face ) && coveredAt( face, heightOf( m ) );
	const area = against.reduce( ( sum, face ) => sum + face.length * spans.get( face ).reduce( ( h, [ a, b ] ) => h + b - a, 0 ), 0 );
	const numbers = against.map( face => face.n );
	const list = against.length === faces.length ? 'All its faces' : `Face${ numbers.length > 1 ? 's' : '' } ${ numbers.join( ', ' ) }`;
	// Faces covered only part of their height, in words: "face 1 to 1.00 m up".
	const partial = against.filter( face => ! full( face ) ).map( face => `face ${ face.n } ${ spans.get( face ).map( ( [ a, b ] ) => a <= TOL ? `to ${ b.toFixed( 2 ) } m up` : `${ a.toFixed( 2 ) } to ${ b.toFixed( 2 ) } m up` ).join( ' and ' ) }` );
	const part = partial.length ? ` (${ partial.join( ', ' ) }, formed the rest of its height)` : '';
	const flags = [ ...plan.flags ];
	if ( ! ( plan.contact > 0 ) ) {

		flags.push( { id: 'against', level: 'note', text: `${ list } cast against ${ what }${ part }.`, source: 'tool default' } );
		return { ...plan, flags, against: { faces: numbers, area: 0 }, oneSided: false };

	}

	let ties = 0, clamps = 0;
	const members = plan.members.filter( m => {

		if ( m.type === 'tie' ) {

			const ends = [ 1, - 1 ].map( k => [ m.at[ 0 ] + m.across[ 0 ] * m.face * k, m.at[ 1 ] + m.across[ 1 ] * m.face * k ] );
			const cut = ends.some( p => against.some( face => onFace( face, p ) && coveredAt( face, [ m.y, m.y ] ) ) );
			if ( cut ) ties ++;
			return ! cut;

		}

		// A column's clamps can't wrap it where it's cast against something on a face.
		if ( m.type === 'clamp' ) {

			if ( kind !== COLUMN || ! against.some( face => coveredAt( face, [ m.y, m.y ] ) ) ) return true;
			clamps ++;
			return false;

		}

		// A round column's tube or form: only cast against all round leaves it out.
		if ( m.type === 'tube' || m.type === 'roundForm' ) return params.against !== 'all';

		if ( m.type === 'spreader' ) return ! [ m.a, m.b ].some( p => onAgainst( faceOf( faces, p ), m ) );
		if ( m.type === 'reshore' ) return true;
		const p = planPoint( m );
		if ( ! p ) return true;
		return ! onAgainst( faceOf( faces, p, m.out ?? null ), m );

	} ).map( m => {

		// Sheathing, studs, panels on a face covered at its foot (or its head) only: from the top of
		// what covers it up (or to its bottom), not down through it.
		if ( m.y0 === undefined || m.y1 === undefined || m.type === 'shore' || m.type === 'jack' || m.type === 'frame' ) return m;
		const p = planPoint( m );
		const face = p && faceOf( faces, p, m.out ?? null );
		if ( ! face || ! spans.has( face ) || full( face ) ) return m;
		let [ y0, y1 ] = [ m.y0, m.y1 ];
		for ( const [ a, b ] of spans.get( face ) ) {

			if ( a <= y0 + TOL && b > y0 && b < y1 - TOL ) y0 = b;
			else if ( b >= y1 - TOL && a < y1 && a > y0 + TOL ) y1 = a;

		}

		return y0 === m.y0 && y1 === m.y1 ? m : { ...m, y0, y1 };

	} );
	// Every face against all the way up: none at all (a round column's faces are its outline's chords).
	const contact = against.length === faces.length && against.every( full ) ? 0 : Math.max( 0, plan.contact - area );
	// Cast against on every face: nothing left to form.
	const none = contact < 1e-6;
	const quantities = recount( plan, members, contact );
	// Single-sided: its ties all gone and a side still formed.
	const sideFormed = members.some( m => ( m.type === 'ply' || m.type === 'panel' || m.type === 'board' ) && ! m.end );
	const oneSided = ! none && ties > 0 && sideFormed && ! members.some( m => m.type === 'tie' );
	if ( ( oneSided || none ) && quantities.ties ) quantities.ties = { ...quantities.ties, count: 0, holes: 0 };
	if ( none ) flags.push( { id: 'against', level: 'note', text: `${ list } cast against ${ what }: cast against on every face, no forms (${ plan.contact.toFixed( 2 ) } m² less form contact). Clean and roughen the existing faces (or place a bond break) as the engineer specifies.`, source: 'tool default' } );
	else flags.push( { id: 'against', level: 'note', text: `${ list } cast against ${ what }${ part }: no forms there, ${ ( plan.contact - contact ).toFixed( 2 ) } m² less form contact. Clean and roughen the existing face (or place a bond break) as the engineer specifies.`, source: 'tool default' } );
	if ( oneSided ) flags.push( { id: 'one-sided', level: 'warn', text: `Formed on one side only, against ${ what }: no ties through it, so it's a single-sided form. The concrete's full pressure${ plan.pressure ? ` (${ plan.pressure.design.toFixed( 1 ) } kPa)` : '' } goes back through a single-sided bracing system (strongbacks or brace frames anchored to the slab or the ground), designed by a professional engineer.`, source: SOURCE } );
	else if ( ties && ! none ) flags.push( { id: 'ties-against', level: 'note', text: `${ ties } ties left out where they'd pass through a face cast against ${ what }.`, source: 'tool default' } );
	if ( clamps && ! none ) flags.push( { id: 'column-against', level: 'warn', text: 'Column clamps can\'t wrap a column cast against something on a face: tie the forms back to the existing work with anchors and strongbacks, to an engineer\'s design.', source: SOURCE } );
	const summary = none ? 'none: cast against on every face' : summaryOf( plan, kind, params, quantities, members, { oneSided } );
	// The forms' checks only for what's still formed: none at all with nothing formed; a column's
	// clamp checks (its width among them) gone with its clamps; ties' with its ties.
	const unformed = id => ( none && FORM_CHECKS.includes( id ) ) || ( ( oneSided || none ) && id === 'tie-load' ) || ( clamps && CLAMP_CHECKS.includes( id ) );
	return { ...plan, members, quantities, contact, summary, flags: flags.filter( f => ! unformed( f.id ) ), against: { faces: numbers, area: plan.contact - contact }, oneSided };

}

// The quantities counted again from the members left.
function recount( plan, members, contact ) {

	const q = { ...plan.quantities, contact };
	const of = type => members.filter( m => m.type === type );
	const sheet = SHEET_SIZE[ 0 ] * SHEET_SIZE[ 1 ];
	if ( q.plySheets !== undefined ) q.plySheets = Math.ceil( contact / sheet - 1e-9 );
	if ( q.studs ) q.studs = { ...q.studs, count: of( 'stud' ).length, metres: of( 'stud' ).reduce( ( s, m ) => s + m.y1 - m.y0, 0 ) };
	if ( q.stiffeners ) q.stiffeners = { ...q.stiffeners, count: of( 'stud' ).length, metres: of( 'stud' ).reduce( ( s, m ) => s + m.y1 - m.y0, 0 ) };
	if ( q.walers ) {

		const metres = of( 'waler' ).reduce( ( s, m ) => s + span( m ), 0 );
		q.walers = { ...q.walers, metres, lumber: 2 * metres };

	}

	if ( q.ties ) q.ties = { ...q.ties, count: of( 'tie' ).length, holes: q.ties.holes ? 2 * of( 'tie' ).length : 0 };
	if ( q.kickers ) q.kickers = { ...q.kickers, ...( q.kickers.metres !== undefined ? { metres: of( 'kicker' ).filter( m => m.a ).reduce( ( s, m ) => s + span( m ), 0 ) } : {} ), count: of( 'kicker' ).filter( m => m.from ).length };
	if ( q.braces ) q.braces = { ...q.braces, count: of( 'brace' ).length, ...( q.braces.strongbacks !== undefined ? { strongbacks: of( 'strongback' ).length } : {} ) };
	if ( q.stakes ) q.stakes = { count: of( 'stake' ).length };
	if ( q.bulkheads ) q.bulkheads = { count: of( 'ply' ).filter( m => m.end ).length };
	if ( q.spreaders ) q.spreaders = { count: of( 'spreader' ).length };
	if ( q.boards ) {

		const boards = of( 'board' );
		const stack = q.boards.sizes?.length || 1;
		q.boards = { ...q.boards, count: boards.length, metres: boards.reduce( ( s, m ) => s + span( m ), 0 ), sides: boards.filter( m => ! m.end ).reduce( ( s, m ) => s + span( m ), 0 ) / stack };

	}

	if ( q.panels ) {

		const panels = of( 'panel' );
		const sizes = {};
		for ( const m of panels.filter( m => ! m.filler ) ) {

			const name = `${ span( m ).toFixed( 2 ) } × ${ ( m.y1 - m.y0 ).toFixed( 2 ) } m`;
			sizes[ name ] = ( sizes[ name ] ?? 0 ) + 1;

		}

		q.panels = { ...q.panels, count: panels.filter( m => ! m.filler ).length, ...( q.panels.sizes ? { sizes } : {} ) };
		if ( q.fillers ) q.fillers = { count: panels.filter( m => m.filler ).length };

	}

	if ( q.clamps ) q.clamps = { ...q.clamps, count: of( 'clamp' ).length };
	if ( q.yokes ) q.yokes = { count: of( 'clamp' ).length };
	if ( q.edges ) q.edges = { metres: of( 'edge' ).filter( m => ! m.drop ).reduce( ( s, m ) => s + span( m ), 0 ) + of( 'edge' ).filter( m => m.drop ).reduce( ( s, m ) => s + span( m ), 0 ), brackets: of( 'bracket' ).length };
	return q;

}

// The plan's one-line summary, its counts as they are now.
function summaryOf( plan, kind, params, q, members, { oneSided } ) {

	if ( plan.system === 'job-built' && kind !== COLUMN ) {

		const pad = plan.spacing.ties === null || oneSided;
		return `${ jobBuiltSummary( { ply: q.ply, stud: q.studs.size, waler: q.walers.size, tie: q.ties.kind }, { ...plan.spacing, tieLoad: q.ties.load }, q, pad ) }${ oneSided ? '; single-sided: no ties, braced back' : '' }`;

	}

	if ( plan.system === 'lumber' || plan.system === 'on-grade' ) {

		const words = lumberSummary( q.boards.sizes, q );
		return plan.system === 'on-grade' ? words.replace( 'side boards on edge', 'edge boards' ) : words;

	}

	if ( plan.system === 'hand-set' || plan.system === 'gang' ) {

		const how = plan.summary.slice( 0, plan.summary.indexOf( ': ' ) );
		const sizes = Object.entries( q.panels.sizes ).map( ( [ name, count ] ) => `${ count } × ${ name }` ).join( ' + ' );
		return `${ how }: ${ sizes }${ q.fillers.count ? `, ${ q.fillers.count } filler${ q.fillers.count > 1 ? 's' : '' }` : '' }, ${ q.ties.count } ties${ q.braces.count ? `, ${ q.braces.count } pipe braces at ${ q.braces.at.toFixed( 1 ) } m` : '' }${ oneSided ? '; single-sided: no ties, braced back' : '' }`;

	}

	if ( kind === COLUMN ) {

		const formed = members.filter( m => m.type === 'ply' || ( m.type === 'panel' ) ).length;
		const parts = [ q.plySheets !== undefined ? `${ q.plySheets } sheet${ q.plySheets === 1 ? '' : 's' }` : '', q.stiffeners ? `${ q.stiffeners.count } stiffeners` : '', q.braces ? `${ q.braces.count } pipe braces` : '' ].filter( Boolean );
		return `${ plan.label.replace( /^./, c => c.toUpperCase() ) } on ${ formed } face${ formed === 1 ? '' : 's' }, no clamps (cast against on the others): ${ parts.join( ', ' ) }`;

	}

	if ( kind === SLAB ) return `${ plan.summary }; edge forms on ${ ( q.edges?.metres ?? 0 ).toFixed( 1 ) } m of edge`;
	return plan.summary;

}

// Which of a pour's faces (in site coordinates: [ { n, a, b } ]) lie on another outline (rings of
// [ [ e, n ] ], site coordinates) within tol: a face counts when its quarter, middle and three-quarter
// points are all within tol of one of the other's edges. [ n, ... ].
export function facesTouching( faces, rings, tol = TOUCHING ) {

	const edges = rings.flatMap( ring => ring.map( ( p, i ) => [ p, ring[ ( i + 1 ) % ring.length ] ] ) );
	const near = ( [ x, y ] ) => edges.some( ( [ p, q ] ) => {

		const [ ex, ey ] = [ q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ];
		const l2 = ex * ex + ey * ey;
		const t = l2 > 0 ? Math.max( 0, Math.min( 1, ( ( x - p[ 0 ] ) * ex + ( y - p[ 1 ] ) * ey ) / l2 ) ) : 0;
		return Math.hypot( x - p[ 0 ] - ex * t, y - p[ 1 ] - ey * t ) <= tol;

	} );
	return faces.filter( face => [ 0.25, 0.5, 0.75 ].every( k => near( [ face.a[ 0 ] + ( face.b[ 0 ] - face.a[ 0 ] ) * k, face.a[ 1 ] + ( face.b[ 1 ] - face.a[ 1 ] ) * k ] ) ) ).map( face => face.n );

}

// A pour's faces in words for the P panel, each with the way it faces on the site (heading: the
// pour's, degrees clockwise from north): "1 S 1.50 m · 2 E 1.50 m ...".
export function facesWords( kind, params, heading = 0 ) {

	const compass = [ 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW' ];
	const r = heading * Math.PI / 180;
	return pourFaces( kind, params ).map( face => {

		// Turned to the site: east and north of its out.
		const [ e, n ] = [ face.out[ 0 ] * Math.cos( r ) + face.out[ 1 ] * Math.sin( r ), - face.out[ 0 ] * Math.sin( r ) + face.out[ 1 ] * Math.cos( r ) ];
		const bearing = ( Math.atan2( e, n ) * 180 / Math.PI + 360 ) % 360;
		return `${ face.n } ${ compass[ Math.round( bearing / 45 ) % 8 ] } ${ face.length.toFixed( 2 ) } m`;

	} ).join( ' · ' );

}
