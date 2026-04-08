// ─── Branches ─────────────────────────────────────────────────────────────────

export const BRANCHES = [
  { value: 'CSE', label: 'Computer Science & Engineering' },
  { value: 'ECE', label: 'Electronics & Communication Engineering' },
  { value: 'EE', label: 'Electrical Engineering' },
  { value: 'ME', label: 'Mechanical Engineering' },
  { value: 'CE', label: 'Civil Engineering' },
  { value: 'IT', label: 'Information Technology' },
  { value: 'CH', label: 'Chemical Engineering' },
  { value: 'AI', label: 'Artificial Intelligence & ML' },
  { value: 'DS', label: 'Data Science' },
  { value: 'CSIT', label: 'Computer Science & Information Technology' },
]

// ─── Year → Semesters mapping ─────────────────────────────────────────────────

export const YEAR_OPTIONS = [
  { value: '1st', label: '1st Year' },
  { value: '2nd', label: '2nd Year' },
  { value: '3rd', label: '3rd Year' },
  { value: '4th', label: '4th Year' },
]

export const SEMESTER_BY_YEAR = {
  '1st': [
    { value: '1st', label: '1st Semester' },
    { value: '2nd', label: '2nd Semester' },
  ],
  '2nd': [
    { value: '3rd', label: '3rd Semester' },
    { value: '4th', label: '4th Semester' },
  ],
  '3rd': [
    { value: '5th', label: '5th Semester' },
    { value: '6th', label: '6th Semester' },
  ],
  '4th': [
    { value: '7th', label: '7th Semester' },
    { value: '8th', label: '8th Semester' },
  ],
}

export const SEMESTER_OPTIONS = [
  { value: '1st', label: '1st Semester' },
  { value: '2nd', label: '2nd Semester' },
  { value: '3rd', label: '3rd Semester' },
  { value: '4th', label: '4th Semester' },
  { value: '5th', label: '5th Semester' },
  { value: '6th', label: '6th Semester' },
  { value: '7th', label: '7th Semester' },
  { value: '8th', label: '8th Semester' },
]

// ─── Subjects by Branch + Semester ───────────────────────────────────────────
// Key format: "BRANCH_SEM"  e.g. "CSE_1st"

export const SUBJECTS = {
  // ── CSE ───────────────────────────────────────────────────────────────────
  'CSE_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Basic Electrical Engineering', 'Communication Skills'],
  'CSE_2nd': ['Mathematics II', 'Engineering Mechanics', 'Basic Electronics', 'C Programming', 'Environmental Science', 'Workshop Practice'],
  'CSE_3rd': ['Data Structures', 'Digital Logic Design', 'Discrete Mathematics', 'Object Oriented Programming', 'Computer Organization', 'Numerical Methods'],
  'CSE_4th': ['Algorithms', 'Database Management Systems', 'Operating Systems', 'Computer Networks', 'Microprocessors', 'Software Engineering'],
  'CSE_5th': ['Theory of Computation', 'Compiler Design', 'Artificial Intelligence', 'Web Technologies', 'Computer Graphics', 'Elective I'],
  'CSE_6th': ['Machine Learning', 'Distributed Systems', 'Information Security', 'Cloud Computing', 'Mobile Computing', 'Elective II'],
  'CSE_7th': ['Deep Learning', 'Big Data Analytics', 'Internet of Things', 'Blockchain Technology', 'Project I', 'Elective III'],
  'CSE_8th': ['Project II', 'Internship', 'Seminar', 'Elective IV', 'Professional Ethics'],

  // ── ECE ───────────────────────────────────────────────────────────────────
  'ECE_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Basic Electrical Engineering', 'Communication Skills'],
  'ECE_2nd': ['Mathematics II', 'Engineering Mechanics', 'Electronic Devices', 'C Programming', 'Environmental Science', 'Workshop Practice'],
  'ECE_3rd': ['Analog Circuits', 'Digital Electronics', 'Signals & Systems', 'Electromagnetic Theory', 'Electronic Measurements', 'Numerical Methods'],
  'ECE_4th': ['Control Systems', 'Communication Theory', 'VLSI Design', 'Microprocessors & Microcontrollers', 'DSP', 'Linear Integrated Circuits'],
  'ECE_5th': ['Digital Communication', 'Wireless Communication', 'Embedded Systems', 'Antenna & Wave Propagation', 'Microwave Engineering', 'Elective I'],
  'ECE_6th': ['OFDM & 5G', 'Image Processing', 'Optical Communication', 'Satellite Communication', 'RF Design', 'Elective II'],
  'ECE_7th': ['IoT & Sensor Networks', 'VLSI Testing', 'Radar Systems', 'Project I', 'Elective III', 'Industrial Training'],
  'ECE_8th': ['Project II', 'Seminar', 'Internship', 'Elective IV', 'Professional Ethics'],

  // ── EE ────────────────────────────────────────────────────────────────────
  'EE_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Workshop Practice', 'Communication Skills'],
  'EE_2nd': ['Mathematics II', 'Engineering Mechanics', 'Basic Electronics', 'C Programming', 'Environmental Science', 'Electrical Workshop'],
  'EE_3rd': ['Circuit Theory', 'Electrical Machines I', 'Electromagnetic Fields', 'Analog Electronics', 'Digital Electronics', 'Numerical Methods'],
  'EE_4th': ['Electrical Machines II', 'Control Systems', 'Power Systems I', 'Measurement & Instrumentation', 'Signals & Systems', 'Microprocessors'],
  'EE_5th': ['Power Electronics', 'Power Systems II', 'Switchgear & Protection', 'Electric Drives', 'High Voltage Engineering', 'Elective I'],
  'EE_6th': ['Power System Analysis', 'Industrial Automation', 'Utilization of Electrical Energy', 'Renewable Energy', 'Digital Signal Processing', 'Elective II'],
  'EE_7th': ['Smart Grid', 'FACTS & HVDC', 'Energy Audit', 'Project I', 'Elective III', 'Industrial Training'],
  'EE_8th': ['Project II', 'Seminar', 'Internship', 'Elective IV', 'Professional Ethics'],

  // ── ME ────────────────────────────────────────────────────────────────────
  'ME_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Workshop Practice', 'Communication Skills'],
  'ME_2nd': ['Mathematics II', 'Engineering Mechanics', 'Material Science', 'C Programming', 'Environmental Science', 'Manufacturing Processes I'],
  'ME_3rd': ['Thermodynamics', 'Fluid Mechanics', 'Strength of Materials', 'Theory of Machines', 'Manufacturing Processes II', 'Metrology'],
  'ME_4th': ['Heat Transfer', 'Machine Design I', 'Industrial Engineering', 'CAD/CAM', 'Dynamics of Machines', 'Hydraulic Machines'],
  'ME_5th': ['Machine Design II', 'Refrigeration & AC', 'IC Engines', 'Finite Element Analysis', 'Production Technology', 'Elective I'],
  'ME_6th': ['Robotics', 'Automobile Engineering', 'Operations Research', 'Quality Engineering', 'Mechatronics', 'Elective II'],
  'ME_7th': ['Advanced Manufacturing', 'Industrial Automation', 'Project I', 'Elective III', 'Industrial Training', 'Seminar'],
  'ME_8th': ['Project II', 'Internship', 'Elective IV', 'Professional Ethics', 'Entrepreneurship'],

  // ── CE ────────────────────────────────────────────────────────────────────
  'CE_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Workshop Practice', 'Communication Skills'],
  'CE_2nd': ['Mathematics II', 'Engineering Mechanics', 'Building Materials', 'C Programming', 'Environmental Science', 'Surveying I'],
  'CE_3rd': ['Strength of Materials', 'Fluid Mechanics', 'Soil Mechanics', 'Structural Analysis I', 'Surveying II', 'Concrete Technology'],
  'CE_4th': ['Structural Analysis II', 'Hydraulics', 'Foundation Engineering', 'Steel Structures', 'Environmental Engineering I', 'Transportation Engineering I'],
  'CE_5th': ['RCC Design', 'Water Resources Engineering', 'Environmental Engineering II', 'Transportation Engineering II', 'Estimating & Costing', 'Elective I'],
  'CE_6th': ['Advanced Structural Design', 'Geotechnical Engineering', 'Construction Management', 'Remote Sensing', 'Urban Planning', 'Elective II'],
  'CE_7th': ['Bridge Engineering', 'Earthquake Engineering', 'Project I', 'Elective III', 'Industrial Training', 'Seminar'],
  'CE_8th': ['Project II', 'Internship', 'Elective IV', 'Professional Ethics', 'Entrepreneurship'],

  // ── IT ────────────────────────────────────────────────────────────────────
  'IT_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Basic Electrical Engineering', 'Communication Skills'],
  'IT_2nd': ['Mathematics II', 'C Programming', 'Basic Electronics', 'Digital Logic', 'Environmental Science', 'Workshop Practice'],
  'IT_3rd': ['Data Structures', 'DBMS', 'Computer Organization', 'OOP with Java', 'Discrete Mathematics', 'Probability & Statistics'],
  'IT_4th': ['Algorithms', 'Operating Systems', 'Computer Networks', 'Software Engineering', 'Web Programming', 'Microprocessors'],
  'IT_5th': ['Cloud Computing', 'Information Security', 'Mobile Application Development', 'Artificial Intelligence', 'Data Warehousing', 'Elective I'],
  'IT_6th': ['Machine Learning', 'Distributed Computing', 'IoT', 'DevOps', 'Network Security', 'Elective II'],
  'IT_7th': ['Big Data', 'Blockchain', 'Project I', 'Elective III', 'Industrial Training', 'Seminar'],
  'IT_8th': ['Project II', 'Internship', 'Elective IV', 'Professional Ethics', 'Entrepreneurship'],

  // ── AI ────────────────────────────────────────────────────────────────────
  'AI_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Introduction to Programming', 'Communication Skills'],
  'AI_2nd': ['Mathematics II', 'Statistics & Probability', 'C Programming', 'Digital Logic', 'Environmental Science', 'Linear Algebra'],
  'AI_3rd': ['Data Structures', 'Python Programming', 'Machine Learning Fundamentals', 'DBMS', 'Algorithms', 'Calculus for ML'],
  'AI_4th': ['Supervised Learning', 'Deep Learning', 'NLP Basics', 'Computer Vision', 'Big Data Analytics', 'Feature Engineering'],
  'AI_5th': ['Reinforcement Learning', 'Advanced Deep Learning', 'MLOps', 'Time Series Analysis', 'Generative AI', 'Elective I'],
  'AI_6th': ['Transformer Models', 'AI Ethics', 'Edge AI', 'Recommender Systems', 'AI in Healthcare', 'Elective II'],
  'AI_7th': ['Research Methodology', 'LLMs & Prompt Engineering', 'Project I', 'Elective III', 'Industrial Training', 'Seminar'],
  'AI_8th': ['Project II', 'Internship', 'Elective IV', 'Professional Ethics', 'Entrepreneurship'],

  // ── DS ────────────────────────────────────────────────────────────────────
  'DS_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Introduction to Programming', 'Statistics I', 'Communication Skills'],
  'DS_2nd': ['Mathematics II', 'Python & R Programming', 'Statistics II', 'Linear Algebra', 'Environmental Science', 'Data Wrangling'],
  'DS_3rd': ['Data Structures', 'DBMS & SQL', 'Probability Theory', 'Machine Learning', 'Data Visualization', 'Web Scraping'],
  'DS_4th': ['Algorithms', 'Big Data Technologies', 'Deep Learning', 'NLP', 'NoSQL Databases', 'Statistical Modelling'],
  'DS_5th': ['Business Intelligence', 'Cloud Data Engineering', 'Time Series', 'Computer Vision', 'Data Ethics', 'Elective I'],
  'DS_6th': ['MLOps & Deployment', 'Real-Time Analytics', 'Graph Analytics', 'Advanced ML', 'Data Governance', 'Elective II'],
  'DS_7th': ['Capstone Research', 'LLMs & GenAI', 'Project I', 'Elective III', 'Industrial Training', 'Seminar'],
  'DS_8th': ['Project II', 'Internship', 'Elective IV', 'Professional Ethics', 'Entrepreneurship'],

  // ── CH ────────────────────────────────────────────────────────────────────
  'CH_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Workshop Practice', 'Communication Skills'],
  'CH_2nd': ['Mathematics II', 'Engineering Mechanics', 'Chemical Engineering Thermodynamics I', 'C Programming', 'Environmental Science', 'Inorganic Chemistry'],
  'CH_3rd': ['Fluid Mechanics', 'Chemical Engineering Thermodynamics II', 'Heat Transfer', 'Mass Transfer I', 'Process Calculations', 'Organic Chemistry'],
  'CH_4th': ['Mass Transfer II', 'Reaction Engineering I', 'Process Control', 'Equipment Design', 'Chemical Plant Utilities', 'Biochemical Engineering'],
  'CH_5th': ['Reaction Engineering II', 'Process Engineering Economics', 'Petroleum Refining', 'Polymer Technology', 'Safety in Chemical Plants', 'Elective I'],
  'CH_6th': ['Pharmaceutical Technology', 'Fertilizer Technology', 'Computer Aided Design', 'Environmental Engineering', 'Nanotechnology', 'Elective II'],
  'CH_7th': ['Industrial Pollution Control', 'Project I', 'Elective III', 'Industrial Training', 'Seminar', 'Plant Design'],
  'CH_8th': ['Project II', 'Internship', 'Elective IV', 'Professional Ethics', 'Entrepreneurship'],

  // ── CSIT ──────────────────────────────────────────────────────────────────
  'CSIT_1st': ['Mathematics I', 'Physics', 'Chemistry', 'Engineering Graphics', 'Basic Electrical Engineering', 'Communication Skills'],
  'CSIT_2nd': ['Mathematics II', 'C Programming', 'Basic Electronics', 'Digital Logic', 'Environmental Science', 'Workshop Practice'],
  'CSIT_3rd': ['Data Structures', 'DBMS', 'Computer Organization', 'OOP with C++', 'Discrete Mathematics', 'Probability'],
  'CSIT_4th': ['Algorithms', 'Operating Systems', 'Computer Networks', 'Software Engineering', 'Web Technologies', 'Microprocessors'],
  'CSIT_5th': ['Machine Learning', 'Information Security', 'Mobile Development', 'Cloud Computing', 'Data Mining', 'Elective I'],
  'CSIT_6th': ['Deep Learning', 'Distributed Systems', 'IoT', 'DevOps', 'Blockchain', 'Elective II'],
  'CSIT_7th': ['Big Data', 'AI Applications', 'Project I', 'Elective III', 'Industrial Training', 'Seminar'],
  'CSIT_8th': ['Project II', 'Internship', 'Elective IV', 'Professional Ethics', 'Entrepreneurship'],
}

/**
 * Get subjects for a given branch + semester
 * Returns array of {value, label} options
 */
export function getSubjects(branch, semester) {
  if (!branch || !semester) return []
  const key = `${branch}_${semester}`
  const subjects = SUBJECTS[key] || []
  return subjects.map((s) => ({ value: s, label: s }))
}

/**
 * Get semesters available for a given year
 */
export function getSemestersByYear(year) {
  return SEMESTER_BY_YEAR[year] || SEMESTER_OPTIONS
}

/**
 * Get branch label from value
 */
export function getBranchLabel(value) {
  return BRANCHES.find((b) => b.value === value)?.label || value
}

// ─── Runtime overrides (admin can edit via Admin Panel → Curriculum) ──────────

/**
 * Get branches - uses admin-saved version from localStorage if available
 */
export function getLiveBranches() {
  try {
    const saved = localStorage.getItem('admin_branches')
    if (saved) return JSON.parse(saved)
  } catch {}
  return BRANCHES
}

/**
 * Get subjects for branch + semester — uses admin-saved subjects if available
 */
export function getLiveSubjects(branch, semester) {
  if (!branch || !semester) return []
  try {
    const saved = localStorage.getItem('admin_subjects')
    const subjectMap = saved ? JSON.parse(saved) : SUBJECTS
    const key = `${branch}_${semester}`
    const list = subjectMap[key] || []
    return list.map((s) => ({ value: s, label: s }))
  } catch {}
  return getSubjects(branch, semester)
}
