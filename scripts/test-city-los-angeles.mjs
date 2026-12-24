// Los Angeles in City Drive: its landmarks' models and places (icon-places.js), its street things (usa-plan.js, usa-kit.js), its trees and its region.
// node --test scripts/test-city-los-angeles.mjs
import { testCity } from './usa/city-tests.mjs';

testCity( {
	city: 'losangeles', name: 'Los Angeles', box: [ 33.7, - 118.7, 34.35, - 117.9 ], least: 30,
	inside: [ [ 34.0522, - 118.2437 ], [ 34.1017, - 118.3387 ], [ 33.9870, - 118.4723 ] ], outside: [ [ 32.7157, - 117.1611 ], [ 34.4208, - 119.6982 ] ],
} );
