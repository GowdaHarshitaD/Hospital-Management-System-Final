const API = "/api/v1/patients";
let patients = [];

document.addEventListener("DOMContentLoaded", () => {
  refreshAll();
  byId("refreshBtn").addEventListener("click", refreshAll);
  byId("addPatientForm").addEventListener("submit", addPatient);
  // Enforce letters and spaces while the user types or pastes (not only on submit).
  ["addPatientName", "editPatientName"].forEach(id => {
    byId(id).addEventListener("input", enforcePatientNameCharacters);
  });
  byId("viewRefreshBtn").addEventListener("click", loadPatients);
  byId("viewSearch").addEventListener("input", renderPatientTable);
  byId("loadEditBtn").addEventListener("click", loadPatientForEdit);
  byId("editPatientSelect").addEventListener("change", clearEditForm);
  byId("editPatientForm").addEventListener("submit", updatePatient);
  byId("previewDeleteBtn").addEventListener("click", previewDelete);
  byId("deletePatientSelect").addEventListener("change", clearDeletePreview);
  byId("confirmDeleteBtn").addEventListener("click", deletePatient);
  byId("admissionReportBtn").addEventListener("click", runAdmissionReport);
  byId("ailmentReportBtn").addEventListener("click", runAilmentReport);
  byId("doctorReportBtn").addEventListener("click", runDoctorReport);
});

function enforcePatientNameCharacters(event) {
  const field = event.currentTarget;
  const start = field.selectionStart;
  const before = field.value;
  // Only English uppercase/lowercase letters and spaces are permitted.
  const cleaned = before.replace(/[^A-Za-z ]/g, "").replace(/^ +/, "").replace(/ {2,}/g, " ");
  if (cleaned !== before) {
    field.value = cleaned;
    const removedBeforeCursor = before.slice(0, start).length - before.slice(0, start).replace(/[^A-Za-z ]/g, "").replace(/^ +/, "").replace(/ {2,}/g, " ").length;
    field.setSelectionRange(Math.max(0, start - removedBeforeCursor), Math.max(0, start - removedBeforeCursor));
  }
}

function byId(id) { return document.getElementById(id); }

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}

function notify(message, type = "success") {
  const box = byId("alertBox");
  box.textContent = message;
  box.className = `alert alert-${type}`;
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.clearTimeout(notify.timer);
  notify.timer = window.setTimeout(() => box.classList.add("d-none"), type === "danger" ? 7000 : 4000);
}

async function refreshAll() {
  await loadPatients();
  await loadMetrics();
  populatePatientSelectors();
}

async function loadPatients() {
  try {
    patients = await request(API);
    renderPatientTable();
    renderRecentPatients();
    byId("totalPatients").textContent = patients.length;
    populatePatientSelectors();
  } catch (error) {
    notify(error.message, "danger");
    byId("patientTableBody").innerHTML = `<tr><td colspan="7" class="empty-cell">${escapeHtml(error.message)}</td></tr>`;
  }
}

function renderPatientTable() {
  const term = byId("viewSearch").value.trim().toLowerCase();
  const filtered = patients.filter(p =>
    [p.patientName, p.ailment, p.assignedDoctor].some(v => String(v || "").toLowerCase().includes(term))
  );
  const body = byId("patientTableBody");
  if (!filtered.length) {
    body.innerHTML = '<tr><td colspan="7" class="empty-cell">No patient records found.</td></tr>';
  } else {
    body.innerHTML = filtered.map(p => `<tr>
      <td><span class="badge rounded-pill text-bg-light">#${p.patientId}</span></td>
      <td class="fw-semibold">${escapeHtml(p.patientName)}</td><td>${p.age}</td>
      <td>${escapeHtml(p.gender)}</td><td>${formatDate(p.admissionDate)}</td>
      <td>${escapeHtml(p.ailment)}</td><td>${escapeHtml(p.assignedDoctor)}</td>
    </tr>`).join("");
  }
  byId("viewCount").textContent = `${filtered.length} of ${patients.length} records`;
}

function renderRecentPatients() {
  const recent = [...patients].sort((a,b) => b.patientId - a.patientId).slice(0, 6);
  byId("recentPatients").innerHTML = recent.length ? recent.map(p => `<tr>
    <td>#${p.patientId}</td><td class="fw-semibold">${escapeHtml(p.patientName)}</td>
    <td>${formatDate(p.admissionDate)}</td><td>${escapeHtml(p.assignedDoctor)}</td>
  </tr>`).join("") : '<tr><td colspan="4" class="empty-cell">No patient records yet.</td></tr>';
}

function populatePatientSelectors() {
  ["editPatientSelect", "deletePatientSelect"].forEach(id => {
    const select = byId(id);
    const selected = select.value;
    select.innerHTML = '<option value="">Choose patient ID - Name</option>' +
      patients.map(p => `<option value="${p.patientId}">#${p.patientId} - ${escapeHtml(p.patientName)}</option>`).join("");
    if (patients.some(p => String(p.patientId) === selected)) select.value = selected;
  });
  // Keep dropdowns as dropdowns while retaining values already present in MySQL.
  ["addAilment", "editAilment"].forEach(id => addExistingDropdownValues(id, patients.map(p => p.ailment)));
  ["addAssignedDoctor", "editAssignedDoctor"].forEach(id => addExistingDropdownValues(id, patients.map(p => p.assignedDoctor)));
}

function addExistingDropdownValues(id, values) {
  const select = byId(id);
  const selected = select.value;
  const existing = new Set(Array.from(select.options).map(option => option.value));
  [...new Set(values.filter(Boolean))].forEach(value => {
    if (!existing.has(value)) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    }
  });
  if (selected) select.value = selected;
}

async function loadMetrics() {
  try {
    const [doctors, ailments] = await Promise.all([
      request(`${API}/reports/metrics/doctors`),
      request(`${API}/reports/metrics/ailments`)
    ]);
    byId("totalDoctors").textContent = doctors.length;
    byId("totalAilments").textContent = ailments.length;
    renderMetrics("doctorMetrics", doctors, "doctor");
    renderMetrics("ailmentMetrics", ailments, "ailment");
  } catch (error) {
    byId("doctorMetrics").textContent = "Metrics unavailable.";
    byId("ailmentMetrics").textContent = "Metrics unavailable.";
  }
}

function renderMetrics(targetId, rows, key) {
  const target = byId(targetId);
  target.innerHTML = rows.length ? rows.map(row => `<div class="metric-row">
    <span>${escapeHtml(row[key])}</span><span class="metric-count">${row.patientCount}</span>
  </div>`).join("") : '<span class="text-muted small">No summary data available.</span>';
}

function getPatientPayload(prefix) {
  const patientName = byId(`${prefix}PatientName`).value.trim();
  const ageText = byId(`${prefix}Age`).value.trim();
  const age = Number(ageText);
  const validName = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
  const gender = document.querySelector(`input[name="${prefix}Gender"]:checked`)?.value || "";

  if (!validName.test(patientName)) {
    throw new Error("Not applicable: patient name can contain English letters and single spaces only.");
  }
  if (!Number.isInteger(age) || ageText === "" || age < 0 || age > 120) {
    throw new Error("Not applicable: age must be a whole number between 0 and 120.");
  }

  const payload = {
    patientName,
    age,
    gender,
    admissionDate: byId(`${prefix}AdmissionDate`).value,
    ailment: byId(`${prefix}Ailment`).value,
    assignedDoctor: byId(`${prefix}AssignedDoctor`).value
  };
  if (!payload.gender || !payload.admissionDate || !payload.ailment || !payload.assignedDoctor) {
    throw new Error("Please complete all required fields.");
  }
  return payload;
}

async function addPatient(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  try {
    const payload = getPatientPayload("add");
    await request(API, { method: "POST", body: JSON.stringify(payload) });
    form.reset();
    notify("Patient added successfully.");
    await refreshAll();
    activateTab("#viewPane");
  } catch (error) { notify(error.message, "danger"); }
}

async function loadPatientForEdit() {
  const id = byId("editPatientSelect").value;
  if (!id) { notify("Please select a patient first.", "warning"); return; }
  try {
    const p = await request(`${API}/${id}`);
    byId("editPatientId").value = p.patientId;
    byId("editPatientName").value = p.patientName;
    byId("editAge").value = p.age;
    const genderRadio = document.querySelector(`input[name="editGender"][value="${p.gender}"]`);
    if (genderRadio) genderRadio.checked = true;
    byId("editAdmissionDate").value = p.admissionDate;
    byId("editAilment").value = p.ailment;
    byId("editAssignedDoctor").value = p.assignedDoctor;
    setEditEnabled(true);
    notify(`Patient #${id} loaded. You can now edit the details.`, "info");
  } catch (error) { notify(error.message, "danger"); }
}

function setEditEnabled(enabled) {
  ["editPatientName","editAge","editAdmissionDate","editAilment","editAssignedDoctor","updatePatientBtn"]
    .forEach(id => byId(id).disabled = !enabled);
  document.querySelectorAll('input[name="editGender"]').forEach(radio => radio.disabled = !enabled);
  byId("editPatientForm").classList.toggle("enabled-form", enabled);
  byId("editPatientForm").classList.toggle("disabled-form", !enabled);
}

function clearEditForm() {
  byId("editPatientForm").reset();
  byId("editPatientId").value = "";
  setEditEnabled(false);
}

async function updatePatient(event) {
  event.preventDefault();
  if (!byId("editPatientForm").reportValidity()) return;
  try {
    const id = byId("editPatientId").value;
    if (!id) throw new Error("Load a patient record before updating.");
    await request(`${API}/${id}`, { method: "PUT", body: JSON.stringify(getPatientPayload("edit")) });
    notify("Patient details updated successfully.");
    await refreshAll();
    activateTab("#viewPane");
  } catch (error) { notify(error.message, "danger"); }
}

function clearDeletePreview() {
  byId("deletePreview").innerHTML = '<div class="preview-placeholder">Click “View Details” to review this patient record.</div>';
  byId("confirmDeleteBtn").disabled = true;
}

async function previewDelete() {
  const id = byId("deletePatientSelect").value;
  if (!id) { notify("Please select a patient first.", "warning"); return; }
  try {
    const p = await request(`${API}/${id}`);
    byId("deletePreview").innerHTML = `<div class="preview-grid">
      ${previewItem("Patient ID", `#${p.patientId}`)}
      ${previewItem("Patient Name", p.patientName)}
      ${previewItem("Age / Gender", `${p.age} / ${p.gender}`)}
      ${previewItem("Admission Date", formatDate(p.admissionDate))}
      ${previewItem("Ailment", p.ailment)}
      ${previewItem("Assigned Doctor", p.assignedDoctor)}
    </div>`;
    byId("confirmDeleteBtn").disabled = false;
  } catch (error) { notify(error.message, "danger"); }
}

function previewItem(label, value) {
  return `<div class="preview-item"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`;
}

async function deletePatient() {
  const id = byId("deletePatientSelect").value;
  if (!id) return;
  const p = patients.find(item => String(item.patientId) === id);
  if (!window.confirm(`Permanently delete patient ${p ? p.patientName : "#" + id}?`)) return;
  try {
    await request(`${API}/${id}`, { method: "DELETE" });
    notify("Patient record deleted successfully.");
    byId("deletePatientSelect").value = "";
    clearDeletePreview();
    await refreshAll();
  } catch (error) { notify(error.message, "danger"); }
}

async function runAdmissionReport() {
  const start = byId("reportStart").value;
  const end = byId("reportEnd").value;
  if (!start || !end) { notify("Select both admission dates.", "warning"); return; }
  if (start > end) { notify("Start date must be on or before end date.", "warning"); return; }
  const params = new URLSearchParams({ start, end });
  await showReport(`${API}/reports/admissions?${params.toString()}`);
}

async function runAilmentReport() {
  const ailment = byId("reportAilment").value.trim();
  if (!ailment) { notify("Enter an ailment keyword.", "warning"); return; }
  await showReport(`${API}/reports/ailment?${new URLSearchParams({ ailment }).toString()}`);
}

async function runDoctorReport() {
  const doctor = byId("reportDoctor").value.trim();
  if (!doctor) { notify("Enter a doctor name.", "warning"); return; }
  await showReport(`${API}/reports/doctor?${new URLSearchParams({ doctor }).toString()}`);
}

async function showReport(url) {
  try {
    const rows = await request(url);
    byId("reportTableBody").innerHTML = rows.length ? rows.map(p => `<tr>
      <td>#${p.patientId}</td><td class="fw-semibold">${escapeHtml(p.patientName)}</td>
      <td>${p.age}</td><td>${escapeHtml(p.gender)}</td><td>${formatDate(p.admissionDate)}</td>
      <td>${escapeHtml(p.ailment)}</td><td>${escapeHtml(p.assignedDoctor)}</td>
    </tr>`).join("") : '<tr><td colspan="7" class="empty-cell">No matching patients found.</td></tr>';
    byId("reportResultCount").textContent = `${rows.length} patient(s) found`;
  } catch (error) {
    byId("reportTableBody").innerHTML = `<tr><td colspan="7" class="empty-cell">${escapeHtml(error.message)}</td></tr>`;
    byId("reportResultCount").textContent = "Report could not be loaded";
    notify(error.message, "danger");
  }
}

function activateTab(selector) {
  const trigger = document.querySelector(`[data-bs-target="${selector}"]`);
  if (trigger) bootstrap.Tab.getOrCreateInstance(trigger).show();
}

function formatDate(value) {
  if (!value) return "";
  const parts = String(value).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  })[c]);
}
