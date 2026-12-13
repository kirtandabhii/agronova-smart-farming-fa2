# The 3D field

Source for `static/field3d.js`, the living field on the Ask page. `field.js` is the scene, `textures.js` paints every
material (no image files), `shaders.js` holds the sky, soil and film finish. three.js 0.170 (MIT) is bundled in.

Rebuild after editing (needs Node):

    npm install three@0.170.0 esbuild
    npx esbuild scene3d/field.js --bundle --format=esm --minify --outfile=static/field3d.js
