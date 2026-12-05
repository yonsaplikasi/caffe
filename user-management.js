
/**
 * ==========================================
 * USER MANAGEMENT - FRONTEND
 * ==========================================
 */

// Sesuaikan dengan nama key token pada app.js Anda.
const USER_TOKEN_KEY = "kafe_token";

let userData = [];
let editingUserId = null;


// ==========================================
// INISIALISASI
// ==========================================

document.addEventListener("DOMContentLoaded", function() {
  document.getElementById("addUserBtn").addEventListener(
    "click",
    openAddUserModal
  );

  document.getElementById("closeUserModal").addEventListener(
    "click",
    closeUserModal
  );

  document.getElementById("cancelUserBtn").addEventListener(
    "click",
    closeUserModal
  );

  document.getElementById("userForm").addEventListener(
    "submit",
    saveUser
  );

  document.getElementById("myPasswordForm").addEventListener(
    "submit",
    changeMyPassword
  );

  document.getElementById("refreshUsersBtn").addEventListener(
    "click",
    loadUsers
  );

  document.getElementById("userSearch").addEventListener(
    "input",
    renderUsers
  );

  loadUsers();
});


// ==========================================
// KONFIGURASI API
// ==========================================

function getUserApiUrl() {
  if (typeof CONFIG !== "undefined" && CONFIG.API_URL) {
    return CONFIG.API_URL;
  }

  if (typeof API_URL !== "undefined") {
    return API_URL;
  }

  throw new Error("API_URL tidak ditemukan di config.js");
}


function getUserToken() {
  return localStorage.getItem(USER_TOKEN_KEY) || "";
}


async function userApi(action, data) {
  const token = getUserToken();

  if (!token) {
    throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
  }

  const response = await fetch(getUserApiUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify({
      action: action,
      token: token,
      data: data || {}
    })
  });

  const result = await response.json();

  if (!result.ok) {
    throw new Error(result.error || "Permintaan gagal diproses.");
  }

  return result.data;
}


// ==========================================
// PESAN
// ==========================================

function showUserMessage(message, type) {
  const element = document.getElementById("userMessage");

  element.textContent = message;
  element.className = "user-message " + type;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


function clearUserMessage() {
  const element = document.getElementById("userMessage");

  element.textContent = "";
  element.className = "user-message hidden";
}


// ==========================================
// MEMUAT DAFTAR PENGGUNA
// ==========================================

async function loadUsers() {
  const tbody = document.getElementById("userTableBody");

  tbody.innerHTML = `
    <tr>
      <td colspan="6" class="user-empty">
        Memuat data pengguna...
      </td>
    </tr>
  `;

  clearUserMessage();

  try {
    const result = await userApi("getUsers");

    userData = Array.isArray(result) ? result : [];

    updateUserSummary();
    renderUsers();

  } catch (error) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="user-empty">
          ${escapeUserHtml(error.message)}
        </td>
      </tr>
    `;

    showUserMessage(error.message, "error");
  }
}


// ==========================================
// RINGKASAN PENGGUNA
// ==========================================

function updateUserSummary() {
  const total = userData.length;

  const active = userData.filter(function(user) {
    return user.active === true;
  }).length;

  document.getElementById("totalUsers").textContent = total;
  document.getElementById("activeUsers").textContent = active;
  document.getElementById("inactiveUsers").textContent = total - active;
}


// ==========================================
// TAMPILKAN TABEL
// ==========================================

function renderUsers() {
  const tbody = document.getElementById("userTableBody");
  const keyword = document.getElementById("userSearch")
    .value
    .trim()
    .toLowerCase();

  const filtered = userData.filter(function(user) {
    return (
      String(user.username).toLowerCase().includes(keyword) ||
      String(user.full_name).toLowerCase().includes(keyword)
    );
  });

  if (!filtered.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="user-empty">
          Data pengguna tidak ditemukan.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(function(user) {
    const active = user.active === true;

    const statusClass = active
      ? "user-status-active"
      : "user-status-inactive";

    const statusText = active
      ? "Aktif"
      : "Nonaktif";

    const actionText = active
      ? "Nonaktifkan"
      : "Aktifkan";

    return `
      <tr>
        <td>${escapeUserHtml(user.full_name)}</td>
        <td>${escapeUserHtml(user.username)}</td>
        <td>
          <span class="user-role">
            ${escapeUserHtml(user.role)}
          </span>
        </td>
        <td>
          <span class="${statusClass}">
            ${statusText}
          </span>
        </td>
        <td>${formatUserDate(user.created_at)}</td>
        <td>
          <div class="user-actions">
            <button
              type="button"
              class="user-action-edit"
              data-action="edit"
              data-id="${escapeUserHtml(user.user_id)}"
            >
              Edit
            </button>

            <button
              type="button"
              class="user-action-reset"
              data-action="reset"
              data-id="${escapeUserHtml(user.user_id)}"
            >
              Reset Password
            </button>

            <button
              type="button"
              class="user-action-toggle"
              data-action="toggle"
              data-id="${escapeUserHtml(user.user_id)}"
            >
              ${actionText}
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll("button[data-action]").forEach(function(button) {
    button.addEventListener("click", function() {
      const action = button.dataset.action;
      const userId = button.dataset.id;

      if (action === "edit") {
        editUser(userId);
      }

      if (action === "reset") {
        resetUserPassword(userId);
      }

      if (action === "toggle") {
        toggleUserActive(userId);
      }
    });
  });
}


// ==========================================
// MODAL TAMBAH PENGGUNA
// ==========================================

function openAddUserModal() {
  editingUserId = null;

  document.getElementById("userForm").reset();
  document.getElementById("formUserId").value = "";

  document.getElementById("userModalTitle").textContent =
    "Tambah Pengguna";

  document.getElementById("newUserPasswordField").classList.remove(
    "hidden"
  );

  document.getElementById("formPassword").required = true;

  document.getElementById("userModal").classList.remove("hidden");
}


// ==========================================
// MODAL EDIT PENGGUNA
// ==========================================

function editUser(userId) {
  const user = userData.find(function(item) {
    return String(item.user_id) === String(userId);
  });

  if (!user) {
    showUserMessage("Pengguna tidak ditemukan.", "error");
    return;
  }

  editingUserId = userId;

  document.getElementById("userModalTitle").textContent =
    "Edit Pengguna";

  document.getElementById("formUserId").value = user.user_id;
  document.getElementById("formFullName").value = user.full_name;
  document.getElementById("formUsername").value = user.username;
  document.getElementById("formRole").value = user.role;

  document.getElementById("newUserPasswordField").classList.add(
    "hidden"
  );

  document.getElementById("formPassword").required = false;

  document.getElementById("userModal").classList.remove("hidden");
}


// ==========================================
// TUTUP MODAL
// ==========================================

function closeUserModal() {
  document.getElementById("userModal").classList.add("hidden");
  document.getElementById("userForm").reset();

  editingUserId = null;
}


// ==========================================
// SIMPAN PENGGUNA
// ==========================================

async function saveUser(event) {
  event.preventDefault();

  const button = document.getElementById("saveUserBtn");

  const fullName = document.getElementById("formFullName").value.trim();
  const username = document.getElementById("formUsername").value.trim();
  const role = document.getElementById("formRole").value;
  const password = document.getElementById("formPassword").value;

  if (!fullName || !username || !role) {
    showUserMessage("Lengkapi semua data pengguna.", "error");
    return;
  }

  button.disabled = true;
  button.textContent = "Menyimpan...";

  try {
    if (editingUserId) {
      await userApi("updateUser", {
        user_id: editingUserId,
        full_name: fullName,
        username: username,
        role: role
      });

      showUserMessage("Data pengguna berhasil diperbarui.", "success");

    } else {
      await userApi("createUser", {
        full_name: fullName,
        username: username,
        role: role,
        password: password
      });

      showUserMessage("Pengguna baru berhasil dibuat.", "success");
    }

    closeUserModal();
    await loadUsers();

  } catch (error) {
    showUserMessage(error.message, "error");

  } finally {
    button.disabled = false;
    button.textContent = "Simpan Pengguna";
  }
}


// ==========================================
// RESET PASSWORD
// ==========================================

async function resetUserPassword(userId) {
  const user = userData.find(function(item) {
    return String(item.user_id) === String(userId);
  });

  if (!user) return;

  const newPassword = prompt(
    "Masukkan password baru untuk " + user.username +
    ". Minimal 8 karakter:"
  );

  if (newPassword === null) return;

  if (newPassword.length < 8) {
    showUserMessage("Password minimal 8 karakter.", "error");
    return;
  }

  if (!confirm("Reset password pengguna " + user.username + "?")) {
    return;
  }

  try {
    await userApi("resetUserPassword", {
      user_id: userId,
      new_password: newPassword
    });

    showUserMessage("Password berhasil direset.", "success");

  } catch (error) {
    showUserMessage(error.message, "error");
  }
}


// ==========================================
// AKTIFKAN / NONAKTIFKAN
// ==========================================

async function toggleUserActive(userId) {
  const user = userData.find(function(item) {
    return String(item.user_id) === String(userId);
  });

  if (!user) return;

  const newStatus = user.active !== true;

  const actionText = newStatus
    ? "mengaktifkan"
    : "menonaktifkan";

  if (!confirm(
    "Apakah Anda yakin ingin " +
    actionText +
    " akun " +
    user.username +
    "?"
  )) {
    return;
  }

  try {
    await userApi("setUserActive", {
      user_id: userId,
      active: newStatus
    });

    showUserMessage(
      newStatus
        ? "Akun berhasil diaktifkan."
        : "Akun berhasil dinonaktifkan.",
      "success"
    );

    await loadUsers();

  } catch (error) {
    showUserMessage(error.message, "error");
  }
}


// ==========================================
// GANTI PASSWORD SENDIRI
// ==========================================

async function changeMyPassword(event) {
  event.preventDefault();

  const oldPassword = document.getElementById("oldPassword").value;
  const newPassword = document.getElementById("myNewPassword").value;
  const confirmPassword = document.getElementById("confirmMyPassword").value;

  if (newPassword.length < 8) {
    showUserMessage("Password baru minimal 8 karakter.", "error");
    return;
  }

  if (newPassword !== confirmPassword) {
    showUserMessage("Konfirmasi password tidak sama.", "error");
    return;
  }

  try {
    await userApi("changeMyPassword", {
      old_password: oldPassword,
      new_password: newPassword
    });

    document.getElementById("myPasswordForm").reset();

    showUserMessage("Password berhasil diganti.", "success");

  } catch (error) {
    showUserMessage(error.message, "error");
  }
}


// ==========================================
// HELPER
// ==========================================

function escapeUserHtml(value) {
  return String(value == null ? "" : value).replace(
    /[&<>"']/g,
    function(character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
      }[character];
    }
  );
}


function formatUserDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}
