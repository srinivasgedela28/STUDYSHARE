const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const rootEnv = path.join(__dirname, '..', '.env');
const localEnv = path.join(__dirname, '.env');
if (fs.existsSync(localEnv)) {
  dotenv.config({ path: localEnv });
} else if (fs.existsSync(rootEnv)) {
  dotenv.config({ path: rootEnv });
} else {
  dotenv.config();
}

const connectDB = require('./config/db');
const User = require('./models/User');
const Note = require('./models/Note');
const Bookmark = require('./models/Bookmark');
const { writeSamplePdfFile } = require('./utils/generateSamplePdfs');

const UPLOADS_DIR = path.join(__dirname, 'uploads');

const SAMPLE_NOTES = [
  {
    filename: 'sample_dsa_trees_graphs.pdf',
    title: 'Data Structures: Trees, Heaps & Graph Algorithms',
    subject: 'Data Structures & Algorithms',
    department: 'Computer Science',
    semester: 3,
    description:
      'Complete lecture notes covering Binary Search Trees, AVL rotations, Min/Max Heaps, BFS, DFS, Dijkstra shortest path, and Kruskal minimum spanning tree with complexity tables.',
    downloads: 142,
    authorEmail: 'aarav@studyshare.edu',
    lines: [
      '## 1. Binary Search Trees & AVL Balancing',
      '- BST Property: Left subtree keys < Node key < Right subtree keys.',
      '- Average search/insert/delete: O(log n); Worst-case skewed tree: O(n).',
      '- AVL Balance Factor = height(left) - height(right) in {-1, 0, +1}.',
      '- Four rotations restore balance: LL, RR, LR, and RL rotations.',
      '',
      '## 2. Binary Heaps & Priority Queues',
      '- Complete binary tree stored in an array: parent(i) = floor((i-1)/2).',
      '- Build-Heap runs in O(n) time; Extract-Min/Max runs in O(log n).',
      '',
      '## 3. Graph Traversals & Shortest Paths',
      '- BFS uses a Queue -> O(V + E), finds shortest path in unweighted graphs.',
      '- DFS uses Recursion/Stack -> O(V + E), detects cycles & topological sort.',
      '- Dijkstra uses a Min-Priority Queue -> O((V + E) log V) for non-negative weights.',
      '- Kruskal MST sorts edges and uses Disjoint Set Union (Union-Find).',
    ],
  },
  {
    filename: 'sample_dbms_normalization.pdf',
    title: 'Database Management Systems: SQL & Normalization',
    subject: 'Database Management Systems',
    department: 'Computer Science',
    semester: 4,
    description:
      'Detailed unit summary on ER modeling, relational algebra, 1NF to BCNF decomposition, functional dependencies, ACID properties, and transaction concurrency control.',
    downloads: 118,
    authorEmail: 'priya@studyshare.edu',
    lines: [
      '## 1. Relational Model & Integrity Constraints',
      '- Primary Key: Uniquely identifies each tuple; cannot be NULL.',
      '- Foreign Key: Enforces referential integrity across related tables.',
      '',
      '## 2. Normal Forms (1NF to BCNF)',
      '- 1NF: Atomic attribute values; no repeating groups.',
      '- 2NF: In 1NF and no partial dependency on any candidate key.',
      '- 3NF: No transitive dependency for non-prime attributes.',
      '- BCNF: For every non-trivial dependency X -> Y, X is a superkey.',
      '',
      '## 3. Transactions & ACID Properties',
      '- Atomicity: All operations succeed or all roll back.',
      '- Consistency: Preserves database invariants before and after commit.',
      '- Isolation: Concurrent transactions do not interfere (2PL / MVCC).',
      '- Durability: Committed changes survive system crashes via WAL logs.',
    ],
  },
  {
    filename: 'sample_os_scheduling_deadlocks.pdf',
    title: 'Operating Systems: CPU Scheduling & Deadlocks',
    subject: 'Operating Systems',
    department: 'Information Technology',
    semester: 4,
    description:
      'Exam-ready notes on process states, FCFS, SJF, Round Robin scheduling formulas, Banker algorithm for deadlock avoidance, and virtual memory page replacement.',
    downloads: 96,
    authorEmail: 'aarav@studyshare.edu',
    lines: [
      '## 1. Process Control & Scheduling Criteria',
      '- Turnaround Time = Completion Time - Arrival Time.',
      '- Waiting Time = Turnaround Time - Burst Time.',
      '- Round Robin uses a fixed time quantum q for fair interactive response.',
      '- Preemptive SJF (SRTF) minimizes average waiting time.',
      '',
      '## 2. Deadlock Conditions (Coffman)',
      '1. Mutual Exclusion  2. Hold and Wait  3. No Preemption  4. Circular Wait.',
      '- Banker Algorithm checks safe sequences before granting resource requests.',
      '',
      '## 3. Virtual Memory & Paging',
      '- Page Fault triggers OS trap to load missing page from backing store.',
      '- Replacement policies: FIFO (Belady anomaly), LRU, and Optimal.',
    ],
  },
  {
    filename: 'sample_networks_tcp_ip.pdf',
    title: 'Computer Networks: OSI Layers, TCP/IP & Subnetting',
    subject: 'Computer Networks',
    department: 'Information Technology',
    semester: 5,
    description:
      'Structured study guide covering OSI 7-layer architecture, IPv4 CIDR subnetting examples, TCP 3-way handshake, congestion control, and HTTP/DNS fundamentals.',
    downloads: 84,
    authorEmail: 'priya@studyshare.edu',
    lines: [
      '## 1. OSI & TCP/IP Reference Models',
      '- Physical, Data Link, Network, Transport, Session, Presentation, Application.',
      '- Encapsulation adds headers top-down: Data -> Segment -> Packet -> Frame.',
      '',
      '## 2. TCP Reliability & Flow Control',
      '- 3-Way Handshake: SYN -> SYN-ACK -> ACK establishes full-duplex connection.',
      '- Sliding window regulates flow; AIMD & Slow Start manage congestion.',
      '',
      '## 3. IPv4 CIDR Subnetting Quick Reference',
      '- /24 = 255.255.255.0 (254 usable hosts).',
      '- /26 = 255.255.255.192 (4 subnets, 62 usable hosts each).',
    ],
  },
  {
    filename: 'sample_digital_logic_fsm.pdf',
    title: 'Digital Electronics: Karnaugh Maps & Sequential Circuits',
    subject: 'Digital Electronics',
    department: 'Electronics & Communication',
    semester: 3,
    description:
      'Clear notes on Boolean simplification, 4-variable K-Maps, SOP/POS forms, SR/JK/D/T flip-flops, synchronous counters, and Mealy vs Moore finite state machines.',
    downloads: 63,
    authorEmail: 'aarav@studyshare.edu',
    lines: [
      '## 1. Boolean Algebra & K-Map Simplification',
      '- Group adjacent 1s in powers of 2 (1, 2, 4, 8) to eliminate variables.',
      '- Do not care (X) cells can be included if they yield larger prime implicants.',
      '',
      '## 2. Flip-Flops & Excitation Tables',
      '- D Flip-Flop: Q(next) = D (ideal for shift registers and pipelines).',
      '- JK Flip-Flop: Eliminates invalid state of SR (J=1, K=1 toggles Q).',
      '',
      '## 3. Finite State Machines (FSM)',
      '- Moore Machine: Output depends solely on current state.',
      '- Mealy Machine: Output depends on current state and current inputs.',
    ],
  },
  {
    filename: 'sample_eng_math_laplace.pdf',
    title: 'Engineering Mathematics: Laplace Transforms & ODEs',
    subject: 'Engineering Mathematics',
    department: 'Mathematics & Sciences',
    semester: 2,
    description:
      'Solved formulas and properties for Laplace transforms, inverse Laplace via partial fractions, convolution theorem, and solving second-order linear differential equations.',
    downloads: 75,
    authorEmail: 'priya@studyshare.edu',
    lines: [
      '## 1. Standard Laplace Transforms',
      '- L{1} = 1/s,  L{t^n} = n! / s^(n+1),  L{e^(at)} = 1 / (s - a).',
      '- L{sin(wt)} = w / (s^2 + w^2),  L{cos(wt)} = s / (s^2 + w^2).',
      '',
      '## 2. Key Operational Theorems',
      '- First Shifting: L{e^(at) f(t)} = F(s - a).',
      '- Derivatives: L{f"(t)} = s^2 F(s) - s f(0) - f\'(0).',
      '- Convolution: L{(f * g)(t)} = F(s) G(s).',
    ],
  },
];

const seedData = async ({ reset = true } = {}) => {
  if (reset) {
    await Promise.all([Bookmark.deleteMany({}), Note.deleteMany({}), User.deleteMany({})]);
  } else {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) return false;
  }

  const adminUser = await User.create({
    name: 'Dr. Kavya Nair (Admin)',
    email: 'admin@studyshare.edu',
    password: 'Admin@123',
    department: 'Computer Science',
    semester: 8,
    role: 'admin',
  });

  const studentAarav = await User.create({
    name: 'Aarav Sharma',
    email: 'aarav@studyshare.edu',
    password: 'Student@123',
    department: 'Computer Science',
    semester: 4,
    role: 'student',
  });

  const studentPriya = await User.create({
    name: 'Priya Menon',
    email: 'priya@studyshare.edu',
    password: 'Student@123',
    department: 'Information Technology',
    semester: 5,
    role: 'student',
  });

  const userByEmail = {
    'admin@studyshare.edu': adminUser,
    'aarav@studyshare.edu': studentAarav,
    'priya@studyshare.edu': studentPriya,
  };

  const createdNotes = [];
  for (let i = 0; i < SAMPLE_NOTES.length; i += 1) {
    const item = SAMPLE_NOTES[i];
    const author = userByEmail[item.authorEmail] || studentAarav;
    const fileMeta = writeSamplePdfFile(UPLOADS_DIR, item.filename, {
      title: item.title,
      subject: item.subject,
      department: item.department,
      semester: item.semester,
      author: author.name,
      lines: item.lines,
    });

    const createdAt = new Date(Date.now() - (SAMPLE_NOTES.length - i) * 86400000);
    const note = await Note.create({
      title: item.title,
      subject: item.subject,
      department: item.department,
      semester: item.semester,
      description: item.description,
      fileUrl: fileMeta.fileUrl,
      fileName: fileMeta.fileName,
      fileSize: fileMeta.fileSize,
      storageType: 'local',
      uploadedBy: author._id,
      downloads: item.downloads,
      createdAt,
    });
    createdNotes.push(note);
  }

  await Bookmark.create([
    { userId: studentAarav._id, noteId: createdNotes[1]._id },
    { userId: studentAarav._id, noteId: createdNotes[3]._id },
  ]);

  return true;
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedData({ reset: true });
      console.log('Seed completed successfully!');
      console.log('Demo Accounts:');
      console.log('  Admin   -> admin@studyshare.edu / Admin@123');
      console.log('  Student -> aarav@studyshare.edu / Student@123');
      console.log('  Student -> priya@studyshare.edu / Student@123');
      process.exit(0);
    } catch (error) {
      console.error('Seed failed:', error.message);
      process.exit(1);
    }
  })();
}

module.exports = { seedData };
