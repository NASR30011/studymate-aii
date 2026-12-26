import type { QuizQuestion, StudyState } from '../types/study';

export const STUDENT_AVATAR_URL =
  '/src/assets/images/avatar_student_profile_1798305776453.jpg';
export const HERO_WORKSPACE_URL =
  '/src/assets/images/hero_studymate_workspace_1798305775535.jpg';
export const LIBRARY_AMBIENCE_URL =
  '/src/assets/images/feature_library_ambience_1798305776348.jpg';

export const INITIAL_STUDY_STATE: StudyState = {
  studentName: 'Maya Chen',
  studentMajor: 'Computer Science & Economics',
  semesterLabel: 'Fall 2026',
  documents: [
    {
      id: 'doc-cs301',
      title: 'Lecture 07 — Graph Shortest Paths & Dijkstra',
      courseCode: 'CS 301',
      courseName: 'Algorithms & Data Structures',
      fileName: 'CS301_Lecture07_ShortestPaths.pdf',
      fileSizeLabel: '3.4 MB',
      fileType: 'PDF',
      pages: 28,
      wordCount: 418,
      uploadedAt: '2026-12-23T14:20:00Z',
      status: 'Summarized',
      content: `Weighted directed graphs model networks such as road routing, packet forwarding, and dependency scheduling. Given a source vertex s, the single-source shortest-path problem finds a path of minimum total edge weight from s to every reachable vertex.

Dijkstra's algorithm solves single-source shortest paths efficiently when all edge weights are non-negative. It maintains a distance estimate d[v] initialized to infinity for every vertex except d[s] = 0, plus a priority queue ordered by current distance estimate. At each iteration, the algorithm extracts the unvisited vertex u with the minimum estimate, finalizes its shortest distance, and relaxes every outgoing edge (u, v).

Relaxation updates d[v] = min(d[v], d[u] + w(u, v)) whenever the path through u improves the best known route to v. The greedy choice property holds because non-negative edge weights guarantee that no future path through an unvisited vertex can yield a shorter route to u.

Using a binary min-heap priority queue, Dijkstra's algorithm runs in O((V + E) log V) time, where V is the number of vertices and E is the number of edges. With a Fibonacci heap, the theoretical bound drops to O(E + V log V), though binary heaps typically outperform in practice due to lower constant overhead and better cache locality.

When negative edge weights are present, Dijkstra's greedy invariant breaks down and may finalize an incorrect distance. The Bellman-Ford algorithm handles negative weights by relaxing all edges V - 1 times in O(VE) time. An extra V-th relaxation pass detects negative-weight cycles: if any edge can still be relaxed, a negative cycle is reachable from the source.`,
      summary: {
        executiveSummary:
          "This lecture covers single-source shortest-path algorithms on weighted directed graphs. It focuses on Dijkstra's greedy priority-queue approach for non-negative edge weights, analyzes its heap-based runtime complexity, and introduces Bellman-Ford for graphs containing negative edge weights or negative-weight cycles.",
        keyPoints: [
          'Edge relaxation checks whether traveling through vertex u reduces the best known distance d[v] to vertex v.',
          "Dijkstra's greedy invariant requires all edge weights to be non-negative so extracted vertices are permanently optimal.",
          'Binary min-heap implementation achieves O((V + E) log V) time and often beats Fibonacci heaps in practice due to cache locality.',
          'Bellman-Ford runs in O(VE) time across V − 1 passes and identifies negative-weight cycles on an extra V-th pass.',
        ],
        importantTerms: [
          {
            term: 'Edge Relaxation',
            definition:
              'Updating d[v] to d[u] + w(u, v) whenever a shorter path to v via u is discovered.',
          },
          {
            term: 'Greedy Choice Property',
            definition:
              'With non-negative weights, the unvisited vertex with the smallest estimate already has its final shortest distance.',
          },
          {
            term: 'Binary Min-Heap',
            definition:
              'A tree-based priority queue supporting extract-min and decrease-key in O(log V) time.',
          },
          {
            term: 'Negative-Weight Cycle',
            definition:
              'A cycle whose edge weights sum to less than zero, allowing shortest paths to decrease indefinitely.',
          },
        ],
        readingTimeMinutes: 9,
        generatedAt: '2026-12-23T14:25:00Z',
        sourceMode: 'curated',
      },
    },
    {
      id: 'doc-econ204',
      title: 'Monetary Policy & Open-Market Operations',
      courseCode: 'ECON 204',
      courseName: 'Intermediate Macroeconomics',
      fileName: 'ECON204_Week09_MonetaryPolicy.pdf',
      fileSizeLabel: '2.1 MB',
      fileType: 'PDF',
      pages: 19,
      wordCount: 382,
      uploadedAt: '2026-12-21T10:15:00Z',
      status: 'Summarized',
      content: `Central banks influence inflation, short-term interest rates, and aggregate demand through monetary policy. The primary instrument in conventional regimes is open-market operations, in which the central bank buys or sells government bonds to adjust the supply of bank reserves.

When a central bank purchases Treasury securities from commercial banks, it credits reserve balances and expands the monetary base. Greater reserve supply shifts the reserve supply curve rightward, placing downward pressure on the overnight interbank lending rate such as the federal funds rate.

Lower short-term nominal rates transmit to the broader economy through several channels. First, the interest rate channel reduces borrowing costs for household mortgages and business capital investment. Second, the exchange rate channel can depreciate domestic currency, boosting net exports. Third, higher asset prices strengthen balance sheets and raise household consumption via wealth effects.

The Taylor Rule provides a benchmark formula linking the target nominal policy rate to inflation relative to target and the output gap. Specifically, i = r* + pi + 0.5(pi - pi*) + 0.5(y - y*), indicating that central banks should raise nominal rates more than one-for-one with inflation to lift real interest rates and cool demand.

At the effective lower bound, where short-term nominal rates approach zero, conventional rate cuts lose traction. Central banks then turn to forward guidance—committing to keep rates low for an extended period—and quantitative easing, which purchases longer-duration securities to compress term premiums and stimulate long-term investment.`,
      summary: {
        executiveSummary:
          'This chapter explains how central banks steer aggregate demand and inflation via open-market operations, policy rate transmission channels, and the Taylor Rule benchmark. It also outlines non-traditional tools such as forward guidance and quantitative easing when short-term rates hit the effective lower bound.',
        keyPoints: [
          'Open-market bond purchases expand bank reserves and lower the overnight interbank rate.',
          'Policy rates transmit via borrowing costs (interest rate channel), currency valuation (exchange rate channel), and household wealth effects.',
          'The Taylor Principle advises raising nominal rates more than one-for-one with rising inflation so real rates increase.',
          'At the effective lower bound, forward guidance and quantitative easing target longer-term expectations and term premiums.',
        ],
        importantTerms: [
          {
            term: 'Open-Market Operations',
            definition:
              'Central bank buying or selling of government securities to adjust commercial bank reserves and short-term rates.',
          },
          {
            term: 'Taylor Rule',
            definition:
              'A monetary policy guideline linking the target policy rate to the neutral rate, inflation gap, and output gap.',
          },
          {
            term: 'Effective Lower Bound',
            definition:
              'The floor near zero below which nominal interest rates cannot easily fall without prompting cash hoarding.',
          },
          {
            term: 'Quantitative Easing',
            definition:
              'Large-scale purchases of long-duration bonds aimed at lowering long-term yields and term premiums.',
          },
        ],
        readingTimeMinutes: 7,
        generatedAt: '2026-12-21T10:19:00Z',
        sourceMode: 'curated',
      },
    },
    {
      id: 'doc-psych112',
      title: 'Working Memory & Retrieval Practice',
      courseCode: 'PSYC 112',
      courseName: 'Cognitive Psychology',
      fileName: 'PSYC112_Ch06_MemorySystems.pdf',
      fileSizeLabel: '4.8 MB',
      fileType: 'PDF',
      pages: 34,
      wordCount: 356,
      uploadedAt: '2026-12-18T16:40:00Z',
      status: 'Summarized',
      content: `Human memory is organized into interacting systems with distinct capacities and durations. Sensory memory briefly preserves raw perceptual input, whereas working memory actively maintains and manipulates a limited set of items during complex reasoning and comprehension.

Baddeley's multicomponent model divides working memory into the central executive, the phonological loop for verbal material, the visuospatial sketchpad for spatial imagery, and the episodic buffer that integrates multimodal information with long-term memory. Because working memory holds roughly four meaningful chunks at once, chunking and schema activation sharply improve effective capacity.

Consolidation transfers fragile short-term traces into durable long-term memory representations, supported heavily by slow-wave and REM sleep. Elaborative rehearsal—connecting new concepts to prior knowledge—produces far stronger retention than passive rereading or highlighting.

Empirical research on the testing effect shows that active retrieval practice outperforms repeated restudy over delays of days and weeks. Each time a learner pulls an answer from memory, retrieval cues become stronger and competing traces are suppressed. Spacing study sessions across expanding intervals compounds this benefit by introducing desirable difficulty right before forgetting occurs.`,
      summary: {
        executiveSummary:
          "These notes detail Baddeley's multicomponent working memory architecture, how sleep-assisted consolidation stabilizes long-term memories, and why active retrieval paired with spaced repetition outperforms passive rereading for durable learning.",
        keyPoints: [
          'Working memory coordinates the central executive, phonological loop, visuospatial sketchpad, and episodic buffer.',
          'Chunking groups discrete units into meaningful schemas to overcome limited simultaneous capacity (~4 chunks).',
          'The testing effect demonstrates stronger long-term retention from active recall than repeated passive restudy.',
          'Spaced repetition introduces desirable difficulty shortly before forgetting to reinforce retrieval cues.',
        ],
        importantTerms: [
          {
            term: 'Central Executive',
            definition:
              'The attentional controller in working memory that directs focus and coordinates specialized slave systems.',
          },
          {
            term: 'Chunking',
            definition:
              'Recoding individual elements into larger meaningful units stored in long-term memory.',
          },
          {
            term: 'Testing Effect',
            definition:
              'Improved long-term retention achieved by actively recalling information rather than passively restudying it.',
          },
          {
            term: 'Desirable Difficulty',
            definition:
              'Moderate effort during encoding or retrieval that slows initial progress while strengthening durable retention.',
          },
        ],
        readingTimeMinutes: 8,
        generatedAt: '2026-12-18T16:44:00Z',
        sourceMode: 'curated',
      },
    },
    {
      id: 'doc-bio210',
      title: 'Cellular Respiration & ATP Synthesis',
      courseCode: 'BIO 210',
      courseName: 'Molecular Cell Biology',
      fileName: 'BIO210_Lecture11_Bioenergetics.pdf',
      fileSizeLabel: '5.2 MB',
      fileType: 'PDF',
      pages: 26,
      wordCount: 302,
      uploadedAt: '2026-12-15T09:10:00Z',
      status: 'Ready',
      content: `Aerobic cellular respiration oxidizes glucose into carbon dioxide and water while harvesting free energy as adenosine triphosphate (ATP). The process unfolds across four coupled stages: glycolysis in the cytosol, pyruvate oxidation, the citric acid cycle in the mitochondrial matrix, and oxidative phosphorylation along the inner mitochondrial membrane.

Glycolysis splits one six-carbon glucose molecule into two three-carbon pyruvate molecules, generating a net yield of 2 ATP and 2 NADH without requiring oxygen. When oxygen is available, pyruvate enters the mitochondria and is converted to acetyl-CoA, releasing CO2 and producing additional NADH.

The citric acid cycle completely oxidizes each acetyl-CoA through eight enzymatic steps, capturing high-energy electrons in NADH and FADH2. These electron carriers feed the electron transport chain (ETC), which pumps protons across the inner mitochondrial membrane to establish an electrochemical proton gradient known as the proton-motive force.

Finally, ATP synthase harnesses the flow of protons down this gradient in chemiosmosis to phosphorylate ADP into ATP, accounting for roughly 26 to 28 ATP per glucose molecule—the bulk of total cellular yield.`,
    },
    {
      id: 'doc-math240',
      title: 'Eigenvalues, Diagonalization & PCA',
      courseCode: 'MATH 240',
      courseName: 'Linear Algebra',
      fileName: 'MATH240_Sec5_SpectralTheorem.pdf',
      fileSizeLabel: '1.8 MB',
      fileType: 'PDF',
      pages: 15,
      wordCount: 196,
      uploadedAt: '2026-12-12T13:00:00Z',
      status: 'Needs Notes',
      content: '',
    },
  ],
  chatMessages: [
    {
      id: 'msg-1',
      documentId: 'doc-cs301',
      role: 'user',
      content: "Why doesn't Dijkstra's algorithm work with negative edge weights?",
      timestamp: '2026-12-23T14:32:00Z',
    },
    {
      id: 'msg-2',
      documentId: 'doc-cs301',
      role: 'assistant',
      content:
        "Dijkstra's algorithm depends on a greedy invariant: once it extracts the unvisited vertex u with the smallest distance estimate, it assumes no later path through another unvisited vertex can be shorter. If a negative edge weight exists later in the graph, a longer path could suddenly decrease below u's finalized estimate, causing an incorrect result. Use Bellman-Ford instead whenever negative weights can appear.",
      excerpt:
        '"When negative edge weights are present, Dijkstra\'s greedy invariant breaks down and may finalize an incorrect distance. The Bellman-Ford algorithm handles negative weights by relaxing all edges V - 1 times in O(VE) time."',
      timestamp: '2026-12-23T14:32:04Z',
    },
    {
      id: 'msg-3',
      documentId: 'doc-econ204',
      role: 'user',
      content: 'What happens when nominal rates hit the effective lower bound?',
      timestamp: '2026-12-21T10:30:00Z',
    },
    {
      id: 'msg-4',
      documentId: 'doc-econ204',
      role: 'assistant',
      content:
        'When short-term nominal rates approach zero, traditional open-market rate cuts lose effectiveness. Central banks pivot to forward guidance—signaling they will keep rates low longer—and quantitative easing, buying longer-duration bonds to lower long-term yields and compress term premiums.',
      excerpt:
        '"At the effective lower bound, where short-term nominal rates approach zero, conventional rate cuts lose traction. Central banks then turn to forward guidance... and quantitative easing."',
      timestamp: '2026-12-21T10:30:03Z',
    },
  ],
  quizAttempts: [
    {
      id: 'attempt-1',
      documentId: 'doc-psych112',
      documentTitle: 'Working Memory & Retrieval Practice',
      courseCode: 'PSYC 112',
      totalQuestions: 5,
      correctCount: 4,
      scorePercent: 80,
      completedAt: '2026-12-19T18:15:00Z',
      durationSeconds: 185,
    },
    {
      id: 'attempt-2',
      documentId: 'doc-econ204',
      documentTitle: 'Monetary Policy & Open-Market Operations',
      courseCode: 'ECON 204',
      totalQuestions: 5,
      correctCount: 4,
      scorePercent: 80,
      completedAt: '2026-12-21T15:40:00Z',
      durationSeconds: 210,
    },
    {
      id: 'attempt-3',
      documentId: 'doc-cs301',
      documentTitle: 'Lecture 07 — Graph Shortest Paths & Dijkstra',
      courseCode: 'CS 301',
      totalQuestions: 5,
      correctCount: 5,
      scorePercent: 100,
      completedAt: '2026-12-23T19:05:00Z',
      durationSeconds: 162,
    },
    {
      id: 'attempt-4',
      documentId: 'doc-bio210',
      documentTitle: 'Cellular Respiration & ATP Synthesis',
      courseCode: 'BIO 210',
      totalQuestions: 5,
      correctCount: 4,
      scorePercent: 80,
      completedAt: '2026-12-24T11:25:00Z',
      durationSeconds: 194,
    },
    {
      id: 'attempt-5',
      documentId: 'doc-cs301',
      documentTitle: 'Lecture 07 — Graph Shortest Paths & Dijkstra',
      courseCode: 'CS 301',
      totalQuestions: 4,
      correctCount: 4,
      scorePercent: 100,
      completedAt: '2026-12-25T20:10:00Z',
      durationSeconds: 128,
    },
  ],
  flashcards: [
    {
      id: 'fc-1',
      documentId: 'doc-cs301',
      courseCode: 'CS 301',
      front: "What is the time complexity of Dijkstra's algorithm with a binary min-heap?",
      back: 'O((V + E) log V), where V is the number of vertices and E is the number of edges.',
      mastered: true,
      lastReviewedAt: '2026-12-25T19:00:00Z',
      reviewCount: 5,
    },
    {
      id: 'fc-2',
      documentId: 'doc-cs301',
      courseCode: 'CS 301',
      front: 'How does Bellman-Ford detect a negative-weight cycle?',
      back: 'After relaxing all edges V − 1 times, it runs one extra V-th pass. If any distance can still be reduced, a negative cycle is reachable.',
      mastered: true,
      lastReviewedAt: '2026-12-24T17:12:00Z',
      reviewCount: 4,
    },
    {
      id: 'fc-3',
      documentId: 'doc-cs301',
      courseCode: 'CS 301',
      front: 'Define edge relaxation for edge (u, v).',
      back: 'Updating d[v] = min(d[v], d[u] + w(u, v)) whenever the route through vertex u yields a smaller total weight to v.',
      mastered: false,
      lastReviewedAt: '2026-12-23T15:00:00Z',
      reviewCount: 2,
    },
    {
      id: 'fc-4',
      documentId: 'doc-econ204',
      courseCode: 'ECON 204',
      front: 'What happens to the overnight lending rate when the central bank buys bonds?',
      back: 'Bank reserves increase, shifting the reserve supply curve right and lowering the overnight interbank lending rate.',
      mastered: true,
      lastReviewedAt: '2026-12-24T14:20:00Z',
      reviewCount: 3,
    },
    {
      id: 'fc-5',
      documentId: 'doc-econ204',
      courseCode: 'ECON 204',
      front: 'State the Taylor Principle.',
      back: 'When inflation rises, a central bank should raise the nominal interest rate more than one-for-one so the real interest rate rises and cools demand.',
      mastered: false,
      lastReviewedAt: '2026-12-22T11:45:00Z',
      reviewCount: 2,
    },
    {
      id: 'fc-6',
      documentId: 'doc-psych112',
      courseCode: 'PSYC 112',
      front: "Name the four components of Baddeley's working memory model.",
      back: 'Central executive, phonological loop, visuospatial sketchpad, and episodic buffer.',
      mastered: true,
      lastReviewedAt: '2026-12-24T09:10:00Z',
      reviewCount: 4,
    },
    {
      id: 'fc-7',
      documentId: 'doc-psych112',
      courseCode: 'PSYC 112',
      front: 'Why is the testing effect superior to passive rereading?',
      back: 'Actively retrieving a concept strengthens retrieval cues and suppresses competing memory traces, creating longer-lasting retention.',
      mastered: false,
      reviewCount: 1,
    },
    {
      id: 'fc-8',
      documentId: 'doc-bio210',
      courseCode: 'BIO 210',
      front: 'What drives ATP synthase during chemiosmosis?',
      back: 'The electrochemical proton gradient (proton-motive force) across the inner mitochondrial membrane generated by the electron transport chain.',
      mastered: false,
      reviewCount: 1,
    },
  ],
  activities: [
    {
      id: 'act-1',
      title: 'Completed CS 301 Quiz',
      detail: 'Scored 100% (4/4) on Shortest Paths review',
      courseCode: 'CS 301',
      category: 'quiz',
      timestamp: '2026-12-25T20:10:00Z',
    },
    {
      id: 'act-2',
      title: 'Reviewed Flashcard Deck',
      detail: 'Mastered 2 cards in CS 301 & ECON 204',
      courseCode: 'CS 301',
      category: 'flashcards',
      timestamp: '2026-12-25T19:00:00Z',
    },
    {
      id: 'act-3',
      title: 'Completed BIO 210 Quiz',
      detail: 'Scored 80% (4/5) on Cellular Respiration',
      courseCode: 'BIO 210',
      category: 'quiz',
      timestamp: '2026-12-24T11:25:00Z',
    },
    {
      id: 'act-4',
      title: 'Generated Lecture Summary',
      detail: 'Lecture 07 — Graph Shortest Paths & Dijkstra',
      courseCode: 'CS 301',
      category: 'summary',
      timestamp: '2026-12-23T14:25:00Z',
    },
    {
      id: 'act-5',
      title: 'Uploaded PDF Lecture',
      detail: 'ECON204_Week09_MonetaryPolicy.pdf (19 pages)',
      courseCode: 'ECON 204',
      category: 'upload',
      timestamp: '2026-12-21T10:15:00Z',
    },
  ],
  dailyLogs: [
    { dayLabel: 'Mon', date: 'Dec 20', hours: 2.4, quizzesCompleted: 1, cardsReviewed: 18 },
    { dayLabel: 'Tue', date: 'Dec 21', hours: 3.1, quizzesCompleted: 1, cardsReviewed: 24 },
    { dayLabel: 'Wed', date: 'Dec 22', hours: 1.8, quizzesCompleted: 0, cardsReviewed: 14 },
    { dayLabel: 'Thu', date: 'Dec 23', hours: 4.2, quizzesCompleted: 2, cardsReviewed: 32 },
    { dayLabel: 'Fri', date: 'Dec 24', hours: 2.9, quizzesCompleted: 1, cardsReviewed: 21 },
    { dayLabel: 'Sat', date: 'Dec 25', hours: 3.6, quizzesCompleted: 1, cardsReviewed: 28 },
    { dayLabel: 'Sun', date: 'Dec 26', hours: 1.5, quizzesCompleted: 0, cardsReviewed: 12 },
  ],
};

export const CURATED_QUIZ_BANKS: Record<string, QuizQuestion[]> = {
  'doc-cs301': [
    {
      id: 'q-cs-1',
      question:
        "Which requirement must hold for Dijkstra's algorithm to guarantee optimal shortest paths?",
      options: [
        'The graph must be acyclic (a DAG).',
        'All edge weights must be non-negative.',
        'Every vertex must have an identical out-degree.',
        'Edge weights must be strictly integers.',
      ],
      correctIndex: 1,
      explanation:
        'Non-negative weights ensure that once the minimum-estimate unvisited vertex u is popped, no future path can produce a shorter distance to u.',
      difficulty: 'Foundational',
      sourceTopic: 'Greedy Choice Property',
    },
    {
      id: 'q-cs-2',
      question:
        "What is the time complexity of Dijkstra's algorithm when implemented with a binary min-heap?",
      options: ['O(V²)', 'O(VE)', 'O((V + E) log V)', 'O(V + E)'],
      correctIndex: 2,
      explanation:
        'Each vertex is extracted once in O(log V) and each edge triggers at most one relaxation/decrease-key costing O(log V), yielding O((V + E) log V).',
      difficulty: 'Intermediate',
      sourceTopic: 'Priority Queues',
    },
    {
      id: 'q-cs-3',
      question:
        'Why do binary heaps frequently outperform Fibonacci heaps in real-world implementations of Dijkstra?',
      options: [
        'Binary heaps support negative edge weights directly.',
        'Binary heaps have lower constant overhead and better cache locality.',
        'Fibonacci heaps cannot perform extract-min operations.',
        'Binary heaps have a better asymptotic bound for dense graphs.',
      ],
      correctIndex: 1,
      explanation:
        'Although Fibonacci heaps offer O(E + V log V) asymptotically, their pointer-heavy structure incurs higher constant factors and worse memory locality.',
      difficulty: 'Intermediate',
      sourceTopic: 'Heap Performance',
    },
    {
      id: 'q-cs-4',
      question:
        'How does the Bellman-Ford algorithm determine whether a negative-weight cycle is reachable from the source?',
      options: [
        'It stops immediately after the first edge relaxation.',
        'It checks if any vertex has a self-loop with weight zero.',
        'It runs a V-th relaxation pass and checks if any distance estimate still decreases.',
        'It converts the graph into a binary min-heap first.',
      ],
      correctIndex: 2,
      explanation:
        'All simple shortest paths contain at most V − 1 edges. If a V-th pass still reduces a distance, a negative-weight cycle must be reachable.',
      difficulty: 'Advanced',
      sourceTopic: 'Bellman-Ford',
    },
    {
      id: 'q-cs-5',
      question: 'Which statement accurately describes edge relaxation on directed edge (u, v)?',
      options: [
        'Set d[v] = min(d[v], d[u] + w(u, v)) when the path through u is shorter.',
        'Delete edge (u, v) after visiting vertex u.',
        'Average d[u] and d[v] to balance path lengths.',
        'Always overwrite d[u] with w(u, v).',
      ],
      correctIndex: 0,
      explanation:
        'Relaxation checks whether routing through vertex u lowers the current shortest-path estimate to vertex v.',
      difficulty: 'Foundational',
      sourceTopic: 'Relaxation',
    },
  ],
  'doc-econ204': [
    {
      id: 'q-ec-1',
      question:
        'When a central bank purchases government bonds through open-market operations, what happens to bank reserves and overnight rates?',
      options: [
        'Reserves fall and overnight rates rise.',
        'Reserves rise and overnight rates fall.',
        'Reserves stay constant and inflation spikes immediately.',
        'Commercial banks are prohibited from lending excess reserves.',
      ],
      correctIndex: 1,
      explanation:
        'Bond purchases credit reserve balances, shifting reserve supply rightward and placing downward pressure on overnight interbank lending rates.',
      difficulty: 'Foundational',
      sourceTopic: 'Open-Market Operations',
    },
    {
      id: 'q-ec-2',
      question:
        'According to the Taylor Principle, how should a central bank respond to a 1% rise in inflation above target?',
      options: [
        'Lower nominal rates by 1% to stimulate investment.',
        'Raise nominal rates by less than 1%.',
        'Raise nominal rates by more than 1% so real interest rates increase.',
        'Freeze nominal rates until the next fiscal year.',
      ],
      correctIndex: 2,
      explanation:
        'In i = r* + pi + 0.5(pi − pi*) + 0.5(y − y*), a 1-point rise in pi raises i by 1.5 points, increasing the real rate to cool aggregate demand.',
      difficulty: 'Intermediate',
      sourceTopic: 'Taylor Rule',
    },
    {
      id: 'q-ec-3',
      question:
        'Which transmission channel raises net exports when domestic interest rates decline?',
      options: [
        'Balance-sheet channel',
        'Exchange rate channel',
        'Reserve requirement channel',
        'Inventory channel',
      ],
      correctIndex: 1,
      explanation:
        'Lower domestic rates can depreciate the domestic currency, making exports cheaper abroad and imports more expensive at home.',
      difficulty: 'Intermediate',
      sourceTopic: 'Transmission Channels',
    },
    {
      id: 'q-ec-4',
      question:
        'What policy tool involves buying longer-duration securities to lower term premiums at the effective lower bound?',
      options: [
        'Discount window rationing',
        'Quantitative easing',
        'Fiscal austerity',
        'Capital surcharges',
      ],
      correctIndex: 1,
      explanation:
        'Quantitative easing expands purchases into longer-maturity bonds when short-term nominal policy rates are constrained near zero.',
      difficulty: 'Foundational',
      sourceTopic: 'Effective Lower Bound',
    },
    {
      id: 'q-ec-5',
      question: 'Forward guidance primarily works by influencing:',
      options: [
        'Past inflation prints.',
        'Expectations about the future path of short-term policy rates.',
        'Commercial bank reserve ratios by statute.',
        'Corporate tax brackets.',
      ],
      correctIndex: 1,
      explanation:
        'By committing to keep policy rates low for an extended period, forward guidance brings down longer-term borrowing expectations.',
      difficulty: 'Advanced',
      sourceTopic: 'Forward Guidance',
    },
  ],
  'doc-psych112': [
    {
      id: 'q-ps-1',
      question:
        "In Baddeley's model, which component coordinates attention and manages the specialized subsystems?",
      options: [
        'Phonological loop',
        'Sensory register',
        'Central executive',
        'Visuospatial sketchpad',
      ],
      correctIndex: 2,
      explanation:
        'The central executive allocates attentional resources and integrates activity across the phonological loop, sketchpad, and episodic buffer.',
      difficulty: 'Foundational',
      sourceTopic: 'Working Memory Model',
    },
    {
      id: 'q-ps-2',
      question: 'Roughly how many meaningful chunks can working memory hold simultaneously?',
      options: ['1–2 chunks', 'Around 4 chunks', '15–20 chunks', 'Unlimited capacity'],
      correctIndex: 1,
      explanation:
        'Modern cognitive research suggests working memory holds approximately four meaningful chunks without active rehearsal or chunking.',
      difficulty: 'Foundational',
      sourceTopic: 'Memory Capacity',
    },
    {
      id: 'q-ps-3',
      question: 'What defines the testing effect in empirical learning research?',
      options: [
        'Highlighting key lines yields the highest delayed recall.',
        'Active retrieval practice produces stronger long-term retention than passive restudy.',
        'Cramming the night before optimizes transfer to new contexts.',
        'Testing always induces interference that erases memory.',
      ],
      correctIndex: 1,
      explanation:
        'Pulling information from memory strengthens retrieval routes and inhibits competing traces, improving durable retention.',
      difficulty: 'Intermediate',
      sourceTopic: 'Retrieval Practice',
    },
    {
      id: 'q-ps-4',
      question: 'Which sleep phases are highlighted as supporting memory consolidation?',
      options: [
        'Light drowsiness only',
        'Slow-wave and REM sleep',
        'Micro-awakenings only',
        'Sleep has no effect on consolidation',
      ],
      correctIndex: 1,
      explanation:
        'Both slow-wave sleep and REM sleep assist in transferring fragile short-term traces into stable long-term networks.',
      difficulty: 'Intermediate',
      sourceTopic: 'Consolidation',
    },
    {
      id: 'q-ps-5',
      question: 'Why does spacing study sessions create "desirable difficulty"?',
      options: [
        'It guarantees zero errors during practice.',
        'It forces effortful retrieval shortly before forgetting occurs, reinforcing cues.',
        'It prevents learners from using schemas.',
        'It eliminates the need for sleep.',
      ],
      correctIndex: 1,
      explanation:
        'Spacing introduces moderate retrieval effort right before traces decay, strengthening memory far more than massed repetition.',
      difficulty: 'Advanced',
      sourceTopic: 'Spaced Practice',
    },
  ],
  'doc-bio210': [
    {
      id: 'q-bi-1',
      question: 'Where does glycolysis take place inside a eukaryotic cell?',
      options: [
        'Mitochondrial matrix',
        'Inner mitochondrial membrane',
        'Cytosol',
        'Nucleus',
      ],
      correctIndex: 2,
      explanation:
        'Glycolysis occurs in the cytosol and converts glucose into two pyruvate molecules with a net yield of 2 ATP and 2 NADH.',
      difficulty: 'Foundational',
      sourceTopic: 'Glycolysis',
    },
    {
      id: 'q-bi-2',
      question: 'Which stage produces the largest share of ATP during aerobic respiration?',
      options: [
        'Glycolysis',
        'Pyruvate oxidation',
        'Citric acid cycle',
        'Oxidative phosphorylation (chemiosmosis)',
      ],
      correctIndex: 3,
      explanation:
        'ATP synthase powered by the proton-motive force generates roughly 26 to 28 ATP per glucose molecule.',
      difficulty: 'Foundational',
      sourceTopic: 'Oxidative Phosphorylation',
    },
    {
      id: 'q-bi-3',
      question: 'What directly powers the rotation of ATP synthase?',
      options: [
        'Direct cleavage of glucose',
        'Flow of protons down their electrochemical gradient',
        'Breakdown of CO2 into oxygen',
        'Hydrolysis of pyruvate',
      ],
      correctIndex: 1,
      explanation:
        'The electron transport chain builds a proton-motive force; protons flowing back through ATP synthase drive ADP phosphorylation.',
      difficulty: 'Intermediate',
      sourceTopic: 'Chemiosmosis',
    },
    {
      id: 'q-bi-4',
      question: 'Which electron carriers feed the electron transport chain from the citric acid cycle?',
      options: ['ADP and Pi', 'NADH and FADH2', 'ATP and GTP', 'Glucose and oxygen'],
      correctIndex: 1,
      explanation:
        'Eight enzymatic steps of the citric acid cycle harvest high-energy electrons into NADH and FADH2.',
      difficulty: 'Intermediate',
      sourceTopic: 'Citric Acid Cycle',
    },
    {
      id: 'q-bi-5',
      question: 'What is the net ATP yield directly produced during glycolysis per glucose molecule?',
      options: ['2 ATP', '8 ATP', '18 ATP', '32 ATP'],
      correctIndex: 0,
      explanation:
        'Glycolysis yields a net of 2 ATP and 2 NADH per glucose molecule without requiring oxygen.',
      difficulty: 'Foundational',
      sourceTopic: 'Energy Yield',
    },
  ],
};
