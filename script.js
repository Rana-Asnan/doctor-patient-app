const API_BASE_URL = "http://127.0.0.1:8000";
const TOKEN_KEY = "doctor_jwt_token";

let patients = [];
let isEditing = false;
let editingPatientId = null;
let currentAuthSection = "login";

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const resp = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  const contentType = resp.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await resp.json().catch(() => null);
  } else {
    data = await resp.text().catch(() => null);
  }

  if (!resp.ok) {
    if (resp.status === 401 || resp.status === 403) {
      clearToken();
      showPage("login");
      throw new Error("Session expired. Please log in again.");
    }

    const message =
      (data && (data.detail || data.message || JSON.stringify(data))) ||
      `Request failed with status ${resp.status}`;
    throw new Error(message);
  }

  return data;
}

function showPage(page) {
  const loginPage = document.getElementById("loginPage");
  const dashboardPage = document.getElementById("dashboardPage");
  const logoutBtn = document.getElementById("logoutBtn");

  if (page === "login") {
    loginPage.classList.remove("hidden");
    dashboardPage.classList.add("hidden");
    logoutBtn.classList.add("hidden");
  } else {
    loginPage.classList.add("hidden");
    dashboardPage.classList.remove("hidden");
    logoutBtn.classList.remove("hidden");
  }
}

function showAuthSection(section) {
  currentAuthSection = section;
  const loginSection = document.getElementById("loginSection");
  const registerSection = document.getElementById("registerSection");
  const loginTabBtn = document.getElementById("loginTabBtn");
  const registerTabBtn = document.getElementById("registerTabBtn");

  if (!loginSection || !registerSection || !loginTabBtn || !registerTabBtn) {
    return;
  }

  if (section === "login") {
    loginSection.classList.remove("hidden");
    registerSection.classList.add("hidden");
    loginTabBtn.classList.add("auth-tab-active");
    registerTabBtn.classList.remove("auth-tab-active");
  } else {
    loginSection.classList.add("hidden");
    registerSection.classList.remove("hidden");
    loginTabBtn.classList.remove("auth-tab-active");
    registerTabBtn.classList.add("auth-tab-active");
  }
}

function updatePatientsTable() {
  const tbody = document.getElementById("patientsTableBody");
  const emptyState = document.getElementById("patientsEmptyState");
  const countEl = document.getElementById("patientCount");

  const searchValue = document
    .getElementById("searchInput")
    .value.trim()
    .toLowerCase();
  const diseaseFilter = document.getElementById("diseaseFilter").value;

  let filtered = patients.slice();

  if (searchValue) {
    filtered = filtered.filter((p) =>
      (p.name || "").toLowerCase().includes(searchValue)
    );
  }

  if (diseaseFilter) {
    filtered = filtered.filter((p) => p.disease === diseaseFilter);
  }

  tbody.innerHTML = "";

  if (filtered.length === 0) {
    emptyState.classList.remove("hidden");
  } else {
    emptyState.classList.add("hidden");
  }

  countEl.textContent = filtered.length.toString();

  for (const patient of filtered) {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${patient.id ?? ""}</td>
      <td>${patient.name ?? ""}</td>
      <td>${patient.age ?? ""}</td>
      <td>${patient.disease ?? ""}</td>
      <td>${patient.city ?? ""}</td>
      <td>${patient.contact ?? patient.contact_number ?? patient.contactNumber ?? ""}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-ghost btn-sm" data-action="edit" data-id="${patient.id}">Edit</button>
          <button class="btn btn-danger btn-sm" data-action="delete" data-id="${patient.id}">Delete</button>
        </div>
      </td>
    `;

    tbody.appendChild(tr);
  }

  updateDiseaseFilterOptions();
}

function updateDiseaseFilterOptions() {
  const select = document.getElementById("diseaseFilter");
  const currentValue = select.value;

  const diseases = Array.from(
    new Set(
      patients
        .map((p) => p.disease)
        .filter((d) => typeof d === "string" && d.trim().length > 0)
    )
  ).sort((a, b) => a.localeCompare(b));

  select.innerHTML = `<option value="">All diseases</option>`;
  diseases.forEach((d) => {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    select.appendChild(opt);
  });

  if (currentValue && diseases.includes(currentValue)) {
    select.value = currentValue;
  }
}

function fillPatientForm(patient) {
  document.getElementById("patientId").value = patient.id ?? "";
  document.getElementById("patientName").value = patient.name ?? "";
  document.getElementById("patientAge").value = patient.age ?? "";
  document.getElementById("patientDisease").value = patient.disease ?? "";
  document.getElementById("patientHeight").value = patient.height ?? "";
  document.getElementById("patientWeight").value = patient.weight ?? "";
  document.getElementById("patientCity").value = patient.city ?? "";
  document.getElementById("patientContact").value =
    patient.contact ?? patient.contact_number ?? patient.contactNumber ?? "";

  isEditing = true;
  editingPatientId = patient.id;
  document.getElementById("patientFormTitle").textContent = "Edit Patient";
  document.getElementById("savePatientBtn").textContent = "Update Patient";
  document.getElementById("resetFormBtn").classList.remove("hidden");
}

function resetPatientForm() {
  document.getElementById("patientForm").reset();
  isEditing = false;
  editingPatientId = null;
  document.getElementById("patientFormTitle").textContent = "Add New Patient";
  document.getElementById("savePatientBtn").textContent = "Save Patient";
  document.getElementById("resetFormBtn").classList.add("hidden");
  document.getElementById("patientFormMessage").textContent = "";
}

async function loadPatients() {
  try {
    const data = await apiRequest("/patients", { method: "GET" });
    if (Array.isArray(data)) {
      // map and normalize fields so the UI can handle different backend shapes
      patients = data.map((p) => ({
        ...p,
        id: p.id ?? p._id ?? p.patient_id ?? p.patientId ?? p.id,
        name: p.name ?? p.full_name ?? p.patient_name ?? p.name,
        age: p.age ?? p.Age ?? null,
        disease: p.disease ?? p.condition ?? p.hint ?? p.disease,
        height: p.height ?? p.ht ?? null,
        weight: p.weight ?? p.wt ?? null,
        city: p.city ?? p.town ?? p.city,
        contact: p.contact ?? p.contact_number ?? p.contactNumber ?? "",
        contact_number: p.contact_number ?? p.contact ?? p.contactNumber ?? "",
      }));
    } else if (data && Array.isArray(data.items)) {
      patients = data.items.map((p) => ({
        ...p,
        contact: p.contact ?? p.contact_number ?? p.contactNumber ?? "",
        contact_number: p.contact_number ?? p.contact ?? p.contactNumber ?? "",
      }));
    } else {
      patients = [];
    }
    updatePatientsTable();
  } catch (err) {
    console.error("Failed to load patients:", err);
    patients = [];
    updatePatientsTable();
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const errorEl = document.getElementById("loginError");
  errorEl.textContent = "";
  errorEl.classList.add("hidden");

  try {
    const data = await apiRequest("/user/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    const token =
      data &&
      (data.access_token || data.token || data.jwt || data["accessToken"]);

    if (!token) {
      throw new Error("No token found in login response.");
    }

    setToken(token);
    (event.target).reset();
    showPage("dashboard");
    await loadPatients();
  } catch (err) {
    errorEl.textContent = err.message || "Login failed.";
    errorEl.classList.remove("hidden");
  }
}

async function handleRegister(event) {
  event.preventDefault();

  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value;
  const confirmPassword = document.getElementById("regConfirmPassword").value;
  const errorEl = document.getElementById("registerError");
  const successEl = document.getElementById("registerSuccess");

  errorEl.textContent = "";
  errorEl.classList.add("hidden");
  successEl.textContent = "";
  successEl.classList.add("hidden");

  if (password !== confirmPassword) {
    errorEl.textContent = "Passwords do not match.";
    errorEl.classList.remove("hidden");
    return;
  }

  try {
    // Uses FastAPI users router: prefix "/user", route "/register"
    await apiRequest("/user/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });

    successEl.textContent = "Registration successful. You can now log in.";
    successEl.classList.remove("hidden");
    (event.target).reset();
    showAuthSection("login");
  } catch (err) {
    errorEl.textContent = err.message || "Registration failed.";
    errorEl.classList.remove("hidden");
  }
}

async function handlePatientFormSubmit(event) {
  event.preventDefault();

  const id = document.getElementById("patientId").value.trim();
  const name = document.getElementById("patientName").value.trim();
  const ageRaw = document.getElementById("patientAge").value;
  const disease = document.getElementById("patientDisease").value.trim();
  const heightRaw = document.getElementById("patientHeight").value;
  const weightRaw = document.getElementById("patientWeight").value;
  const city = document.getElementById("patientCity").value.trim();
  const contactNumber = document.getElementById("patientContact").value.trim();
  const messageEl = document.getElementById("patientFormMessage");

  const age = ageRaw ? Number(ageRaw) : null;
  const height = heightRaw ? Number(heightRaw) : null;
  const weight = weightRaw ? Number(weightRaw) : null;

  const payload = {
    id,
    name,
    age,
    disease,
    height,
    weight,
    city,
    // include both contact field names to maximize backend compatibility
    contact: contactNumber,
    contact_number: contactNumber,
  };

  try {
    let method;
    let path;

    if (isEditing && editingPatientId != null) {
      method = "PUT";
      path = `/patients/${encodeURIComponent(editingPatientId)}`;
    } else {
      method = "POST";
      path = "/patients";
    }

    await apiRequest(path, {
      method,
      body: JSON.stringify(payload),
    });

    messageEl.textContent = isEditing
      ? "Patient updated successfully."
      : "Patient added successfully.";
    await loadPatients();
    resetPatientForm();
  } catch (err) {
    messageEl.textContent = err.message || "Failed to save patient.";
  }
}

async function handleDeletePatient(id) {
  if (!id) return;

  const confirmed = window.confirm(
    "Are you sure you want to delete this patient?"
  );
  if (!confirmed) return;

  try {
    await apiRequest(`/patients/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadPatients();
    if (isEditing && editingPatientId === id) {
      resetPatientForm();
    }
  } catch (err) {
    alert(err.message || "Failed to delete patient.");
  }
}

function attachEventListeners() {
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const logoutBtn = document.getElementById("logoutBtn");
  const patientForm = document.getElementById("patientForm");
  const resetFormBtn = document.getElementById("resetFormBtn");
  const searchInput = document.getElementById("searchInput");
  const diseaseFilter = document.getElementById("diseaseFilter");
  const patientsTableBody = document.getElementById("patientsTableBody");
  const loginTabBtn = document.getElementById("loginTabBtn");
  const registerTabBtn = document.getElementById("registerTabBtn");

  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
  }

  if (registerForm) {
    registerForm.addEventListener("submit", handleRegister);
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearToken();
      showPage("login");
      resetPatientForm();
    });
  }

  if (patientForm) {
    patientForm.addEventListener("submit", handlePatientFormSubmit);
  }

  if (resetFormBtn) {
    resetFormBtn.addEventListener("click", () => resetPatientForm());
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => updatePatientsTable());
  }

  if (diseaseFilter) {
    diseaseFilter.addEventListener("change", () => updatePatientsTable());
  }

  if (patientsTableBody) {
    patientsTableBody.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;

      const action = target.getAttribute("data-action");
      const id = target.getAttribute("data-id");
      if (!action || !id) return;

      if (action === "edit") {
        const patient = patients.find((p) => String(p.id) === String(id));
        if (patient) {
          fillPatientForm(patient);
        }
      } else if (action === "delete") {
        handleDeletePatient(id);
      }
    });
  }

  if (loginTabBtn) {
    loginTabBtn.addEventListener("click", () => showAuthSection("login"));
  }

  if (registerTabBtn) {
    registerTabBtn.addEventListener("click", () => showAuthSection("register"));
  }
}

async function initApp() {
  attachEventListeners();

  if (getToken()) {
    showPage("dashboard");
    await loadPatients();
  } else {
    showPage("login");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initApp().catch((err) => console.error("Failed to initialize app:", err));
});

