import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Eraser, Highlighter, Pen, Trash2, Undo2 } from "lucide-react";
import { loadScratchpad, saveScratchpad } from "../services/tauriBridge";
import { ScratchpadStroke } from "../types/dsa";

interface ScratchpadCanvasProps {
  topicId: string;
}

const COLORS = ["#38BDF8", "#34D399", "#FBBF24", "#F472B6", "#E5E7EB"];

export const ScratchpadCanvas: React.FC<ScratchpadCanvasProps> = ({ topicId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<ScratchpadStroke[]>([]);
  const [tool, setTool] = useState<ScratchpadStroke["tool"]>("pen");
  const [color, setColor] = useState<string>("#38BDF8");
  const activeStrokeRef = useRef<ScratchpadStroke | null>(null);
  const [savedNotice, setSavedNotice] = useState<string>("Synced to SQLite");

  useEffect(() => {
    let mounted = true;
    loadScratchpad(topicId).then((loaded) => {
      if (mounted) {
        setStrokes(loaded);
      }
    });
    return () => {
      mounted = false;
    };
  }, [topicId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw subtle dot grid for pointer/tree sketching
    ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
    for (let x = 20; x < canvas.width; x += 24) {
      for (let y = 20; y < canvas.height; y += 24) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    const drawStroke = (s: ScratchpadStroke) => {
      if (s.points.length < 2) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (s.tool === "eraser") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "rgba(0,0,0,1)";
        ctx.lineWidth = 18;
      } else if (s.tool === "highlighter") {
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 14;
      } else {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
      }

      if (s.tool === "arrow") {
        const start = s.points[0];
        const end = s.points[s.points.length - 1];
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();

        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const head = 11;
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(
          end.x - head * Math.cos(angle - Math.PI / 6),
          end.y - head * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(
          end.x - head * Math.cos(angle + Math.PI / 6),
          end.y - head * Math.sin(angle + Math.PI / 6)
        );
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    strokes.forEach(drawStroke);
    if (activeStrokeRef.current) drawStroke(activeStrokeRef.current);
  }, [strokes]);

  const persistStrokes = (next: ScratchpadStroke[]) => {
    setSavedNotice("Saving...");
    saveScratchpad(topicId, next, 1000, 420)
      .then(() => setSavedNotice("Auto-saved locally"))
      .catch(() => setSavedNotice("Save error"));
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    activeStrokeRef.current = {
      id: `st_${Date.now()}`,
      tool,
      color,
      width: 2.5,
      points: [pt],
    };
    setStrokes((prev) => [...prev]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    const pt = getPoint(e);
    if (activeStrokeRef.current.tool === "arrow") {
      activeStrokeRef.current.points = [activeStrokeRef.current.points[0], pt];
    } else {
      activeStrokeRef.current.points.push(pt);
    }
    setStrokes((prev) => [...prev]);
  };

  const handlePointerUp = () => {
    if (!activeStrokeRef.current) return;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (finished.points.length >= 2) {
      const next = [...strokes, finished];
      setStrokes(next);
      persistStrokes(next);
    }
  };

  const handleUndo = () => {
    const next = strokes.slice(0, -1);
    setStrokes(next);
    persistStrokes(next);
  };

  const handleClear = () => {
    setStrokes([]);
    persistStrokes([]);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-neutral-100/80 dark:bg-charcoal-900">
        <div className="flex items-center gap-1">
          {(
            [
              { id: "pen", label: "Pen", icon: <Pen className="w-3.5 h-3.5" /> },
              { id: "arrow", label: "Pointer Arrow", icon: <ArrowUpRight className="w-3.5 h-3.5" /> },
              { id: "highlighter", label: "Highlight", icon: <Highlighter className="w-3.5 h-3.5" /> },
              { id: "eraser", label: "Eraser", icon: <Eraser className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium ${
                tool === t.id
                  ? "bg-sky-500 text-white"
                  : "text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-charcoal-800"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 pr-2 border-r border-charcoal-700">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-4 h-4 rounded-full border ${
                  color === c ? "ring-2 ring-sky-400 border-white" : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
          <button
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-charcoal-800 disabled:opacity-40 text-neutral-500 dark:text-neutral-300"
            title="Undo last stroke"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleClear}
            disabled={strokes.length === 0}
            className="p-1.5 rounded-md hover:bg-rose-500/20 disabled:opacity-40 text-rose-400"
            title="Clear scratchpad"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono text-neutral-400">{savedNotice}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={1000}
        height={420}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="w-full h-[360px] rounded-2xl border border-neutral-300 dark:border-charcoal-700 bg-charcoal-950 cursor-crosshair touch-none"
      />
      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
        Sketch recursion trees, pointer swaps, or DP matrices with your Apple Trackpad or mouse — auto-saved per topic.
      </p>
    </div>
  );
};
