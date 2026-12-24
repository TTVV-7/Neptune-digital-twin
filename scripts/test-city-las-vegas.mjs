// Las Vegas in City Drive: its landmarks' models and places (icon-places.js), its street things (usa-plan.js, usa-kit.js), its trees and its region.
// node --test scripts/test-city-las-vegas.mjs
import { testCity } from './usa/city-tests.mjs';

testCity( {
	city: 'vegas', name: 'Las Vegas', box: [ 35.9, - 115.4, 36.35, - 114.9 ], least: 24,
	inside: [ [ 36.1126, - 115.1728 ], [ 36.1706, - 115.1440 ] ], outside: [ [ 35.1983, - 114.0530 ], [ 34.0522, - 118.2437 ] ],
} );
