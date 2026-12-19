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

export function runLinearEngine(
  engineId: EngineId,
  input: Record<string, unknown>
): DryRunStep[] {
  switch (engineId) {
    case "linked-list-reverse":
      return traceLinkedListReverse(input);
    case "linked-list-cycle":
      return traceLinkedListCycle(input);
    case "stack-parentheses":
      return traceStackParentheses(input);
    case "infix-postfix":
      return traceInfixPostfix(input);
    default:
      return [];
  }
}

function traceLinkedListReverse(input: Record<string, unknown>): DryRunStep[] {
  const vals = parseNumArray(input.nums, [10, 20, 30, 40]).slice(0, 7);
  const steps: DryRunStep[] = [];
  const baseNodes = vals.map((v, i) => ({
    id: `n${i}`,
    value: v,
    nextId: i + 1 < vals.length ? `n${i + 1}` : null,
  }));

  const cloneNodes = (nextMap: Record<string, string | null>) =>
    baseNodes.map((n) => ({ ...n, nextId: nextMap[n.id] }));

  const nextMap: Record<string, string | null> = {};
  baseNodes.forEach((n) => {
    nextMap[n.id] = n.nextId;
  });

  let prev: string | null = null;
  let curr: string | null = baseNodes[0]?.id ?? null;
  const reversedIds: string[] = [];

  const labelOf = (id: string | null) =>
    id ? String(baseNodes.find((n) => n.id === id)?.value ?? "null") : "null";

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize prev = null and curr = head (${labelOf(curr)}).`,
    `prev = null aur curr = head (${labelOf(curr)}) set karte hain.`,
    [
      { name: "prev", value: labelOf(prev) },
      { name: "curr", value: labelOf(curr) },
      { name: "next", value: "-" },
    ],
    {
      kind: "linked_list",
      nodes: cloneNodes(nextMap),
      pointers: [
        { name: "prev", nodeId: prev, color: "purple" },
        { name: "curr", nodeId: curr, color: "sky" },
      ],
      reversedEdgeIds: [...reversedIds],
    }
  );

  while (curr !== null) {
    const nextNode = nextMap[curr];
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Save next = curr.next (${labelOf(nextNode)}) before breaking the link.`,
      `Link todne se pehle next = curr.next (${labelOf(nextNode)}) save karo.`,
      [
        { name: "prev", value: labelOf(prev) },
        { name: "curr", value: labelOf(curr) },
        { name: "next", value: labelOf(nextNode) },
      ],
      {
        kind: "linked_list",
        nodes: cloneNodes(nextMap),
        pointers: [
          { name: "prev", nodeId: prev, color: "purple" },
          { name: "curr", nodeId: curr, color: "sky" },
          { name: "next", nodeId: nextNode, color: "amber" },
        ],
        reversedEdgeIds: [...reversedIds],
      }
    );

    nextMap[curr] = prev;
    reversedIds.push(curr);
    const oldCurr = curr;
    prev = curr;
    curr = nextNode;

    makeStep(
      steps,
      "State Update",
      { cpp: 6, python: 6, java: 6, pseudocode: 5 },
      `Reverse pointer: node(${labelOf(oldCurr)}).next = ${labelOf(nextMap[oldCurr])}; advance prev -> ${labelOf(prev)}, curr -> ${labelOf(curr)}.`,
      `Pointer ulta kiya: node(${labelOf(oldCurr)}).next = ${labelOf(nextMap[oldCurr])}; ab prev = ${labelOf(prev)}, curr = ${labelOf(curr)}.`,
      [
        { name: "prev", value: labelOf(prev) },
        { name: "curr", value: labelOf(curr) },
        { name: "next", value: labelOf(nextNode) },
      ],
      {
        kind: "linked_list",
        nodes: cloneNodes(nextMap),
        pointers: [
          { name: "prev", nodeId: prev, color: "emerald" },
          { name: "curr", nodeId: curr, color: "sky" },
        ],
        reversedEdgeIds: [...reversedIds],
      }
    );
  }

  makeStep(
    steps,
    "Return",
    { cpp: 8, python: 7, java: 8, pseudocode: 7 },
    `curr == null. New head is prev (${labelOf(prev)}). Return prev.`,
    `curr == null ho gaya. Naya head prev (${labelOf(prev)}) return karein.`,
    [
      { name: "prev (newHead)", value: labelOf(prev) },
      { name: "curr", value: "null" },
    ],
    {
      kind: "linked_list",
      nodes: cloneNodes(nextMap),
      pointers: [{ name: "newHead", nodeId: prev, color: "emerald" }],
      reversedEdgeIds: [...reversedIds],
      callout: `Reversed head = ${labelOf(prev)}`,
    }
  );
  return steps;
}

function traceLinkedListCycle(input: Record<string, unknown>): DryRunStep[] {
  const vals = parseNumArray(input.nums, [3, 2, 0, -4, 7]).slice(0, 7);
  const pos = Math.floor(parseNum(input.cyclePos, 1));
  const validPos = pos >= 0 && pos < vals.length ? pos : -1;
  const steps: DryRunStep[] = [];

  const nodes = vals.map((v, i) => ({
    id: `n${i}`,
    value: v,
    nextId:
      i + 1 < vals.length
        ? `n${i + 1}`
        : validPos >= 0
          ? `n${validPos}`
          : null,
  }));

  const nextOf = (id: string | null): string | null => {
    if (!id) return null;
    return nodes.find((n) => n.id === id)?.nextId ?? null;
  };
  const labelOf = (id: string | null) =>
    id ? String(nodes.find((n) => n.id === id)?.value ?? "null") : "null";

  let slow: string | null = nodes[0]?.id ?? null;
  let fast: string | null = nodes[0]?.id ?? null;

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Start Floyd's Tortoise & Hare: slow = head (${labelOf(slow)}), fast = head (${labelOf(fast)}).`,
    `slow aur fast dono ko head (${labelOf(slow)}) se start karte hain.`,
    [
      { name: "slow", value: labelOf(slow) },
      { name: "fast", value: labelOf(fast) },
      { name: "step", value: "0" },
    ],
    {
      kind: "linked_list",
      nodes,
      pointers: [
        { name: "slow", nodeId: slow, color: "sky" },
        { name: "fast", nodeId: fast, color: "amber" },
      ],
      cycleTargetId: validPos >= 0 ? `n${validPos}` : null,
    }
  );

  let guard = 0;
  while (fast !== null && nextOf(fast) !== null && guard < 20) {
    guard++;
    slow = nextOf(slow);
    fast = nextOf(nextOf(fast));

    makeStep(
      steps,
      "State Update",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Move slow by 1 -> ${labelOf(slow)}, fast by 2 -> ${labelOf(fast)}.`,
      `slow 1 kadam badha (${labelOf(slow)}), fast 2 kadam (${labelOf(fast)}).`,
      [
        { name: "slow", value: labelOf(slow) },
        { name: "fast", value: labelOf(fast) },
        { name: "step", value: String(guard) },
      ],
      {
        kind: "linked_list",
        nodes,
        pointers: [
          { name: "slow", nodeId: slow, color: "sky" },
          { name: "fast", nodeId: fast, color: "amber" },
        ],
        cycleTargetId: validPos >= 0 ? `n${validPos}` : null,
      }
    );

    if (slow === fast) {
      makeStep(
        steps,
        "Return",
        { cpp: 6, python: 6, java: 6, pseudocode: 5 },
        `slow == fast at node ${labelOf(slow)}! Cycle detected -> return true.`,
        `slow aur fast ${labelOf(slow)} par mil gaye! Cycle hai -> return true.`,
        [
          { name: "slow", value: labelOf(slow) },
          { name: "fast", value: labelOf(fast) },
          { name: "hasCycle", value: "true" },
        ],
        {
          kind: "linked_list",
          nodes,
          pointers: [{ name: "slow==fast", nodeId: slow, color: "emerald" }],
          cycleTargetId: validPos >= 0 ? `n${validPos}` : null,
          callout: `Cycle Detected at ${labelOf(slow)}`,
        }
      );
      return steps;
    }
  }

  makeStep(
    steps,
    "Return",
    { cpp: 8, python: 7, java: 8, pseudocode: 6 },
    `fast reached null. No cycle exists -> return false.`,
    `fast null par pahunch gaya. Koi cycle nahi hai -> return false.`,
    [
      { name: "slow", value: labelOf(slow) },
      { name: "fast", value: "null" },
      { name: "hasCycle", value: "false" },
    ],
    {
      kind: "linked_list",
      nodes,
      pointers: [{ name: "slow", nodeId: slow, color: "rose" }],
      cycleTargetId: null,
      callout: "No Cycle (false)",
    }
  );
  return steps;
}

function traceStackParentheses(input: Record<string, unknown>): DryRunStep[] {
  const raw = typeof input.text === "string" && input.text.trim() ? input.text.trim() : "{[()]}";
  const tokens = raw.slice(0, 14).split("");
  const steps: DryRunStep[] = [];
  const stack: string[] = [];
  const match: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize an empty stack to validate "${tokens.join("")}".`,
    `"${tokens.join("")}" check karne ke liye khali stack banayein.`,
    [
      { name: "i", value: "-" },
      { name: "char", value: "-" },
      { name: "stack", value: "[]" },
    ],
    {
      kind: "stack_queue",
      mode: "stack",
      inputTokens: tokens,
      activeTokenIndex: -1,
      structureItems: [],
      outputTokens: [],
    }
  );

  for (let i = 0; i < tokens.length; i++) {
    const ch = tokens[i];
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
      makeStep(
        steps,
        "State Update",
        { cpp: 4, python: 4, java: 4, pseudocode: 3 },
        `Opening bracket '${ch}': push onto stack -> [${stack.join(" ")}].`,
        `Opening bracket '${ch}' mila: stack mein push karo.`,
        [
          { name: "i", value: String(i) },
          { name: "char", value: `'${ch}'` },
          { name: "stack", value: `[${stack.join(" ")}]` },
        ],
        {
          kind: "stack_queue",
          mode: "stack",
          inputTokens: tokens,
          activeTokenIndex: i,
          structureItems: [...stack],
          outputTokens: [],
        }
      );
    } else if (ch === ")" || ch === "]" || ch === "}") {
      const top = stack[stack.length - 1];
      makeStep(
        steps,
        "Guard",
        { cpp: 6, python: 6, java: 6, pseudocode: 5 },
        `Closing bracket '${ch}': check if stack top ('${top ?? "empty"}') matches '${match[ch]}'.`,
        `Closing '${ch}': check karo kya stack top ('${top ?? "empty"}') '${match[ch]}' se match karta hai?`,
        [
          { name: "i", value: String(i) },
          { name: "char", value: `'${ch}'` },
          { name: "top", value: top ?? "empty" },
          { name: "stack", value: `[${stack.join(" ")}]` },
        ],
        {
          kind: "stack_queue",
          mode: "stack",
          inputTokens: tokens,
          activeTokenIndex: i,
          structureItems: [...stack],
          outputTokens: [],
        }
      );

      if (stack.length === 0 || top !== match[ch]) {
        makeStep(
          steps,
          "Return",
          { cpp: 7, python: 7, java: 7, pseudocode: 6 },
          `Mismatch or empty stack at '${ch}'! Return false.`,
          `Stack khali ya mismatch! Turant false return karo.`,
          [
            { name: "i", value: String(i) },
            { name: "char", value: `'${ch}'` },
            { name: "valid", value: "false" },
          ],
          {
            kind: "stack_queue",
            mode: "stack",
            inputTokens: tokens,
            activeTokenIndex: i,
            structureItems: [...stack],
            outputTokens: [],
            callout: "Invalid Parentheses (false)",
          }
        );
        return steps;
      }
      stack.pop();
      makeStep(
        steps,
        "State Update",
        { cpp: 8, python: 8, java: 8, pseudocode: 7 },
        `Matched '${match[ch]}' with '${ch}' -> pop stack: [${stack.join(" ")}].`,
        `Match ho gaya! '${match[ch]}' ko pop karein.`,
        [
          { name: "i", value: String(i) },
          { name: "char", value: `'${ch}'` },
          { name: "stack", value: `[${stack.join(" ")}]` },
        ],
        {
          kind: "stack_queue",
          mode: "stack",
          inputTokens: tokens,
          activeTokenIndex: i,
          structureItems: [...stack],
          outputTokens: [],
        }
      );
    }
  }

  const isValid = stack.length === 0;
  makeStep(
    steps,
    "Return",
    { cpp: 10, python: 9, java: 10, pseudocode: 8 },
    isValid
      ? `End of string & stack is empty -> return true!`
      : `End of string but unclosed brackets remain [${stack.join(" ")}] -> return false.`,
    isValid
      ? `String khatam aur stack khali -> return true!`
      : `Unclosed brackets bache hain -> return false.`,
    [
      { name: "stack.empty()", value: String(isValid) },
      { name: "valid", value: String(isValid) },
    ],
    {
      kind: "stack_queue",
      mode: "stack",
      inputTokens: tokens,
      activeTokenIndex: tokens.length - 1,
      structureItems: [...stack],
      outputTokens: [],
      callout: isValid ? "Valid (true)" : "Unclosed Stack (false)",
    }
  );
  return steps;
}

function traceInfixPostfix(input: Record<string, unknown>): DryRunStep[] {
  const raw = typeof input.text === "string" && input.text.trim() ? input.text.trim() : "A+B*(C-D)";
  const tokens = raw.replace(/\s+/g, "").slice(0, 14).split("");
  const steps: DryRunStep[] = [];
  const stack: string[] = [];
  const out: string[] = [];
  const prec = (op: string) => (op === "^" ? 3 : op === "*" || op === "/" ? 2 : op === "+" || op === "-" ? 1 : 0);

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize empty operator stack and postfix output for "${tokens.join("")}".`,
    `"${tokens.join("")}" ko postfix mein badalne ke liye stack aur output string banayein.`,
    [
      { name: "token", value: "-" },
      { name: "opStack", value: "[]" },
      { name: "postfix", value: '""' },
    ],
    {
      kind: "stack_queue",
      mode: "infix",
      inputTokens: tokens,
      activeTokenIndex: -1,
      structureItems: [],
      outputTokens: [],
    }
  );

  for (let i = 0; i < tokens.length; i++) {
    const ch = tokens[i];
    if (/[A-Za-z0-9]/.test(ch)) {
      out.push(ch);
      makeStep(
        steps,
        "State Update",
        { cpp: 4, python: 4, java: 4, pseudocode: 3 },
        `Operand '${ch}' -> append directly to postfix: "${out.join("")}".`,
        `Operand '${ch}' seedha output mein jod dein: "${out.join("")}".`,
        [
          { name: "token", value: `'${ch}'` },
          { name: "opStack", value: `[${stack.join(" ")}]` },
          { name: "postfix", value: `"${out.join("")}"` },
        ],
        {
          kind: "stack_queue",
          mode: "infix",
          inputTokens: tokens,
          activeTokenIndex: i,
          structureItems: [...stack],
          outputTokens: [...out],
        }
      );
    } else if (ch === "(") {
      stack.push(ch);
      makeStep(
        steps,
        "State Update",
        { cpp: 5, python: 5, java: 5, pseudocode: 4 },
        `Push '(' onto operator stack.`,
        `'(' ko stack par push karo.`,
        [
          { name: "token", value: "'('" },
          { name: "opStack", value: `[${stack.join(" ")}]` },
          { name: "postfix", value: `"${out.join("")}"` },
        ],
        {
          kind: "stack_queue",
          mode: "infix",
          inputTokens: tokens,
          activeTokenIndex: i,
          structureItems: [...stack],
          outputTokens: [...out],
        }
      );
    } else if (ch === ")") {
      while (stack.length > 0 && stack[stack.length - 1] !== "(") {
        out.push(stack.pop()!);
      }
      if (stack[stack.length - 1] === "(") stack.pop();
      makeStep(
        steps,
        "State Update",
        { cpp: 6, python: 6, java: 6, pseudocode: 5 },
        `Encountered ')': pop operators until '(' -> postfix "${out.join("")}".`,
        `')' aaya: '(' milne tak saare operators pop karke output mein daalein.`,
        [
          { name: "token", value: "')'" },
          { name: "opStack", value: `[${stack.join(" ")}]` },
          { name: "postfix", value: `"${out.join("")}"` },
        ],
        {
          kind: "stack_queue",
          mode: "infix",
          inputTokens: tokens,
          activeTokenIndex: i,
          structureItems: [...stack],
          outputTokens: [...out],
        }
      );
    } else {
      while (stack.length > 0 && prec(stack[stack.length - 1]) >= prec(ch)) {
        out.push(stack.pop()!);
      }
      stack.push(ch);
      makeStep(
        steps,
        "Guard",
        { cpp: 8, python: 8, java: 8, pseudocode: 7 },
        `Operator '${ch}': pop higher/equal precedence ops, then push '${ch}'.`,
        `Operator '${ch}': badi/barabar precedence wale ops pop karke '${ch}' push karein.`,
        [
          { name: "token", value: `'${ch}'` },
          { name: "opStack", value: `[${stack.join(" ")}]` },
          { name: "postfix", value: `"${out.join("")}"` },
        ],
        {
          kind: "stack_queue",
          mode: "infix",
          inputTokens: tokens,
          activeTokenIndex: i,
          structureItems: [...stack],
          outputTokens: [...out],
        }
      );
    }
  }

  while (stack.length > 0) {
    const popped = stack.pop()!;
    if (popped !== "(") out.push(popped);
  }

  makeStep(
    steps,
    "Return",
    { cpp: 10, python: 9, java: 10, pseudocode: 8 },
    `Drain remaining operators -> final Postfix: "${out.join("")}".`,
    `Bache hue operators nikal kar final Postfix mila: "${out.join("")}".`,
    [
      { name: "opStack", value: "[]" },
      { name: "postfix", value: `"${out.join("")}"` },
    ],
    {
      kind: "stack_queue",
      mode: "infix",
      inputTokens: tokens,
      activeTokenIndex: tokens.length - 1,
      structureItems: [],
      outputTokens: [...out],
      callout: `Postfix = ${out.join("")}`,
    }
  );
  return steps;
}
