import { DryRunStep, EngineId, LanguageKey, StepRole, WatchEntry } from "../types/dsa";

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

export function parseNumArray(raw: unknown, fallback: number[]): number[] {
  if (Array.isArray(raw)) {
    const nums = raw.map(Number).filter((n) => Number.isFinite(n));
    return nums.length > 0 ? nums.slice(0, 12) : fallback;
  }
  if (typeof raw === "string") {
    const nums = raw
      .split(/[,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    return nums.length > 0 ? nums.slice(0, 12) : fallback;
  }
  return fallback;
}

export function parseNum(raw: unknown, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

type LineTable = Record<StepRole | string, Record<LanguageKey, number>>;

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

export function runArrayEngine(
  engineId: EngineId,
  input: Record<string, unknown>
): DryRunStep[] {
  switch (engineId) {
    case "complexity-loop":
      return traceComplexityLoop(input);
    case "array-kadane":
      return traceKadane(input);
    case "prefix-sum":
      return tracePrefixSum(input);
    case "two-pointers":
      return traceTwoPointers(input);
    case "sliding-window":
      return traceSlidingWindow(input);
    case "string-palindrome":
      return tracePalindrome(input);
    case "binary-search":
      return traceBinarySearch(input);
    case "bubble-sort":
      return traceBubbleSort(input);
    case "insertion-sort":
      return traceInsertionSort(input);
    case "merge-sort":
      return traceMergeSort(input);
    case "quick-sort":
      return traceQuickSort(input);
    default:
      return [];
  }
}

function traceComplexityLoop(input: Record<string, unknown>): DryRunStep[] {
  const n = Math.max(2, Math.min(8, Math.floor(parseNum(input.n, 5))));
  const steps: DryRunStep[] = [];
  const items = Array.from({ length: n }, (_, idx) => idx + 1);
  let ops = 0;
  let total = 0;

  const L: LineTable = {
    Init: { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    OuterGuard: { cpp: 3, python: 3, java: 3, pseudocode: 2 },
    InnerGuard: { cpp: 4, python: 4, java: 4, pseudocode: 3 },
    Update: { cpp: 5, python: 5, java: 5, pseudocode: 4 },
    Return: { cpp: 8, python: 6, java: 8, pseudocode: 5 },
  };

  makeStep(
    steps,
    "Init",
    L.Init,
    `Initialize total = 0 and operation counter ops = 0 for input size n = ${n}.`,
    `n = ${n} ke liye total = 0 aur ops = 0 se start karte hain.`,
    [
      { name: "n", value: String(n) },
      { name: "i", value: "-" },
      { name: "j", value: "-" },
      { name: "ops", value: "0" },
      { name: "total", value: "0" },
    ],
    {
      kind: "array",
      label: `Pairwise Loop Trace (n = ${n}, expected ops = ${n * (n - 1) / 2})`,
      items,
      pointers: [],
      callout: "Outer loop runs n times; inner loop runs for j > i.",
    }
  );

  for (let i = 0; i < n; i++) {
    makeStep(
      steps,
      "Guard",
      L.OuterGuard,
      `Outer loop checks i = ${i} < ${n} (true).`,
      `Outer loop check: i = ${i} < ${n} true hai.`,
      [
        { name: "n", value: String(n) },
        { name: "i", value: String(i) },
        { name: "j", value: "-" },
        { name: "ops", value: String(ops) },
        { name: "total", value: String(total) },
      ],
      {
        kind: "array",
        label: `Outer index i = ${i}`,
        items,
        pointers: [{ name: "i", index: i, color: "sky" }],
        activeIndices: [i],
      }
    );

    for (let j = i + 1; j < n; j++) {
      ops++;
      total += items[i] + items[j];
      makeStep(
        steps,
        "State Update",
        L.Update,
        `Inner pair (i=${i}, j=${j}): ops becomes ${ops}, total += ${items[i]} + ${items[j]} -> ${total}.`,
        `Pair (${i}, ${j}) process hua: ops = ${ops}, total = ${total}.`,
        [
          { name: "n", value: String(n) },
          { name: "i", value: String(i) },
          { name: "j", value: String(j) },
          { name: "ops", value: String(ops) },
          { name: "total", value: String(total) },
        ],
        {
          kind: "array",
          label: `Triangle work grows as n(n-1)/2 -> O(n^2)`,
          items,
          pointers: [
            { name: "i", index: i, color: "sky" },
            { name: "j", index: j, color: "emerald" },
          ],
          comparedIndices: [i, j],
          callout: `Operations executed so far: ${ops}`,
        }
      );
    }
  }

  makeStep(
    steps,
    "Return",
    L.Return,
    `Finished! Total operations = ${ops} = n*(n-1)/2, which scales quadratically O(n^2).`,
    `Done! Total ${ops} operations lage = n*(n-1)/2, matlab O(n^2).`,
    [
      { name: "n", value: String(n) },
      { name: "i", value: String(n) },
      { name: "j", value: "-" },
      { name: "ops", value: String(ops) },
      { name: "total", value: String(total) },
    ],
    {
      kind: "array",
      label: `Completed in ${ops} operations (O(n^2))`,
      items,
      pointers: [],
      sortedIndices: items.map((_, idx) => idx),
      callout: `Result total = ${total}`,
    }
  );
  return steps;
}

function traceKadane(input: Record<string, unknown>): DryRunStep[] {
  const nums = parseNumArray(input.nums, [-2, 1, -3, 4, -1, 2, 1, -5, 4]);
  const steps: DryRunStep[] = [];
  let currSum = nums[0];
  let maxSum = nums[0];
  let bestStart = 0;
  let bestEnd = 0;
  let currStart = 0;

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize currSum = ${currSum} and maxSum = ${maxSum} from index 0.`,
    `Index 0 se currSum = ${currSum} aur maxSum = ${maxSum} initialize karo.`,
    [
      { name: "i", value: "0" },
      { name: "nums[i]", value: String(nums[0]) },
      { name: "currSum", value: String(currSum) },
      { name: "maxSum", value: String(maxSum) },
    ],
    {
      kind: "array",
      label: "Kadane's Max Subarray",
      items: nums,
      pointers: [{ name: "i", index: 0, color: "sky" }],
      windowRange: [0, 0],
      callout: `Best subarray so far: [${nums[0]}] = ${maxSum}`,
    }
  );

  for (let i = 1; i < nums.length; i++) {
    makeStep(
      steps,
      "Guard",
      { cpp: 3, python: 3, java: 3, pseudocode: 2 },
      `Inspect i = ${i} (val = ${nums[i]}). Decide: extend previous streak (${currSum} + ${nums[i]} = ${currSum + nums[i]}) or restart at ${nums[i]}?`,
      `i = ${i} (${nums[i]}) par dekhte hain: purana streak jodein (${currSum + nums[i]}) ya naya start karein (${nums[i]})?`,
      [
        { name: "i", value: String(i) },
        { name: "nums[i]", value: String(nums[i]) },
        { name: "currSum", value: String(currSum) },
        { name: "maxSum", value: String(maxSum) },
      ],
      {
        kind: "array",
        label: "Kadane's Max Subarray",
        items: nums,
        pointers: [{ name: "i", index: i, color: "amber" }],
        activeIndices: [i],
        windowRange: [currStart, i - 1],
      }
    );

    if (nums[i] > currSum + nums[i]) {
      currSum = nums[i];
      currStart = i;
    } else {
      currSum = currSum + nums[i];
    }

    if (currSum > maxSum) {
      maxSum = currSum;
      bestStart = currStart;
      bestEnd = i;
    }

    makeStep(
      steps,
      "State Update",
      { cpp: 5, python: 5, java: 5, pseudocode: 4 },
      `Updated currSum = ${currSum}, maxSum = ${maxSum} (best window [${bestStart}..${bestEnd}]).`,
      `currSum = ${currSum} hua, aur maxSum = ${maxSum} (best window [${bestStart}..${bestEnd}]).`,
      [
        { name: "i", value: String(i) },
        { name: "nums[i]", value: String(nums[i]) },
        { name: "currSum", value: String(currSum) },
        { name: "maxSum", value: String(maxSum) },
      ],
      {
        kind: "array",
        label: "Kadane's Max Subarray",
        items: nums,
        pointers: [{ name: "i", index: i, color: "emerald" }],
        windowRange: [currStart, i],
        callout: `Best so far: [${bestStart}..${bestEnd}] -> ${maxSum}`,
      }
    );
  }

  makeStep(
    steps,
    "Return",
    { cpp: 7, python: 6, java: 7, pseudocode: 5 },
    `Return maxSum = ${maxSum} from subarray indices [${bestStart}..${bestEnd}].`,
    `Final answer maxSum = ${maxSum} return karein.`,
    [
      { name: "i", value: String(nums.length) },
      { name: "nums[i]", value: "-" },
      { name: "currSum", value: String(currSum) },
      { name: "maxSum", value: String(maxSum) },
    ],
    {
      kind: "array",
      label: `Maximum Subarray Sum = ${maxSum}`,
      items: nums,
      pointers: [],
      windowRange: [bestStart, bestEnd],
      sortedIndices: Array.from(
        { length: bestEnd - bestStart + 1 },
        (_, k) => bestStart + k
      ),
      callout: `Optimal Subarray [${bestStart}..${bestEnd}] sum = ${maxSum}`,
    }
  );
  return steps;
}

function tracePrefixSum(input: Record<string, unknown>): DryRunStep[] {
  const nums = parseNumArray(input.nums, [3, 1, 4, 2, 5, 2]);
  const L = Math.max(0, Math.min(nums.length - 1, Math.floor(parseNum(input.left, 1))));
  const R = Math.max(L, Math.min(nums.length - 1, Math.floor(parseNum(input.right, nums.length - 2))));
  const steps: DryRunStep[] = [];
  const pref: (number | string)[] = Array(nums.length).fill("_");

  pref[0] = nums[0];
  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize prefix[0] = nums[0] = ${nums[0]}. Query target: sum[${L}..${R}].`,
    `prefix[0] = ${nums[0]} set kiya. Query range [${L}..${R}] nikalni hai.`,
    [
      { name: "i", value: "0" },
      { name: "prefix[0]", value: String(nums[0]) },
      { name: "query [L,R]", value: `[${L}, ${R}]` },
      { name: "rangeSum", value: "-" },
    ],
    {
      kind: "array",
      label: "Input Array nums[]",
      items: nums,
      pointers: [{ name: "i", index: 0, color: "sky" }],
      auxLabel: "Prefix Array pref[]",
      auxItems: [...pref],
    }
  );

  for (let i = 1; i < nums.length; i++) {
    pref[i] = Number(pref[i - 1]) + nums[i];
    makeStep(
      steps,
      "State Update",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `prefix[${i}] = prefix[${i - 1}] + nums[${i}] = ${Number(pref[i - 1])} + ${nums[i]} = ${pref[i]}.`,
      `prefix[${i}] = ${Number(pref[i - 1])} + ${nums[i]} = ${pref[i]}.`,
      [
        { name: "i", value: String(i) },
        { name: `prefix[${i}]`, value: String(pref[i]) },
        { name: "query [L,R]", value: `[${L}, ${R}]` },
        { name: "rangeSum", value: "-" },
      ],
      {
        kind: "array",
        label: "Input Array nums[]",
        items: nums,
        pointers: [{ name: "i", index: i, color: "emerald" }],
        activeIndices: [i],
        auxLabel: "Prefix Array pref[]",
        auxItems: [...pref],
      }
    );
  }

  const ans = L === 0 ? Number(pref[R]) : Number(pref[R]) - Number(pref[L - 1]);
  makeStep(
    steps,
    "Return",
    { cpp: 6, python: 5, java: 6, pseudocode: 4 },
    L === 0
      ? `Query [${L}..${R}]: L == 0, so answer = prefix[${R}] = ${ans}.`
      : `Query [${L}..${R}]: prefix[${R}] - prefix[${L - 1}] = ${pref[R]} - ${pref[L - 1]} = ${ans} in O(1)!`,
    L === 0
      ? `L == 0 hai, toh direct prefix[${R}] = ${ans} return karein.`
      : `O(1) formula: prefix[${R}] - prefix[${L - 1}] = ${pref[R]} - ${pref[L - 1]} = ${ans}.`,
    [
      { name: "i", value: "done" },
      { name: `pref[${R}]`, value: String(pref[R]) },
      { name: "query [L,R]", value: `[${L}, ${R}]` },
      { name: "rangeSum", value: String(ans) },
    ],
    {
      kind: "array",
      label: `Range [${L}..${R}] Sum = ${ans}`,
      items: nums,
      pointers: [
        { name: "L", index: L, color: "amber" },
        { name: "R", index: R, color: "purple" },
      ],
      windowRange: [L, R],
      auxLabel: "Completed Prefix Array pref[]",
      auxItems: [...pref],
      callout: `O(1) Range Sum = ${ans}`,
    }
  );
  return steps;
}

function traceTwoPointers(input: Record<string, unknown>): DryRunStep[] {
  const nums = parseNumArray(input.nums, [1, 2, 4, 6, 8, 11, 15]).sort((a, b) => a - b);
  const target = parseNum(input.target, 10);
  const steps: DryRunStep[] = [];
  let left = 0;
  let right = nums.length - 1;

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Sort check OK. Set left = 0 and right = ${right} to find pair sum = ${target}.`,
    `Sorted array par left = 0 aur right = ${right} rakh kar target = ${target} dhoondhte hain.`,
    [
      { name: "left", value: String(left) },
      { name: "right", value: String(right) },
      { name: "sum", value: "-" },
      { name: "target", value: String(target) },
    ],
    {
      kind: "array",
      label: `Sorted Two-Pointer Search (target = ${target})`,
      items: nums,
      pointers: [
        { name: "L", index: left, color: "sky" },
        { name: "R", index: right, color: "purple" },
      ],
    }
  );

  while (left < right) {
    const sum = nums[left] + nums[right];
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Check left (${left}) < right (${right}): sum = ${nums[left]} + ${nums[right]} = ${sum} vs target ${target}.`,
      `sum = ${nums[left]} + ${nums[right]} = ${sum}, target = ${target} se compare karo.`,
      [
        { name: "left", value: String(left) },
        { name: "right", value: String(right) },
        { name: "sum", value: String(sum) },
        { name: "target", value: String(target) },
      ],
      {
        kind: "array",
        label: `Sorted Two-Pointer Search (target = ${target})`,
        items: nums,
        pointers: [
          { name: "L", index: left, color: "sky" },
          { name: "R", index: right, color: "purple" },
        ],
        comparedIndices: [left, right],
      }
    );

    if (sum === target) {
      makeStep(
        steps,
        "Return",
        { cpp: 5, python: 5, java: 5, pseudocode: 4 },
        `Match found! Return indices [${left}, ${right}] (${nums[left]} + ${nums[right]} = ${target}).`,
        `Mil gaya! Indices [${left}, ${right}] return karo.`,
        [
          { name: "left", value: String(left) },
          { name: "right", value: String(right) },
          { name: "sum", value: String(sum) },
          { name: "target", value: String(target) },
        ],
        {
          kind: "array",
          label: `Pair Found: [${left}, ${right}]`,
          items: nums,
          pointers: [
            { name: "L", index: left, color: "emerald" },
            { name: "R", index: right, color: "emerald" },
          ],
          sortedIndices: [left, right],
          callout: `${nums[left]} + ${nums[right]} = ${target}`,
        }
      );
      return steps;
    } else if (sum < target) {
      left++;
      makeStep(
        steps,
        "State Update",
        { cpp: 6, python: 6, java: 6, pseudocode: 5 },
        `sum (${sum}) < target (${target}), so move left++ -> ${left} to increase sum.`,
        `sum chota hai (${sum} < ${target}), isliye left++ = ${left} badhao.`,
        [
          { name: "left", value: String(left) },
          { name: "right", value: String(right) },
          { name: "sum", value: String(sum) },
          { name: "target", value: String(target) },
        ],
        {
          kind: "array",
          label: `Sorted Two-Pointer Search (target = ${target})`,
          items: nums,
          pointers: [
            { name: "L", index: left, color: "sky" },
            { name: "R", index: right, color: "purple" },
          ],
        }
      );
    } else {
      right--;
      makeStep(
        steps,
        "State Update",
        { cpp: 7, python: 7, java: 7, pseudocode: 6 },
        `sum (${sum}) > target (${target}), so move right-- -> ${right} to decrease sum.`,
        `sum bada hai (${sum} > ${target}), isliye right-- = ${right} ghatao.`,
        [
          { name: "left", value: String(left) },
          { name: "right", value: String(right) },
          { name: "sum", value: String(sum) },
          { name: "target", value: String(target) },
        ],
        {
          kind: "array",
          label: `Sorted Two-Pointer Search (target = ${target})`,
          items: nums,
          pointers: [
            { name: "L", index: left, color: "sky" },
            { name: "R", index: right, color: "purple" },
          ],
        }
      );
    }
  }

  makeStep(
    steps,
    "Return",
    { cpp: 9, python: 8, java: 9, pseudocode: 7 },
    `Pointers met (left = ${left}, right = ${right}). No pair sums to ${target}; return [-1, -1].`,
    `Pointers mil gaye par pair nahi mila; [-1, -1] return karein.`,
    [
      { name: "left", value: String(left) },
      { name: "right", value: String(right) },
      { name: "sum", value: "-" },
      { name: "target", value: String(target) },
    ],
    {
      kind: "array",
      label: `No pair found for ${target}`,
      items: nums,
      pointers: [{ name: "L=R", index: left, color: "rose" }],
      callout: "Returned [-1, -1]",
    }
  );
  return steps;
}

function traceSlidingWindow(input: Record<string, unknown>): DryRunStep[] {
  const nums = parseNumArray(input.nums, [2, 1, 5, 1, 3, 2]);
  const k = Math.max(1, Math.min(nums.length, Math.floor(parseNum(input.k, 3))));
  const steps: DryRunStep[] = [];
  let windowSum = 0;
  for (let i = 0; i < k; i++) windowSum += nums[i];
  let maxSum = windowSum;
  let bestStart = 0;

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Compute first window [0..${k - 1}] sum = ${windowSum}; set maxSum = ${maxSum}.`,
    `Pehli window [0..${k - 1}] ka sum = ${windowSum} nikala, maxSum = ${maxSum}.`,
    [
      { name: "k", value: String(k) },
      { name: "i", value: String(k - 1) },
      { name: "windowSum", value: String(windowSum) },
      { name: "maxSum", value: String(maxSum) },
    ],
    {
      kind: "array",
      label: `Sliding Window (size k = ${k})`,
      items: nums,
      pointers: [
        { name: "L", index: 0, color: "sky" },
        { name: "R", index: k - 1, color: "emerald" },
      ],
      windowRange: [0, k - 1],
    }
  );

  for (let i = k; i < nums.length; i++) {
    const leaving = nums[i - k];
    const entering = nums[i];
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Slide right to i = ${i}: drop nums[${i - k}] (${leaving}) and add nums[${i}] (${entering}).`,
      `Window slide: nums[${i - k}] (${leaving}) hatao aur nums[${i}] (${entering}) jodo.`,
      [
        { name: "k", value: String(k) },
        { name: "i", value: String(i) },
        { name: "windowSum", value: String(windowSum) },
        { name: "maxSum", value: String(maxSum) },
      ],
      {
        kind: "array",
        label: `Sliding Window (size k = ${k})`,
        items: nums,
        pointers: [
          { name: "out", index: i - k, color: "rose" },
          { name: "in", index: i, color: "amber" },
        ],
        windowRange: [i - k + 1, i],
      }
    );

    windowSum += entering - leaving;
    if (windowSum > maxSum) {
      maxSum = windowSum;
      bestStart = i - k + 1;
    }

    makeStep(
      steps,
      "State Update",
      { cpp: 5, python: 5, java: 5, pseudocode: 4 },
      `windowSum = ${windowSum}, maxSum = ${maxSum} (best window [${bestStart}..${bestStart + k - 1}]).`,
      `Naya windowSum = ${windowSum}, aur maxSum = ${maxSum}.`,
      [
        { name: "k", value: String(k) },
        { name: "i", value: String(i) },
        { name: "windowSum", value: String(windowSum) },
        { name: "maxSum", value: String(maxSum) },
      ],
      {
        kind: "array",
        label: `Sliding Window (size k = ${k})`,
        items: nums,
        pointers: [
          { name: "L", index: i - k + 1, color: "sky" },
          { name: "R", index: i, color: "emerald" },
        ],
        windowRange: [i - k + 1, i],
        callout: `Max so far = ${maxSum}`,
      }
    );
  }

  makeStep(
    steps,
    "Return",
    { cpp: 7, python: 6, java: 7, pseudocode: 5 },
    `Return maxSum = ${maxSum} from window [${bestStart}..${bestStart + k - 1}].`,
    `Final maxSum = ${maxSum} return karein.`,
    [
      { name: "k", value: String(k) },
      { name: "i", value: "done" },
      { name: "windowSum", value: String(windowSum) },
      { name: "maxSum", value: String(maxSum) },
    ],
    {
      kind: "array",
      label: `Max Window Sum = ${maxSum}`,
      items: nums,
      pointers: [],
      windowRange: [bestStart, bestStart + k - 1],
      sortedIndices: Array.from({ length: k }, (_, idx) => bestStart + idx),
    }
  );
  return steps;
}

function tracePalindrome(input: Record<string, unknown>): DryRunStep[] {
  const raw = typeof input.text === "string" && input.text.trim() ? input.text.trim() : "racecar";
  const chars = raw.slice(0, 14).split("");
  const steps: DryRunStep[] = [];
  let l = 0;
  let r = chars.length - 1;

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize l = 0 and r = ${r} on "${chars.join("")}".`,
    `String "${chars.join("")}" par l = 0 aur r = ${r} set karein.`,
    [
      { name: "l", value: String(l) },
      { name: "r", value: String(r) },
      { name: "s[l]", value: `'${chars[l]}'` },
      { name: "s[r]", value: `'${chars[r]}'` },
    ],
    {
      kind: "array",
      label: "Palindrome Two-Pointer Check",
      items: chars,
      pointers: [
        { name: "l", index: l, color: "sky" },
        { name: "r", index: r, color: "purple" },
      ],
    }
  );

  while (l < r) {
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Compare s[${l}] ('${chars[l]}') with s[${r}] ('${chars[r]}').`,
      `Compare karein: s[${l}] ('${chars[l]}') == s[${r}] ('${chars[r]}')?`,
      [
        { name: "l", value: String(l) },
        { name: "r", value: String(r) },
        { name: "s[l]", value: `'${chars[l]}'` },
        { name: "s[r]", value: `'${chars[r]}'` },
      ],
      {
        kind: "array",
        label: "Palindrome Two-Pointer Check",
        items: chars,
        pointers: [
          { name: "l", index: l, color: "sky" },
          { name: "r", index: r, color: "purple" },
        ],
        comparedIndices: [l, r],
      }
    );

    if (chars[l] !== chars[r]) {
      makeStep(
        steps,
        "Return",
        { cpp: 5, python: 5, java: 5, pseudocode: 4 },
        `Mismatch '${chars[l]}' != '${chars[r]}'! Return false immediately.`,
        `Mismatch mil gaya ('${chars[l]}' != '${chars[r]}')! Turant false return karo.`,
        [
          { name: "l", value: String(l) },
          { name: "r", value: String(r) },
          { name: "s[l]", value: `'${chars[l]}'` },
          { name: "s[r]", value: `'${chars[r]}'` },
        ],
        {
          kind: "array",
          label: "Not a Palindrome",
          items: chars,
          pointers: [
            { name: "l", index: l, color: "rose" },
            { name: "r", index: r, color: "rose" },
          ],
          activeIndices: [l, r],
          callout: "Returned false",
        }
      );
      return steps;
    }

    l++;
    r--;
    makeStep(
      steps,
      "State Update",
      { cpp: 6, python: 6, java: 6, pseudocode: 5 },
      `Characters matched! Move inward: l -> ${l}, r -> ${r}.`,
      `Match ho gaya! Andar badho: l = ${l}, r = ${r}.`,
      [
        { name: "l", value: String(l) },
        { name: "r", value: String(r) },
        { name: "s[l]", value: chars[l] ? `'${chars[l]}'` : "-" },
        { name: "s[r]", value: chars[r] ? `'${chars[r]}'` : "-" },
      ],
      {
        kind: "array",
        label: "Palindrome Two-Pointer Check",
        items: chars,
        pointers: [
          { name: "l", index: l, color: "emerald" },
          { name: "r", index: r, color: "emerald" },
        ],
      }
    );
  }

  makeStep(
    steps,
    "Return",
    { cpp: 8, python: 7, java: 8, pseudocode: 6 },
    `All mirrored pairs matched (l >= r). Return true!`,
    `Sab characters match ho gaye! Return true.`,
    [
      { name: "l", value: String(l) },
      { name: "r", value: String(r) },
      { name: "result", value: "true" },
    ],
    {
      kind: "array",
      label: `"${chars.join("")}" is a Palindrome`,
      items: chars,
      pointers: [],
      sortedIndices: chars.map((_, idx) => idx),
      callout: "Returned true",
    }
  );
  return steps;
}

function traceBinarySearch(input: Record<string, unknown>): DryRunStep[] {
  const nums = parseNumArray(input.nums, [2, 5, 8, 12, 16, 23, 38, 56, 72]).sort((a, b) => a - b);
  const target = parseNum(input.target, 23);
  const steps: DryRunStep[] = [];
  let low = 0;
  let high = nums.length - 1;

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Initialize search bounds low = 0, high = ${high} for target = ${target}.`,
    `low = 0 aur high = ${high} set karke target = ${target} dhoondhte hain.`,
    [
      { name: "low", value: String(low) },
      { name: "mid", value: "-" },
      { name: "high", value: String(high) },
      { name: "target", value: String(target) },
    ],
    {
      kind: "array",
      label: `Binary Search (target = ${target})`,
      items: nums,
      pointers: [
        { name: "low", index: low, color: "sky" },
        { name: "high", index: high, color: "purple" },
      ],
      windowRange: [low, high],
    }
  );

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Compute overflow-safe mid = ${low} + (${high} - ${low})/2 = ${mid}. Compare nums[${mid}] (${nums[mid]}) vs ${target}.`,
      `Overflow-safe mid = ${mid} nikala. nums[${mid}] (${nums[mid]}) ko ${target} se compare karo.`,
      [
        { name: "low", value: String(low) },
        { name: "mid", value: String(mid) },
        { name: "high", value: String(high) },
        { name: "nums[mid]", value: String(nums[mid]) },
      ],
      {
        kind: "array",
        label: `Binary Search (target = ${target})`,
        items: nums,
        pointers: [
          { name: "low", index: low, color: "sky" },
          { name: "mid", index: mid, color: "amber" },
          { name: "high", index: high, color: "purple" },
        ],
        activeIndices: [mid],
        windowRange: [low, high],
      }
    );

    if (nums[mid] === target) {
      makeStep(
        steps,
        "Return",
        { cpp: 5, python: 5, java: 5, pseudocode: 4 },
        `Found target ${target} at index ${mid}! Return ${mid}.`,
        `Target ${target} index ${mid} par mil gaya! Return ${mid}.`,
        [
          { name: "low", value: String(low) },
          { name: "mid", value: String(mid) },
          { name: "high", value: String(high) },
          { name: "nums[mid]", value: String(nums[mid]) },
        ],
        {
          kind: "array",
          label: `Target ${target} found at index ${mid}`,
          items: nums,
          pointers: [{ name: "mid", index: mid, color: "emerald" }],
          sortedIndices: [mid],
          callout: `Returned index ${mid}`,
        }
      );
      return steps;
    } else if (nums[mid] < target) {
      low = mid + 1;
      makeStep(
        steps,
        "State Update",
        { cpp: 6, python: 6, java: 6, pseudocode: 5 },
        `nums[${mid}] (${nums[mid]}) < ${target}, discard left half -> low = mid + 1 = ${low}.`,
        `${nums[mid]} < ${target}, toh left half chhod kar low = ${low} karo.`,
        [
          { name: "low", value: String(low) },
          { name: "mid", value: String(mid) },
          { name: "high", value: String(high) },
          { name: "nums[mid]", value: String(nums[mid]) },
        ],
        {
          kind: "array",
          label: `Binary Search (target = ${target})`,
          items: nums,
          pointers: [
            { name: "low", index: Math.min(low, nums.length - 1), color: "sky" },
            { name: "high", index: high, color: "purple" },
          ],
          windowRange: low <= high ? [low, high] : undefined,
        }
      );
    } else {
      high = mid - 1;
      makeStep(
        steps,
        "State Update",
        { cpp: 7, python: 7, java: 7, pseudocode: 6 },
        `nums[${mid}] (${nums[mid]}) > ${target}, discard right half -> high = mid - 1 = ${high}.`,
        `${nums[mid]} > ${target}, toh right half chhod kar high = ${high} karo.`,
        [
          { name: "low", value: String(low) },
          { name: "mid", value: String(mid) },
          { name: "high", value: String(high) },
          { name: "nums[mid]", value: String(nums[mid]) },
        ],
        {
          kind: "array",
          label: `Binary Search (target = ${target})`,
          items: nums,
          pointers: [
            { name: "low", index: low, color: "sky" },
            { name: "high", index: Math.max(0, high), color: "purple" },
          ],
          windowRange: low <= high ? [low, high] : undefined,
        }
      );
    }
  }

  makeStep(
    steps,
    "Return",
    { cpp: 9, python: 8, java: 9, pseudocode: 7 },
    `low (${low}) > high (${high}): search space empty. Return -1.`,
    `low (${low}) > high (${high}) ho gaya; target nahi mila, return -1.`,
    [
      { name: "low", value: String(low) },
      { name: "mid", value: "-" },
      { name: "high", value: String(high) },
      { name: "result", value: "-1" },
    ],
    {
      kind: "array",
      label: `Target ${target} not found (-1)`,
      items: nums,
      pointers: [],
      callout: "Returned -1",
    }
  );
  return steps;
}

function traceBubbleSort(input: Record<string, unknown>): DryRunStep[] {
  const arr = [...parseNumArray(input.nums, [5, 1, 4, 2, 8])].slice(0, 7);
  const steps: DryRunStep[] = [];
  const n = arr.length;
  const sorted: number[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Start Bubble Sort on ${n} elements. Largest elements will bubble to the right.`,
    `${n} elements par Bubble Sort start: har pass mein sabse bada element right mein jayega.`,
    [
      { name: "n", value: String(n) },
      { name: "i", value: "0" },
      { name: "j", value: "-" },
      { name: "swapped", value: "false" },
    ],
    {
      kind: "array",
      label: "Bubble Sort",
      items: [...arr],
      pointers: [],
    }
  );

  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      makeStep(
        steps,
        "Guard",
        { cpp: 5, python: 5, java: 5, pseudocode: 4 },
        `Pass ${i + 1}: compare arr[${j}] (${arr[j]}) > arr[${j + 1}] (${arr[j + 1]})?`,
        `Pass ${i + 1}: arr[${j}] (${arr[j]}) > arr[${j + 1}] (${arr[j + 1]}) check karo.`,
        [
          { name: "i", value: String(i) },
          { name: "j", value: String(j) },
          { name: "pair", value: `${arr[j]} vs ${arr[j + 1]}` },
          { name: "swapped", value: String(swapped) },
        ],
        {
          kind: "array",
          label: `Bubble Sort — Pass ${i + 1}`,
          items: [...arr],
          pointers: [
            { name: "j", index: j, color: "sky" },
            { name: "j+1", index: j + 1, color: "amber" },
          ],
          comparedIndices: [j, j + 1],
          sortedIndices: [...sorted],
        }
      );

      if (arr[j] > arr[j + 1]) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        swapped = true;
        makeStep(
          steps,
          "State Update",
          { cpp: 6, python: 6, java: 6, pseudocode: 5 },
          `Swap arr[${j}] and arr[${j + 1}] -> [${arr.join(", ")}].`,
          `Swap kiya -> [${arr.join(", ")}].`,
          [
            { name: "i", value: String(i) },
            { name: "j", value: String(j) },
            { name: "pair", value: `${arr[j]} , ${arr[j + 1]}` },
            { name: "swapped", value: "true" },
          ],
          {
            kind: "array",
            label: `Bubble Sort — Pass ${i + 1}`,
            items: [...arr],
            pointers: [
              { name: "j", index: j, color: "emerald" },
              { name: "j+1", index: j + 1, color: "emerald" },
            ],
            activeIndices: [j, j + 1],
            sortedIndices: [...sorted],
          }
        );
      }
    }
    sorted.push(n - i - 1);
    if (!swapped) break;
  }

  const allSorted = arr.map((_, idx) => idx);
  makeStep(
    steps,
    "Return",
    { cpp: 10, python: 9, java: 10, pseudocode: 8 },
    `Array is sorted: [${arr.join(", ")}].`,
    `Array sort ho gaya: [${arr.join(", ")}].`,
    [
      { name: "i", value: "done" },
      { name: "result", value: `[${arr.join(", ")}]` },
    ],
    {
      kind: "array",
      label: "Sorted Output",
      items: [...arr],
      pointers: [],
      sortedIndices: allSorted,
    }
  );
  return steps;
}

function traceInsertionSort(input: Record<string, unknown>): DryRunStep[] {
  const arr = [...parseNumArray(input.nums, [7, 3, 5, 2, 6])].slice(0, 8);
  const steps: DryRunStep[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Index 0 (${arr[0]}) is trivially sorted. Pick elements from i = 1 onward.`,
    `Index 0 (${arr[0]}) sorted maante hain, ab i = 1 se key insert karenge.`,
    [
      { name: "i", value: "1" },
      { name: "key", value: "-" },
      { name: "j", value: "-" },
    ],
    {
      kind: "array",
      label: "Insertion Sort",
      items: [...arr],
      pointers: [{ name: "sorted", index: 0, color: "emerald" }],
      sortedIndices: [0],
    }
  );

  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;
    makeStep(
      steps,
      "Guard",
      { cpp: 3, python: 3, java: 3, pseudocode: 2 },
      `Pick key = arr[${i}] = ${key}; scan left from j = ${j}.`,
      `key = ${key} uthaya, ab left mein j = ${j} se sahi jagah dhoondhte hain.`,
      [
        { name: "i", value: String(i) },
        { name: "key", value: String(key) },
        { name: "j", value: String(j) },
      ],
      {
        kind: "array",
        label: "Insertion Sort",
        items: [...arr],
        pointers: [
          { name: "i", index: i, color: "amber" },
          { name: "j", index: j, color: "sky" },
        ],
        activeIndices: [i],
      }
    );

    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      makeStep(
        steps,
        "State Update",
        { cpp: 5, python: 5, java: 5, pseudocode: 4 },
        `arr[${j}] (${arr[j]}) > key (${key}): shift ${arr[j]} right to index ${j + 1}.`,
        `${arr[j]} > ${key} hai, toh ${arr[j]} ko right shift karo.`,
        [
          { name: "i", value: String(i) },
          { name: "key", value: String(key) },
          { name: "j", value: String(j) },
        ],
        {
          kind: "array",
          label: "Insertion Sort",
          items: [...arr],
          pointers: [{ name: "j", index: j, color: "sky" }],
          comparedIndices: [j, j + 1],
        }
      );
      j--;
    }
    arr[j + 1] = key;
    makeStep(
      steps,
      "State Update",
      { cpp: 7, python: 7, java: 7, pseudocode: 6 },
      `Place key = ${key} at index ${j + 1} -> prefix [0..${i}] is now sorted.`,
      `key = ${key} ko index ${j + 1} par place kar diya.`,
      [
        { name: "i", value: String(i) },
        { name: "key", value: String(key) },
        { name: "j+1", value: String(j + 1) },
      ],
      {
        kind: "array",
        label: "Insertion Sort",
        items: [...arr],
        pointers: [{ name: "placed", index: j + 1, color: "emerald" }],
        sortedIndices: Array.from({ length: i + 1 }, (_, k) => k),
      }
    );
  }

  makeStep(
    steps,
    "Return",
    { cpp: 9, python: 8, java: 9, pseudocode: 7 },
    `Insertion Sort finished: [${arr.join(", ")}].`,
    `Sorting complete: [${arr.join(", ")}].`,
    [{ name: "result", value: `[${arr.join(", ")}]` }],
    {
      kind: "array",
      label: "Sorted Output",
      items: [...arr],
      pointers: [],
      sortedIndices: arr.map((_, k) => k),
    }
  );
  return steps;
}

function traceMergeSort(input: Record<string, unknown>): DryRunStep[] {
  const arr = [...parseNumArray(input.nums, [38, 27, 43, 3, 9, 82])].slice(0, 8);
  const steps: DryRunStep[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Divide & Conquer Merge Sort on [${arr.join(", ")}].`,
    `[${arr.join(", ")}] par Divide & Conquer Merge Sort start karte hain.`,
    [
      { name: "l", value: "0" },
      { name: "r", value: String(arr.length - 1) },
      { name: "phase", value: "start" },
    ],
    {
      kind: "array",
      label: "Merge Sort (Divide & Merge)",
      items: [...arr],
      pointers: [
        { name: "l", index: 0, color: "sky" },
        { name: "r", index: arr.length - 1, color: "purple" },
      ],
    }
  );

  function sort(l: number, r: number) {
    if (l >= r) return;
    const mid = l + Math.floor((r - l) / 2);
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Split range [${l}..${r}] at mid = ${mid} into [${l}..${mid}] and [${mid + 1}..${r}].`,
      `Range [${l}..${r}] ko mid = ${mid} par do hisson mein baantein.`,
      [
        { name: "l", value: String(l) },
        { name: "mid", value: String(mid) },
        { name: "r", value: String(r) },
        { name: "phase", value: "divide" },
      ],
      {
        kind: "array",
        label: `Divide [${l}..${r}]`,
        items: [...arr],
        pointers: [
          { name: "l", index: l, color: "sky" },
          { name: "mid", index: mid, color: "amber" },
          { name: "r", index: r, color: "purple" },
        ],
        windowRange: [l, r],
      }
    );

    sort(l, mid);
    sort(mid + 1, r);

    const leftPart = arr.slice(l, mid + 1);
    const rightPart = arr.slice(mid + 1, r + 1);
    let i = 0;
    let j = 0;
    let k = l;
    while (i < leftPart.length && j < rightPart.length) {
      if (leftPart[i] <= rightPart[j]) {
        arr[k++] = leftPart[i++];
      } else {
        arr[k++] = rightPart[j++];
      }
    }
    while (i < leftPart.length) arr[k++] = leftPart[i++];
    while (j < rightPart.length) arr[k++] = rightPart[j++];

    makeStep(
      steps,
      "State Update",
      { cpp: 7, python: 7, java: 7, pseudocode: 6 },
      `Merged [${l}..${mid}] & [${mid + 1}..${r}] -> [${arr.slice(l, r + 1).join(", ")}].`,
      `Merge karke sorted segment [${l}..${r}] bana: [${arr.slice(l, r + 1).join(", ")}].`,
      [
        { name: "l", value: String(l) },
        { name: "mid", value: String(mid) },
        { name: "r", value: String(r) },
        { name: "phase", value: "merge" },
      ],
      {
        kind: "array",
        label: `Merged [${l}..${r}]`,
        items: [...arr],
        pointers: [
          { name: "l", index: l, color: "emerald" },
          { name: "r", index: r, color: "emerald" },
        ],
        windowRange: [l, r],
        sortedIndices: Array.from({ length: r - l + 1 }, (_, x) => l + x),
      }
    );
  }

  sort(0, arr.length - 1);

  makeStep(
    steps,
    "Return",
    { cpp: 9, python: 8, java: 9, pseudocode: 7 },
    `Merge Sort complete in O(n log n): [${arr.join(", ")}].`,
    `Merge Sort O(n log n) mein complete: [${arr.join(", ")}].`,
    [{ name: "result", value: `[${arr.join(", ")}]` }],
    {
      kind: "array",
      label: "Sorted Output",
      items: [...arr],
      pointers: [],
      sortedIndices: arr.map((_, idx) => idx),
    }
  );
  return steps;
}

function traceQuickSort(input: Record<string, unknown>): DryRunStep[] {
  const arr = [...parseNumArray(input.nums, [10, 7, 8, 9, 1, 5])].slice(0, 8);
  const steps: DryRunStep[] = [];
  const fixedPivots: number[] = [];

  makeStep(
    steps,
    "Init",
    { cpp: 2, python: 2, java: 2, pseudocode: 1 },
    `Start Quick Sort (Lomuto partition) on [${arr.join(", ")}].`,
    `[${arr.join(", ")}] par Quick Sort (last element pivot) start karte hain.`,
    [
      { name: "low", value: "0" },
      { name: "high", value: String(arr.length - 1) },
      { name: "pivot", value: "-" },
    ],
    {
      kind: "array",
      label: "Quick Sort (Lomuto Partition)",
      items: [...arr],
      pointers: [
        { name: "low", index: 0, color: "sky" },
        { name: "high", index: arr.length - 1, color: "purple" },
      ],
    }
  );

  function qsort(low: number, high: number) {
    if (low >= high) {
      if (low === high && !fixedPivots.includes(low)) fixedPivots.push(low);
      return;
    }
    const pivot = arr[high];
    let i = low - 1;
    makeStep(
      steps,
      "Guard",
      { cpp: 4, python: 4, java: 4, pseudocode: 3 },
      `Partition [${low}..${high}] using pivot = arr[${high}] = ${pivot}.`,
      `Range [${low}..${high}] mein pivot = ${pivot} chuna.`,
      [
        { name: "low", value: String(low) },
        { name: "high", value: String(high) },
        { name: "pivot", value: String(pivot) },
        { name: "i", value: String(i) },
      ],
      {
        kind: "array",
        label: `Partitioning [${low}..${high}]`,
        items: [...arr],
        pointers: [{ name: "pivot", index: high, color: "amber" }],
        windowRange: [low, high],
        sortedIndices: [...fixedPivots],
      }
    );

    for (let j = low; j < high; j++) {
      if (arr[j] <= pivot) {
        i++;
        if (i !== j) {
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        makeStep(
          steps,
          "State Update",
          { cpp: 6, python: 6, java: 6, pseudocode: 5 },
          `arr[${j}] <= ${pivot}: move boundary i -> ${i} and place smaller value left.`,
          `arr[${j}] <= ${pivot} hai, isliye i = ${i} badha kar left side rakha.`,
          [
            { name: "pivot", value: String(pivot) },
            { name: "i", value: String(i) },
            { name: "j", value: String(j) },
          ],
          {
            kind: "array",
            label: `Partitioning [${low}..${high}]`,
            items: [...arr],
            pointers: [
              { name: "i", index: i, color: "sky" },
              { name: "j", index: j, color: "emerald" },
              { name: "pivot", index: high, color: "amber" },
            ],
            windowRange: [low, high],
            sortedIndices: [...fixedPivots],
          }
        );
      }
    }

    const pi = i + 1;
    [arr[pi], arr[high]] = [arr[high], arr[pi]];
    fixedPivots.push(pi);
    makeStep(
      steps,
      "State Update",
      { cpp: 8, python: 8, java: 8, pseudocode: 7 },
      `Place pivot ${pivot} at its final sorted index ${pi}.`,
      `Pivot ${pivot} apni final index ${pi} par baith gaya.`,
      [
        { name: "pivot", value: String(pivot) },
        { name: "pivotIdx", value: String(pi) },
      ],
      {
        kind: "array",
        label: `Pivot ${pivot} fixed at ${pi}`,
        items: [...arr],
        pointers: [{ name: "pi", index: pi, color: "emerald" }],
        sortedIndices: [...fixedPivots],
      }
    );

    qsort(low, pi - 1);
    qsort(pi + 1, high);
  }

  qsort(0, arr.length - 1);

  makeStep(
    steps,
    "Return",
    { cpp: 10, python: 9, java: 10, pseudocode: 8 },
    `Quick Sort complete: [${arr.join(", ")}].`,
    `Quick Sort poora hua: [${arr.join(", ")}].`,
    [{ name: "result", value: `[${arr.join(", ")}]` }],
    {
      kind: "array",
      label: "Sorted Output",
      items: [...arr],
      pointers: [],
      sortedIndices: arr.map((_, idx) => idx),
    }
  );
  return steps;
}
