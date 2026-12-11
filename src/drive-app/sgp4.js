// satellite.js's SGP4 alone (MIT, github.com/shashwatak/satellite-js), for the night sky's satellites
// (satellites.js): its index also brings its WebAssembly builds, which the page never needs and Vite
// can't bundle, and its package exports nothing else, so its own modules are taken by their paths.
export { twoline2satrec } from '../../node_modules/satellite.js/dist/io.js';
export { propagate, gstime } from '../../node_modules/satellite.js/dist/propagation.js';
export { eciToEcf } from '../../node_modules/satellite.js/dist/transforms.js';
