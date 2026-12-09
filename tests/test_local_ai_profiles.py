"""Regression tests for the VRAM-aware TripoSR settings.

The tests extract only the pure settings definitions from server.py so they run
without installing PyTorch, FastAPI, Pillow, or TripoSR.
"""
import ast
import unittest
from pathlib import Path

SERVER = Path(__file__).resolve().parents[1] / "local-ai" / "server.py"
TREE = ast.parse(SERVER.read_text(encoding="utf-8"))

NODES = []
for node in TREE.body:
    if isinstance(node, ast.Assign):
        names = [target.id for target in node.targets if isinstance(target, ast.Name)]
        if "QUALITY_PRESETS" in names:
            NODES.append(node)
    elif isinstance(node, ast.FunctionDef) and node.name == "gpu_profile":
        NODES.append(node)

namespace = {}
exec(compile(ast.Module(body=NODES, type_ignores=[]), str(SERVER), "exec"), namespace)
QUALITY_PRESETS = namespace["QUALITY_PRESETS"]
gpu_profile = namespace["gpu_profile"]


class GPUProfileTests(unittest.TestCase):
    def test_all_presets_exist(self):
        self.assertEqual(set(QUALITY_PRESETS), {"rapide", "equilibre", "detail", "ultra"})

    def test_three_gigabyte_gpu_is_capped(self):
        for quality in QUALITY_PRESETS:
            with self.subTest(quality=quality):
                profile = gpu_profile(3.0, quality)
                self.assertLessEqual(profile["mc_resolution"], 128)
                self.assertLessEqual(profile["chunk_size"], 128)

    def test_four_to_six_gigabyte_gpu_is_capped(self):
        profile = gpu_profile(5.0, "ultra")
        self.assertLessEqual(profile["mc_resolution"], 160)
        self.assertEqual(profile["chunk_size"], 256)

    def test_six_to_eight_gigabyte_gpu_is_capped(self):
        profile = gpu_profile(7.0, "ultra")
        self.assertLessEqual(profile["mc_resolution"], 192)
        self.assertEqual(profile["chunk_size"], 512)

    def test_large_gpu_preserves_requested_resolution(self):
        profile = gpu_profile(16.0, "ultra")
        self.assertEqual(profile["mc_resolution"], 256)
        self.assertEqual(profile["chunk_size"], 128)

    def test_unknown_quality_is_not_silently_accepted(self):
        with self.assertRaises(KeyError):
            gpu_profile(8.0, "unknown")



class WindowsInstallerTests(unittest.TestCase):
    def test_cpu_installer_builds_and_checks_native_extension(self):
        installer = (SERVER.parent / "INSTALLER_IA.bat").read_text(encoding="utf-8")
        self.assertIn("--no-build-isolation", installer)
        self.assertIn("pybind11_DIR", installer)
        self.assertIn("from torchmcubes import marching_cubes", installer)
        self.assertIn("import xatlas, rembg, onnxruntime", installer)

    def test_cuda_installer_configures_architecture_and_build_tools(self):
        installer = (SERVER.parent / "INSTALLER_GPU.bat").read_text(encoding="utf-8")
        self.assertIn("TORCH_CUDA_ARCH_LIST=6.1", installer)
        self.assertIn("--no-build-isolation", installer)
        self.assertIn("pybind11_DIR", installer)
        self.assertIn("torch.cuda.is_available()", installer)


if __name__ == "__main__":
    unittest.main()
