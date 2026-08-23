# Minimal 3D
**Minimal 3D** is a *TurboWarp* extension that uses *ThreeJS* for 3D rendering. Main goal of this extension is to have the best support for `ShaderMaterial` from ThreeJS.
As of right now the extension has blocks for these operations:
 - camera and object transforms
 - `ShaderMaterial` support

---

The previous section was vague so I will cover what this extension doesn't have yet in this one. 
The current material and shader system doesn't:

 1. expose the built in uniforms
 2. let the user pick the version of GLSL
 3. have defines
 4. have a block to let the user configure the material properties
 5. have all of the types *(`int`, `uint`, `bool`, `mat2`, `mat3`, `mat4`...)*
 6. have the full texture uniform support (it's missing `samplerCube`, `sampler3D`, `sampler2DArray`)
 7. material cloning

These are some of the more important features that will get implemented next (I will be crossing them as I add them).
