"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import {
  Bounds,
  Environment,
  Grid,
  Html,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";

type ViewMode = "360" | "object";

type PointOfInterest = {
  id: string;
  position: [number, number, number];
  label: string;
  description: string;
};

function centerScene(scene: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(scene);
  const center = box.getCenter(new THREE.Vector3());
  scene.position.sub(center);
  scene.updateMatrixWorld(true);
}

type ModelProps = {
  url: string;
  pickable: boolean;
  onPick: (pos: [number, number, number]) => void;
};

function Model360({ url, pickable, onPick }: ModelProps) {
  const { scene } = useGLTF(url);

  useLayoutEffect(() => {
    centerScene(scene);
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;

      const old = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as
        | THREE.MeshStandardMaterial
        | undefined;

      const basic = new THREE.MeshBasicMaterial({
        map: old?.map ?? null,
        vertexColors: old?.vertexColors ?? false,
        color: old?.color?.clone() ?? new THREE.Color(0xffffff),
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      mesh.material = basic;
    });
  }, [scene]);

  return (
    <primitive
      object={scene}
      dispose={null}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!pickable) return;
        e.stopPropagation();
        onPick([e.point.x, e.point.y, e.point.z]);
      }}
    />
  );
}

function ModelObject({ url, pickable, onPick }: ModelProps) {
  const { scene } = useGLTF(url);

  useLayoutEffect(() => {
    centerScene(scene);
  }, [scene]);

  return (
    <primitive
      object={scene}
      dispose={null}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!pickable) return;
        e.stopPropagation();
        onPick([e.point.x, e.point.y, e.point.z]);
      }}
    />
  );
}

function MarkerItem({
  point,
  index,
  open,
  onSelect,
  onClose,
}: {
  point: PointOfInterest;
  index: number;
  open: boolean;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const [hover, setHover] = useState(false);
  const enter = () => {
    setHover(true);
    document.body.style.cursor = "pointer";
  };
  const leave = () => {
    setHover(false);
    document.body.style.cursor = "";
  };
  const showRings = hover && !open;

  return (
    <group position={point.position}>
      <Html
        center
        zIndexRange={[100, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div className="relative">
          <div
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-opacity duration-200 ${
              showRings ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="relative" style={{ width: 64, height: 64 }}>
              <span className="absolute inset-0 rounded-full border-2 border-cyan-400 ring-pulse" />
              <span
                className="absolute inset-0 rounded-full border-2 border-cyan-400 ring-pulse"
                style={{ animationDelay: "0.85s" }}
              />
              <span
                className="absolute inset-0 rounded-full border-2 border-cyan-400 ring-pulse"
                style={{ animationDelay: "1.7s" }}
              />
            </div>
          </div>

          <div
            onClick={(e) => {
              e.stopPropagation();
              onSelect(point.id);
            }}
            onMouseEnter={enter}
            onMouseLeave={leave}
            style={{ transformOrigin: "bottom center" }}
            className={`relative px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap shadow-lg border bg-black/85 text-cyan-100 border-cyan-400/60
              transition-[opacity,transform,border-color,background-color] duration-[220ms] ease-out
              ${
                open
                  ? "opacity-0 scale-75 pointer-events-none"
                  : "opacity-100 scale-100 pointer-events-auto cursor-pointer hover:border-cyan-200 hover:bg-black/95"
              }`}
          >
            {index + 1}. {point.label}
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={enter}
            onMouseLeave={leave}
            style={{ transformOrigin: "bottom center" }}
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-72 p-4 rounded-2xl bg-neutral-900/95 border border-amber-400/70 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-md
              transition-[opacity,transform] duration-[320ms] ease-[cubic-bezier(0.22,1.2,0.36,1)]
              ${
                open
                  ? "opacity-100 scale-100 pointer-events-auto"
                  : "opacity-0 scale-75 pointer-events-none"
              }`}
          >
            <div className="flex items-center gap-2">
              <span className="shrink-0 inline-flex items-center justify-center rounded-full h-7 w-7 bg-amber-400 text-black text-sm font-semibold">
                {index + 1}
              </span>
              <span className="flex-1 truncate text-white text-sm font-semibold">
                {point.label}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="shrink-0 h-5 w-5 inline-flex items-center justify-center rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition"
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <div className="mt-3">
              {point.description ? (
                <p className="text-xs text-neutral-200 leading-relaxed whitespace-pre-wrap">
                  {point.description}
                </p>
              ) : (
                <p className="text-xs text-neutral-500 italic">
                  Sem descrição — edite na barra lateral.
                </p>
              )}
              <div className="mt-3 pt-2 border-t border-neutral-800 font-mono text-[10px] text-neutral-500">
                x {point.position[0].toFixed(3)} · y {point.position[1].toFixed(3)} · z {point.position[2].toFixed(3)}
              </div>
            </div>
          </div>
        </div>
      </Html>
    </group>
  );
}

function Markers({
  points,
  selectedId,
  onSelect,
  onClose,
}: {
  points: PointOfInterest[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      {points.map((p, idx) => (
        <MarkerItem
          key={p.id}
          point={p}
          index={idx}
          open={p.id === selectedId}
          onSelect={onSelect}
          onClose={onClose}
        />
      ))}
    </>
  );
}

type LoadedFile = {
  url: string;
  name: string;
  size: number;
};

const fmt = (n: number) => n.toFixed(3);

export default function Viewer() {
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>("360");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [points, setPoints] = useState<PointOfInterest[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [lastClick, setLastClick] = useState<[number, number, number] | null>(null);
  const [tutorialAck, setTutorialAck] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (file) URL.revokeObjectURL(file.url);
    };
  }, [file]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if ((e.key === "f" || e.key === "F") && !inField) {
        const el = containerRef.current;
        if (!el) return;
        if (!document.fullscreenElement) el.requestFullscreen();
        else document.exitFullscreen();
      }
      if (e.key === "Escape" && !inField) {
        setPickMode(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleFile = useCallback(
    (f: File | undefined | null) => {
      setError(null);
      if (!f) return;
      const lower = f.name.toLowerCase();
      if (!lower.endsWith(".glb") && !lower.endsWith(".gltf")) {
        setError("Formato inválido. Use .glb ou .gltf");
        return;
      }
      if (file) URL.revokeObjectURL(file.url);
      const url = URL.createObjectURL(f);
      setFile({ url, name: f.name, size: f.size });
      setPoints([]);
      setSelectedId(null);
      setLastClick(null);
      setTutorialAck(false);
    },
    [file]
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      handleFile(e.dataTransfer.files?.[0]);
    },
    [handleFile]
  );

  const reset = () => {
    if (file) URL.revokeObjectURL(file.url);
    setFile(null);
    setError(null);
    setPoints([]);
    setSelectedId(null);
    setLastClick(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const handlePick = useCallback(
    (pos: [number, number, number]) => {
      setLastClick(pos);
      if (pickMode) {
        const newPoint: PointOfInterest = {
          id:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          position: pos,
          label: `Ponto ${points.length + 1}`,
          description: "",
        };
        setPoints((prev) => [...prev, newPoint]);
        setSelectedId(newPoint.id);
      } else if (selectedId) {
        setSelectedId(null);
      }
    },
    [pickMode, points.length, selectedId]
  );

  const updatePoint = (id: string, patch: Partial<PointOfInterest>) => {
    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const deletePoint = (id: string) => {
    setPoints((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const exportJSON = () => {
    const payload = {
      model: file?.name ?? null,
      exportedAt: new Date().toISOString(),
      points,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(file?.name ?? "modelo").replace(/\.[^.]+$/, "")}-pontos.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const is360 = mode === "360";
  const selected = points.find((p) => p.id === selectedId) ?? null;

  return (
    <div
      ref={containerRef}
      className="relative flex-1 flex flex-col bg-neutral-950"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/70 to-transparent">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Museu Digital</h1>
          <p className="text-xs text-neutral-400">
            Visualizador GLTF / GLB · Pontos de Interesse
          </p>
        </div>
        <div className="flex items-center gap-2">
          {file && (
            <span className="text-xs text-neutral-300 max-w-[24ch] truncate">
              {file.name}
            </span>
          )}
          <div className="flex rounded-md overflow-hidden border border-neutral-700">
            <button
              type="button"
              onClick={() => setMode("360")}
              className={`px-3 py-1.5 text-xs transition ${
                is360
                  ? "bg-white text-black"
                  : "bg-neutral-900 text-neutral-300 hover:bg-neutral-800"
              }`}
            >
              360°
            </button>
            <button
              type="button"
              onClick={() => setMode("object")}
              className={`px-3 py-1.5 text-xs transition ${
                !is360
                  ? "bg-white text-black"
                  : "bg-neutral-900 text-neutral-300 hover:bg-neutral-800"
              }`}
            >
              Objeto
            </button>
          </div>
          <button
            type="button"
            onClick={() => setPickMode((v) => !v)}
            disabled={!file}
            className={`px-3 py-1.5 text-xs rounded-md transition ${
              pickMode
                ? "bg-amber-400 text-black hover:bg-amber-300"
                : "bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
            } disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            {pickMode ? "Marcando…" : "Marcar pontos"}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="px-3 py-1.5 text-xs rounded-md bg-neutral-800 text-neutral-200 hover:bg-neutral-700 transition"
          >
            {isFullscreen ? "Sair" : "Tela cheia"}
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="px-3 py-1.5 text-xs rounded-md bg-white text-black hover:bg-neutral-200 transition"
          >
            {file ? "Trocar" : "Carregar"}
          </button>
          {file && (
            <button
              type="button"
              onClick={reset}
              className="px-3 py-1.5 text-xs rounded-md bg-neutral-800 text-neutral-200 hover:bg-neutral-700 transition"
            >
              Limpar
            </button>
          )}
        </div>
      </header>

      <input
        ref={inputRef}
        type="file"
        accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="flex-1 relative">
        {is360 ? (
          <Canvas
            key="360"
            camera={{ position: [0, 0, 0], fov: 75, near: 0.0001, far: 1000 }}
            gl={{ antialias: true }}
            onPointerMissed={() => {
              if (!pickMode && selectedId) setSelectedId(null);
            }}
          >
            <color attach="background" args={["#000"]} />
            <Suspense fallback={null}>
              {file && (
                <Model360 url={file.url} pickable={!!file} onPick={handlePick} />
              )}
            </Suspense>
            <Markers
              points={points}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id);
                setTutorialAck(true);
              }}
              onClose={() => setSelectedId(null)}
            />
            <OrbitControls
              makeDefault
              enableZoom
              enablePan={false}
              enableDamping
              dampingFactor={0.08}
              rotateSpeed={-0.4}
              minDistance={0.0001}
              maxDistance={2}
              target={[0, 0, -0.001]}
            />
          </Canvas>
        ) : (
          <Canvas
            key="object"
            shadows
            camera={{ position: [3, 2, 4], fov: 50 }}
            gl={{ antialias: true, preserveDrawingBuffer: true }}
            onPointerMissed={() => {
              if (!pickMode && selectedId) setSelectedId(null);
            }}
          >
            <color attach="background" args={["#0a0a0a"]} />
            <ambientLight intensity={0.4} />
            <directionalLight
              position={[5, 10, 5]}
              intensity={1.2}
              castShadow
              shadow-mapSize={[2048, 2048]}
            />
            <Suspense fallback={null}>
              {file && (
                <Bounds fit clip observe margin={1.2}>
                  <ModelObject
                    url={file.url}
                    pickable={!!file}
                    onPick={handlePick}
                  />
                </Bounds>
              )}
              <Environment preset="city" />
            </Suspense>
            <Markers
              points={points}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id);
                setTutorialAck(true);
              }}
              onClose={() => setSelectedId(null)}
            />
            <Grid
              position={[0, -0.001, 0]}
              args={[20, 20]}
              cellSize={0.5}
              cellThickness={0.5}
              cellColor="#222"
              sectionSize={2}
              sectionThickness={1}
              sectionColor="#444"
              fadeDistance={25}
              fadeStrength={1}
              infiniteGrid
            />
            <OrbitControls makeDefault enableDamping />
          </Canvas>
        )}

        {!file && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className={`pointer-events-auto rounded-2xl border-2 border-dashed px-10 py-12 text-center transition ${
                dragging
                  ? "border-white bg-white/10"
                  : "border-neutral-700 bg-neutral-900/60"
              }`}
            >
              <p className="text-sm text-neutral-300">
                Arraste um arquivo <span className="font-mono">.glb</span> ou{" "}
                <span className="font-mono">.gltf</span> aqui
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                ou clique em <em>Carregar</em>
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-md bg-red-600 text-white text-xs shadow-lg">
            {error}
          </div>
        )}

        {pickMode && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-md bg-amber-400 text-black text-[11px] shadow-lg pointer-events-none">
            Modo marcação ativo · clique no modelo para registrar um ponto
          </div>
        )}

        {file &&
          points.length === 0 &&
          !pickMode &&
          !tutorialAck && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 tutorial-bob pointer-events-auto">
              <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-[0_20px_50px_rgba(8,145,178,0.5)] border border-cyan-300/40 backdrop-blur">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-lg">
                  ✨
                </div>
                <div className="text-sm leading-tight">
                  <div className="font-semibold">Comece marcando objetos</div>
                  <div className="text-xs text-cyan-50/90">
                    Ative <span className="font-mono bg-white/15 px-1 rounded">Marcar pontos</span> no canto superior direito e clique no modelo
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTutorialAck(true)}
                  className="ml-2 h-6 w-6 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/25 text-white text-sm transition"
                  aria-label="Dispensar"
                >
                  ×
                </button>
              </div>
            </div>
          )}

        {file &&
          points.length > 0 &&
          !pickMode &&
          !selectedId &&
          !tutorialAck && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 tutorial-bob pointer-events-auto">
              <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-[0_20px_50px_rgba(245,158,11,0.5)] border border-amber-200/60 backdrop-blur">
                <svg
                  className="h-5 w-5 arrow-down"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 5v14M5 12l7 7 7-7" />
                </svg>
                <div className="text-sm leading-tight">
                  <div className="font-semibold">Clique nos pontos azuis</div>
                  <div className="text-xs text-black/70">
                    Cada marcador abre uma janela com a descrição do objeto
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTutorialAck(true)}
                  className="ml-2 h-6 w-6 inline-flex items-center justify-center rounded-full bg-black/10 hover:bg-black/25 text-black text-sm transition"
                  aria-label="Dispensar"
                >
                  ×
                </button>
              </div>
            </div>
          )}

        {lastClick && (
          <div className="absolute bottom-12 left-6 px-3 py-2 rounded-md bg-black/70 border border-neutral-700 text-[11px] text-neutral-200 font-mono shadow-lg pointer-events-none">
            <div className="text-neutral-400 text-[9px] uppercase tracking-wider mb-0.5">
              Último clique
            </div>
            x: {fmt(lastClick[0])} · y: {fmt(lastClick[1])} · z: {fmt(lastClick[2])}
          </div>
        )}

        {file && (
          <aside className="absolute right-4 top-20 bottom-16 w-80 z-10 bg-neutral-900/95 backdrop-blur rounded-lg border border-neutral-800 flex flex-col text-sm shadow-2xl">
            <div className="px-4 py-3 border-b border-neutral-800 flex items-center justify-between">
              <h2 className="font-semibold text-neutral-100">
                Pontos de Interesse
              </h2>
              <span className="text-[10px] text-neutral-500 uppercase tracking-wider">
                {points.length} total
              </span>
            </div>

            <div className="flex-1 overflow-y-auto">
              {points.length === 0 ? (
                <div className="p-4 text-xs text-neutral-500">
                  Ative <span className="text-amber-400">Marcar pontos</span> e
                  clique no modelo para criar o primeiro ponto.
                </div>
              ) : (
                <ul className="divide-y divide-neutral-800">
                  {points.map((p, idx) => {
                    const sel = p.id === selectedId;
                    return (
                      <li
                        key={p.id}
                        className={`p-3 cursor-pointer transition ${
                          sel ? "bg-amber-400/10" : "hover:bg-neutral-800/50"
                        }`}
                        onClick={() => setSelectedId(p.id)}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                              sel
                                ? "bg-amber-400 text-black"
                                : "bg-cyan-500 text-black"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="flex-1 truncate text-neutral-100 text-xs">
                            {p.label}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deletePoint(p.id);
                            }}
                            className="text-[10px] text-neutral-500 hover:text-red-400"
                            title="Remover"
                          >
                            ×
                          </button>
                        </div>
                        <div className="mt-1 ml-7 font-mono text-[10px] text-neutral-500">
                          [{fmt(p.position[0])}, {fmt(p.position[1])},{" "}
                          {fmt(p.position[2])}]
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {selected && (
              <div className="border-t border-neutral-800 p-3 space-y-2">
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500">
                  Nome
                </label>
                <input
                  type="text"
                  value={selected.label}
                  onChange={(e) =>
                    updatePoint(selected.id, { label: e.target.value })
                  }
                  className="w-full px-2 py-1.5 rounded bg-neutral-800 border border-neutral-700 text-xs text-neutral-100 focus:outline-none focus:border-cyan-500"
                />
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500">
                  Descrição
                </label>
                <textarea
                  value={selected.description}
                  onChange={(e) =>
                    updatePoint(selected.id, { description: e.target.value })
                  }
                  rows={3}
                  placeholder="O que é, como era usado…"
                  className="w-full px-2 py-1.5 rounded bg-neutral-800 border border-neutral-700 text-xs text-neutral-100 resize-none focus:outline-none focus:border-cyan-500"
                />
              </div>
            )}

            <div className="border-t border-neutral-800 p-3 flex gap-2">
              <button
                type="button"
                onClick={exportJSON}
                disabled={points.length === 0}
                className="flex-1 px-3 py-1.5 rounded bg-cyan-500 text-black text-xs font-medium hover:bg-cyan-400 transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Exportar JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  setPoints([]);
                  setSelectedId(null);
                }}
                disabled={points.length === 0}
                className="px-3 py-1.5 rounded bg-neutral-800 text-neutral-300 text-xs hover:bg-neutral-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Limpar
              </button>
            </div>
          </aside>
        )}

        {dragging && file && (
          <div className="absolute inset-0 bg-white/10 border-4 border-dashed border-white pointer-events-none" />
        )}
      </div>

      <footer className="absolute bottom-0 left-0 right-0 z-10 px-6 py-3 text-[10px] text-neutral-500 bg-gradient-to-t from-black/60 to-transparent flex justify-between">
        <span>
          {pickMode
            ? "Clique no modelo para marcar · ESC ou botão para sair do modo"
            : is360
            ? "Arraste para olhar ao redor · Tecla F para tela cheia"
            : "Arraste para girar · Scroll para zoom · Botão direito para mover"}
        </span>
        <span>three.js · @react-three/fiber</span>
      </footer>
    </div>
  );
}
