import { Box3 } from 'three';
import { localToEnu } from './geo.js';
import { clearances } from './precision.js';

// Dimension it (the Precise menu): what's selected dimensioned as a drawing would be, with
// dimension markups (markups.js) that the plan, print sheets and DXF all show: its overall size
// along its own sides (squared to the first selected's heading), set off outside it, and its
// clearances to what's around it (precision.js clearances, as the clearance labels show them).
// One step to undo.

const OFFSET = 1;
const REACH = 30;

// The dimensions for own sides (segments { a: [ e, n ], b }) among others', squared to heading:
// [ { a, b, offset, what } ], a and b [ e, n ] on plan.
export function dimensionsFor( own, others, heading, { offset = OFFSET, reach = REACH } = {} ) {

	if ( ! own.segments.length ) return [];
	const rad = heading * Math.PI / 180;
	const right = [ Math.cos( rad ), - Math.sin( rad ) ];
	const front = [ Math.sin( rad ), Math.cos( rad ) ];
	const toOwn = ( [ e, n ] ) => [ e * right[ 0 ] + n * right[ 1 ], e * front[ 0 ] + n * front[ 1 ] ];
	const toSite = ( u, v ) => [ u * right[ 0 ] + v * front[ 0 ], u * right[ 1 ] + v * front[ 1 ] ].map( mm );
	const us = [], vs = [];
	for ( const s of own.segments ) for ( const p of [ s.a, s.b ] ) {

		const [ u, v ] = toOwn( p );
		us.push( u );
		vs.push( v );

	}

	const [ u0, u1, v0, v1 ] = [ Math.min( ...us ), Math.max( ...us ), Math.min( ...vs ), Math.max( ...vs ) ];
	const out = [];
	// Across, along its back; along, down its right side: each set off outside it (a dimension's
	// offset is to the left of a -> b, so negative is out here).
	if ( u1 - u0 > 0.001 ) out.push( { a: toSite( u0, v0 ), b: toSite( u1, v0 ), offset: - offset, what: 'across' } );
	if ( v1 - v0 > 0.001 ) out.push( { a: toSite( u1, v0 ), b: toSite( u1, v1 ), offset: - offset, what: 'along' } );
	for ( const c of clearances( own, others, heading, reach ) ) out.push( { a: c.from, b: c.to, offset: 0, what: `to ${ c.of ?? 'the next' }` } );
	return out;

}

const mm = v => Math.round( v * 1000 ) / 1000 + 0;

export function setUpAutoDimension( { models, sidebar, snaps, transform, toast = () => {} } ) {

	async function dimension( entries ) {

		const list = entries.filter( e => e.kind !== 'markup' && ! e.placing );
		if ( ! list.length ) return toast( 'Select what to dimension (not a markup)' );
		const { own, others } = snaps.startMove( list );
		const dims = dimensionsFor( own, others, list[ 0 ].state.heading );
		if ( ! dims.length ) return toast( 'Nothing to dimension: it has no sides on plan' );
		// At its top, so they're seen over it on plan and on sheets.
		const box = new Box3();
		for ( const entry of list ) box.expandByObject( entry.pivot );
		const up = mm( box.isEmpty() ? 0 : localToEnu( box.max ).up );
		const configs = dims.map( d => ( {
			kind: 'markup',
			name: 'Dimension',
			params: { type: 'dimension', points: [ [ 0, 0, 0 ], [ mm( d.b[ 0 ] - d.a[ 0 ] ), mm( d.b[ 1 ] - d.a[ 1 ] ), 0 ] ], offset: d.offset, colour: 'white', text: '', vertical: false },
			east: d.a[ 0 ],
			north: d.a[ 1 ],
			up,
			heading: 0,
		} ) );
		const placed = await sidebar.placeConfigs( configs, 'dimension' );
		const clear = dims.length - dims.filter( d => d.what === 'across' || d.what === 'along' ).length;
		toast( `${ placed.length } dimensions: its size${ clear ? ` and ${ clear } clearance${ clear === 1 ? '' : 's' }` : '' }. They print on sheets and export to DXF` );
		return placed;

	}

	transform?.addMenuItem?.( {
		op: 'dimension',
		name: 'Dimension it',
		title: 'Its overall size and its clearances to what\'s around it, as dimension markups (on plan, sheets and DXF)',
		shown: entries => entries.some( e => e.kind !== 'markup' ),
		run: entries => dimension( entries ),
	} );

	return { dimension };

}
