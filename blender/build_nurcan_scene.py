"""
NURCAN — Blender Python Asset Builder
Run on your PC after installing Blender (free from blender.org):

    blender --background --python blender/build_nurcan_scene.py

Exports smooth, beveled glTF 2.0 (.glb) assets into assets/models/
which you can inspect, sculpt further, or load in Three.js via GLTFLoader.
"""

import os
import math
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.normpath(os.path.join(SCRIPT_DIR, "..", "assets", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, metallic=0.0, roughness=0.45):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def add_bevel(obj, width=0.015, segments=3):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()


def build_diamond_ring():
    clear_scene()
    gold = make_mat("ChampagneGold", (0.86, 0.72, 0.45, 1.0), metallic=0.92, roughness=0.18)
    diamond = make_mat("Diamond", (0.96, 0.98, 1.0, 1.0), metallic=0.05, roughness=0.02)
    bsdf = diamond.node_tree.nodes.get("Principled BSDF")
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = 0.92
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = 2.417

    # Ring band
    bpy.ops.mesh.primitive_torus_add(major_radius=0.12, minor_radius=0.018, major_segments=48, minor_segments=24)
    band = bpy.context.active_object
    band.name = "RingBand"
    band.data.materials.append(gold)
    bpy.ops.object.shade_smooth()

    # Crown setting
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.032, depth=0.045, location=(0, 0, 0.135))
    crown = bpy.context.active_object
    crown.name = "RingCrown"
    crown.data.materials.append(gold)
    add_bevel(crown, 0.004, 2)

    # Faceted solitaire diamond
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.055, radius2=0.022, depth=0.04, location=(0, 0, 0.175))
    gem_top = bpy.context.active_object
    gem_top.name = "DiamondTop"
    gem_top.data.materials.append(diamond)

    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.055, radius2=0.0, depth=0.055, location=(0, 0, 0.128), rotation=(math.pi, 0, 0))
    gem_bot = bpy.context.active_object
    gem_bot.name = "DiamondBot"
    gem_bot.data.materials.append(diamond)

    out_path = os.path.join(OUT_DIR, "diamond_ring.glb")
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB")
    print("Exported:", out_path)


if __name__ == "__main__":
    build_diamond_ring()
