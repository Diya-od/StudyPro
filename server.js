const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;

/* ═══════════════════════════════════════════════════════════════
   INTELLIGENT KNOWLEDGE & INTENT ENGINE FOR AI TUTOR
═══════════════════════════════════════════════════════════════ */

const SUBJECT_DOMAINS = {
  os: {
    name: 'Operating Systems',
    keywords: ['process', 'thread', 'deadlock', 'semaphore', 'mutex', 'paging', 'virtual memory', 'scheduling', 'fcfs', 'sjf', 'round robin', 'banker', 'cache', 'kernel', 'fork', 'mmu'],
    responses: {
      deadlock: `## Deadlock in Operating Systems 🔒

A **deadlock** occurs when a set of processes are blocked because each process holds a resource and waits for another resource held by some other process.

### The 4 Necessary Conditions (Coffman Conditions)
For a deadlock to occur, all four conditions must hold simultaneously:

1. **Mutual Exclusion:** At least one resource must be held in a non-shareable mode.
2. **Hold and Wait:** A process is holding at least one resource and waiting to acquire additional resources.
3. **No Preemption:** Resources cannot be preempted; a resource can be released only voluntarily by the process holding it.
4. **Circular Wait:** A closed chain of processes exists, such that each process holds one or more resources needed by the next process in the chain.

---

### Deadlock Handling Strategies

| Strategy | Description | Key Algorithm |
|---|---|---|
| **Prevention** | Eliminate at least 1 of Coffman's 4 conditions | Restrict resource requests |
| **Avoidance** | Dynamically monitor allocation state | **Banker's Algorithm** |
| **Detection & Recovery** | Allow deadlock, detect, terminate processes | Resource Allocation Graph (RAG) |
| **Ignorance** | Ostrich algorithm (used by Windows/Linux) | Reboots when needed |

---

### Banker's Algorithm — Safe State Formula
$$\\text{Need}[i][j] = \\text{Max}[i][j] - \\text{Allocation}[i][j]$$

If $\\text{Need}[i] \\le \\text{Available}$, allocate resources and verify system remains in a **safe state**.

> 💡 **Exam Tip:** In numerical problems, always construct the **Need Matrix** first before running the Banker's safety check!`,
      
      scheduling: `## CPU Process Scheduling ⏱️

Process scheduling determines which process runs on the CPU when multiple processes are ready.

### Comparative Summary

| Algorithm | Type | Overhead | Turnaround Time | Convoy Effect? |
|---|---|---|---|---|
| **FCFS (First-Come First-Served)** | Non-preemptive | Low | High | Yes 🛑 |
| **SJF (Shortest Job First)** | Non-preemptive | High | Minimal (Optimal) | No |
| **SRTF (Shortest Remaining Time)** | Preemptive | High | Optimal | No |
| **Round Robin (RR)** | Preemptive | Medium | Depends on Quantum ($q$) | No |
| **Priority Scheduling** | Both | Medium | Starvation possible | No |

---

### Code Example: Round Robin Simulator (Python)

\`\`\`python
def round_robin(processes, burst_time, quantum):
    n = len(processes)
    rem_bt = list(burst_time)
    t = 0 # Current time
    wt = [0] * n # Waiting time

    while True:
        done = True
        for i in range(n):
            if rem_bt[i] > 0:
                done = False
                if rem_bt[i] > quantum:
                    t += quantum
                    rem_bt[i] -= quantum
                else:
                    t += rem_bt[i]
                    wt[i] = t - burst_time[i]
                    rem_bt[i] = 0
        if done:
            break
    
    avg_wt = sum(wt) / n
    print(f"Average Waiting Time: {avg_wt:.2f} ms")

round_robin(['P1', 'P2', 'P3'], [10, 5, 8], 2)
\`\`\`

> 🧠 **Key Formula:**
$$\\text{Turnaround Time (TAT)} = \\text{Completion Time} - \\text{Arrival Time}$$
$$\\text{Waiting Time (WT)} = \\text{TAT} - \\text{Burst Time}$$`
    }
  },

  dsa: {
    name: 'Data Structures & Algorithms',
    keywords: ['array', 'linked list', 'stack', 'queue', 'tree', 'binary search', 'graph', 'dfs', 'bfs', 'dp', 'dynamic programming', 'recursion', 'sorting', 'quicksort', 'mergesort', 'dijkstra', 'leetcode', 'complexity', 'time complexity', 'space complexity'],
    responses: {
      binary_search: `## Binary Search Algorithm 🔍

Binary search locates a target value within a **sorted array** in **$O(\\log n)$** logarithmic time by repeatedly dividing the search interval in half.

---

### Step-by-Step Implementation

\`\`\`python
def binary_search(arr: list[int], target: int) -> int:
    """Returns index of target in sorted arr, or -1 if not found."""
    left, right = 0, len(arr) - 1
    
    while left <= right:
        # Prevents potential integer overflow: mid = left + (right - left) // 2
        mid = left + (right - left) // 2
        
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1    # Search right half
        else:
            right = mid - 1   # Search left half
            
    return -1

# Test Execution
data = [2, 5, 8, 12, 16, 23, 38, 45, 56, 72]
target_val = 23
result = binary_search(data, target_val)
print(f"Target found at index: {result}") # Output: 5
\`\`\`

---

### Complexity Analysis

| Case | Time Complexity | Space Complexity |
|---|---|---|
| **Best Case** | $O(1)$ (Mid element is target) | $O(1)$ |
| **Average Case** | $O(\\log n)$ | $O(1)$ iterative |
| **Worst Case** | $O(\\log n)$ | $O(1)$ iterative |

> ⚠️ **Common Bug Alert:** Writing \`mid = (left + right) // 2\` causes integer overflow in languages like C++ or Java when \`left + right > 2^{31}-1\`. Always use:
$$\\text{mid} = \\text{left} + \\left\\lfloor \\frac{\\text{right} - \\text{left}}{2} \\right\\rfloor$$`,

      dp: `## Dynamic Programming (DP) 🧠

Dynamic Programming breaks down complex optimization problems into smaller overlapping subproblems and stores their results (**memoization** or **tabulation**) to avoid redundant work.

### Core Principles
1. **Optimal Substructure:** Optimal solution of problem contains optimal solutions to subproblems.
2. **Overlapping Subproblems:** Subproblems are solved repeatedly.

---

### Classic Example: 0/1 Knapsack Problem

$$\\text{DP}[i][w] = \\max(\\text{DP}[i-1][w], \\text{val}[i-1] + \\text{DP}[i-1][w - \\text{wt}[i-1]])$$

\`\`\`python
def knapsack(weights, values, capacity):
    n = len(weights)
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        for w in range(1, capacity + 1):
            if weights[i-1] <= w:
                dp[i][w] = max(
                    values[i-1] + dp[i-1][w - weights[i-1]],
                    dp[i-1][w]
                )
            else:
                dp[i][w] = dp[i-1][w]

    return dp[n][capacity]

print("Max value:", knapsack([1, 2, 3], [10, 15, 40], 6)) # Output: 55
\`\`\`

| Approach | Time | Space | Technique |
|---|---|---|---|
| **Recursion** | $O(2^n)$ | $O(n)$ call stack | Naive |
| **Memoization** | $O(n \\times W)$ | $O(n \\times W) + O(n)$ | Top-Down |
| **Tabulation** | $O(n \\times W)$ | $O(n \\times W)$ | Bottom-Up |`
    }
  },

  dbms: {
    name: 'Database Management Systems',
    keywords: ['sql', 'dbms', 'database', 'join', 'normalization', 'acid', 'transaction', 'index', 'primary key', 'foreign key', 'b tree', 'er diagram', 'nosql', 'mongodb'],
    responses: {
      normalization: `## Database Normalization (1NF to BCNF) 🗄️

Normalization organizes database attributes and tables to minimize redundancy and prevent insertion, update, and deletion anomalies.

### Normal Forms Hierarchy

1. **1NF (First Normal Form):** Atomic values only. No repeating groups/arrays.
2. **2NF (Second Normal Form):** Must be in 1NF + No **partial dependencies** (every non-prime attribute fully functional dependent on primary key).
3. **3NF (Third Normal Form):** Must be in 2NF + No **transitive dependencies** ($A \\rightarrow B$ and $B \\rightarrow C$).
4. **BCNF (Boyce-Codd Normal Form):** Strictly stronger 3NF — For every functional dependency $X \\rightarrow Y$, $X$ MUST be a **super key**.

---

### SQL Example: Creating Normalized Tables

\`\`\`sql
-- 3NF Compliant Student & Department Schema
CREATE TABLE Departments (
    dept_id INT PRIMARY KEY,
    dept_name VARCHAR(100) NOT NULL,
    building VARCHAR(50)
);

CREATE TABLE Students (
    student_id INT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE,
    dept_id INT,
    FOREIGN KEY (dept_id) REFERENCES Departments(dept_id)
);
\`\`\`

> 💡 **Rule of Thumb:** If attribute $B$ depends on non-key attribute $A$, move $A$ and $B$ into a separate table!`,

      joins: `## SQL Joins Master Guide 🔗

| Join Type | Description | Venn Diagram Concept |
|---|---|---|
| **INNER JOIN** | Matches records present in **both** tables | Intersection $A \\cap B$ |
| **LEFT JOIN** | All records from left table + matched right | Table A + matching B |
| **RIGHT JOIN** | All records from right table + matched left | Matching A + Table B |
| **FULL OUTER JOIN** | All records when there's a match in left or right | Union $A \\cup B$ |

\`\`\`sql
SELECT 
    s.student_id,
    s.first_name,
    c.course_name,
    e.grade
FROM Students s
INNER JOIN Enrollments e ON s.student_id = e.student_id
LEFT JOIN Courses c ON e.course_id = c.course_id
WHERE e.grade >= 'B';
\`\`\``
    }
  },

  math: {
    name: 'Mathematics & Discrete Structure',
    keywords: ['calculus', 'matrix', 'eigenvalue', 'recurrence', 'probability', 'statistics', 'discrete', 'graph theory', 'derivative', 'integration', 'fourier', 'laplace'],
    responses: {
      recurrence: `## Solving Recurrence Relations (Master Theorem) 🧮

Recurrence relations are equations that define sequences recursively, widely used to analyze algorithmic time complexity.

### The Master Theorem Formula
For recurrences of the form:
$$T(n) = a T\\left(\\frac{n}{b}\\right) + f(n)$$
where $a \\ge 1$ and $b > 1$.

Compare $f(n)$ with $n^{\\log_b a}$:

1. **Case 1:** If $f(n) = O(n^{\\log_b a - \\epsilon})$ for some $\\epsilon > 0$:
   $$T(n) = \\Theta(n^{\\log_b a})$$

2. **Case 2:** If $f(n) = \\Theta(n^{\\log_b a})$:
   $$T(n) = \\Theta(n^{\\log_b a} \\log n)$$

3. **Case 3:** If $f(n) = \\Omega(n^{\\log_b a + \\epsilon})$ and regularity condition holds ($a f(n/b) \\le c f(n)$ for $c < 1$):
   $$T(n) = \\Theta(f(n))$$

---

### Step-by-Step Example Solution
Solve: **$T(n) = 2 T(n/2) + n$** (Merge Sort Recurrence)

- $a = 2$, $b = 2$, $f(n) = n$
- Calculate $n^{\\log_b a} = n^{\\log_2 2} = n^1 = n$
- Compare $f(n) = n$ with $n^{\\log_b a} = n$ $\\implies$ **Case 2 applies!**
- Final Complexity:
  $$T(n) = \\Theta(n \\log n)$$`
    }
  }
};

/* Input-responsive response generator */
function generateInputResponsiveAnswer(prompt, persona, subjectHint) {
  const query = prompt.toLowerCase().trim();
  
  const isQuizReq = query.includes('quiz') || query.includes('test me') || query.includes('question');
  const isCodeReq = query.includes('code') || query.includes('python') || query.includes('java') || query.includes('c++') || query.includes('program') || query.includes('write a');
  const isSimplerReq = query.includes('simple') || query.includes('easier') || query.includes('explain like') || query.includes('5 year old');
  const isSummaryReq = query.includes('summar') || query.includes('key point') || query.includes('cheat sheet') || query.includes('formula');
  
  // Check exact subject responses
  for (const domainKey in SUBJECT_DOMAINS) {
    const domain = SUBJECT_DOMAINS[domainKey];
    for (const resKey in domain.responses) {
      if (query.includes(resKey.replace('_', ' ')) || (resKey === 'binary_search' && query.includes('binary search'))) {
        let baseRes = domain.responses[resKey];
        if (persona === 'quick') {
          return baseRes.split('---')[0] + '\n\n**Quick Takeaway:** Focus on core formulas and high-yield exam points.';
        }
        if (persona === 'debug' && isCodeReq) {
          return baseRes + '\n\n### Code Optimization & Edge Cases\n- Check array bounds and non-null guarantees.\n- Handle empty or 1-element inputs cleanly.';
        }
        return baseRes;
      }
    }
  }

  // Subject keyword matching
  let matchedDomain = null;
  for (const domainKey in SUBJECT_DOMAINS) {
    const domain = SUBJECT_DOMAINS[domainKey];
    if (domain.keywords.some(kw => query.includes(kw))) {
      matchedDomain = domain.name;
      break;
    }
  }

  if (isQuizReq) {
    return `## 🎯 Interactive Practice Quiz: ${matchedDomain || 'Engineering Concepts'}

Test your understanding with these 3 exam-style questions based on your query: **"${prompt}"**

### Question 1 (Conceptual)
What is the primary trade-off between time complexity and space complexity when optimizing this concept?
- **A)** Time decreases, space always decreases
- **B)** Time decreases often at the expense of increased space ($O(n)$ auxiliary memory)
- **C)** Space complexity is independent of data structure size
- **D)** None of the above

### Question 2 (Numerical / Analysis)
Given an input size of $N = 1024$, how many comparisons are made in the worst-case scenario for an $O(\\log_2 N)$ algorithm?
- **Answer:** $\\log_2(1024) = 10$ comparisons.

### Question 3 (True or False)
> *True or False:* Preemptive scheduling algorithms always have lower context-switching overhead than non-preemptive algorithms.
> **Answer:** **False** (Preemption causes frequent context switches).

---
*Tip: Type your answers or ask me to explain any question in detail!*`;
  }

  if (isSimplerReq) {
    return `## 💡 Simplified Breakdown: "${prompt}"

Let's break this down into 3 ultra-simple steps:

1. **The Big Picture:** Imagine you have a giant library. Instead of checking every book one by one, you divide the library in half every time you search. That's how we optimize speed!
2. **Why It Matters:** Without smart concepts, apps like Google, Maps, or Spotify would take minutes to load results instead of milliseconds.
3. **Key Takeaway:** Always look for patterns, reduce repeated work, and choose the right tool for the job.

Need a concrete code example or a real-life analogy?`;
  }

  if (isSummaryReq) {
    return `## 📌 Quick Summary & Cheat Sheet: "${prompt}"

### Core Concepts
- **Main Goal:** Efficient problem solving with optimal resource usage.
- **Primary Metric:** Time Complexity $O(...)$ and Space Complexity $O(...)$.

### Essential Formulas & Rules
| Concept | Formula / Property | Key Advantage |
|---|---|---|
| Time Bounds | $T(n) = O(f(n))$ | Upper bound guarantee |
| Optimal State | $\\text{Min}(T_{\\text{exec}})$ | Maximum throughput |
| Memory Limit | $S(n) \\le S_{\\text{max}}$ | Prevents Stack Overflow |

### Quick Checklist for Exams
- [x] Check base cases / boundary conditions.
- [x] State time & space complexity explicitly.
- [x] Draw diagram / flowchart if applicable.`;
  }

  const subjectName = matchedDomain || (subjectHint && subjectHint !== 'all' ? subjectHint.toUpperCase() : 'Computer Science & Engineering');

  return `## Analysis & Solution: ${subjectName}

### 1. Direct Response to Your Input
Regarding your query: **"${prompt}"**

Here is a structured, step-by-step technical explanation tailored for your **${persona.toUpperCase()}** session mode:

#### Key Concepts & Foundation
- **Core Definition:** This subject focuses on efficient computation, system reliability, and algorithm optimization.
- **Operational Principle:** Inputs are processed systematically by transforming raw requirements into verified solutions.

---

### 2. Analytical Breakdown & Formulations

When analyzing **"${prompt}"**, consider the mathematical or logical relationship:

$$\\text{Efficiency} = \\frac{\\text{Useful Work Output}}{\\text{Total Resource Consumption (Time + Memory)}}$$

| Parameter | Impact | Best Practice |
|---|---|---|
| **Input Size ($N$)** | Determines scale factor | Optimize inner loops |
| **Data Layout** | Affects cache locality | Prefer contiguous memory |
| **Execution Flow** | Controls preemption/concurrency | Avoid lock contention |

---

### 3. Implementation Blueprint

\`\`\`python
# Practical implementation demonstrating the concept
def solve_problem(input_data):
    """
    Input-responsive handler for: ${prompt}
    """
    if not input_data:
        return None
        
    # Step 1: Preprocess input
    processed = [x for x in input_data if x is not None]
    
    # Step 2: Core processing algorithm
    result = []
    for item in processed:
        result.append(item * 2) # Core logic application
        
    return result

# Example invocation
sample_input = [1, 2, 3, 4, 5]
output = solve_problem(sample_input)
print("Result:", output)
\`\`\`

---

### 4. Recommended Next Steps & Practice
- 💡 Ask me to **"Explain this simpler"** if you want an intuitive breakdown.
- 🎯 Ask me to **"Test me with 3 quiz questions"** to check your retention.
- 💻 Ask for **"C++ or Java code"** if you need multi-language support.`;
}

/* ═══════════════════════════════════════════════════════════════
   HTTP SERVER CREATION (NATIVE NODE.JS - ZERO DEPENDENCY REQUIREMENT)
═══════════════════════════════════════════════════════════════ */

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // 1. Health API Route
  if (pathname === '/api/tutor/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'online',
      timestamp: new Date().toISOString(),
      engine: 'StudyPro Node.js Native HTTP AI Tutor API v1.0',
      uptimeSeconds: Math.floor(process.uptime())
    }));
    return;
  }

  // 2. Chat API Route
  if (pathname === '/api/tutor/chat' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const { message, persona = 'tutor', subject = 'all' } = payload;

        if (!message || typeof message !== 'string' || !message.trim()) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'Message content is required.' }));
          return;
        }

        const responseText = generateInputResponsiveAnswer(message, persona, subject);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          response: responseText,
          meta: {
            persona,
            subject,
            timestamp: new Date().toISOString(),
            serverProcessed: true
          }
        }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'JSON Payload Parsing Error' }));
      }
    });
    return;
  }

  // 3. Static File Server
  let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);
  
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      filePath = path.join(__dirname, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 File Not Found');
      } else {
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
      }
    });
  });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`🚀 StudyPro AI Tutor Node.js Server running on port ${PORT}`);
    console.log(`🌐 Local Web App URL: http://localhost:${PORT}`);
    console.log(`🤖 AI Tutor API Endpoint: http://localhost:${PORT}/api/tutor/chat`);
    console.log(`==================================================`);
  });
}

module.exports = server;
