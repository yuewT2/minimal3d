(async function (Scratch) {
	'use strict';

	if (!Scratch.extensions.unsandboxed) throw new Error('min3d must be ran unsandboxed!');

	let screenNativeSize = Scratch.renderer.getNativeSize();

	// LIBRARIES

	const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js");

	// CANVAS SETUP
	const DRAWABLE_GROUP_NAME = "min3d";
	const DRAW_BEFORE = "pen";
	const DRAWABLE_DISPLAY_NAME = "min3d";

	const renderer = Scratch.vm.renderer;
	const runtime = Scratch.vm.runtime;

	const canvas = document.createElement("canvas");
	canvas.width = screenNativeSize[0];
	canvas.height = screenNativeSize[1];

	const Skin = renderer.exports.Skin;

	class NewCanvasSkin extends Skin {
		constructor(id, renderer) {
			super(id, renderer);
			const gl = renderer.gl;
			const texture = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			this._texture = texture;
			this._rotationCenter = [240, 180];
		}
		dispose() {
			if (this._texture) {
				this._renderer.gl.deleteTexture(this._texture);
				this._texture = null;
			}
			super.dispose();
		}
		get size() {
			return [480, 360];
		}
		getTexture(scale) {
			return this._texture || super.getTexture();
		}
		setContent(textureData) {
			const gl = this._renderer.gl;
			gl.bindTexture(gl.TEXTURE_2D, this._texture);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
			this.emitWasAltered();
		}
	}

	let index = renderer._groupOrdering.indexOf(DRAW_BEFORE);
	renderer._groupOrdering.splice(index + 1, 0, DRAWABLE_GROUP_NAME);

	renderer._layerGroups[DRAWABLE_GROUP_NAME] = {
		groupIndex: 0,
		drawListOffset: renderer._layerGroups[DRAW_BEFORE].drawListOffset,
	};

	for (let i = 0; i < renderer._groupOrdering.length; i++) {
		renderer._layerGroups[renderer._groupOrdering[i]].groupIndex = i;
	}

	let skinId = renderer._nextSkinId++;
	let skin = new NewCanvasSkin(skinId, renderer);
	renderer._allSkins[skinId] = skin;

	let drawableId = renderer.createDrawable(DRAWABLE_GROUP_NAME);

	renderer._allDrawables[drawableId].customDrawableName = DRAWABLE_DISPLAY_NAME;

	renderer.updateDrawableSkinId(drawableId, skinId);

	const drawOriginal = renderer.draw;
	let tickRedraw = false;
	renderer.draw = function () {
		if (this.dirty || tickRedraw) redraw();
		drawOriginal.call(this);
	}

	// UTILITY BLOCKS
	function toRadians(degrees) { return degrees * (Math.PI / 180) }
	function toDegrees(radians) { return radians * (180 / Math.PI) }

	// THREE.JS SETUP
	const scene = new THREE.Scene();
	const threeRenderer = new THREE.WebGLRenderer({ antialias: true });
	const camera = new THREE.PerspectiveCamera(75, screenNativeSize[0] / screenNativeSize[1], 0.1, 1000);

	threeRenderer.setSize(screenNativeSize[0], screenNativeSize[1]);
	threeRenderer.setClearAlpha(0);

	// SCENE SETUP
	let objects = new Map();
	let materials = new Map();
	let textures = new Map();
	let lights = new Map();

	// REDRAWING
	function redraw() {
		tickRedraw = true;
		threeRenderer.render(scene, camera);
		skin.setContent(threeRenderer.domElement);
		runtime.requestRedraw();
		tickRedraw = false;
	}
	redraw();

	class min3d {
		getInfo() {
			return {
				id: 'min3d',
				name: 'min3d',
				color1: '#75829e',
				blocks: [
					{
						opcode: 'resetscene',
						blockType: Scratch.BlockType.COMMAND,
						text: 'dispose everything'
					},
					{
						opcode: 'cameraperspectivesettings',
						blockType: Scratch.BlockType.COMMAND,
						text: 'set camera [SETTING] [VALUE]',
						arguments: {
							SETTING: { type: Scratch.ArgumentType.STRING, menu: 'CAMERA_SETTINGS' },
							VALUE: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' }
						}
					},
					{
						opcode: 'setcameratransformxyz',
						blockType: Scratch.BlockType.COMMAND,
						text: 'set camera [TRANSFORM] [AXIS] [VALUE]',
						arguments: {
							TRANSFORM: { type: Scratch.ArgumentType.STRING, menu: 'CAMERA_TRANSFORMS' },
							AXIS: { type: Scratch.ArgumentType.STRING, menu: 'AXIS' },
							VALUE: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' }
						}
					},
					{
						opcode: 'setcameratransform',
						blockType: Scratch.BlockType.COMMAND,
						text: 'set camera [TRANSFORM] [X] [Y] [Z]',
						arguments: {
							TRANSFORM: { type: Scratch.ArgumentType.STRING, menu: 'CAMERA_TRANSFORMS' },
							X: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' },
							Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' },
							Z: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' }
						}
					},
					{
						opcode: 'changecameratransform',
						blockType: Scratch.BlockType.COMMAND,
						text: 'change camera [TRANSFORM] [X] [Y] [Z]',
						arguments: {
							TRANSFORM: { type: Scratch.ArgumentType.STRING, menu: 'CAMERA_TRANSFORMS' },
							X: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' },
							Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' },
							Z: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' }
						}
					},

					{
						opcode: 'setpositiontransformxyz',
						blockType: Scratch.BlockType.COMMAND,
						text: 'set [OBJECT] [TRANSFORM] [AXIS] [VALUE]',
						arguments: {
							OBJECT: { type: Scratch.ArgumentType.STRING },
							TRANSFORM: { type: Scratch.ArgumentType.STRING, menu: 'OBJECT_TRANSFORMS' },
							AXIS: { type: Scratch.ArgumentType.STRING, menu: 'AXIS' },
							VALUE: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' }
						}
					},
					{
						opcode: 'setobjecttransform',
						blockType: Scratch.BlockType.COMMAND,
						text: 'set [OBJECT] [TRANSFORM] [X] [Y] [Z]',
						arguments: {
							OBJECT: { type: Scratch.ArgumentType.STRING },
							TRANSFORM: { type: Scratch.ArgumentType.STRING, menu: 'OBJECT_TRANSFORMS' },
							X: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' },
							Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' },
							Z: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' }
						}
					},
					{
						opcode: 'changeobjecttransform',
						blockType: Scratch.BlockType.COMMAND,
						text: 'change [OBJECT] [TRANSFORM] [X] [Y] [Z]',
						arguments: {
							OBJECT: { type: Scratch.ArgumentType.STRING },
							TRANSFORM: { type: Scratch.ArgumentType.STRING, menu: 'OBJECT_TRANSFORMS' },
							X: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' },
							Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' },
							Z: { type: Scratch.ArgumentType.NUMBER, defaultValue: '0' }
						}
					},
					{ blockType: Scratch.BlockType.LABEL, text: "logic" },
					{
						opcode: 'startTick',
						blockType: Scratch.BlockType.COMMAND,
						text: 'tick',
					},
					{
						opcode: 'tick',
						blockType: Scratch.BlockType.EVENT,
						text: 'when tick',
						isEdgeActivated: false
					},
				],
				menus: {
					CAMERA_SETTINGS: { acceptReporters: true, items: ['fov', 'near', 'far'] },
					CAMERA_TRANSFORMS: { acceptReporters: true, items: ['position', 'rotation'] },
					OBJECT_TRANSFORMS: { acceptReporters: true, items: ['position', 'rotation', 'scale'] },
					AXIS: { acceptReporters: true, items: ['x', 'y', 'z'] }
				}
			};
		}

		resetscene() {
			objects.clear();
			textures.clear();
			materials.clear();
			lights.clear();

			scene.traverse(function (child) {
				if (child.geometry) child.geometry.dispose();

				if (child.material) {
					if (Array.isArray(child.material)) {
						for (let i = 0; i < child.material.length; i++) {
							for (let key in child.material[i]) {
								if (child.material[i][key] && child.material[i][key].isTexture) {
									child.material[i][key].dispose();
								}
							}
							child.material[i].dispose();
						}
					} else {
						for (let key in child.material) {
							if (child.material[key] && child.material[key].isTexture) {
								child.material[key].dispose();
							}
						}
						child.material.dispose();
					}
				}
			});

			scene.clear();
		}

		// CAMERA
		cameraperspectivesettings(args) {
			const SETTING = args.SETTING;
			const VALUE = args.VALUE;
			if (SETTING === 'fov') camera.fov = VALUE;
			else if (SETTING === 'near') camera.near = VALUE;
			else camera.far = VALUE;
		}
		setcameratransformxyz(args) {
			const AXIS = args.AXIS;
			const VALUE = args.VALUE;
			const TRANSFORM = args.TRANSFORM;
			if (TRANSFORM === 'position') {
				if (AXIS === 'x') camera.position.x = VALUE;
				else if (AXIS === 'y') camera.position.y = VALUE;
				else camera.position.z = VALUE;
			}
			else {
				if (AXIS === 'x') camera.rotation.x = toRadians(VALUE);
				else if (AXIS === 'y') camera.rotation.y = toRadians(VALUE);
				else camera.rotation.z = toRadians(VALUE);
			}
		}
		setcameratransform(args) {
			const X = args.X;
			const Y = args.Y;
			const Z = args.Z;
			const TRANSFORM = args.TRANSFORM;
			if (TRANSFORM === 'position') camera.position.set(X, Y, Z);
			else camera.rotation.set(toRadians(X), toRadians(Y), toRadians(Z));
		}
		changecameratransform(args) {
			const TRANSFORM = args.TRANSFORM;
			const X = args.X;
			const Y = args.Y;
			const Z = args.Z;
			if (TRANSFORM === 'position') {
				camera.position.x += X;
				camera.position.y += Y;
				camera.position.z += Z;
			}
			else {
				camera.rotation.x += toRadians(X);
				camera.rotation.y += toRadians(Y);
				camera.rotation.z += toRadians(Z);
			}
		}

		// OBJECTS
		setpositiontransformxyz(args) {
			const OBJECT = objects.get(args.OBJECT);
			const AXIS = args.AXIS;
			const VALUE = args.VALUE;
			const TRANSFORM = args.TRANSFORM;
			if (TRANSFORM === 'position') {
				if (AXIS === 'x') OBJECT.position.x = VALUE;
				else if (AXIS === 'y') OBJECT.position.y = VALUE;
				else OBJECT.position.z = VALUE;
			}
			else if (TRANSFORM === 'rotation') {
				if (AXIS === 'x') OBJECT.rotation.x = toRadians(VALUE);
				else if (AXIS === 'y') OBJECT.rotation.y = toRadians(VALUE);
				else OBJECT.rotation.z = toRadians(VALUE);
			}
			else {
				if (AXIS === 'x') OBJECT.scale.x = VALUE;
				else if (AXIS === 'y') OBJECT.scale.y = VALUE;
				else OBJECT.scale.z = VALUE;
			}
		}
		setobjecttransform(args) {
			const OBJECT = objects.get(args.OBJECT);
			const X = args.X;
			const Y = args.Y;
			const Z = args.Z;
			const TRANSFORM = args.TRANSFORM;
			if (TRANSFORM === 'position') OBJECT.position.set(X, Y, Z);
			else if (TRANSFORM === 'rotation') OBJECT.rotation.set(toRadians(X), toRadians(Y), toRadians(Z));
			else OBJECT.scale.set(X, Y, Z);
		}
		changeobjecttransform(args) {
			const OBJECT = objects.get(args.OBJECT);
			const TRANSFORM = args.TRANSFORM;
			const X = args.X;
			const Y = args.Y;
			const Z = args.Z;
			if(TRANSFORM === 'position'){
				OBJECT.position.x += X;
				OBJECT.position.y += Y;
				OBJECT.position.z += Z;
			}
			else if(TRANSFORM === 'rotation'){
				OBJECT.rotation.x += toRadians(X);
				OBJECT.rotation.y += toRadians(Y);
				OBJECT.rotation.z += toRadians(Z);
			}
		}

		// TICKS
		startTick() {
			runtime.startHats(`min3d_tick`);

			redraw();
		}
		tick() { }
	}
	Scratch.extensions.register(new min3d());
})(Scratch);
