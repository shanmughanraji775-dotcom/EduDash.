/* =========================================================
   EduDash Pro v2.0 — Full Feature Script
   ========================================================= */

// ======= DATA LAYER =======
let students   = JSON.parse(localStorage.getItem('students'))   || [];
let courses    = JSON.parse(localStorage.getItem('courses'))    || [];
let notifs     = JSON.parse(localStorage.getItem('notifs'))     || [];
let appSettings= JSON.parse(localStorage.getItem('appSettings'))|| { theme:'dark', accent:'#6366f1' };

// ======= STATE =======
let editingStudentId = null;
let editingCourseId  = null;
let currentPage  = 1;
let rowsPerPage  = 10;
let currentSort  = { column: null, direction: 'asc' };
let selectedIds  = new Set();
let filteredCache= [];

// ======= DOM CACHE =======
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// Student DOM
const studentTableBody = $('#studentTableBody');
const emptyState       = $('#emptyState');
const studentModal     = $('#studentModal');
const studentForm      = $('#studentForm');
const modalTitle       = $('#modalTitle');
const searchInput      = $('#searchInput');
const filterDept       = $('#filterDept');
const btnOpenAdd       = $('#openAddModalBtn');
const btnCloseModal    = $('#closeModalBtn');
const btnCancelModal   = $('#cancelModalBtn');
const btnExportCsv     = $('#exportCsvBtn');
const btnBulkDelete    = $('#bulkDeleteBtn');
const selectAllCb      = $('#selectAllCheckbox');
const selectedCountEl  = $('#selectedCount');
const paginationCtrl   = $('#paginationControls');
const rowsPerPageSel   = $('#rowsPerPage');
const prevPageBtn      = $('#prevPageBtn');
const nextPageBtn      = $('#nextPageBtn');
const pageInfoEl       = $('#pageInfo');

// Course DOM
const courseTableBody   = $('#courseTableBody');
const courseEmptyState  = $('#courseEmptyState');
const courseModal       = $('#courseModal');
const courseForm        = $('#courseForm');
const courseModalTitle  = $('#courseModalTitle');
const btnOpenAddCourse  = $('#openAddCourseBtn');
const btnCloseCourseM   = $('#closeCourseModalBtn');
const btnCancelCourseM  = $('#cancelCourseModalBtn');

// Theme & Notif
const themeToggle = $('#themeToggle');
const notifBtn    = $('#notifBtn');
const notifPanel  = $('#notifPanel');
const notifBody   = $('#notifBody');
const closeNotif  = $('#closeNotifBtn');
const notifBadge  = $('#notifBadge');
const menuToggle  = $('#menuToggle');
const sidebar     = $('#sidebar');

// ======= UTILITY FUNCTIONS =======
function save(key, data) { localStorage.setItem(key, JSON.stringify(data)); }

function showToast(message, type = 'success') {
  const c = $('#toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i><span>${message}</span>`;
  c.appendChild(t);
  setTimeout(() => { t.style.animation = 'fadeOut 0.4s forwards'; setTimeout(() => t.remove(), 400); }, 3000);
}

function addNotification(text) {
  const n = { text, time: new Date().toLocaleString() };
  notifs.unshift(n);
  if (notifs.length > 50) notifs.pop();
  save('notifs', notifs);
  renderNotifications();
}

function renderNotifications() {
  const unread = notifs.length;
  notifBadge.textContent = unread > 9 ? '9+' : unread;
  notifBadge.style.display = unread === 0 ? 'none' : 'flex';
  if (unread === 0) {
    notifBody.innerHTML = '<p class="notif-empty">No notifications yet.</p>';
  } else {
    notifBody.innerHTML = notifs.slice(0, 20).map(n =>
      `<div class="notif-item"><div>${n.text}</div><div class="notif-time">${n.time}</div></div>`
    ).join('');
  }
}

// Chart color map
const DEPT_COLORS = { CS:'#6366f1', IT:'#8b5cf6', ECE:'#10b981', MECH:'#f59e0b', CIVIL:'#ef4444' };
const DEPT_NAMES  = { CS:'Computer Science', IT:'Information Tech', ECE:'Electronics', MECH:'Mechanical', CIVIL:'Civil' };

// ======= 1. PAGE NAVIGATION =======
$$('.nav-links li').forEach(li => {
  li.addEventListener('click', (e) => {
    e.preventDefault();
    const page = li.getAttribute('data-page');
    $$('.nav-links li').forEach(l => l.classList.remove('active'));
    li.classList.add('active');
    $$('.page').forEach(p => p.classList.remove('active'));
    $(`#page-${page}`).classList.add('active');

    // Show/hide topbar elements based on page
    if (page === 'students') {
      $('#globalSearchBox').style.display = 'flex';
      btnExportCsv.style.display = 'inline-flex';
      btnOpenAdd.style.display = 'inline-flex';
    } else {
      $('#globalSearchBox').style.display = 'none';
      btnExportCsv.style.display = 'none';
      btnOpenAdd.style.display = 'none';
    }

    // Refresh data for relevant pages
    if (page === 'analytics') renderAnalyticsPage();
    if (page === 'courses')   renderCoursesPage();
    if (page === 'settings')  refreshSettingsPage();

    // Mobile: close sidebar
    sidebar.classList.remove('open');
  });
});

// Mobile hamburger
menuToggle.addEventListener('click', () => sidebar.classList.toggle('open'));

// ======= 2. STUDENT CRUD =======
function openStudentModal(edit = false) { studentModal.classList.add('active'); modalTitle.textContent = edit ? 'Edit Student' : 'Add New Student'; }
function closeStudentModal() { studentModal.classList.remove('active'); studentForm.reset(); editingStudentId = null; $('#regNo').readOnly = false; }
btnOpenAdd.addEventListener('click', () => openStudentModal(false));
btnCloseModal.addEventListener('click', closeStudentModal);
btnCancelModal.addEventListener('click', closeStudentModal);

studentForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = {
    id: editingStudentId || Date.now().toString(),
    regNo: $('#regNo').value.trim().toUpperCase(),
    name:  $('#name').value.trim(),
    dept:  $('#dept').value,
    year:  $('#year').value,
    marks: parseFloat($('#marks').value)
  };
  if (students.some(s => s.regNo === data.regNo && s.id !== data.id)) { showToast('Reg No already exists!', 'error'); return; }
  if (editingStudentId) {
    const i = students.findIndex(s => s.id === editingStudentId);
    if (i !== -1) students[i] = data;
    showToast('Student updated successfully.');
    addNotification(`Updated student: ${data.name} (${data.regNo})`);
  } else {
    students.push(data);
    showToast('Student added successfully.');
    addNotification(`New student added: ${data.name} (${data.regNo})`);
  }
  save('students', students);
  closeStudentModal();
  refreshStudentsPage();
});

window.editStudent = function(id) {
  const s = students.find(x => x.id === id);
  if (!s) return;
  editingStudentId = id;
  $('#regNo').value = s.regNo; $('#regNo').readOnly = true;
  $('#name').value = s.name;
  $('#dept').value = s.dept;
  $('#year').value = s.year;
  $('#marks').value = s.marks;
  openStudentModal(true);
};

window.deleteStudent = function(id) {
  if (!confirm('Delete this student record permanently?')) return;
  const s = students.find(x => x.id === id);
  students = students.filter(x => x.id !== id);
  selectedIds.delete(id);
  save('students', students);
  showToast('Student deleted.');
  if (s) addNotification(`Deleted student: ${s.name} (${s.regNo})`);
  refreshStudentsPage();
};

// ======= 3. STUDENT TABLE PIPELINE =======
function refreshStudentsPage() {
  // Filter
  const term = searchInput.value.toLowerCase();
  const dept = filterDept.value;
  filteredCache = students.filter(s => {
    const mS = s.name.toLowerCase().includes(term) || s.regNo.toLowerCase().includes(term);
    const mD = dept === '' || s.dept === dept;
    return mS && mD;
  });
  // Sort
  if (currentSort.column) {
    filteredCache.sort((a, b) => {
      let vA = a[currentSort.column], vB = b[currentSort.column];
      if (typeof vA === 'string') { vA = vA.toLowerCase(); vB = vB.toLowerCase(); }
      if (vA < vB) return currentSort.direction === 'asc' ? -1 : 1;
      if (vA > vB) return currentSort.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }
  // Stats
  updateStudentStats();
  renderStudentCharts();

  if (filteredCache.length === 0) {
    emptyState.classList.remove('hidden');
    $('.table-responsive').classList.add('hidden');
    paginationCtrl.style.display = 'none';
  } else {
    emptyState.classList.add('hidden');
    $('.table-responsive').classList.remove('hidden');
    paginationCtrl.style.display = 'flex';
    const totalPages = Math.ceil(filteredCache.length / rowsPerPage) || 1;
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * rowsPerPage;
    const pageData = filteredCache.slice(start, start + rowsPerPage);
    renderStudentRows(pageData);
    pageInfoEl.textContent = `Page ${currentPage} of ${totalPages}`;
    prevPageBtn.disabled = currentPage <= 1;
    nextPageBtn.disabled = currentPage >= totalPages;
  }
  updateBulkUI();
}

function renderStudentRows(data) {
  studentTableBody.innerHTML = '';
  data.forEach(s => {
    const tr = document.createElement('tr');
    if (selectedIds.has(s.id)) tr.classList.add('selected');
    const bgColor = DEPT_COLORS[s.dept] || '#6366f1';
    const markColor = s.marks >= 75 ? 'var(--success)' : s.marks >= 50 ? 'var(--warning)' : 'var(--danger)';
    tr.innerHTML = `
      <td><input type="checkbox" class="row-cb" data-id="${s.id}" ${selectedIds.has(s.id)?'checked':''}></td>
      <td><strong>${s.regNo}</strong></td>
      <td><div style="display:flex;align-items:center;gap:10px;"><div class="avatar" style="background:${bgColor};">${s.name.charAt(0).toUpperCase()}</div><span>${s.name}</span></div></td>
      <td><span class="badge badge-${s.dept.toLowerCase()}">${s.dept}</span></td>
      <td>Year ${s.year}</td>
      <td><div class="marks-bar"><div class="marks-track"><div class="marks-fill" style="width:${s.marks}%;background:${markColor};"></div></div><span style="font-size:0.82rem;font-weight:500;">${s.marks}%</span></div></td>
      <td><div class="action-btns"><button class="action-btn edit-btn" onclick="editStudent('${s.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button><button class="action-btn delete-btn" onclick="deleteStudent('${s.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button></div></td>
    `;
    studentTableBody.appendChild(tr);
  });
  $$('.row-cb').forEach(cb => cb.addEventListener('change', (e) => {
    const id = e.target.dataset.id;
    e.target.checked ? selectedIds.add(id) : selectedIds.delete(id);
    e.target.closest('tr').classList.toggle('selected', e.target.checked);
    updateBulkUI();
  }));
  const allChecked = data.length > 0 && data.every(s => selectedIds.has(s.id));
  selectAllCb.checked = allChecked;
}

function updateStudentStats() {
  $('#totalStudentsStat').textContent = students.length;
  const depts = new Set(students.map(s => s.dept));
  $('#departmentsCountStat').textContent = depts.size;
  if (students.length === 0) {
    $('#averageMarksStat').textContent = '0%';
    $('#topperStat').textContent = '—';
  } else {
    const avg = students.reduce((s, x) => s + x.marks, 0) / students.length;
    $('#averageMarksStat').textContent = `${avg.toFixed(1)}%`;
    const topper = students.reduce((a, b) => a.marks > b.marks ? a : b);
    $('#topperStat').textContent = topper.name;
  }
}

// ======= 4. STUDENT CHARTS (mini) =======
let pieChart = null, barChart = null;
function renderStudentCharts() {
  const section = $('#chartsSection');
  if (students.length === 0) { section.style.display = 'none'; return; }
  section.style.display = 'grid';
  const deptCounts = {}, deptMarks = {};
  students.forEach(s => { deptCounts[s.dept] = (deptCounts[s.dept]||0)+1; deptMarks[s.dept] = (deptMarks[s.dept]||0)+s.marks; });
  const labels = Object.keys(deptCounts);
  const colors = labels.map(l => DEPT_COLORS[l] || '#94a3b8');
  const isLight = document.body.classList.contains('light-mode');
  Chart.defaults.color = isLight ? '#6b7280' : '#7c879a';

  if (pieChart) pieChart.destroy();
  pieChart = new Chart($('#deptPieChart'), {
    type:'doughnut',
    data:{ labels:labels.map(l=>DEPT_NAMES[l]||l), datasets:[{ data:Object.values(deptCounts), backgroundColor:colors, borderWidth:0 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'right', labels:{ boxWidth:12, padding:12 } } } }
  });
  if (barChart) barChart.destroy();
  barChart = new Chart($('#marksBarChart'), {
    type:'bar',
    data:{ labels:labels.map(l=>DEPT_NAMES[l]||l), datasets:[{ label:'Avg Marks', data:labels.map(l=>(deptMarks[l]/deptCounts[l]).toFixed(1)), backgroundColor:colors, borderRadius:6 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, max:100 } } }
  });
}

// ======= 5. SORTING =======
$$('th.sortable').forEach(th => {
  th.addEventListener('click', () => {
    const col = th.dataset.sort;
    if (currentSort.column === col) currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    else { currentSort.column = col; currentSort.direction = 'asc'; }
    $$('th.sortable').forEach(t => { t.classList.remove('active'); t.querySelector('i').className = 'fa-solid fa-sort'; });
    th.classList.add('active');
    th.querySelector('i').className = currentSort.direction === 'asc' ? 'fa-solid fa-sort-up' : 'fa-solid fa-sort-down';
    refreshStudentsPage();
  });
});

// ======= 6. PAGINATION =======
rowsPerPageSel.addEventListener('change', (e) => { rowsPerPage = parseInt(e.target.value); currentPage = 1; refreshStudentsPage(); });
prevPageBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; refreshStudentsPage(); } });
nextPageBtn.addEventListener('click', () => { const max = Math.ceil(filteredCache.length / rowsPerPage); if (currentPage < max) { currentPage++; refreshStudentsPage(); } });

// ======= 7. BULK & SELECT ALL =======
selectAllCb.addEventListener('change', (e) => {
  const start = (currentPage-1)*rowsPerPage;
  const view = filteredCache.slice(start, start+rowsPerPage);
  view.forEach(s => e.target.checked ? selectedIds.add(s.id) : selectedIds.delete(s.id));
  refreshStudentsPage();
});
function updateBulkUI() {
  selectedCountEl.textContent = selectedIds.size;
  selectedIds.size > 0 ? btnBulkDelete.classList.remove('hidden') : btnBulkDelete.classList.add('hidden');
}
btnBulkDelete.addEventListener('click', () => {
  if (!confirm(`Delete ${selectedIds.size} selected records?`)) return;
  students = students.filter(s => !selectedIds.has(s.id));
  selectedIds.clear();
  save('students', students);
  showToast('Bulk delete completed.');
  addNotification(`Bulk deleted ${selectedIds.size || 'multiple'} students`);
  refreshStudentsPage();
});

// ======= 8. SEARCH & FILTER =======
searchInput.addEventListener('input', () => { currentPage = 1; refreshStudentsPage(); });
filterDept.addEventListener('change', () => { currentPage = 1; refreshStudentsPage(); });

// ======= 9. EXPORT CSV =======
btnExportCsv.addEventListener('click', () => {
  const dataToExport = filteredCache.length > 0 ? filteredCache : students;
  if (dataToExport.length === 0) { showToast('No data to export!', 'error'); return; }
  const rows = [['Reg No','Name','Department','Year','Marks (%)']];
  dataToExport.forEach(s => rows.push([s.regNo, `"${s.name}"`, s.dept, s.year, s.marks]));
  const csvContent = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `students_export_${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
  showToast('CSV exported successfully!');
  addNotification('Exported student data to CSV');
});

// ======= 10. COURSE CRUD =======
function openCourseModal(edit = false) { courseModal.classList.add('active'); courseModalTitle.textContent = edit ? 'Edit Course' : 'Add New Course'; }
function closeCourseModal() { courseModal.classList.remove('active'); courseForm.reset(); editingCourseId = null; }
btnOpenAddCourse.addEventListener('click', () => openCourseModal(false));
btnCloseCourseM.addEventListener('click', closeCourseModal);
btnCancelCourseM.addEventListener('click', closeCourseModal);

courseForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = {
    id: editingCourseId || Date.now().toString(),
    code:       $('#courseCode').value.trim().toUpperCase(),
    name:       $('#courseName').value.trim(),
    dept:       $('#courseDept').value,
    credits:    parseInt($('#courseCredits').value),
    instructor: $('#courseInstructor').value.trim()
  };
  if (courses.some(c => c.code === data.code && c.id !== data.id)) { showToast('Course code already exists!', 'error'); return; }
  if (editingCourseId) {
    const i = courses.findIndex(c => c.id === editingCourseId);
    if (i !== -1) courses[i] = data;
    showToast('Course updated.');
    addNotification(`Updated course: ${data.name}`);
  } else {
    courses.push(data);
    showToast('Course added.');
    addNotification(`New course added: ${data.name} (${data.code})`);
  }
  save('courses', courses);
  closeCourseModal();
  renderCoursesPage();
});

window.editCourse = function(id) {
  const c = courses.find(x => x.id === id);
  if (!c) return;
  editingCourseId = id;
  $('#courseCode').value = c.code;
  $('#courseName').value = c.name;
  $('#courseDept').value = c.dept;
  $('#courseCredits').value = c.credits;
  $('#courseInstructor').value = c.instructor;
  openCourseModal(true);
};
window.deleteCourse = function(id) {
  if (!confirm('Delete this course permanently?')) return;
  const c = courses.find(x => x.id === id);
  courses = courses.filter(x => x.id !== id);
  save('courses', courses);
  showToast('Course deleted.');
  if (c) addNotification(`Deleted course: ${c.name}`);
  renderCoursesPage();
};

function renderCoursesPage() {
  courseTableBody.innerHTML = '';
  $('#totalCoursesStat').textContent = courses.length;
  $('#totalCreditsStat').textContent = courses.reduce((s, c) => s + c.credits, 0);

  if (courses.length === 0) {
    courseEmptyState.classList.remove('hidden');
    courseEmptyState.previousElementSibling.classList.add('hidden');
  } else {
    courseEmptyState.classList.add('hidden');
    courseEmptyState.previousElementSibling.classList.remove('hidden');
    courses.forEach(c => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${c.code}</strong></td>
        <td>${c.name}</td>
        <td><span class="badge badge-${c.dept.toLowerCase()}">${c.dept}</span></td>
        <td>${c.credits}</td>
        <td>${c.instructor}</td>
        <td><div class="action-btns"><button class="action-btn edit-btn" onclick="editCourse('${c.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button><button class="action-btn delete-btn" onclick="deleteCourse('${c.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button></div></td>
      `;
      courseTableBody.appendChild(tr);
    });
  }
}

// ======= 11. ANALYTICS PAGE =======
let anPie = null, anBar = null, anLine = null, anHist = null;
function renderAnalyticsPage() {
  // Stats
  $('#anTotalStudents').textContent = students.length;
  if (students.length === 0) {
    $('#anPassRate').textContent = '0%';
    $('#anHighest').textContent = '0';
    $('#anLowest').textContent = '0';
    [anPie, anBar, anLine, anHist].forEach(c => { if (c) c.destroy(); });
    return;
  }
  const passCount = students.filter(s => s.marks >= 50).length;
  $('#anPassRate').textContent = `${((passCount / students.length) * 100).toFixed(1)}%`;
  const highest = Math.max(...students.map(s => s.marks));
  const lowest  = Math.min(...students.map(s => s.marks));
  $('#anHighest').textContent = highest;
  $('#anLowest').textContent  = lowest;

  const isLight = document.body.classList.contains('light-mode');
  Chart.defaults.color = isLight ? '#6b7280' : '#7c879a';

  // Dept Pie
  const deptCounts = {};
  students.forEach(s => deptCounts[s.dept] = (deptCounts[s.dept]||0)+1);
  const dLabels = Object.keys(deptCounts);
  if (anPie) anPie.destroy();
  anPie = new Chart($('#anDeptPie'), {
    type:'doughnut',
    data:{ labels:dLabels.map(l=>DEPT_NAMES[l]||l), datasets:[{ data:Object.values(deptCounts), backgroundColor:dLabels.map(l=>DEPT_COLORS[l]||'#cbd5e1'), borderWidth:0 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'right', labels:{ boxWidth:12 } } } }
  });

  // Performance Distribution (Distinction/First/Second/Pass/Fail)
  const dist = { 'Distinction (≥75)':0, 'First Class (60-74)':0, 'Second Class (50-59)':0, 'Pass (35-49)':0, 'Fail (<35)':0 };
  students.forEach(s => {
    if (s.marks >= 75) dist['Distinction (≥75)']++;
    else if (s.marks >= 60) dist['First Class (60-74)']++;
    else if (s.marks >= 50) dist['Second Class (50-59)']++;
    else if (s.marks >= 35) dist['Pass (35-49)']++;
    else dist['Fail (<35)']++;
  });
  if (anBar) anBar.destroy();
  anBar = new Chart($('#anPerfBar'), {
    type:'bar',
    data:{ labels:Object.keys(dist), datasets:[{ label:'Students', data:Object.values(dist), backgroundColor:['#10b981','#6366f1','#3b82f6','#f59e0b','#ef4444'], borderRadius:6 }] },
    options:{ responsive:true, maintainAspectRatio:false, indexAxis:'y', plugins:{ legend:{ display:false } } }
  });

  // Year-wise Enrollment
  const yearCounts = {};
  students.forEach(s => yearCounts[s.year] = (yearCounts[s.year]||0)+1);
  const yLabels = ['1','2','3','4'];
  if (anLine) anLine.destroy();
  anLine = new Chart($('#anYearLine'), {
    type:'line',
    data:{
      labels:yLabels.map(y=>`Year ${y}`),
      datasets:[{
        label:'Students', data:yLabels.map(y=>yearCounts[y]||0),
        borderColor:'#6366f1', backgroundColor:'rgba(99,102,241,0.1)', fill:true, tension:0.4,
        pointBackgroundColor:'#6366f1', pointRadius:5
      }]
    },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, ticks:{ stepSize:1 } } } }
  });

  // Marks Histogram
  const bins = ['0-10','11-20','21-30','31-40','41-50','51-60','61-70','71-80','81-90','91-100'];
  const binCounts = new Array(10).fill(0);
  students.forEach(s => { const i = Math.min(Math.floor(s.marks / 10), 9); binCounts[i]++; });
  if (anHist) anHist.destroy();
  anHist = new Chart($('#anMarksHist'), {
    type:'bar',
    data:{ labels:bins, datasets:[{ label:'Count', data:binCounts, backgroundColor:'rgba(99,102,241,0.6)', borderRadius:4 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, ticks:{ stepSize:1 } } } }
  });
}

// ======= 12. SETTINGS PAGE =======
function refreshSettingsPage() {
  $('#settingRecordCount').textContent = `${students.length} records`;
  $('#settingCourseCount').textContent  = `${courses.length} records`;
  // Sync theme select
  const isLight = document.body.classList.contains('light-mode');
  $('#settingTheme').value = isLight ? 'light' : 'dark';
}

// Theme dropdown in settings
$('#settingTheme').addEventListener('change', (e) => {
  if (e.target.value === 'light') document.body.classList.add('light-mode');
  else document.body.classList.remove('light-mode');
  appSettings.theme = e.target.value;
  save('appSettings', appSettings);
  updateThemeIcon();
  renderStudentCharts();
});

// Accent color swatches
$$('#accentSwatches .swatch').forEach(sw => {
  sw.addEventListener('click', () => {
    $$('#accentSwatches .swatch').forEach(s => s.classList.remove('active'));
    sw.classList.add('active');
    const color = sw.dataset.color;
    document.documentElement.style.setProperty('--primary', color);
    document.documentElement.style.setProperty('--primary-glow', color + '40');
    appSettings.accent = color;
    save('appSettings', appSettings);
    showToast('Accent color changed!');
  });
});

// Export all data (JSON)
$('#settingExportAll').addEventListener('click', () => {
  const allData = { students, courses, exportDate: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(allData, null, 2)], { type:'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `edudash_backup_${Date.now()}.json`;
  document.body.appendChild(link); link.click(); document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
  showToast('Full data backup exported!');
  addNotification('Data backup exported as JSON');
});

// Import data (JSON)
$('#settingImportData').addEventListener('click', () => $('#importFileInput').click());
$('#importFileInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (data.students) { students = data.students; save('students', students); }
      if (data.courses)  { courses = data.courses; save('courses', courses); }
      showToast('Data imported successfully!');
      addNotification('Data imported from JSON backup');
      refreshStudentsPage();
      renderCoursesPage();
      refreshSettingsPage();
    } catch { showToast('Invalid JSON file!', 'error'); }
  };
  reader.readAsText(file);
  e.target.value = ''; // reset file input
});

// Clear all data
$('#settingClearAll').addEventListener('click', () => {
  if (!confirm('This will permanently erase ALL student and course data. Continue?')) return;
  students = []; courses = []; notifs = [];
  save('students', students); save('courses', courses); save('notifs', notifs);
  showToast('All data cleared.');
  addNotification('All data was cleared.');
  refreshStudentsPage();
  renderCoursesPage();
  refreshSettingsPage();
  renderNotifications();
});

// ======= 13. THEME TOGGLE (TOPBAR) =======
function updateThemeIcon() {
  const icon = themeToggle.querySelector('i');
  if (document.body.classList.contains('light-mode')) { icon.className = 'fa-regular fa-sun'; }
  else { icon.className = 'fa-regular fa-moon'; }
}
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('light-mode');
  appSettings.theme = document.body.classList.contains('light-mode') ? 'light' : 'dark';
  save('appSettings', appSettings);
  updateThemeIcon();
  renderStudentCharts(); // refresh chart colors
});

// ======= 14. NOTIFICATION PANEL =======
notifBtn.addEventListener('click', () => notifPanel.classList.toggle('open'));
closeNotif.addEventListener('click', () => notifPanel.classList.remove('open'));

// ======= INIT ON PAGE LOAD =======
(function init() {
  // Apply saved theme
  if (appSettings.theme === 'light') document.body.classList.add('light-mode');
  updateThemeIcon();
  // Apply saved accent
  if (appSettings.accent) {
    document.documentElement.style.setProperty('--primary', appSettings.accent);
    document.documentElement.style.setProperty('--primary-glow', appSettings.accent + '40');
    $$('#accentSwatches .swatch').forEach(sw => {
      sw.classList.toggle('active', sw.dataset.color === appSettings.accent);
    });
  }
  renderNotifications();
  refreshStudentsPage();
  renderCoursesPage();
})();
