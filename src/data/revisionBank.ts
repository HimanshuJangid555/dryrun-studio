import { ComparisonEntry, MockQuestion, SprintMeta, Topic } from "../types/dsa";
import { DAY1_TOPICS } from "./day1Topics";
import { DAY2_TOPICS } from "./day2Topics";

export const INITIAL_TOPICS: Topic[] = [...DAY1_TOPICS, ...DAY2_TOPICS];

export const SPRINTS: SprintMeta[] = [
  {
    id: "d1-s1",
    day: 1,
    sprintNumber: 1,
    title: "Day 1 · Sprint 1",
    durationLabel: "~2.5h",
    focusSummary: "Complexity Intuition, Arrays (Kadane), Prefix Sum, Two Pointers, Sliding Window",
  },
  {
    id: "d1-s2",
    day: 1,
    sprintNumber: 2,
    title: "Day 1 · Sprint 2",
    durationLabel: "~2.5h",
    focusSummary: "Strings, Binary Search (Overflow Trap), Bubble, Insertion, Merge & Quick Sort",
  },
  {
    id: "d1-s3",
    day: 1,
    sprintNumber: 3,
    title: "Day 1 · Sprint 3",
    durationLabel: "~2h",
    focusSummary: "Linked Lists (Reversal, Cycle Detection), Stacks & Queues (Parentheses, Infix-Postfix)",
  },
  {
    id: "d2-s1",
    day: 2,
    sprintNumber: 1,
    title: "Day 2 · Sprint 1",
    durationLabel: "~2.5h",
    focusSummary: "Recursion Call Stacks, Backtracking Basics, Binary Trees & BST",
  },
  {
    id: "d2-s2",
    day: 2,
    sprintNumber: 2,
    title: "Day 2 · Sprint 2",
    durationLabel: "~2.5h",
    focusSummary: "Graphs (Adj List, BFS, DFS, Dijkstra), Hashing & Heaps/Priority Queue",
  },
  {
    id: "d2-s3",
    day: 2,
    sprintNumber: 3,
    title: "Day 2 · Sprint 3",
    durationLabel: "~2.5h",
    focusSummary: "DP (Memoization vs Tabulation, 0/1 Knapsack, LCS), Edge-Case Drills & 2h Mock",
  },
];

export const COMPARISON_MATRIX: ComparisonEntry[] = [
  {
    id: "bfs-vs-dfs",
    title: "BFS vs DFS",
    leftTitle: "BFS (Breadth-First)",
    rightTitle: "DFS (Depth-First)",
    examRuleOfThumb: "Use BFS for unweighted shortest path or level-order; use DFS for cycles, topological sort, and backtracking.",
    rows: [
      { criterion: "Data Structure", left: "Queue (FIFO)", right: "Stack / Call Stack (LIFO)" },
      { criterion: "Time (Adj List)", left: "O(V + E)", right: "O(V + E)" },
      { criterion: "Space Worst-Case", left: "O(V) (max level width)", right: "O(V) (max path depth)" },
      { criterion: "Shortest Path?", left: "Yes (unweighted graphs)", right: "No" },
      { criterion: "Visited Mark Timing", left: "Mark ON ENQUEUE", right: "Mark on entry" },
    ],
  },
  {
    id: "merge-vs-quick",
    title: "Merge Sort vs Quick Sort",
    leftTitle: "Merge Sort",
    rightTitle: "Quick Sort",
    examRuleOfThumb: "Use Merge Sort for Linked Lists & guaranteed O(n log n); use Quick Sort for in-place arrays with randomized pivot.",
    rows: [
      { criterion: "Best / Avg Time", left: "O(n log n)", right: "O(n log n)" },
      { criterion: "Worst-Case Time", left: "O(n log n) guaranteed", right: "O(n²) sorted + bad pivot" },
      { criterion: "Extra Space", left: "O(n) array, O(1) linked list", right: "O(log n) avg stack, O(n) worst" },
      { criterion: "Stable?", left: "Yes (with <=)", right: "No" },
      { criterion: "Cache Locality", left: "Good", right: "Excellent (in-place)" },
    ],
  },
  {
    id: "array-vs-ll",
    title: "Array vs Linked List",
    leftTitle: "Array / Vector",
    rightTitle: "Singly Linked List",
    examRuleOfThumb: "Arrays win on random access and cache speed; Linked Lists win on O(1) head/known-node splice.",
    rows: [
      { criterion: "Index Access a[i]", left: "O(1)", right: "O(n)" },
      { criterion: "Insert/Delete at Head", left: "O(n) shift", right: "O(1)" },
      { criterion: "Insert at Tail", left: "O(1) amortized", right: "O(1) with tail ptr, else O(n)" },
      { criterion: "Memory Overhead", left: "0 extra per item", right: "1 pointer (8 bytes on 64-bit) per node" },
      { criterion: "CPU Cache Friendly", left: "Yes (contiguous)", right: "No (pointer chasing)" },
    ],
  },
  {
    id: "memo-vs-tab",
    title: "Memoization vs Tabulation (DP)",
    leftTitle: "Memoization (Top-Down)",
    rightTitle: "Tabulation (Bottom-Up)",
    examRuleOfThumb: "Write Memoization first for tricky state transitions; convert to Tabulation to drop stack overhead & optimize space.",
    rows: [
      { criterion: "Direction", left: "Root problem -> base cases", right: "Base cases -> target cell" },
      { criterion: "Control Flow", left: "Recursion + cache", right: "Iterative nested loops" },
      { criterion: "Subproblems Solved", left: "Only reachable states", right: "All table cells" },
      { criterion: "Stack Overflow Risk", left: "Yes if depth > 10^4", right: "None" },
      { criterion: "Space Optimization", left: "Harder", right: "Easy (rolling 1D row)" },
    ],
  },
];

export const MOCK_QUESTIONS: MockQuestion[] = [
  {
    id: "mq-1",
    topicId: "d1s2-binary-search",
    title: "Q1 · Binary Search Overflow & Loop Bound",
    kind: "mcq",
    marks: 10,
    prompt: "In 32-bit signed integers, low = 1,500,000,000 and high = 2,000,000,000. What happens if you compute `mid = (low + high) / 2`?",
    options: [
      {
        id: "a",
        label: "`low + high` overflows 32-bit signed int, turning `mid` negative and causing out-of-bounds crash.",
        isCorrect: true,
        explanation: "3.5e9 > INT_MAX (2.147e9), wrapping negative! Always use `low + (high - low) / 2`.",
      },
      {
        id: "b",
        label: "It returns `1,750,000,000` accurately because division happens after promotion.",
        isCorrect: false,
        explanation: "In C++ and Java, `int + int` evaluates in 32-bit `int` BEFORE division.",
      },
      {
        id: "c",
        label: "It causes an infinite loop only if target is not present.",
        isCorrect: false,
        explanation: "Overflow happens immediately on line `mid = (low + high) / 2`.",
      },
    ],
  },
  {
    id: "mq-2",
    topicId: "d1s1-arrays-kadane",
    title: "Q2 · Kadane's Maximum Subarray (Code)",
    kind: "code",
    marks: 20,
    prompt: "Given `n` followed by `n` integers (possibly ALL negative), print the maximum contiguous subarray sum.",
    starterCode: {
      cpp: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main(){\n  int n; cin>>n;\n  vector<int> a(n); for(int i=0;i<n;i++) cin>>a[i];\n  int curr=a[0], best=a[0];\n  for(int i=1;i<n;i++){ curr=max(a[i], curr+a[i]); best=max(best, curr); }\n  cout<<best<<"\\n";\n}`,
      python: `import sys\nd = list(map(int, sys.stdin.read().split()))\nn, a = d[0], d[1:]\ncurr = best = a[0]\nfor x in a[1:]:\n    curr = max(x, curr + x)\n    best = max(best, curr)\nprint(best)`,
      java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args){ Scanner sc=new Scanner(System.in); int n=sc.nextInt(); int[] a=new int[n]; for(int i=0;i<n;i++) a[i]=sc.nextInt(); int curr=a[0], best=a[0]; for(int i=1;i<n;i++){ curr=Math.max(a[i], curr+a[i]); best=Math.max(best, curr); } System.out.println(best); }\n}`,
    },
    testCases: [
      { id: "m1-t1", label: "Standard mixed", stdinInput: "9\n-2 1 -3 4 -1 2 1 -5 4\n", expectedOutput: "6" },
      { id: "m1-t2", label: "All negative", stdinInput: "4\n-8 -3 -6 -2\n", expectedOutput: "-2" },
    ],
  },
  {
    id: "mq-3",
    topicId: "d1s3-stack-parens",
    title: "Q3 · Stack Boundary Trap",
    kind: "mcq",
    marks: 10,
    prompt: "Which two inputs break a naive Valid Parentheses checker that forgets empty-stack checks?",
    options: [
      {
        id: "a",
        label: "`\")\"` (pop/peek on empty stack) and `\"(\"` (returning true with unclosed openers left)",
        isCorrect: true,
        explanation: "Always guard `st.empty()` both before `top()` and at the final `return st.empty()`.",
      },
      {
        id: "b",
        label: "`\"()\"` and `\"[]\"`",
        isCorrect: false,
        explanation: "Balanced pairs pass even naive checkers.",
      },
    ],
  },
  {
    id: "mq-4",
    topicId: "d2s2-graph-bfs-dfs",
    title: "Q4 · BFS Queue Explosion Trap",
    kind: "mcq",
    marks: 10,
    prompt: "Why should `visited[v] = true` be set when PUSHING `v` onto the BFS queue rather than when POPPING `u`?",
    options: [
      {
        id: "a",
        label: "Marking on push prevents multiple neighbors from enqueuing the same node `v` repeatedly.",
        isCorrect: true,
        explanation: "In dense graphs, marking on pop lets O(V) neighbors enqueue the same node before it is popped once.",
      },
      {
        id: "b",
        label: "Because BFS uses a LIFO stack internally.",
        isCorrect: false,
        explanation: "BFS uses a FIFO queue.",
      },
    ],
  },
  {
    id: "mq-5",
    topicId: "d2s3-knapsack",
    title: "Q5 · 0/1 Knapsack (Code)",
    kind: "code",
    marks: 25,
    prompt: "Given `n` and capacity `W`, followed by `n` weights and `n` values, compute the maximum 0/1 Knapsack value.",
    starterCode: {
      cpp: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main(){ int n,W; cin>>n>>W; vector<int> wt(n),val(n); for(int i=0;i<n;i++) cin>>wt[i]; for(int i=0;i<n;i++) cin>>val[i];\n  vector<int> dp(W+1,0); for(int i=0;i<n;i++) for(int w=W;w>=wt[i];w--) dp[w]=max(dp[w], val[i]+dp[w-wt[i]]); cout<<dp[W]<<"\\n"; }`,
      python: `import sys\nd = list(map(int, sys.stdin.read().split()))\nn, W = d[0], d[1]\nwt, val = d[2:2+n], d[2+n:2+2*n]\ndp = [0]*(W+1)\nfor i in range(n):\n    for w in range(W, wt[i]-1, -1):\n        dp[w] = max(dp[w], val[i] + dp[w - wt[i]])\nprint(dp[W])`,
      java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args){ Scanner sc=new Scanner(System.in); int n=sc.nextInt(), W=sc.nextInt(); int[] wt=new int[n], val=new int[n]; for(int i=0;i<n;i++) wt[i]=sc.nextInt(); for(int i=0;i<n;i++) val[i]=sc.nextInt(); int[] dp=new int[W+1]; for(int i=0;i<n;i++) for(int w=W;w>=wt[i];w--) dp[w]=Math.max(dp[w], val[i]+dp[w-wt[i]]); System.out.println(dp[W]); }\n}`,
    },
    testCases: [
      { id: "m5-t1", label: "Classic 3-item", stdinInput: "3 4\n1 3 4\n15 20 30\n", expectedOutput: "35" },
      { id: "m5-t2", label: "Tight capacity", stdinInput: "3 5\n2 3 4\n4 5 7\n", expectedOutput: "9" },
    ],
  },
  {
    id: "mq-6",
    topicId: "d2s3-lcs",
    title: "Q6 · LCS vs Longest Common Substring (Code)",
    kind: "code",
    marks: 25,
    prompt: "Given two strings `s1` and `s2` on separate lines, print the length of their Longest Common Subsequence.",
    starterCode: {
      cpp: `#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\nint main(){ string a,b; cin>>a>>b; int m=a.size(),n=b.size(); vector<vector<int>> dp(m+1,vector<int>(n+1,0)); for(int i=1;i<=m;i++) for(int j=1;j<=n;j++) dp[i][j]=(a[i-1]==b[j-1])?1+dp[i-1][j-1]:max(dp[i-1][j],dp[i][j-1]); cout<<dp[m][n]<<"\\n"; }`,
      python: `import sys\na, b = sys.stdin.read().split()[:2]\nm, n = len(a), len(b)\ndp = [[0]*(n+1) for _ in range(m+1)]\nfor i in range(1, m+1):\n    for j in range(1, n+1):\n        dp[i][j] = 1+dp[i-1][j-1] if a[i-1]==b[j-1] else max(dp[i-1][j], dp[i][j-1])\nprint(dp[m][n])`,
      java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args){ Scanner sc=new Scanner(System.in); String a=sc.next(), b=sc.next(); int m=a.length(), n=b.length(); int[][] dp=new int[m+1][n+1]; for(int i=1;i<=m;i++) for(int j=1;j<=n;j++) dp[i][j]=(a.charAt(i-1)==b.charAt(j-1))?1+dp[i-1][j-1]:Math.max(dp[i-1][j],dp[i][j-1]); System.out.println(dp[m][n]); }\n}`,
    },
    testCases: [
      { id: "m6-t1", label: "ABCDE & ACE", stdinInput: "ABCDE\nACE\n", expectedOutput: "3" },
      { id: "m6-t2", label: "AGGTAB & GXTXAYB", stdinInput: "AGGTAB\nGXTXAYB\n", expectedOutput: "4" },
    ],
  },
];
