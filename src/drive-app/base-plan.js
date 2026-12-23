import { AdditiveBlending, Box3, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, Mesh, ShaderMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three';

// Building on the spot (docs/world-drive.md, "Building by driving onto the plan"; Tom, 2026-12-23):
// the next building of your Moon base stands where it will be as a glowing blue plan of itself, with
// its name, its price and how much of that you have over it. Drive onto it with the coins and the
// Build button takes them (main.js, by the coin shop's own way of buying); then the building comes
// up out of the ground through the plan (moon-base.js's rise).

const BLUE = new Color( 0x35b6ff );
const GOLD = new Color( 0xffc83d );

// The plan's look: edges bright, bands of light running up it, see-through.
function planMaterial() {

	return new ShaderMaterial( {
		uniforms: { time: { value: 0 }, colour: { value: BLUE.clone() }, strength: { value: 1 } },
		vertexShader: /* glsl */ `
			varying vec3 vN;
			varying vec3 vV;
			varying float vY;
			varying float vFar;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vec4 at = modelViewMatrix * vec4( position, 1.0 );
				vN = normalize( normalMatrix * normal );
				vV = normalize( - at.xyz );
				vFar = length( at.xyz );
				vY = ( modelMatrix * vec4( position, 1.0 ) ).y;
				gl_Position = projectionMatrix * at;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float time;
			uniform vec3 colour;
			uniform float strength;
			varying vec3 vN;
			varying vec3 vV;
			varying float vY;
			varying float vFar;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				float rim = pow( 1.0 - abs( dot( normalize( vN ), normalize( vV ) ) ), 1.8 );
				float lines = 0.65 + 0.35 * step( 0.5, fract( vY * 3.0 - time * 0.4 ) );
				float sweep = smoothstep( 0.86, 1.0, fract( vY * 0.09 - time * 0.22 ) );
				float a = ( 0.07 + 0.62 * rim ) * lines + 0.35 * sweep;
				// (Gone close to: driven into, it's not in the way of seeing.)
				gl_FragColor = vec4( colour * ( 0.7 + 0.6 * sweep ), a * strength * smoothstep( 7.0, 24.0, vFar ) );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
	} );

}

// model: the building as moon-base.js makes it (its art comes in by itself: its userData.ready).
// Returned: { group (on the ground at its spot, unturned), show( have ), update( t ), reach (m),
// dispose() }.
export function makePlan( item, model, heading = 180 ) {

	const material = planMaterial();
	const group = new Group();
	group.name = `moon-base-plan-${ item.id }`;
	model.rotation.y = - heading * Math.PI / 180;
	group.add( model );
	const ghost = () => {

		const hidden = [];
		model.traverse( child => {

			if ( child.isSprite || child.isPoints ) hidden.push( child );
			if ( child.isMesh && child.material !== material ) {

				// (Glows and beams are left out of it.)
				if ( child.material.blending === AdditiveBlending || child.material.visible === false ) hidden.push( child );
				else child.material = material;

			}

		} );
		for ( const child of hidden ) child.visible = false;

	};
	ghost();
	model.userData.ready?.then( ghost );
	const size = new Box3().setFromObject( model ).getSize( new Vector3() );
	const reach = Math.max( 9, Math.min( 22, Math.hypot( size.x, size.z ) / 2 + 3 ) );
	// A ring of light round it, rising and fading.
	const wall = new Mesh( new CylinderGeometry( reach, reach, 2.6, 64, 1, true ).translate( 0, 1.3, 0 ), curtainMaterial( BLUE ) );
	wall.renderOrder = 2;
	group.add( wall );
	const canvas = document.createElement( 'canvas' );
	canvas.width = 512;
	canvas.height = 192;
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	const sign = new Sprite( new SpriteMaterial( { map: texture, transparent: true, depthWrite: false } ) );
	sign.scale.set( 11, 4.125, 1 );
	sign.position.y = Math.min( 16, size.y ) + 4.2;
	group.add( sign );
	let shown = '';
	let seen = 0.8;
	return {
		group, reach, item,
		// have: the coins there are.
		show( have ) {

			const can = have >= item.price;
			const key = `${ can }|${ Math.min( have, item.price ) }`;
			if ( key === shown ) return;
			shown = key;
			for ( const one of [ material, wall.material ] ) one.uniforms.colour.value.copy( can ? GOLD : BLUE );
			const ctx = canvas.getContext( '2d' );
			ctx.clearRect( 0, 0, 512, 192 );
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.lineJoin = 'round';
			const words = ( text, y, font, colour ) => {

				ctx.font = font;
				ctx.lineWidth = 10;
				ctx.strokeStyle = 'rgba( 4, 12, 26, 0.85 )';
				ctx.strokeText( text, 256, y, 490 );
				ctx.fillStyle = colour;
				ctx.fillText( text, 256, y, 490 );

			};
			words( `${ item.icon } ${ item.name }`, 44, '800 46px system-ui, sans-serif', '#fff' );
			words( can ? 'Drive in to build it' : `🪙 ${ have.toLocaleString( 'en' ) } of ${ item.price.toLocaleString( 'en' ) }`, 104, '700 36px system-ui, sans-serif', can ? '#ffd75e' : '#9fdcff' );
			ctx.fillStyle = 'rgba( 4, 12, 26, 0.75 )';
			ctx.beginPath();
			ctx.roundRect( 96, 146, 320, 22, 11 );
			ctx.fill();
			ctx.fillStyle = can ? '#ffc83d' : '#35b6ff';
			ctx.beginPath();
			ctx.roundRect( 99, 149, Math.max( 16, 314 * Math.min( 1, have / item.price ) ), 16, 8 );
			ctx.fill();
			texture.needsUpdate = true;

		},
		// inside: the car's on it, so it's fainter to see out of.
		update( t, inside = false ) {

			material.uniforms.time.value = wall.material.uniforms.time.value = t;
			seen += ( ( inside ? 0.3 : 0.8 ) - seen ) * 0.08;
			material.uniforms.strength.value = seen * ( 0.88 + 0.12 * Math.sin( t * 2.4 ) );

		},
		dispose() {

			group.removeFromParent();
			group.traverse( child => {

				if ( ! child.userData.shared ) child.geometry?.dispose();

			} );
			material.dispose();
			wall.material.dispose();
			texture.dispose();

		},
	};

}

// A curtain of light standing on the ground: bright at its foot, gone at its top, slow streaks in it.
// (The collecting rings' too, moon-base.js.) uv y: 0 at the foot, 1 at the top.
export function curtainMaterial( colour ) {

	return new ShaderMaterial( {
		uniforms: { time: { value: 0 }, colour: { value: new Color( colour ) }, strength: { value: 1 } },
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float time;
			uniform vec3 colour;
			uniform float strength;
			varying vec2 vUv;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				float streak = 0.6 + 0.25 * sin( vUv.x * 188.5 + time * 0.9 ) + 0.15 * sin( vUv.x * 314.2 - time * 1.7 );
				float a = pow( 1.0 - vUv.y, 2.6 ) * 0.55 * streak + smoothstep( 0.05, 0.0, vUv.y ) * 0.9;
				gl_FragColor = vec4( colour, a * strength );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
	} );

}
