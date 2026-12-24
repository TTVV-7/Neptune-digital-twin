// Chicago in City Drive: its landmarks' models and places (icon-places.js), its street things (usa-plan.js, usa-kit.js), its trees and its region.
// node --test scripts/test-city-chicago.mjs
import { testCity } from './usa/city-tests.mjs';

testCity( {
	city: 'chicago', name: 'Chicago', box: [ 41.6, - 87.95, 42.1, - 87.5 ], least: 28,
	inside: [ [ 41.8827, - 87.6233 ], [ 41.9088, - 87.6775 ], [ 41.7943, - 87.5907 ] ], outside: [ [ 43.0389, - 87.9065 ], [ 39.7684, - 86.1581 ] ],
} );
