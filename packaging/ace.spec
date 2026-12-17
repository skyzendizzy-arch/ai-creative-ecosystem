# PyInstaller spec: one-file desktop build (Windows .exe / macOS / Linux).
# Build from repo root:  pyinstaller packaging/ace.spec
# Requires frontend/dist to exist (cd frontend && npm install && npm run build).
import os

ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))

datas = [
    (os.path.join(ROOT, "shared"), "shared"),
    (os.path.join(ROOT, "skills"), "skills"),
    (os.path.join(ROOT, "frontend", "dist"), os.path.join("frontend", "dist")),
]

a = Analysis(
    [os.path.join(ROOT, "backend", "desktop.py")],
    pathex=[os.path.join(ROOT, "backend")],
    binaries=[],
    datas=datas,
    hiddenimports=["uvicorn.logging", "uvicorn.loops.auto",
                   "uvicorn.protocols.http.auto", "uvicorn.lifespan.on"],
    hookspath=[],
    runtime_hooks=[],
    excludes=["faster_whisper", "rembg", "cv2", "rapidocr_onnxruntime",
              "onnxruntime", "torch", "ctranslate2", "av"],
    noarchive=False,
)
pyz = PYZ(a.pure)
# One-dir build: extracts nothing at startup, so it launches fast and
# reliably; ship the whole dist/AI-Creative-Ecosystem folder (zip it).
exe = EXE(
    pyz, a.scripts, [],
    exclude_binaries=True,
    name="AI-Creative-Ecosystem",
    debug=False,
    strip=False,
    upx=False,
    console=True,  # keep logs visible; honest local app, no hidden service
)
coll = COLLECT(
    exe, a.binaries, a.datas,
    strip=False, upx=False, name="AI-Creative-Ecosystem",
)
