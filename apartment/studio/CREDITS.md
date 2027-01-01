# APT. SUN assets

The following [Poly Haven assets](https://polyhaven.com/license) are used under CC0, with local placement, material and scale adjustments. Each directory retains the original asset ID.

- [Dining Chair 02](https://polyhaven.com/a/dining_chair_02)
- [Mid Century Lounge Chair](https://polyhaven.com/a/mid_century_lounge_chair)
- [Modern Arm Chair 01](https://polyhaven.com/a/modern_arm_chair_01)
- [Modern Wooden Cabinet](https://polyhaven.com/a/modern_wooden_cabinet)
- [Throw Pillows 01](https://polyhaven.com/a/throw_pillows_01)
- [Herringbone Parquet](https://polyhaven.com/a/herringbone_parquet)
- [American Walnut Veneer](https://polyhaven.com/a/american_walnut_veneer)
- [Velour Velvet](https://polyhaven.com/a/velour_velvet)
- [Rough Linen](https://polyhaven.com/a/rough_linen)
- [Marble 01](https://polyhaven.com/a/marble_01)


Three.js r170 supplies the GLTFLoader, BufferGeometryUtils, RGBELoader and Reflector modules in ../lib. The imports use local paths. See ../lib/LICENSE.

## Editable geometry

The web scene is assembled in ../room.js. The bedroom is built by wardrobe.js, bedding.js and bedside.js. The kitchen uses kitchen.js, island.js and details.js. Dining and living areas use couture.js, dining.js, salon.js, books.js and decks.js. The vanity and toiletries come from basin.js. The sofa mesh comes from tools/upholstery.mjs. The browser uses the procedural bedding from bedding.js and no longer loads the legacy duvet or pillow GLBs.

The eleven project objects have separate scene groups with pivots on their supports. Their individual GLBs are snapshots exported from these groups. For web changes, edit the source groups and export again. The website retains its existing image-based skyline and reference images for the exterior and some of the grading. Browser-only effects include planar reflections, live water, controls and postprocessing.

## Reproducing the lighting and exports

Run a local server from the working checkout. The example uses port 8214. Point the scripts at this checkout, since the user preview on port 8237 can be a separate cached copy. The tools use Playwright with Chrome, clang++ with C++17, the Three r170 GLTFExporter, and a Python environment with bpy 5.1.2.

```sh
node tools/diffuse-bake.cjs http://127.0.0.1:8214 256
node tools/floor-bake.cjs http://127.0.0.1:8214 320
node tools/export-apartment.cjs http://127.0.0.1:8214 ./build/meshes /path/to/three/examples/jsm/exporters/GLTFExporter.js
SUN_PROBES=1 python tools/cycles-studio.py ./build/meshes/apartment.glb ./build/studio 3240 112
python tools/interior-cameras.py ./build/studio/APT-SUN.blend ./build/views 1920 52 11 8 7 2 9 4 5 10 3 6
```

The first pass traces static vertex visibility. The second writes floor-ao.png and contacts.png. Contact patches use local coordinates in ../contact.js, so the objects can move and scale independently. Recompute visibility after static geometry changes or a change of traversal order. Recompute the contact atlas after moving a pivot or changing a base.

The exporter writes the cutaway and eleven separate GLBs. Copy the individual project files to ../models and retain the cutaway with the Blender project. The Cycles pass produces the image cycles.png and west.hdr, east.hdr, salon.hdr. Copy the HDRs to this directory for local reflections in daylight. The interior camera script extends the packed Blender scene with the city backdrop, full-height shots and timeline camera markers. Frames 1 and 6 show the cutaway. The other frames use full-height walls and a removable ceiling. The skyline in the interior shots is a cylindrical backdrop.
