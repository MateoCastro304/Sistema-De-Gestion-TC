"""La lectura de mallas (STL y OBJ): ya son triángulos, solo se pasan a GLB."""

from pathlib import Path

from app.core.errors import CorruptFile


class MeshReader:
    def __init__(self, file_type: str) -> None:
        self._file_type = file_type

    def to_glb(self, source: Path, target: Path) -> None:
        import trimesh

        # Con el archivo abierto y no con la ruta: así un OBJ no puede hacer leer otros archivos (`mtllib`).
        with source.open("rb") as stream:
            mesh = trimesh.load(stream, file_type=self._file_type, force="mesh")
        if len(mesh.faces) == 0:
            raise CorruptFile("El modelo no tiene superficies para mostrar.")
        target.write_bytes(mesh.export(file_type="glb"))
