import { DryRunStep, EngineId, LanguageKey, StepRole, WatchEntry } from "../types/dsa";
import { parseNum, parseNumArray } from "./arrayEngines";

function diffWatch(
  prev: WatchEntry[],
  next: { name: string; value: string }[]
): WatchEntry[] {
  const prevMap = new Map(prev.map((w) => [w.name, w.value]));
  return next.map((w) => ({
    name: w.name,
    value: w.value,
    changed: prevMap.get(w.name) !== w.value,
  }));
}

function makeStep(
  steps: DryRunStep[],
  role: StepRole,
  lines: Record<LanguageKey, number>,
  explanation: string,
  hinglishExplanation: string,
  watchRaw: { name: string; value: string }[],
  visual: DryRunStep["visual"]
) {
  const prevWatch = steps.length > 0 ? steps[steps.length - 1].watch : [];
  steps.push({
    index: steps.length,
    role,
    lineMap: lines,
    explanation,
    hinglishExplanation,
    watch: diffWatch(prevWatch, watchRaw),
    visual,
  });
}

export function runTreeGraphDpEngine(
  engineId: EngineId,
  input: Record<string, unknown>
): DryRunStep[] {
  switch (engineId) {
    case "recursion-factorial":
      return traceRecursionFactorial(input);
    case "backtracking-subsets":
      return traceBacktrackingSubsets(input);
    case "bst-search-insert":
      return traceBstSearchInsert(input);
    case "tree-traversals":
      return traceTreeTraversals(input);
    case "graph-bfs-dfs":
      return traceGraphBfsDfs(input);
    case "graph-dijkstra":
      return traceGraphDijkstra(input);
    case "hashing-two-sum":
      return traceHashingTwoSum(input);
    case "heap-min-insert":
      return traceHeapMinInsert(input);
    case "dp-knapsack":
      return traceDpKnapsack(input);
    case "dp-lcs":
      return traceDpLcs(input);
    default:
      return [];
  }
}

function traceRecursionFactorial(input: Record<string, unknown>): DryRunStep[] {
  const n = Math.max(1, Math.min(6, Math.floor(parseNum(input.n, 4))));
  const steps: DryRunStep[] = [];
  const frames: {
    id: string;
    label: string;
    depth: number;
    status: "active" | "returning" | "done";
    result?: string;
  }[] = [];
  const treeNodes: {
    id: string;
    label: string;
    parentId: string | null;
    status: "active" | "done" | "pruned";
  }[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 1, python: 1, java: 1, pseudocode: 1 },
    `Invoke fact(${n}). Each recursive call pushes a new stack frame.`,
    `fact(${n}) call kiya. Har recursive call ek naya stack frame push karega.`,
    [
      { name: "n", value: String(n) },
      { name: "stackDepth", value: "0" },
    ],
    {
      kind: "recursion",
      frames: [],
      treeNodes: [],
    }
  );

  function fact(k: number, parentId: string | null, depth: number): number {
    const id = `f_${k}_${depth}`;
    frames.push({ id, label: `fact(${k})`, depth, status: "active" });
    treeNodes.push({ id, label: `fact(${k})`, parentId, status: "active" });

    makeStep(
      steps,
      "Guard",
      { cpp: 2, python: 2, java: 2, pseudocode: 2 },
      `Push frame fact(${k}). Check base case: k <= 1?`,
      `Frame fact(${k}) push hua. Base case check: kya k <= 1 hai?`,
      [
        { name: "k", value: String(k) },
        { name: "stackDepth", value: String(frames.length) },
      ],
      {
        kind: "recursion",
        frames: frames.map((f) => ({ ...f })),
        treeNodes: treeNodes.map((t) => ({ ...t })),
      }
    );

    if (k <= 1) {
      const f = frames.find((x) => x.id === id)!;
      f.status = "returning";
      f.result = "1";
      treeNodes.find((x) => x.id === id)!.status = "done";
      makeStep(
        steps,
        "Return",
        { cpp: 3, python: 3, java: 3, pseudocode: 3 },
        `Base case hit! fact(${k}) returns 1 and unwinds.`,
        `Base case hit! fact(${k}) = 1 return karke frame pop hoga.`,
        [
          { name: "k", value: String(k) },
          { name: "return", value: "1" },
          { name: "stackDepth", value: String(frames.length) },
        ],
        {
          kind: "recursion",
          frames: frames.map((x) => ({ ...x })),
          treeNodes: treeNodes.map((t) => ({ ...t })),
        }
      );
      frames.pop();
      return 1;
    }

    const sub = fact(k - 1, id, depth + 1);
    const ans = k * sub;
    const f = frames.find((x) => x.id === id)!;
    f.status = "returning";
    f.result = `${k} * ${sub} = ${ans}`;
    treeNodes.find((x) => x.id === id)!.status = "done";

    makeStep(
      steps,
      "State Update",
      { cpp: 4, python: 4, java: 4, pseudocode: 4 },
      `Unwind fact(${k}): compute ${k} * ${sub} = ${ans} and pop frame.`,
      `fact(${k}) wapas aaya: ${k} * ${sub} = ${ans} return karega.`,
      [
        { name: "k", value: String(k) },
        { name: "sub", value: String(sub) },
        { name: "return", value: String(ans) },
        { name: "stackDepth", value: String(frames.length) },
      ],
      {
        kind: "recursion",
        frames: frames.map((x) => ({ ...x })),
        treeNodes: treeNodes.map((t) => ({ ...t })),
      }
    );

    frames.pop();
    return ans;
  }

  const finalVal = fact(n, null, 0);
  makeStep(
    steps,
    "Return",
    { cpp: 4, python: 4, java: 4, pseudocode: 4 },
    `Call stack empty! Final answer fact(${n}) = ${finalVal}.`,
    `Call stack khali! Final answer fact(${n}) = ${finalVal}.`,
    [
      { name: "result", value: String(finalVal) },
      { name: "stackDepth", value: "0" },
    ],
    {
      kind: "recursion",
      frames: [],
      treeNodes,
      callout: `fact(${n}) = ${finalVal}`,
    }
  );
  return steps;
}

function traceBacktrackingSubsets(input: Record<string, unknown>): DryRunStep[] {
  const nums = parseNumArray(input.nums, [1, 2, 3]).slice(0, 3);
  const steps: DryRunStep[] = [];
  const subsets: string[] = [];
  const curr: number[] = [];
  const frames: {
    id: string;
    label: string;
    depth: number;
    status: "active" | "returning" | "done";
    result?: string;
  }[] = [];
  const treeNodes: {
    id: string;
    label: string;
    parentId: string | null;
    status: "active" | "done" | "pruned";
  }[] = [];
  let seq = 0;

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Generate all 2^${nums.length} = ${1 << nums.length} subsets of [${nums.join(", ")}] via pick/skip backtracking.`,
    `[${nums.join(", ")}] ke saare ${1 << nums.length} subsets pick/skip backtracking se banayein.`,
    [
      { name: "idx", value: "0" },
      { name: "curr", value: "[]" },
      { name: "found", value: "0" },
    ],
    {
      kind: "recursion",
      frames: [],
      treeNodes: [],
      outputList: [],
    }
  );

  function dfs(idx: number, parentId: string | null) {
    const id = `bt_${seq++}`;
    const label = `idx=${idx} [${curr.join(",")}]`;
    frames.push({ id, label, depth: idx, status: "active" });
    treeNodes.push({ id, label, parentId, status: "active" });

    if (idx === nums.length) {
      const snap = `[${curr.join(", ")}]`;
      subsets.push(snap);
      treeNodes.find((t) => t.id === id)!.status = "done";
      frames[frames.length - 1].status = "returning";
      frames[frames.length - 1].result = snap;
      makeStep(
        steps,
        "Return",
        { cpp: 4, python: 4, java: 4, pseudocode: 3 },
        `Reached leaf (idx == ${nums.length}): record subset ${snap}.`,
        `Leaf par pahunch gaye: subset ${snap} answer mein add karo.`,
        [
          { name: "idx", value: String(idx) },
          { name: "curr", value: snap },
          { name: "found", value: String(subsets.length) },
        ],
        {
          kind: "recursion",
          frames: frames.map((f) => ({ ...f })),
          treeNodes: treeNodes.map((t) => ({ ...t })),
          outputList: [...subsets],
        }
      );
      frames.pop();
      return;
    }

    // Include nums[idx]
    curr.push(nums[idx]);
    makeStep(
      steps,
      "State Update",
      { cpp: 6, python: 6, java: 6, pseudocode: 5 },
      `Include nums[${idx}] (${nums[idx]}) -> curr = [${curr.join(", ")}].`,
      `nums[${idx}] (${nums[idx]}) ko PICK kiya -> curr = [${curr.join(", ")}].`,
      [
        { name: "idx", value: String(idx) },
        { name: "choice", value: `pick ${nums[idx]}` },
        { name: "curr", value: `[${curr.join(", ")}]` },
      ],
      {
        kind: "recursion",
        frames: frames.map((f) => ({ ...f })),
        treeNodes: treeNodes.map((t) => ({ ...t })),
        outputList: [...subsets],
      }
    );
    dfs(idx + 1, id);

    // Backtrack
    const removed = curr.pop();
    makeStep(
      steps,
      "State Update",
      { cpp: 8, python: 8, java: 8, pseudocode: 7 },
      `Backtrack (pop ${removed}) and explore SKIP branch at idx=${idx}.`,
      `Backtrack: ${removed} hata kar SKIP branch explore karo.`,
      [
        { name: "idx", value: String(idx) },
        { name: "choice", value: `skip ${nums[idx]}` },
        { name: "curr", value: `[${curr.join(", ")}]` },
      ],
      {
        kind: "recursion",
        frames: frames.map((f) => ({ ...f })),
        treeNodes: treeNodes.map((t) => ({ ...t })),
        outputList: [...subsets],
      }
    );
    dfs(idx + 1, id);

    treeNodes.find((t) => t.id === id)!.status = "done";
    frames.pop();
  }

  dfs(0, null);
  makeStep(
    steps,
    "Return",
    { cpp: 10, python: 9, java: 10, pseudocode: 8 },
    `All ${subsets.length} subsets generated!`,
    `Saare ${subsets.length} subsets ban gaye!`,
    [{ name: "totalSubsets", value: String(subsets.length) }],
    {
      kind: "recursion",
      frames: [],
      treeNodes,
      outputList: [...subsets],
      callout: `Generated ${subsets.length} subsets`,
    }
  );
  return steps;
}

function buildBstLayout(vals: number[]) {
  interface BstNode {
    id: string;
    value: number;
    leftId: string | null;
    rightId: string | null;
    x: number;
    y: number;
  }
  const nodes: BstNode[] = [];
  let rootId: string | null = null;

  function insert(val: number) {
    const newId = `b_${nodes.length}_${val}`;
    if (!rootId) {
      nodes.push({ id: newId, value: val, leftId: null, rightId: null, x: 50, y: 14 });
      rootId = newId;
      return;
    }
    let currId: string | null = rootId;
    let depth = 0;
    let x = 50;
    let span = 24;
    while (currId) {
      const curr = nodes.find((n) => n.id === currId)!;
      depth++;
      if (val < curr.value) {
        x = curr.x - span / depth;
        if (!curr.leftId) {
          curr.leftId = newId;
          nodes.push({
            id: newId,
            value: val,
            leftId: null,
            rightId: null,
            x: Math.max(8, Math.min(92, x)),
            y: 14 + depth * 22,
          });
          return;
        }
        currId = curr.leftId;
      } else {
        x = curr.x + span / depth;
        if (!curr.rightId) {
          curr.rightId = newId;
          nodes.push({
            id: newId,
            value: val,
            leftId: null,
            rightId: null,
            x: Math.max(8, Math.min(92, x)),
            y: 14 + depth * 22,
          });
          return;
        }
        currId = curr.rightId;
      }
    }
  }

  vals.slice(0, 7).forEach(insert);
  return { nodes, rootId };
}

function traceBstSearchInsert(input: Record<string, unknown>): DryRunStep[] {
  const vals = parseNumArray(input.nums, [15, 10, 20, 8, 12, 25]);
  const target = parseNum(input.target, 13);
  const steps: DryRunStep[] = [];
  const { nodes, rootId } = buildBstLayout(vals);
  const visited: string[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Start at root (${nodes[0]?.value ?? "null"}) to search/insert key = ${target}.`,
    `Root (${nodes[0]?.value ?? "null"}) se key = ${target} search/insert karna shuru karein.`,
    [
      { name: "curr", value: String(nodes[0]?.value ?? "null") },
      { name: "target", value: String(target) },
    ],
    {
      kind: "binary_tree",
      nodes: [...nodes],
      rootId,
      activeNodeId: rootId,
      visitedIds: [],
      traversalOrder: [],
    }
  );

  let currId = rootId;
  let parentId: string | null = null;
  let dir: "left" | "right" = "left";
  while (currId) {
    const curr = nodes.find((n) => n.id === currId)!;
    visited.push(curr.id);
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Visit node ${curr.value}: compare target ${target} with ${curr.value}.`,
      `Node ${curr.value} par: target ${target} ko ${curr.value} se compare karein.`,
      [
        { name: "curr", value: String(curr.value) },
        { name: "target", value: String(target) },
      ],
      {
        kind: "binary_tree",
        nodes: [...nodes],
        rootId,
        activeNodeId: curr.id,
        visitedIds: [...visited],
        traversalOrder: visited.map((id) => nodes.find((n) => n.id === id)!.value),
      }
    );

    if (curr.value === target) {
      makeStep(
        steps,
        "Return",
        { cpp: 5, python: 5, java: 5, pseudocode: 4 },
        `Found ${target} in BST! Return existing node.`,
        `${target} BST mein mil gaya!`,
        [
          { name: "curr", value: String(curr.value) },
          { name: "status", value: "Found" },
        ],
        {
          kind: "binary_tree",
          nodes: [...nodes],
          rootId,
          activeNodeId: curr.id,
          visitedIds: [...visited],
          traversalOrder: visited.map((id) => nodes.find((n) => n.id === id)!.value),
          callout: `Found ${target}`,
        }
      );
      return steps;
    }

    parentId = curr.id;
    if (target < curr.value) {
      dir = "left";
      currId = curr.leftId;
    } else {
      dir = "right";
      currId = curr.rightId;
    }

    makeStep(
      steps,
      "State Update",
      { cpp: 6, python: 6, java: 6, pseudocode: 5 },
      `${target} ${dir === "left" ? "<" : ">"} ${curr.value} -> descend ${dir}.`,
      `${target} ${dir === "left" ? "chota" : "bada"} hai -> ${dir} child ki taraf jayein.`,
      [
        { name: "curr", value: currId ? String(nodes.find((n) => n.id === currId)!.value) : "null" },
        { name: "branch", value: dir },
      ],
      {
        kind: "binary_tree",
        nodes: [...nodes],
        rootId,
        activeNodeId: currId,
        visitedIds: [...visited],
        traversalOrder: visited.map((id) => nodes.find((n) => n.id === id)!.value),
      }
    );
  }

  // Insert as new leaf
  if (parentId) {
    const parent = nodes.find((n) => n.id === parentId)!;
    const newId = `b_ins_${target}`;
    const newNode = {
      id: newId,
      value: target,
      leftId: null,
      rightId: null,
      x: Math.max(8, Math.min(92, dir === "left" ? parent.x - 10 : parent.x + 10)),
      y: Math.min(88, parent.y + 22),
    };
    if (dir === "left") parent.leftId = newId;
    else parent.rightId = newId;
    nodes.push(newNode);
    visited.push(newId);

    makeStep(
      steps,
      "Return",
      { cpp: 8, python: 8, java: 8, pseudocode: 7 },
      `Reached null child of ${parent.value}. Insert ${target} as ${dir} leaf!`,
      `Null mila! ${target} ko ${parent.value} ke ${dir} leaf mein insert kar diya.`,
      [
        { name: "inserted", value: String(target) },
        { name: "parent", value: String(parent.value) },
      ],
      {
        kind: "binary_tree",
        nodes: [...nodes],
        rootId,
        activeNodeId: newId,
        visitedIds: [...visited],
        traversalOrder: visited.map((id) => nodes.find((n) => n.id === id)!.value),
        callout: `Inserted ${target} as ${dir} child of ${parent.value}`,
      }
    );
  }
  return steps;
}

function traceTreeTraversals(input: Record<string, unknown>): DryRunStep[] {
  const vals = parseNumArray(input.nums, [10, 5, 15, 3, 7, 12, 18]);
  const { nodes, rootId } = buildBstLayout(vals);
  const steps: DryRunStep[] = [];
  const visited: string[] = [];
  const order: number[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Perform Inorder Traversal (Left -> Node -> Right) on BST.`,
    `BST par Inorder Traversal (Left -> Node -> Right) shuru karein.`,
    [{ name: "inorder", value: "[]" }],
    {
      kind: "binary_tree",
      nodes,
      rootId,
      activeNodeId: rootId,
      visitedIds: [],
      traversalOrder: [],
    }
  );

  function inorder(id: string | null) {
    if (!id) return;
    const node = nodes.find((n) => n.id === id)!;
    makeStep(
      steps,
      "Guard",
      { cpp: 3, python: 3, java: 3, pseudocode: 2 },
      `Enter node ${node.value}: recurse Left subtree first.`,
      `Node ${node.value} par: pehle Left subtree visit karo.`,
      [
        { name: "node", value: String(node.value) },
        { name: "inorder", value: `[${order.join(", ")}]` },
      ],
      {
        kind: "binary_tree",
        nodes,
        rootId,
        activeNodeId: node.id,
        visitedIds: [...visited],
        traversalOrder: [...order],
      }
    );

    inorder(node.leftId);

    visited.push(node.id);
    order.push(node.value);
    makeStep(
      steps,
      "State Update",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Process node ${node.value} -> inorder = [${order.join(", ")}]. Now visit Right.`,
      `Node ${node.value} record hua -> [${order.join(", ")}]. Ab Right jayein.`,
      [
        { name: "node", value: String(node.value) },
        { name: "inorder", value: `[${order.join(", ")}]` },
      ],
      {
        kind: "binary_tree",
        nodes,
        rootId,
        activeNodeId: node.id,
        visitedIds: [...visited],
        traversalOrder: [...order],
      }
    );

    inorder(node.rightId);
  }

  inorder(rootId);

  makeStep(
    steps,
    "Return",
    { cpp: 6, python: 5, java: 6, pseudocode: 5 },
    `Inorder traversal complete (always sorted for BST!): [${order.join(", ")}].`,
    `Inorder complete (BST mein hamesha sorted aata hai): [${order.join(", ")}].`,
    [{ name: "inorder", value: `[${order.join(", ")}]` }],
    {
      kind: "binary_tree",
      nodes,
      rootId,
      activeNodeId: null,
      visitedIds: [...visited],
      traversalOrder: [...order],
      callout: `Sorted Order: [${order.join(", ")}]`,
    }
  );
  return steps;
}

function defaultGraphData() {
  const nodes = [
    { id: "0", label: "0", x: 18, y: 50 },
    { id: "1", label: "1", x: 45, y: 20 },
    { id: "2", label: "2", x: 45, y: 80 },
    { id: "3", label: "3", x: 75, y: 20 },
    { id: "4", label: "4", x: 75, y: 80 },
  ];
  const edges = [
    { from: "0", to: "1", weight: 4 },
    { from: "0", to: "2", weight: 1 },
    { from: "2", to: "1", weight: 2 },
    { from: "1", to: "3", weight: 1 },
    { from: "2", to: "4", weight: 5 },
    { from: "3", to: "4", weight: 3 },
  ];
  return { nodes, edges };
}

function traceGraphBfsDfs(input: Record<string, unknown>): DryRunStep[] {
  const start = String(Math.max(0, Math.min(4, Math.floor(parseNum(input.startNode, 0)))));
  const { nodes, edges } = defaultGraphData();
  const adj: Record<string, string[]> = { "0": [], "1": [], "2": [], "3": [], "4": [] };
  for (const e of edges) {
    adj[e.from].push(e.to);
    adj[e.to].push(e.from);
  }
  const steps: DryRunStep[] = [];
  const visited = new Set<string>([start]);
  const queue = [start];
  const order: string[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `BFS from node ${start}: push ${start} to queue and mark visited.`,
    `Node ${start} se BFS shuru: queue mein daalein aur visited mark karein.`,
    [
      { name: "queue", value: `[${queue.join(", ")}]` },
      { name: "visited", value: `{${Array.from(visited).join(", ")}}` },
    ],
    {
      kind: "graph",
      nodes,
      edges,
      activeNodeId: start,
      visitedIds: Array.from(visited),
      frontierLabel: "Queue",
      frontier: [...queue],
    }
  );

  while (queue.length > 0) {
    const u = queue.shift()!;
    order.push(u);
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Pop node ${u} from front of queue. Neighbors: [${adj[u].join(", ")}].`,
      `Queue se node ${u} nikala. Iske neighbors: [${adj[u].join(", ")}].`,
      [
        { name: "curr", value: u },
        { name: "queue", value: `[${queue.join(", ")}]` },
        { name: "order", value: `[${order.join(", ")}]` },
      ],
      {
        kind: "graph",
        nodes,
        edges,
        activeNodeId: u,
        visitedIds: Array.from(visited),
        frontierLabel: "Queue",
        frontier: [...queue],
      }
    );

    for (const v of adj[u]) {
      if (!visited.has(v)) {
        visited.add(v);
        queue.push(v);
        makeStep(
          steps,
          "State Update",
          { cpp: 6, python: 6, java: 6, pseudocode: 5 },
          `Neighbor ${v} is unvisited -> mark visited and enqueue ${v}.`,
          `Neighbor ${v} unvisited hai -> visited mark karke queue mein push karein.`,
          [
            { name: "curr", value: u },
            { name: "pushed", value: v },
            { name: "queue", value: `[${queue.join(", ")}]` },
          ],
          {
            kind: "graph",
            nodes,
            edges,
            activeNodeId: v,
            visitedIds: Array.from(visited),
            frontierLabel: "Queue",
            frontier: [...queue],
          }
        );
      }
    }
  }

  makeStep(
    steps,
    "Return",
    { cpp: 8, python: 7, java: 8, pseudocode: 7 },
    `Queue empty! BFS level-order result: [${order.join(" -> ")}].`,
    `Queue khali! BFS order mila: [${order.join(" -> ")}].`,
    [{ name: "bfsOrder", value: `[${order.join(", ")}]` }],
    {
      kind: "graph",
      nodes,
      edges,
      activeNodeId: null,
      visitedIds: Array.from(visited),
      frontierLabel: "Queue",
      frontier: [],
      callout: `BFS Order: ${order.join(" -> ")}`,
    }
  );
  return steps;
}

function traceGraphDijkstra(input: Record<string, unknown>): DryRunStep[] {
  const start = String(Math.max(0, Math.min(4, Math.floor(parseNum(input.startNode, 0)))));
  const { nodes, edges } = defaultGraphData();
  const adj: Record<string, { to: string; w: number }[]> = { "0": [], "1": [], "2": [], "3": [], "4": [] };
  for (const e of edges) {
    adj[e.from].push({ to: e.to, w: e.weight ?? 1 });
  }
  const dist: Record<string, number> = { "0": Infinity, "1": Infinity, "2": Infinity, "3": Infinity, "4": Infinity };
  dist[start] = 0;
  const pq: { node: string; d: number }[] = [{ node: start, d: 0 }];
  const settled = new Set<string>();
  const steps: DryRunStep[] = [];

  const fmtDist = () =>
    Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, v === Infinity ? "∞" : String(v)]));

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize dist[${start}] = 0, all others = ∞, push (${start}, 0) to min-heap.`,
    `dist[${start}] = 0 set karein, baaki sab ∞; min-heap mein (${start}, 0) daalein.`,
    [
      { name: "source", value: start },
      { name: "pq", value: `[(${start},0)]` },
    ],
    {
      kind: "graph",
      nodes,
      edges,
      directed: true,
      activeNodeId: start,
      visitedIds: [],
      frontierLabel: "Min-Heap",
      frontier: pq.map((x) => `${x.node}:${x.d}`),
      distances: fmtDist(),
    }
  );

  while (pq.length > 0) {
    pq.sort((a, b) => a.d - b.d);
    const { node: u, d } = pq.shift()!;
    if (d > dist[u]) continue;
    settled.add(u);

    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Pop shortest unsettled node ${u} with dist = ${d}.`,
      `Min-heap se sabse chota node ${u} (dist=${d}) nikala.`,
      [
        { name: "u", value: u },
        { name: "dist[u]", value: String(d) },
      ],
      {
        kind: "graph",
        nodes,
        edges,
        directed: true,
        activeNodeId: u,
        visitedIds: Array.from(settled),
        frontierLabel: "Min-Heap",
        frontier: pq.map((x) => `${x.node}:${x.d}`),
        distances: fmtDist(),
      }
    );

    for (const edge of adj[u]) {
      const cand = d + edge.w;
      if (cand < dist[edge.to]) {
        dist[edge.to] = cand;
        pq.push({ node: edge.to, d: cand });
        makeStep(
          steps,
          "State Update",
          { cpp: 6, python: 6, java: 6, pseudocode: 5 },
          `Relax edge ${u}->${edge.to} (w=${edge.w}): dist[${edge.to}] improves to ${cand}.`,
          `Edge ${u}->${edge.to} relax hua: dist[${edge.to}] ab ${cand} ho gaya.`,
          [
            { name: "edge", value: `${u} -> ${edge.to} (${edge.w})` },
            { name: `dist[${edge.to}]`, value: String(cand) },
          ],
          {
            kind: "graph",
            nodes,
            edges,
            directed: true,
            activeNodeId: edge.to,
            visitedIds: Array.from(settled),
            frontierLabel: "Min-Heap",
            frontier: pq.map((x) => `${x.node}:${x.d}`),
            distances: fmtDist(),
          }
        );
      }
    }
  }

  makeStep(
    steps,
    "Return",
    { cpp: 8, python: 7, java: 8, pseudocode: 7 },
    `Dijkstra complete! Shortest distances from ${start}: ${JSON.stringify(fmtDist())}.`,
    `Dijkstra complete! Node ${start} se shortest distances taiyar hain.`,
    [{ name: "distances", value: JSON.stringify(fmtDist()) }],
    {
      kind: "graph",
      nodes,
      edges,
      directed: true,
      activeNodeId: null,
      visitedIds: Array.from(settled),
      frontierLabel: "Min-Heap",
      frontier: [],
      distances: fmtDist(),
      callout: "All reachable shortest paths finalized",
    }
  );
  return steps;
}

function traceHashingTwoSum(input: Record<string, unknown>): DryRunStep[] {
  const nums = parseNumArray(input.nums, [2, 7, 11, 15, 3]);
  const target = parseNum(input.target, 9);
  const steps: DryRunStep[] = [];
  const seen = new Map<number, number>();

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Create empty HashMap seen[val] = index to find pair summing to ${target}.`,
    `Target ${target} dhoondhne ke liye khali HashMap seen{} banayein.`,
    [
      { name: "i", value: "-" },
      { name: "need", value: "-" },
      { name: "mapSize", value: "0" },
    ],
    {
      kind: "hash_heap",
      mode: "hash",
      arrayItems: nums,
      buckets: [],
    }
  );

  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    const has = seen.has(need);
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `At i=${i} (val=${nums[i]}): complement need = ${target} - ${nums[i]} = ${need}. Is ${need} in map? ${has}.`,
      `i=${i} (${nums[i]}) par need = ${need} hai. Kya ${need} map mein hai? ${has}.`,
      [
        { name: "i", value: String(i) },
        { name: "nums[i]", value: String(nums[i]) },
        { name: "need", value: String(need) },
        { name: "found?", value: String(has) },
      ],
      {
        kind: "hash_heap",
        mode: "hash",
        arrayItems: nums,
        activeIndices: [i],
        buckets: Array.from(seen.entries()).map(([k, v]) => ({
          key: String(k),
          value: `idx ${v}`,
          highlight: k === need,
        })),
      }
    );

    if (has) {
      const prevIdx = seen.get(need)!;
      makeStep(
        steps,
        "Return",
        { cpp: 5, python: 5, java: 5, pseudocode: 4 },
        `Found complement ${need} at index ${prevIdx}! Return [${prevIdx}, ${i}] in O(n) total.`,
        `Complement ${need} index ${prevIdx} par mil gaya! Return [${prevIdx}, ${i}].`,
        [
          { name: "pair", value: `[${prevIdx}, ${i}]` },
          { name: "sum", value: `${nums[prevIdx]} + ${nums[i]} = ${target}` },
        ],
        {
          kind: "hash_heap",
          mode: "hash",
          arrayItems: nums,
          activeIndices: [prevIdx, i],
          buckets: Array.from(seen.entries()).map(([k, v]) => ({
            key: String(k),
            value: `idx ${v}`,
            highlight: k === need,
          })),
          callout: `Pair [${prevIdx}, ${i}]`,
        }
      );
      return steps;
    }

    seen.set(nums[i], i);
    makeStep(
      steps,
      "State Update",
      { cpp: 6, python: 6, java: 6, pseudocode: 5 },
      `Store seen[${nums[i]}] = ${i} in HashMap.`,
      `Map mein seen[${nums[i]}] = ${i} save kar diya.`,
      [
        { name: "i", value: String(i) },
        { name: "inserted", value: `${nums[i]} -> ${i}` },
        { name: "mapSize", value: String(seen.size) },
      ],
      {
        kind: "hash_heap",
        mode: "hash",
        arrayItems: nums,
        activeIndices: [i],
        buckets: Array.from(seen.entries()).map(([k, v]) => ({
          key: String(k),
          value: `idx ${v}`,
        })),
      }
    );
  }

  makeStep(
    steps,
    "Return",
    { cpp: 8, python: 7, java: 8, pseudocode: 6 },
    `Loop ended without match. Return [-1, -1].`,
    `Koi pair nahi mila. Return [-1, -1].`,
    [{ name: "result", value: "[-1, -1]" }],
    {
      kind: "hash_heap",
      mode: "hash",
      arrayItems: nums,
      buckets: Array.from(seen.entries()).map(([k, v]) => ({
        key: String(k),
        value: `idx ${v}`,
      })),
      callout: "No pair found",
    }
  );
  return steps;
}

function traceHeapMinInsert(input: Record<string, unknown>): DryRunStep[] {
  const vals = parseNumArray(input.nums, [20, 15, 30, 5, 10]).slice(0, 8);
  const steps: DryRunStep[] = [];
  const heap: number[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Start with empty Min-Heap array []. Parent(i) = (i - 1) / 2.`,
    `Khali Min-Heap [] se start karein. Parent index = (i - 1) / 2.`,
    [
      { name: "heap", value: "[]" },
      { name: "min", value: "-" },
    ],
    {
      kind: "hash_heap",
      mode: "heap",
      arrayItems: [],
    }
  );

  for (const val of vals) {
    heap.push(val);
    let idx = heap.length - 1;
    makeStep(
      steps,
      "State Update",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Append ${val} at index ${idx} -> heap = [${heap.join(", ")}].`,
      `${val} ko end (index ${idx}) par add kiya.`,
      [
        { name: "inserted", value: String(val) },
        { name: "idx", value: String(idx) },
        { name: "heap", value: `[${heap.join(", ")}]` },
      ],
      {
        kind: "hash_heap",
        mode: "heap",
        arrayItems: [...heap],
        activeIndices: [idx],
      }
    );

    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (heap[parent] <= heap[idx]) break;
      [heap[parent], heap[idx]] = [heap[idx], heap[parent]];
      makeStep(
        steps,
        "State Update",
        { cpp: 6, python: 6, java: 6, pseudocode: 5 },
        `Sift-up: swap child idx ${idx} with smaller parent idx ${parent} -> [${heap.join(", ")}].`,
        `Sift-up: chote child ko parent (idx ${parent}) se swap kiya.`,
        [
          { name: "idx", value: String(parent) },
          { name: "parent", value: String(parent) },
          { name: "heap", value: `[${heap.join(", ")}]` },
        ],
        {
          kind: "hash_heap",
          mode: "heap",
          arrayItems: [...heap],
          activeIndices: [parent, idx],
        }
      );
      idx = parent;
    }
  }

  makeStep(
    steps,
    "Return",
    { cpp: 8, python: 7, java: 8, pseudocode: 7 },
    `Min-Heap built! Minimum element is always heap[0] = ${heap[0]}.`,
    `Min-Heap ready! Sabse chota element hamesha heap[0] = ${heap[0]} par hota hai.`,
    [
      { name: "min (heap[0])", value: String(heap[0]) },
      { name: "heap", value: `[${heap.join(", ")}]` },
    ],
    {
      kind: "hash_heap",
      mode: "heap",
      arrayItems: [...heap],
      activeIndices: [0],
      callout: `Min = ${heap[0]}`,
    }
  );
  return steps;
}

function traceDpKnapsack(input: Record<string, unknown>): DryRunStep[] {
  const weights = parseNumArray(input.weights, [1, 3, 4]).slice(0, 4);
  const values = parseNumArray(input.values, [15, 20, 30]).slice(0, weights.length);
  const cap = Math.max(1, Math.min(7, Math.floor(parseNum(input.capacity, 4))));
  const n = Math.min(weights.length, values.length);
  const steps: DryRunStep[] = [];

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(cap + 1).fill(0));
  const rowLabels = ["0 items", ...Array.from({ length: n }, (_, i) => `i${i + 1}(w=${weights[i]},v=${values[i]})`)];
  const colLabels = Array.from({ length: cap + 1 }, (_, w) => `w=${w}`);

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize (${n + 1}) x (${cap + 1}) DP table with 0s for base row/col.`,
    `(${n + 1}) x (${cap + 1}) DP table ko 0 se initialize karein (0 items ya 0 capacity = 0 value).`,
    [
      { name: "items", value: String(n) },
      { name: "capacity", value: String(cap) },
      { name: "dp[n][W]", value: "0" },
    ],
    {
      kind: "dp_table",
      rowLabels,
      colLabels,
      cells: dp.map((r) => [...r]),
      activeCell: [0, 0],
    }
  );

  for (let i = 1; i <= n; i++) {
    const wt = weights[i - 1];
    const val = values[i - 1];
    for (let w = 1; w <= cap; w++) {
      if (wt <= w) {
        const skip = dp[i - 1][w];
        const take = val + dp[i - 1][w - wt];
        dp[i][w] = Math.max(skip, take);
        makeStep(
          steps,
          "State Update",
          { cpp: 5, python: 5, java: 5, pseudocode: 4 },
          `dp[${i}][${w}]: max(skip=${skip}, take=${val}+dp[${i - 1}][${w - wt}]=${take}) = ${dp[i][w]}.`,
          `dp[${i}][${w}]: skip (${skip}) vs take (${take}) ka max = ${dp[i][w]}.`,
          [
            { name: "i, w", value: `${i}, ${w}` },
            { name: "skip", value: String(skip) },
            { name: "take", value: String(take) },
            { name: `dp[${i}][${w}]`, value: String(dp[i][w]) },
          ],
          {
            kind: "dp_table",
            rowLabels,
            colLabels,
            cells: dp.map((r) => [...r]),
            activeCell: [i, w],
            dependencyCells: [
              [i - 1, w],
              [i - 1, w - wt],
            ],
          }
        );
      } else {
        dp[i][w] = dp[i - 1][w];
        makeStep(
          steps,
          "Guard",
          { cpp: 6, python: 6, java: 6, pseudocode: 5 },
          `Item ${i} weight (${wt}) > w (${w}): cannot fit -> copy dp[${i - 1}][${w}] = ${dp[i][w]}.`,
          `Item weight ${wt} > ${w}: fit nahi hoga, upar se copy dp[${i - 1}][${w}] = ${dp[i][w]}.`,
          [
            { name: "i, w", value: `${i}, ${w}` },
            { name: `dp[${i}][${w}]`, value: String(dp[i][w]) },
          ],
          {
            kind: "dp_table",
            rowLabels,
            colLabels,
            cells: dp.map((r) => [...r]),
            activeCell: [i, w],
            dependencyCells: [[i - 1, w]],
          }
        );
      }
    }
  }

  makeStep(
    steps,
    "Return",
    { cpp: 8, python: 7, java: 8, pseudocode: 7 },
    `0/1 Knapsack max value = dp[${n}][${cap}] = ${dp[n][cap]}.`,
    `Final answer dp[${n}][${cap}] = ${dp[n][cap]} return karein.`,
    [{ name: "maxValue", value: String(dp[n][cap]) }],
    {
      kind: "dp_table",
      rowLabels,
      colLabels,
      cells: dp.map((r) => [...r]),
      activeCell: [n, cap],
      callout: `Max Value = ${dp[n][cap]}`,
    }
  );
  return steps;
}

function traceDpLcs(input: Record<string, unknown>): DryRunStep[] {
  const s1 = (typeof input.s1 === "string" && input.s1.trim() ? input.s1.trim() : "ABCDE").slice(0, 6);
  const s2 = (typeof input.s2 === "string" && input.s2.trim() ? input.s2.trim() : "ACE").slice(0, 6);
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  const steps: DryRunStep[] = [];
  const rowLabels = ['""', ...s1.split("")];
  const colLabels = ['""', ...s2.split("")];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize (${m + 1}) x (${n + 1}) LCS table for "${s1}" vs "${s2}".`,
    `"${s1}" aur "${s2}" ke liye (${m + 1}) x (${n + 1}) LCS table 0 se init karein.`,
    [
      { name: "s1", value: s1 },
      { name: "s2", value: s2 },
      { name: "lcs", value: "0" },
    ],
    {
      kind: "dp_table",
      rowLabels,
      colLabels,
      cells: dp.map((r) => [...r]),
      activeCell: [0, 0],
    }
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = 1 + dp[i - 1][j - 1];
        makeStep(
          steps,
          "State Update",
          { cpp: 5, python: 5, java: 5, pseudocode: 4 },
          `Match '${s1[i - 1]}' == '${s2[j - 1]}': dp[${i}][${j}] = 1 + dp[${i - 1}][${j - 1}] = ${dp[i][j]}.`,
          `Character '${s1[i - 1]}' match hua! Diagonal + 1 = ${dp[i][j]}.`,
          [
            { name: "i, j", value: `${i}, ${j}` },
            { name: "chars", value: `'${s1[i - 1]}' == '${s2[j - 1]}'` },
            { name: `dp[${i}][${j}]`, value: String(dp[i][j]) },
          ],
          {
            kind: "dp_table",
            rowLabels,
            colLabels,
            cells: dp.map((r) => [...r]),
            activeCell: [i, j],
            dependencyCells: [[i - 1, j - 1]],
          }
        );
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        makeStep(
          steps,
          "Guard",
          { cpp: 7, python: 7, java: 7, pseudocode: 6 },
          `'${s1[i - 1]}' != '${s2[j - 1]}': max(up=${dp[i - 1][j]}, left=${dp[i][j - 1]}) = ${dp[i][j]}.`,
          `Match nahi hua: max(up=${dp[i - 1][j]}, left=${dp[i][j - 1]}) = ${dp[i][j]}.`,
          [
            { name: "i, j", value: `${i}, ${j}` },
            { name: "chars", value: `'${s1[i - 1]}' != '${s2[j - 1]}'` },
            { name: `dp[${i}][${j}]`, value: String(dp[i][j]) },
          ],
          {
            kind: "dp_table",
            rowLabels,
            colLabels,
            cells: dp.map((r) => [...r]),
            activeCell: [i, j],
            dependencyCells: [
              [i - 1, j],
              [i, j - 1],
            ],
          }
        );
      }
    }
  }

  makeStep(
    steps,
    "Return",
    { cpp: 9, python: 8, java: 9, pseudocode: 8 },
    `LCS length = dp[${m}][${n}] = ${dp[m][n]}.`,
    `Final LCS length = ${dp[m][n]} return karein.`,
    [{ name: "lcsLength", value: String(dp[m][n]) }],
    {
      kind: "dp_table",
      rowLabels,
      colLabels,
      cells: dp.map((r) => [...r]),
      activeCell: [m, n],
      callout: `LCS Length = ${dp[m][n]}`,
    }
  );
  return steps;
}
