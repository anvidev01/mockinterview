import { useState, type PointerEvent } from 'react';
import { Check, GitBranch, Plus, Trash2 } from 'lucide-react';
import type { WhiteboardArtifact } from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

const NODE_KINDS = [
  'Client',
  'CDN',
  'API Gateway',
  'Cache',
  'Queue',
  'Primary DB',
  'Worker',
] as const;

type NodeKind = (typeof NODE_KINDS)[number];

interface WhiteboardNode {
  id: string;
  label: string;
  kind: string;
  x: number;
  y: number;
}

interface WhiteboardEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

const GRID_STEP = 16;
const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 288;
const NODE_W = 112;
const NODE_H = 44;

function snapToGrid(value: number, max: number): number {
  const snapped = Math.round(value / GRID_STEP) * GRID_STEP;
  return Math.max(GRID_STEP, Math.min(max, snapped));
}

const DEFAULT_NODES: WhiteboardNode[] = [
  { id: 'n-client', label: 'Client App', kind: 'Client', x: 32, y: 112 },
  { id: 'n-gw', label: 'API Gateway', kind: 'API Gateway', x: 208, y: 112 },
  { id: 'n-cache', label: 'Redis Cache', kind: 'Cache', x: 384, y: 48 },
  { id: 'n-db', label: 'Primary DB', kind: 'Primary DB', x: 384, y: 176 },
];

const DEFAULT_EDGES: WhiteboardEdge[] = [
  { id: 'e-1', from: 'n-client', to: 'n-gw', label: 'HTTPS' },
  { id: 'e-2', from: 'n-gw', to: 'n-cache', label: 'Lookup' },
  { id: 'e-3', from: 'n-gw', to: 'n-db', label: 'Write' },
];

interface SystemDesignWhiteboardProps {
  attachedArtifact: WhiteboardArtifact | null;
  onAttachArtifact: (artifact: WhiteboardArtifact | null) => void;
  isLowBandwidth?: boolean;
}

export function SystemDesignWhiteboard({
  attachedArtifact,
  onAttachArtifact,
  isLowBandwidth = false,
}: SystemDesignWhiteboardProps) {
  const [nodes, setNodes] = useState<WhiteboardNode[]>(
    attachedArtifact?.nodes.length ? attachedArtifact.nodes : DEFAULT_NODES
  );
  const [edges, setEdges] = useState<WhiteboardEdge[]>(
    attachedArtifact?.edges.length ? attachedArtifact.edges : DEFAULT_EDGES
  );
  const [scaleNotes, setScaleNotes] = useState<string>(
    attachedArtifact?.scaleNotes ??
      '10k read RPS, Redis cache-aside with 60s TTL, idempotency key on writes.'
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    nodes[0]?.id ?? null
  );
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number } | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);

  const [edgeFrom, setEdgeFrom] = useState<string>(nodes[0]?.id ?? '');
  const [edgeTo, setEdgeTo] = useState<string>(nodes[1]?.id ?? '');
  const [edgeLabel, setEdgeLabel] = useState<string>('Async Event');
  const [viewMode, setViewMode] = useState<'canvas' | 'keyboard-list'>(
    isLowBandwidth ? 'keyboard-list' : 'canvas'
  );

  const addNode = (kind: NodeKind) => {
    const count = nodes.filter((n) => n.kind === kind).length;
    const id = `n-${kind.toLowerCase().replace(/\s+/g, '-')}-${Date.now().toString(36).slice(-4)}`;
    const nextNode: WhiteboardNode = {
      id,
      label: count > 0 ? `${kind} ${count + 1}` : kind,
      kind,
      x: snapToGrid(48 + (nodes.length % 4) * 128, CANVAS_WIDTH - NODE_W - 16),
      y: snapToGrid(32 + Math.floor(nodes.length / 4) * 80, CANVAS_HEIGHT - NODE_H - 16),
    };
    setNodes((prev) => [...prev, nextNode]);
    setSelectedNodeId(id);
    if (!edgeFrom) setEdgeFrom(id);
    setEdgeTo(id);
  };

  const removeNode = (id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
    if (selectedNodeId === id) {
      setSelectedNodeId(null);
    }
  };

  const moveNodeBy = (id: string, dx: number, dy: number) => {
    setNodes((prev) =>
      prev.map((node) =>
        node.id === id
          ? {
              ...node,
              x: snapToGrid(node.x + dx, CANVAS_WIDTH - NODE_W - 16),
              y: snapToGrid(node.y + dy, CANVAS_HEIGHT - NODE_H - 16),
            }
          : node
      )
    );
  };

  const addEdge = () => {
    if (!edgeFrom || !edgeTo || edgeFrom === edgeTo) return;
    const id = `e-${Date.now().toString(36).slice(-5)}`;
    setEdges((prev) => [
      ...prev,
      {
        id,
        from: edgeFrom,
        to: edgeTo,
        label: edgeLabel.trim() || undefined,
      },
    ]);
  };

  const removeEdge = (id: string) => {
    setEdges((prev) => prev.filter((e) => e.id !== id));
  };

  const handleSvgPointerDown = (
    event: PointerEvent<SVGGElement>,
    node: WhiteboardNode
  ) => {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / Math.max(1, rect.width);
    const scaleY = CANVAS_HEIGHT / Math.max(1, rect.height);
    const pointerX = (event.clientX - rect.left) * scaleX;
    const pointerY = (event.clientY - rect.top) * scaleY;
    setSelectedNodeId(node.id);
    setDraggingNodeId(node.id);
    setDragOffset({ dx: pointerX - node.x, dy: pointerY - node.y });
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleSvgPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!draggingNodeId || !dragOffset) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / Math.max(1, rect.width);
    const scaleY = CANVAS_HEIGHT / Math.max(1, rect.height);
    const pointerX = (event.clientX - rect.left) * scaleX;
    const pointerY = (event.clientY - rect.top) * scaleY;

    const nextX = snapToGrid(pointerX - dragOffset.dx, CANVAS_WIDTH - NODE_W - 16);
    const nextY = snapToGrid(pointerY - dragOffset.dy, CANVAS_HEIGHT - NODE_H - 16);

    setNodes((prev) =>
      prev.map((node) =>
        node.id === draggingNodeId ? { ...node, x: nextX, y: nextY } : node
      )
    );
  };

  const handleSvgPointerUp = () => {
    setDraggingNodeId(null);
    setDragOffset(null);
  };

  const handleAttach = () => {
    onAttachArtifact({
      nodes,
      edges,
      scaleNotes: scaleNotes.trim(),
    });
  };

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
      {/* Header & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-terracotta" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
            System Design Whiteboard (16px Grid)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('canvas')}
            className={cn(
              'rounded-[4px] border px-2.5 py-1 font-mono text-[11px] cursor-pointer',
              viewMode === 'canvas'
                ? 'border-terracotta bg-accent-soft text-terracotta font-semibold'
                : 'border-hairline-strong bg-paper text-muted hover:text-ink'
            )}
          >
            SVG Canvas
          </button>
          <button
            type="button"
            onClick={() => setViewMode('keyboard-list')}
            className={cn(
              'rounded-[4px] border px-2.5 py-1 font-mono text-[11px] cursor-pointer',
              viewMode === 'keyboard-list'
                ? 'border-terracotta bg-accent-soft text-terracotta font-semibold'
                : 'border-hairline-strong bg-paper text-muted hover:text-ink'
            )}
          >
            Keyboard / List View
          </button>
        </div>
      </div>

      {/* Component Palette */}
      <div className="flex flex-wrap items-center gap-1.5 bg-paper px-5 py-3 sm:px-6">
        <span className="font-mono text-[10px] uppercase tracking-wider text-subtle mr-1">
          Add Node:
        </span>
        {NODE_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => addNode(kind)}
            className="inline-flex items-center gap-1 rounded-[4px] border border-hairline-strong bg-surface-raised px-2 py-1 font-mono text-[11px] text-ink hover:border-terracotta hover:bg-surface cursor-pointer"
          >
            <Plus className="h-3 w-3 text-terracotta" />
            {kind}
          </button>
        ))}
      </div>

      {/* Interactive SVG Grid or Keyboard List */}
      {viewMode === 'canvas' ? (
        <div className="p-4 sm:p-5 bg-paper space-y-3">
          <div className="border border-hairline-strong rounded-[4px] bg-[#FAF9F6] overflow-x-auto">
            <svg
              viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
              className="w-full min-w-[520px] h-auto select-none touch-none"
              onPointerMove={handleSvgPointerMove}
              onPointerUp={handleSvgPointerUp}
              onPointerLeave={handleSvgPointerUp}
              role="img"
              aria-label="System architecture diagram canvas"
            >
              <defs>
                <pattern
                  id="wb-grid-16"
                  width="16"
                  height="16"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 16 0 L 0 0 0 16"
                    fill="none"
                    stroke="#DED9CE"
                    strokeWidth="0.6"
                  />
                </pattern>
                <marker
                  id="wb-arrow"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#A8381B" />
                </marker>
              </defs>

              <rect width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="url(#wb-grid-16)" />

              {/* Edges */}
              {edges.map((edge) => {
                const fromNode = nodeMap.get(edge.from);
                const toNode = nodeMap.get(edge.to);
                if (!fromNode || !toNode) return null;
                const x1 = fromNode.x + NODE_W / 2;
                const y1 = fromNode.y + NODE_H / 2;
                const x2 = toNode.x + NODE_W / 2;
                const y2 = toNode.y + NODE_H / 2;
                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;
                return (
                  <g key={edge.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#A8381B"
                      strokeWidth="1.5"
                      markerEnd="url(#wb-arrow)"
                    />
                    {edge.label ? (
                      <g>
                        <rect
                          x={midX - 36}
                          y={midY - 9}
                          width="72"
                          height="16"
                          rx="2"
                          fill="#FAF9F6"
                          stroke="#DED9CE"
                          strokeWidth="1"
                        />
                        <text
                          x={midX}
                          y={midY + 2}
                          textAnchor="middle"
                          fontSize="9"
                          fontFamily="JetBrains Mono, monospace"
                          fill="#524F4A"
                        >
                          {edge.label.slice(0, 14)}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onPointerDown={(e) => handleSvgPointerDown(e, node)}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect
                      width={NODE_W}
                      height={NODE_H}
                      rx="3"
                      fill="#FFFFFF"
                      stroke={isSelected ? '#A8381B' : '#141413'}
                      strokeWidth={isSelected ? '2' : '1.2'}
                    />
                    <text
                      x={NODE_W / 2}
                      y="17"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#635F59"
                    >
                      {node.kind.toUpperCase()}
                    </text>
                    <text
                      x={NODE_W / 2}
                      y="33"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill="#141413"
                    >
                      {node.label.slice(0, 15)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {selectedNodeId && nodeMap.has(selectedNodeId) ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-hairline bg-surface px-3.5 py-2 rounded-[4px]">
              <span className="font-mono text-[11px] text-ink">
                Selected: <strong>{nodeMap.get(selectedNodeId)?.label}</strong>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveNodeBy(selectedNodeId, -GRID_STEP, 0)}
                  className="border border-hairline-strong bg-paper px-2 py-0.5 font-mono text-[11px] rounded-[2px] cursor-pointer"
                >
                  Left
                </button>
                <button
                  type="button"
                  onClick={() => moveNodeBy(selectedNodeId, GRID_STEP, 0)}
                  className="border border-hairline-strong bg-paper px-2 py-0.5 font-mono text-[11px] rounded-[2px] cursor-pointer"
                >
                  Right
                </button>
                <button
                  type="button"
                  onClick={() => moveNodeBy(selectedNodeId, 0, -GRID_STEP)}
                  className="border border-hairline-strong bg-paper px-2 py-0.5 font-mono text-[11px] rounded-[2px] cursor-pointer"
                >
                  Up
                </button>
                <button
                  type="button"
                  onClick={() => moveNodeBy(selectedNodeId, 0, GRID_STEP)}
                  className="border border-hairline-strong bg-paper px-2 py-0.5 font-mono text-[11px] rounded-[2px] cursor-pointer"
                >
                  Down
                </button>
                <button
                  type="button"
                  onClick={() => removeNode(selectedNodeId)}
                  className="inline-flex items-center gap-1 border border-crimson/30 bg-crimson-soft text-crimson px-2 py-0.5 font-mono text-[11px] rounded-[2px] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="divide-y divide-hairline bg-paper">
          {nodes.map((node) => (
            <div
              key={node.id}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs"
            >
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-subtle mr-2">
                  [{node.kind}]
                </span>
                <span className="font-semibold text-ink">{node.label}</span>
                <span className="font-mono text-[11px] text-subtle ml-2 tabular-nums">
                  ({node.x}, {node.y})
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeNode(node.id)}
                className="font-mono text-[11px] text-crimson hover:underline cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Edge Connector + Capacity Notes */}
      <div className="p-4 sm:p-5 space-y-4 bg-surface-raised">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
          <div className="space-y-1">
            <label
              htmlFor="wb-edge-from"
              className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
            >
              From Node
            </label>
            <select
              id="wb-edge-from"
              value={edgeFrom}
              onChange={(e) => setEdgeFrom(e.target.value)}
              className="w-full rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="wb-edge-to"
              className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
            >
              To Node
            </label>
            <select
              id="wb-edge-to"
              value={edgeTo}
              onChange={(e) => setEdgeTo(e.target.value)}
              className="w-full rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="wb-edge-label"
              className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
            >
              Edge Label
            </label>
            <input
              id="wb-edge-label"
              type="text"
              value={edgeLabel}
              onChange={(e) => setEdgeLabel(e.target.value)}
              placeholder="e.g. gRPC / Async"
              className="w-full rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1.5 text-xs text-ink"
            />
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={addEdge}
            disabled={!edgeFrom || !edgeTo || edgeFrom === edgeTo}
          >
            Connect Edge
          </Button>
        </div>

        {edges.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {edges.map((edge) => {
              const fromLabel = nodeMap.get(edge.from)?.label ?? edge.from;
              const toLabel = nodeMap.get(edge.to)?.label ?? edge.to;
              return (
                <span
                  key={edge.id}
                  className="inline-flex items-center gap-1.5 border border-hairline bg-surface px-2 py-0.5 rounded-[2px] font-mono text-[11px] text-ink"
                >
                  {fromLabel} -&gt; {toLabel}
                  {edge.label ? ` (${edge.label})` : ''}
                  <button
                    type="button"
                    onClick={() => removeEdge(edge.id)}
                    aria-label={`Remove edge ${fromLabel} to ${toLabel}`}
                    className="text-crimson hover:text-ink cursor-pointer"
                  >
                    x
                  </button>
                </span>
              );
            })}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
          <div className="space-y-1">
            <label
              htmlFor="wb-scale-notes"
              className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
            >
              Capacity, Latency &amp; Bottleneck Notes
            </label>
            <textarea
              id="wb-scale-notes"
              rows={2}
              value={scaleNotes}
              onChange={(e) => setScaleNotes(e.target.value)}
              placeholder="Estimate QPS, payload size, cache hit target, and single-point-of-failure mitigation..."
              className="w-full rounded-[4px] border border-hairline-strong bg-paper px-3 py-2 text-xs leading-relaxed text-ink focus:border-terracotta focus:outline-none"
            />
          </div>

          <Button variant="primary" size="md" onClick={handleAttach}>
            <Check className="h-3.5 w-3.5" />
            {attachedArtifact ? 'Update Attached Diagram' : 'Attach Whiteboard to Answer'}
          </Button>
        </div>
      </div>
    </section>
  );
}
