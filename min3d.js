// Minimal3D by yuewT2 (aka tad)
// Support these guys...
// eXtreme studios: https://discord.gg/wEWksn9p39
// D7 Studios: https://discord.gg/TaPe4azKUZ
// Warpdrive console: https://discord.gg/Xzhyttan6w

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

	const Skin = renderer.exports.Skin;

	class NewCanvasSkin extends Skin {
		constructor(id, renderer) {
			super(id, renderer);
			const gl = renderer.gl;
			const texture = gl.createTexture();
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			this._texture = texture;
			this._rotationCenter = [(screenNativeSize[0] / 2), (screenNativeSize[1] / 2)];
		}
		dispose() {
			if (this._texture) {
				this._renderer.gl.deleteTexture(this._texture);
				this._texture = null;
			}
			super.dispose();
		}
		get size() {
			return [screenNativeSize[0], screenNativeSize[1]];
		}
		getTexture(scale) {
			return this._texture || super.getTexture();
		}
		setContent(textureData) {
			const gl = this._renderer.gl;
			gl.bindTexture(gl.TEXTURE_2D, this._texture);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textureData);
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
	let shaders = new Map();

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
					{
						opcode: 'createcube',
						blockType: Scratch.BlockType.COMMAND,
						text: 'create cube [OBJECT] with material [MATERIAL]',
						arguments: {
							OBJECT: { type: Scratch.ArgumentType.STRING, defaultValue: 'Cube' },
							MATERIAL: { type: Scratch.ArgumentType.STRING, defaultValue: 'Material' }
						}
					},
					{ blockType: Scratch.BlockType.LABEL, text: "shaders" },
					{
						opcode: 'createshader',
						blockType: Scratch.BlockType.COMMAND,
						text: 'create shader [SHADER]',
						arguments: {
							SHADER: { type: Scratch.ArgumentType.STRING }
						}
					},
					{
						opcode: 'uploadglsl',
						blockType: Scratch.BlockType.COMMAND,
						text: 'set [SHADERTYPE] of [SHADER] code [CODE]',
						arguments: {
							SHADERTYPE: { type: Scratch.ArgumentType.STRING, menu: 'SHADER_TYPE' },
							SHADER: { type: Scratch.ArgumentType.STRING },
							CODE: { type: Scratch.ArgumentType.STRING }
						}
					},
					{
						opcode: 'creatematerial',
						blockType: Scratch.BlockType.COMMAND,
						text: 'create material [MATERIAL] with shader [SHADER]',
						arguments: {
							MATERIAL: { type: Scratch.ArgumentType.STRING },
							SHADER: { type: Scratch.ArgumentType.STRING }
						}
					},
					{
						opcode: 'setuniform',
						blockType: Scratch.BlockType.COMMAND,
						text: 'set [TYPE] uniform [UNIFORM] of material [MATERIAL] to [VALUE]',
						arguments: {
							TYPE: {
								type: Scratch.ArgumentType.STRING,
								menu: 'UNIFORM_TYPES'
							},
							UNIFORM: {
								type: Scratch.ArgumentType.STRING,
								defaultValue: 'time'
							},
							MATERIAL: {
								type: Scratch.ArgumentType.STRING,
								defaultValue: 'MyMaterial'
							},
							VALUE: {
								type: Scratch.ArgumentType.STRING,
								defaultValue: '0'
							}
						}
					},
					{
						opcode: 'applymaterial',
						blockType: Scratch.BlockType.COMMAND,
						text: 'apply material [MATERIAL] to [OBJECT]',
						arguments: {
							MATERIAL: { type: Scratch.ArgumentType.STRING },
							OBJECT: { type: Scratch.ArgumentType.STRING }
						}
					},
					{
						opcode: 'vector2',
						blockType: Scratch.BlockType.REPORTER,
						text: 'vector2 [x] [y]',
						arguments: {
							x: { type: Scratch.ArgumentType.NUMBER },
							y: { type: Scratch.ArgumentType.NUMBER },
						}
					},
					{
						opcode: 'vector3',
						blockType: Scratch.BlockType.REPORTER,
						text: 'vector3 [x] [y] [z]',
						arguments: {
							x: { type: Scratch.ArgumentType.NUMBER },
							y: { type: Scratch.ArgumentType.NUMBER },
							z: { type: Scratch.ArgumentType.NUMBER },
						}
					},
					{
						opcode: 'vector4',
						blockType: Scratch.BlockType.REPORTER,
						text: 'vector4 [x] [y] [z] [w]',
						arguments: {
							x: { type: Scratch.ArgumentType.NUMBER },
							y: { type: Scratch.ArgumentType.NUMBER },
							z: { type: Scratch.ArgumentType.NUMBER },
							w: { type: Scratch.ArgumentType.NUMBER },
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
					AXIS: { acceptReporters: true, items: ['x', 'y', 'z'] },
					SHADER_TYPE: { acceptReporters: true, items: ['fragment', 'vertex'] },
					UNIFORM_TYPES: { acceptReporters: true, items: ['float', 'vec2', 'vec3', 'vec4', 'texture'] },
				}
			};
		}

		resetscene() {
			objects.clear();
			textures.clear();
			materials.clear();
			lights.clear();
			shaders.clear();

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
			if (TRANSFORM === 'position') {
				OBJECT.position.x += X;
				OBJECT.position.y += Y;
				OBJECT.position.z += Z;
			}
			else if (TRANSFORM === 'rotation') {
				OBJECT.rotation.x += toRadians(X);
				OBJECT.rotation.y += toRadians(Y);
				OBJECT.rotation.z += toRadians(Z);
			}
		}

		// OBJECTS
		createcube(args) {
			const OBJECT = args.OBJECT;
			const MATERIAL = materials.get(args.MATERIAL);

			const GEOMETRY = new THREE.BoxGeometry(1, 1, 1);
			const CUBE = new THREE.Mesh(GEOMETRY, MATERIAL);

			CUBE.name = OBJECT;

			scene.add(CUBE);
			objects.set(OBJECT, CUBE);
		}

		// SHADERS
		createshader(args) {
			shaders.set(args.SHADER, {
				vertex: '',
				fragment: '',
				uniforms: {}
			});
		}
		uploadglsl(args) {
			const SHADER = shaders.get(args.SHADER);

			if (args.SHADERTYPE === 'fragment') {
				SHADER.fragment = args.CODE;
			} else {
				SHADER.vertex = args.CODE;
			}
		}
		creatematerial(args) {
			const SHADER = shaders.get(args.SHADER);
			if (!SHADER) return;

			const MATERIAL = new THREE.ShaderMaterial({
				vertexShader: SHADER.vertex,
				fragmentShader: SHADER.fragment,
				uniforms: {}
			});

			materials.set(args.MATERIAL, MATERIAL);
		}

		applymaterial(args) {
			const MATERIAL = materials.get(args.MATERIAL);
			const OBJECT = objects.get(args.OBJECT);

			if (!MATERIAL || !OBJECT) return;

			OBJECT.material = MATERIAL;
		}

		setuniform(args) {
			const MATERIAL = materials.get(args.MATERIAL);

			const UNIFORM = MATERIAL.uniforms[args.UNIFORM];

			switch (args.TYPE) {
				case 'float':
					UNIFORM.value = Scratch.Cast.toNumber(args.VALUE);
					break;

				case 'vec2':
				case 'vec3':
				case 'vec4':
					UNIFORM.value = args.VALUE;
					break;

				case 'texture':
					UNIFORM.value = textures.get(args.VALUE);
					break;
			}
		}

		vector2(args) {
			return new THREE.Vector2(args.x, args.y);
		}
		vector3(args) {
			return new THREE.Vector3(args.x, args.y, args.z);
		}
		vector4(args) {
			return new THREE.Vector4(args.x, args.y, args.z, args.w);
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
