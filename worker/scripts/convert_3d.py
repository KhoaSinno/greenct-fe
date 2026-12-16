"""
Blender 4.2 LTS Headless 3D Converter (.fbx / .obj / .zip -> .glb + .usdz)
Usage:
  blender --background --python worker/scripts/convert_3d.py -- \
    --input /tmp/model.fbx \
    --glb /tmp/out.glb \
    --usdz /tmp/out.usdz \
    [--auto-ground]
"""

import argparse
import json
import os
import sys
import tempfile
import zipfile
import bpy
from mathutils import Vector


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []

    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--glb", required=True)
    parser.add_argument("--usdz", required=True)
    parser.add_argument("--auto-ground", action="store_true")
    return parser.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def safe_extract_zip(zip_path: str, dest_dir: str) -> str:
    """Safely extract .zip (with Zip-Slip check) and locate primary .obj or .fbx."""
    dest_real = os.path.realpath(dest_dir)
    target_model = None

    with zipfile.ZipFile(zip_path, "r") as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            out_path = os.path.realpath(os.path.join(dest_real, info.filename))
            if not out_path.startswith(dest_real + os.sep):
                raise RuntimeError(f"Unsafe zip entry blocked: {info.filename}")
            os.makedirs(os.path.dirname(out_path), exist_ok=True)
            with zf.open(info, "r") as src, open(out_path, "wb") as dst:
                dst.write(src.read())

            lower = out_path.lower()
            if target_model is None and (lower.endswith(".fbx") or lower.endswith(".obj")):
                target_model = out_path

    if not target_model:
        raise RuntimeError("No .fbx or .obj file found inside the uploaded .zip archive.")
    return target_model


def import_model(filepath: str):
    lower = filepath.lower()
    if lower.endswith(".fbx"):
        bpy.ops.import_scene.fbx(filepath=filepath)
    elif lower.endswith(".obj"):
        bpy.ops.wm.obj_import(filepath=filepath)
    else:
        raise RuntimeError(f"Unsupported input format: {filepath}")


def get_scene_bounds_and_stats():
    depsgraph = bpy.context.evaluated_depsgraph_get()
    min_co = Vector((float("inf"), float("inf"), float("inf")))
    max_co = Vector((float("-inf"), float("-inf"), float("-inf")))
    total_triangles = 0
    has_textures = False
    mesh_objects = []

    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        mesh_objects.append(obj)
        eval_obj = obj.evaluated_get(depsgraph)
        mesh = eval_obj.to_mesh()
        mesh.calc_loop_triangles()
        total_triangles += len(mesh.loop_triangles)

        for v in mesh.vertices:
            world_v = obj.matrix_world @ v.co
            min_co.x = min(min_co.x, world_v.x)
            min_co.y = min(min_co.y, world_v.y)
            min_co.z = min(min_co.z, world_v.z)
            max_co.x = max(max_co.x, world_v.x)
            max_co.y = max(max_co.y, world_v.y)
            max_co.z = max(max_co.z, world_v.z)

        eval_obj.to_mesh_clear()

        for slot in obj.material_slots:
            mat = slot.material
            if mat and mat.use_nodes and mat.node_tree:
                for node in mat.node_tree.nodes:
                    if node.type == "TEX_IMAGE" and getattr(node, "image", None):
                        has_textures = True

    return mesh_objects, min_co, max_co, total_triangles, has_textures


def auto_ground_scene(mesh_objects, min_co: Vector, max_co: Vector):
    if not mesh_objects or min_co.x == float("inf"):
        return
    center_x = (min_co.x + max_co.x) / 2.0
    center_y = (min_co.y + max_co.y) / 2.0
    shift = Vector((-center_x, -center_y, -min_co.z))

    roots = [o for o in bpy.context.scene.objects if o.parent is None]
    for root in roots:
        root.location += shift
    bpy.context.view_layer.update()


def main():
    args = parse_args()
    clear_scene()

    temp_dir = None
    try:
        input_path = args.input
        if input_path.lower().endswith(".zip"):
            temp_dir = tempfile.mkdtemp(prefix="ctge_3d_")
            input_path = safe_extract_zip(input_path, temp_dir)

        import_model(input_path)

        mesh_objects, min_co, max_co, triangles, has_textures = get_scene_bounds_and_stats()
        if not mesh_objects:
            raise RuntimeError("Imported scene contains no 3D mesh geometry.")

        if args.auto_ground:
            auto_ground_scene(mesh_objects, min_co, max_co)
            _, min_co, max_co, triangles, has_textures = get_scene_bounds_and_stats()

        size_x = abs(max_co.x - min_co.x)
        size_y = abs(max_co.y - min_co.y)
        size_z = abs(max_co.z - min_co.z)
        max_dim = max(size_x, size_y, size_z)

        warnings = []
        if not has_textures:
            warnings.append(
                "Missing textures detected — verify PBR materials or request a native .glb export from the 3D artist."
            )
        if triangles > 250000:
            warnings.append(
                f"High polycount ({triangles:,} triangles) may lag on mobile devices."
            )
        if max_dim > 5.0 or max_dim < 0.05:
            warnings.append(
                f"Unusual AR scale ({size_x:.2f}m x {size_z:.2f}m x {size_y:.2f}m) — check unit export (cm vs m)."
            )

        # Export GLB (Web + Android AR)
        bpy.ops.export_scene.gltf(
            filepath=args.glb,
            export_format="GLB",
            export_materials="EXPORT",
            export_texcoords=True,
            export_normals=True,
        )

        # Export USDZ (iOS AR Quick Look)
        usdz_ok = True
        try:
            bpy.ops.wm.usd_export(
                filepath=args.usdz,
                export_materials=True,
                export_textures=True,
            )
        except Exception as exc:
            usdz_ok = False
            warnings.append(f"USDZ export skipped: {exc}")

        summary = {
            "triangles": triangles,
            "dimensions": f"{size_x:.2f}m × {size_z:.2f}m × {size_y:.2f}m",
            "hasTextures": has_textures,
            "usdzExported": usdz_ok,
            "warnings": warnings,
        }
        print("CONVERT_RESULT_JSON:" + json.dumps(summary), flush=True)
    finally:
        if temp_dir and os.path.isdir(temp_dir):
            import shutil

            shutil.rmtree(temp_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
