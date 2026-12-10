
const $ = id => document.getElementById(id);

// ========================================
// FORMAT RUPIAH
// ========================================

function formatRupiah(value) {
  return "Rp " + Number(value || 0).toLocaleString("id-ID");
}

let session = null;
let myPermissions = [];
let currentPage = "";
let userList = [];
let userEditor = null;
let customerList = [];
let customerEditor = null;
let customerFilter = "ALL";
// ======================================
// DATA KARYAWAN
// ======================================

let employeeList = [];
let employeeEditor = null;
let employeeFilter = "ALL";
let categoryManagementList = [];
let categoryManagementEditor = null;
let roleAccessRows = [];
let selectedAccessRole = "ORDER";


// ========================================
// MENU BERDASARKAN ROLE
// ========================================

const menusByRole = {
  OWNER: [
    "Dashboard",
    "Data Customer",
    "Data Supplier",
    "Data Karyawan",
    "Hak Akses Pengguna",
    "Data Menu",
    "Pengaturan Paket",
    "Kategori Menu",
    "Pembelian",
    "Stok Barang",
    "Stok Opname",
    "Mutasi Stok",
    "Resep / Komposisi",
    "Meja",
    "Kamar Hotel",
    "Tarif Kamar",
    "Reservasi",
    "Biaya Operasional",
    "Hutang & Piutang",
    "Kas & Bank",
    "Laporan Penjualan",
    "Laporan Pembelian",
    "Laporan Laba Rugi",
    "Analisa Keuangan",
    "Laporan Stok",
    "Pengaturan",
    "Pengaturan Pengguna"
    
  ],

 ORDER: [
  "Dashboard Order",
  "Katalog",
  "Menu Makanan",
  "Menu Minuman",
  "Menu Paket",
  "Daftar Meja",
  "Buat Pesanan",
  "Tambah Pesanan",
  "Catatan Pesanan",
  "Pesanan Berjalan",
  "Riwayat Pesanan",
  "Pesanan Take Away",
  "Pesanan Delivery",
  "Panggil Kasir"
],

  KASIR: [
    "Dashboard Kasir",
    "Pesanan Masuk",
    "Pembayaran",
    "Pembayaran Tunai",
    "Pembayaran Non Tunai",
    "Split Bill",
    "Gabung Tagihan",
    "Diskon & Promo",
    "Pajak & Service",
    "Cetak Struk",
    "Kirim Struk Digital",
    "Riwayat Transaksi",
    "Refund / Pembatalan",
    "Buka Kas",
    "Tutup Kas",
    "Laporan Shift"
  ],

  DAPUR: [
    "Dashboard Dapur",
    "Daftar Pesanan",
    "Pesanan Baru",
    "Proses Pesanan",
    "Pesanan Selesai",
    "Riwayat Pesanan",
    "Detail Pesanan",
    "Prioritas Pesanan",
    "Pembagian Stasiun",
    "Bahan Habis",
    "Panggilan Pelayan"
  ]
};


// ========================================
// API CONNECTION
// ========================================

async function api(action, data = {}) {

  if (!window.KAFE_CONFIG || !window.KAFE_CONFIG.API_URL) {
    throw new Error("API_URL belum dikonfigurasi.");
  }

  const response = await fetch(window.KAFE_CONFIG.API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify({
      action,
      token: session?.token,
      ...data
    })
  });

  const result = await response.json();

  if (!result.ok) {
    throw new Error(result.error || "Terjadi kesalahan.");
  }

  return result.data;
}


// ========================================
// ROLE ACCESS / HAK AKSES
// ========================================

async function loadMyPermissions() {

  const result = await api("getMyPermissions");

  if (Array.isArray(result)) {
    myPermissions = result;
  } else if (Array.isArray(result?.permissions)) {
    myPermissions = result.permissions;
  } else {
    myPermissions = [];
  }

  return myPermissions;
}


function permissionValue(value) {

  return [
    true,
    1,
    "1",
    "true",
    "TRUE",
    "yes",
    "YES"
  ].includes(value);

}


function getModulePermission(moduleName) {

  if (!session || !session.user) {
    return null;
  }

  if (session.user.role === "OWNER") {
    return {
      can_view: true,
      can_add: true,
      can_edit: true,
      can_delete: true
    };
  }

  return myPermissions.find(item =>
    String(item.module) === String(moduleName)
  ) || null;

}



function canViewModule(moduleName) {

  if (moduleName === "Katalog") {
    return [
      "Menu Makanan",
      "Menu Minuman",
      "Menu Paket"
    ].some(module => canViewModule(module));
  }

  const permission = getModulePermission(moduleName);

  return !!permission && permissionValue(permission.can_view);

}



function canAddModule(moduleName) {

  const permission = getModulePermission(moduleName);

  return !!permission && permissionValue(permission.can_add);

}


function canEditModule(moduleName) {

  const permission = getModulePermission(moduleName);

  return !!permission && permissionValue(permission.can_edit);

}


function canDeleteModule(moduleName) {

  const permission = getModulePermission(moduleName);

  return !!permission && permissionValue(permission.can_delete);

}


// ========================================
// PROSES LOGIN
// ========================================

$("loginForm").addEventListener("submit", async e => {

  e.preventDefault();

  $("loginError").textContent = "";

  try {

    const response = await api("login", {
      username: $("username").value,
      password: $("password").value
    });

    session = response;

    await loadMyPermissions();

    showApp();

  } catch (err) {

    session = null;
    myPermissions = [];
    currentPage = "";

    $("loginError").textContent = err.message;

  }

});


// ========================================
// MENAMPILKAN APLIKASI
// ========================================

function showApp() {

  $("loginView").classList.add("hidden");
  $("mainView").classList.remove("hidden");

  $("userName").textContent = session.user.full_name;
  $("userRole").textContent = session.user.role;

  $("avatar").textContent =
    session.user.full_name.charAt(0).toUpperCase();

  $("today").textContent = new Date().toLocaleDateString(
    "id-ID",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  );

  renderNavigation();

  const roleMenus = menusByRole[session.user.role] || [];

  const allowedMenus = roleMenus.filter(name =>
    canViewModule(name)
  );

  if (allowedMenus.length) {
    renderPage(allowedMenus[0]);
  } else {
    currentPage = "";

    $("pageTitle").textContent = "Dashboard";
    $("sectionLabel").textContent =
      session.user.role + " WORKSPACE";

    $("content").innerHTML = `
      <div class="panel">
        <h3>Belum Ada Hak Akses</h3>
        <p class="muted">
          Akun Anda belum mendapatkan akses ke modul aplikasi.
          Silakan hubungi Owner.
        </p>
      </div>
    `;
  }

}


// ========================================
// NAVIGASI MENU
// ========================================

function renderNavigation() {

  const navigation = $("navigation");

  navigation.innerHTML = "";

  const roleMenus = menusByRole[session.user.role] || [];

  const allowedMenus = roleMenus.filter(name =>
    canViewModule(name)
  );

  if (!allowedMenus.length) {

    navigation.innerHTML = `
      <p class="muted" style="padding:12px">
        Belum ada menu yang diberikan akses.
      </p>
    `;

    return;
  }

  allowedMenus.forEach((name, index) => {

    const button = document.createElement("button");

    button.textContent =
      (index === 0 ? "▦  " : "•  ") + name;

    button.onclick = () => {

      renderPage(name);

      $("sidebar").classList.remove("open");

    };

    if (name === currentPage) {
      button.classList.add("active");
    }

    navigation.appendChild(button);

  });

}


// ========================================
// MENAMPILKAN HALAMAN
// ========================================


function renderPage(name) {

  if (!canViewModule(name)) {

    $("content").innerHTML = `
      <div class="panel">
        <h3>Akses Ditolak</h3>
        <p class="muted">
          Anda tidak memiliki izin untuk membuka modul ini.
        </p>
      </div>
    `;

    return;
  }

  currentPage = name;

  $("pageTitle").textContent = name;

  $("sectionLabel").textContent =
    session.user.role + " WORKSPACE";

  $("content").innerHTML = "";

  renderNavigation();


  // ======================================
  // DASHBOARD
  // ======================================

  if (name.toLowerCase().includes("dashboard")) {

    const quickMenus = (menusByRole[session.user.role] || [])
      .slice(1, 7)
      .filter(menu => canViewModule(menu));

    $("content").innerHTML = `

      <div class="welcome">
        <h3>
          Selamat bekerja, ${escapeHtml(session.user.full_name)}!
        </h3>

        <span class="muted">
          Berikut ringkasan aktivitas aplikasi.
        </span>
      </div>

      <div class="stats">

        <div class="stat">
          <small>Pesanan aktif</small>
          <strong id="activeCount">—</strong>
        </div>

        <div class="stat">
          <small>Penjualan hari ini</small>
          <strong>Rp 0</strong>
        </div>

        <div class="stat">
          <small>Menu tersedia</small>
          <strong id="menuCount">—</strong>
        </div>

        <div class="stat">
          <small>Status pengguna</small>
          <strong style="font-size:17px">
            Aktif
          </strong>
        </div>

      </div>

      <div class="panel">
        <h3>Akses Cepat</h3>

        <div class="quick-grid">

          ${quickMenus.map(menu => `
            <button
              class="quick"
              data-page="${escapeHtml(menu)}">

              <b>${escapeHtml(menu)}</b>
              <small>Buka modul</small>

            </button>
          `).join("")}

        </div>
      </div>

    `;

    $("content").querySelectorAll("[data-page]").forEach(button => {

      button.onclick = () => {
        renderPage(button.dataset.page);
      };

    });

    loadDashboard();

  }


  // ======================================
  // DATA CUSTOMER
  // ======================================

  else if (name === "Data Customer") {

    renderCustomerManagement();

  }


  // ======================================
  // DATA SUPPLIER
  // ======================================

  else if (name === "Data Supplier") {

    renderSupplierManagement();

  }

    else if (name === "Pembelian") {

  renderPurchaseManagement();

}

 else if (name === "Stok Barang") {

  renderInventoryManagement();

}     
      
// ======================================
// DATA KARYAWAN
// ======================================

else if (name === "Data Karyawan") {

  renderEmployeeManagement();

}

  // ======================================
  // DATA MENU - OWNER
  // ======================================

  else if (name === "Data Menu") {

    renderMenuManagement();

  }


  // ======================================
  // KATEGORI MENU
  // ======================================

  else if (name === "Kategori Menu") {

    renderCategoryManagement();

  }


  // ======================================
  // PENGATURAN PENGGUNA
  // ======================================

  else if (name === "Pengaturan Pengguna") {

    renderUserManagement();

  }


  // ======================================
  // HAK AKSES PENGGUNA
  // ======================================

  else if (name === "Hak Akses Pengguna") {

    renderRoleAccessManagement();

  }



  // ======================================
  // PAKET
  // ======================================

  else if (name === "Menu Paket") {

    renderPackageCatalog();

  }

  else if (name === "Pengaturan Paket") {

    renderPackageManagement();

  }


  // ======================================
  // KATALOG MENU
  // ======================================

  else if (name === "Katalog") {

    renderMenuCatalog();

  }

  else if (name === "Menu Makanan") {

    renderMenuByType("Makanan");

  }

  else if (name === "Menu Minuman") {

    renderMenuByType("Minuman");

  }


  // ======================================
  // MEJA
  // ======================================

  else if (name === "Daftar Meja") {

    renderTableList();

  }

// ======================================
// STOK BARANG
// ======================================

else if (name === "Stok Barang") {

  renderInventoryManagement();

}
  // ======================================
  // MODUL LAINNYA
  // ======================================

  else {

    $("content").innerHTML = `

      <div class="panel">

        <h3>${escapeHtml(name)}</h3>

        <p class="muted">
          Modul ini sudah disiapkan dalam struktur aplikasi.
          Tahap berikutnya adalah mengaktifkan form, tabel,
          filter, dan proses sesuai alur kerja modul.
        </p>

        <p>
          <b>Pengguna:</b>
          ${escapeHtml(session.user.role)}
        </p>

      </div>

    `;

  }

}



// ========================================
// DASHBOARD DATA
// ========================================


async function loadDashboard() {
  try {
    const menus = await api("getMenus");

    const menuList = Array.isArray(menus)
      ? menus
      : (menus?.menus || []);

    const menuCount = $("menuCount");

    if (menuCount) {
      menuCount.textContent = menuList.length;
    }

    // Dashboard khusus OWNER
    if (session?.user?.role === "OWNER") {
      const dashboard = await api("getDashboardOwner");

      const summary = dashboard.summary || {};

      const activeCount = $("activeCount");
      const salesToday = $("salesToday");
      const ordersToday = $("ordersToday");
      const completedCount = $("completedCount");
      const cancelledCount = $("cancelledCount");

      if (activeCount) {
        activeCount.textContent =
          summary.active_orders || 0;
      }

      if (salesToday) {
        salesToday.textContent =
          formatRupiah(summary.sales_today || 0);
      }

      if (ordersToday) {
        ordersToday.textContent =
          summary.orders_today || 0;
      }

      if (completedCount) {
        completedCount.textContent =
          summary.completed_orders || 0;
      }

      if (cancelledCount) {
        cancelledCount.textContent =
          summary.cancelled_orders || 0;
      }

      return;
    }

    // Dashboard sementara untuk role selain OWNER
    const orders = await api("getOrders");

    const orderList = Array.isArray(orders)
      ? orders
      : (orders?.orders || []);

    const activeCount = $("activeCount");

    if (activeCount) {
      activeCount.textContent = orderList.filter(order =>
        ["NEW", "PROCESSING", "READY"].includes(
          String(order.status).toUpperCase()
        )
      ).length;
    }

  } catch (err) {
    console.error("Gagal memuat Dashboard:", err);

    const salesToday = $("salesToday");

    if (salesToday) {
      salesToday.textContent = "Gagal memuat";
    }
  }
}

// ========================================
// ESCAPE HTML
// ========================================

function escapeHtml(value) {

  return String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char])
  );

}


// ========================================
// LOGOUT
// ========================================

$("logoutBtn").onclick = async () => {

  try {
    await api("logout");
  } catch (err) {
    console.warn("Logout API:", err);
  }

  session = null;
  myPermissions = [];
  currentPage = "";

  userList = [];
  userEditor = null;

  $("mainView").classList.add("hidden");
  $("loginView").classList.remove("hidden");

  $("password").value = "";
  $("username").value = "";

  $("loginError").textContent = "";

};


// ========================================
// TOGGLE SIDEBAR
// ========================================

$("menuToggle").onclick = () => {

  $("sidebar").classList.toggle("open");

};


// ========================================
// SIDEBAR ID
// ========================================

document.querySelector(".sidebar").id = "sidebar";


// ========================================
// USER MANAGEMENT
// ========================================


// ----------------------------------------
// MENAMPILKAN HALAMAN PENGGUNA
// ----------------------------------------

async function renderUserManagement() {

  $("content").innerHTML = `

    <div class="panel">

      <h3>Pengaturan Pengguna</h3>

      <p class="muted">
        Mengelola akun dan hak akses karyawan.
      </p>

      <div id="userMessage"></div>

      <div class="user-stats">

        <div class="stat">
          <small>Total Pengguna</small>
          <strong id="totalUsers">0</strong>
        </div>

        <div class="stat">
          <small>Pengguna Aktif</small>
          <strong id="activeUsers">0</strong>
        </div>

        <div class="stat">
          <small>Pengguna Nonaktif</small>
          <strong id="inactiveUsers">0</strong>
        </div>

      </div>

      <div class="user-toolbar">

        <h3>Daftar Pengguna</h3>

        <button class="btn primary" id="addUserBtn">
          + Tambah Pengguna
        </button>

      </div>

      <div id="userEditor"></div>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>Nama Lengkap</th>
              <th>Username</th>
              <th>Role</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody id="userTableBody">

            <tr>
              <td colspan="5">
                Memuat data pengguna...
              </td>
            </tr>

          </tbody>

        </table>

      </div>

    </div>


    <div class="panel user-password-panel">

      <h3>Ubah Password Saya</h3>

      <form id="myPasswordForm">

        <label>Password Lama</label>

        <input
          type="password"
          name="old_password"
          required
          autocomplete="current-password"
        >

        <label>Password Baru</label>

        <input
          type="password"
          name="new_password"
          minlength="6"
          required
          autocomplete="new-password"
        >

        <button class="btn primary" type="submit">
          Ubah Password
        </button>

      </form>

    </div>

  `;


  $("addUserBtn").onclick = () => {
    showUserEditor();
  };


  $("userTableBody").addEventListener(
    "click",
    handleUserAction
  );


  $("myPasswordForm").addEventListener(
    "submit",
    handleMyPassword
  );


  await loadUsers();

}


// ----------------------------------------
// MENGAMBIL DATA PENGGUNA
// ----------------------------------------

async function loadUsers() {

  const tbody = $("userTableBody");

  try {

    const result = await api("getUsers");

    userList = Array.isArray(result)
      ? result
      : (result?.users || []);

    renderUserTable();

  } catch (err) {

    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          ${escapeHtml(err.message)}
        </td>
      </tr>
    `;

  }

}


// ----------------------------------------
// MENAMPILKAN TABEL PENGGUNA
// ----------------------------------------

function renderUserTable() {

  const tbody = $("userTableBody");

  const activeCount = userList.filter(user =>
    isUserActive(user.active)
  ).length;

  $("totalUsers").textContent = userList.length;

  $("activeUsers").textContent = activeCount;

  $("inactiveUsers").textContent =
    userList.length - activeCount;


  if (!userList.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          Belum ada data pengguna.
        </td>
      </tr>
    `;

    return;

  }


  tbody.innerHTML = userList.map(user => {

    const active = isUserActive(user.active);

    return `

      <tr>

        <td>
          ${escapeHtml(user.full_name)}
        </td>

        <td>
          ${escapeHtml(user.username)}
        </td>

        <td>
          ${escapeHtml(user.role)}
        </td>

        <td>

          <span class="user-status ${active ? "active" : "inactive"}">
            ${active ? "Aktif" : "Nonaktif"}
          </span>

        </td>

        <td>

          <div class="user-actions">

            <button
              class="btn small"
              data-action="edit"
              data-id="${escapeHtml(user.user_id)}">
              Edit
            </button>

            <button
              class="btn small"
              data-action="reset"
              data-id="${escapeHtml(user.user_id)}">
              Reset Password
            </button>

            <button
              class="btn small ${active ? "danger" : "success"}"
              data-action="toggle"
              data-id="${escapeHtml(user.user_id)}">

              ${active ? "Nonaktifkan" : "Aktifkan"}

            </button>

          </div>

        </td>

      </tr>

    `;

  }).join("");

}


// ----------------------------------------
// CEK STATUS AKTIF
// ----------------------------------------

function isUserActive(value) {

  if (value === true || value === 1) {
    return true;
  }

  if (value === false || value === 0 || value == null) {
    return false;
  }

  return ![
    "false",
    "0",
    "",
    "null",
    "no"
  ].includes(String(value).toLowerCase());

}


// ----------------------------------------
// FORM TAMBAH / EDIT PENGGUNA
// ----------------------------------------

function showUserEditor(user = null) {

  userEditor = user;

  const editor = $("userEditor");

  editor.innerHTML = `

    <div class="user-editor">

      <h3>
        ${user ? "Edit Pengguna" : "Tambah Pengguna Baru"}
      </h3>

      <form id="userForm">

        <label>Nama Lengkap</label>

        <input
          name="full_name"
          required
          value="${escapeHtml(user?.full_name || "")}"
          placeholder="Masukkan nama lengkap"
        >

        <label>Username</label>

        <input
          name="username"
          required
          value="${escapeHtml(user?.username || "")}"
          placeholder="Masukkan username"
        >

        <label>Role Pengguna</label>

        <select name="role" required>

          <option
            value="OWNER"
            ${user?.role === "OWNER" ? "selected" : ""}>
            OWNER
          </option>

          <option
            value="ORDER"
            ${user?.role === "ORDER" ? "selected" : ""}>
            ORDER
          </option>

          <option
            value="KASIR"
            ${user?.role === "KASIR" ? "selected" : ""}>
            KASIR
          </option>

          <option
            value="DAPUR"
            ${user?.role === "DAPUR" ? "selected" : ""}>
            DAPUR
          </option>

        </select>


        ${user ? "" : `

          <label>Password Awal</label>

          <input
            type="password"
            name="password"
            minlength="6"
            required
            placeholder="Minimal 6 karakter"
          >

        `}


        <div class="user-form-actions">

          <button class="btn primary" type="submit">
            Simpan
          </button>

          <button
            class="btn"
            type="button"
            id="cancelUserBtn">
            Batal
          </button>

        </div>

      </form>

    </div>

  `;


  $("cancelUserBtn").onclick = () => {

    userEditor = null;

    editor.innerHTML = "";

  };


  $("userForm").addEventListener(
    "submit",
    saveUser
  );

}


// ----------------------------------------
// SIMPAN PENGGUNA
// ----------------------------------------

async function saveUser(event) {

  event.preventDefault();

  const form = event.currentTarget;

  const values = Object.fromEntries(
    new FormData(form).entries()
  );


  try {

    if (userEditor) {

      await api("updateUser", {
        data: {
          user_id: userEditor.user_id,
          full_name: values.full_name,
          username: values.username,
          role: values.role
        }
      });

      showUserMessage(
        "Data pengguna berhasil diperbarui.",
        "success"
      );

    } else {

      await api("createUser", {
        data: {
          full_name: values.full_name,
          username: values.username,
          role: values.role,
          password: values.password
        }
      });

      showUserMessage(
        "Pengguna berhasil ditambahkan.",
        "success"
      );

    }


    userEditor = null;

    $("userEditor").innerHTML = "";

    await loadUsers();

  } catch (err) {

    showUserMessage(
      err.message,
      "error"
    );

  }

}


// ----------------------------------------
// AKSI PENGGUNA
// ----------------------------------------

async function handleUserAction(event) {

  const button = event.target.closest("[data-action]");

  if (!button) {
    return;
  }

  const action = button.dataset.action;

  const userId = button.dataset.id;

  const user = userList.find(item =>
    String(item.user_id) === String(userId)
  );

  if (!user) {
    return;
  }


  try {

    // EDIT PENGGUNA

    if (action === "edit") {

      showUserEditor(user);

      return;

    }


    // RESET PASSWORD

    if (action === "reset") {

      const password = prompt(
        "Masukkan password baru untuk " + user.username
      );

      if (password === null) {
        return;
      }

      if (password.length < 6) {
        throw new Error(
          "Password minimal 6 karakter."
        );
      }

      await api("resetUserPassword", {
        data: {
          user_id: userId,
          new_password: password
        }
      });

      showUserMessage(
        "Password berhasil direset.",
        "success"
      );

    }


    // AKTIFKAN / NONAKTIFKAN

    if (action === "toggle") {

      const nextActive = !isUserActive(user.active);

      const confirmation = confirm(
        nextActive
          ? "Aktifkan akun " + user.username + "?"
          : "Nonaktifkan akun " + user.username + "?"
      );

      if (!confirmation) {
        return;
      }

      await api("setUserActive", {
        data: {
          user_id: userId,
          active: nextActive
        }
      });

      showUserMessage(
        nextActive
          ? "Akun berhasil diaktifkan."
          : "Akun berhasil dinonaktifkan.",
        "success"
      );

    }


    await loadUsers();

  } catch (err) {

    showUserMessage(
      err.message,
      "error"
    );

  }

}


// ----------------------------------------
// UBAH PASSWORD SENDIRI
// ----------------------------------------

async function handleMyPassword(event) {

  event.preventDefault();

  const form = event.currentTarget;

  const values = Object.fromEntries(
    new FormData(form).entries()
  );


  if (values.new_password.length < 6) {

    showUserMessage(
      "Password minimal 6 karakter.",
      "error"
    );

    return;

  }


  try {

    await api("changeMyPassword", {
      data: {
        old_password: values.old_password,
        new_password: values.new_password
      }
    });

    form.reset();

    showUserMessage(
      "Password Anda berhasil diubah.",
      "success"
    );

  } catch (err) {

    showUserMessage(
      err.message,
      "error"
    );

  }

}


// ----------------------------------------
// PESAN USER MANAGEMENT
// ----------------------------------------

function showUserMessage(message, type = "success") {

  const target = $("userMessage");

  if (!target) {
    return;
  }

  target.innerHTML = `

    <div class="user-message ${type}">
      ${escapeHtml(message)}
    </div>

  `;

}

// ========================================
// ROLE ACCESS MANAGEMENT
// ========================================

// ----------------------------------------
// MENAMPILKAN HALAMAN HAK AKSES
// ----------------------------------------

async function renderRoleAccessManagement() {

  $("content").innerHTML = `

    <div class="panel">

      <h3>Hak Akses Pengguna</h3>

      <p class="muted">
        Atur izin setiap role untuk menggunakan modul aplikasi.
      </p>

      <div id="roleAccessMessage"></div>

      <div class="user-toolbar">

        <div>
          <label>Pilih Role</label>

          <select id="accessRoleSelect">
            <option value="ORDER">ORDER</option>
            <option value="KASIR">KASIR</option>
            <option value="DAPUR">DAPUR</option>
          </select>
        </div>

        <button class="btn" id="reloadRoleAccessBtn">
          Muat Ulang
        </button>

        <button class="btn primary" id="saveRoleAccessBtn">
          Simpan Hak Akses
        </button>

      </div>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>Modul</th>
              <th>Lihat</th>
              <th>Tambah</th>
              <th>Edit</th>
              <th>Hapus</th>
            </tr>
          </thead>

          <tbody id="roleAccessTableBody">
            <tr>
              <td colspan="5">Memuat data...</td>
            </tr>
          </tbody>

        </table>

      </div>

      <p class="muted">
        OWNER memiliki akses penuh secara otomatis.
      </p>

    </div>

  `;

  $("accessRoleSelect").value = selectedAccessRole;

  $("accessRoleSelect").addEventListener("change", event => {

    selectedAccessRole = event.target.value;

    renderRoleAccessTable();

  });

  $("reloadRoleAccessBtn").onclick = loadRoleAccess;

  $("saveRoleAccessBtn").onclick = saveRoleAccess;

  await loadRoleAccess();

}


// ----------------------------------------
// MEMUAT DATA HAK AKSES
// ----------------------------------------

async function loadRoleAccess() {

  const tbody = $("roleAccessTableBody");

  if (!tbody) {
    return;
  }

  tbody.innerHTML = `
    <tr>
      <td colspan="5">Memuat data hak akses...</td>
    </tr>
  `;

  try {

    const result = await api("getRoleAccess");

    roleAccessRows = Array.isArray(result)
      ? result
      : (Array.isArray(result?.access) ? result.access : []);

    renderRoleAccessTable();

    if (!roleAccessRows.length) {

      showRoleAccessMessage(
        "Data hak akses belum tersedia. Jalankan updateRoleAccessDatabase() di Apps Script.",
        "error"
      );

      return;

    }

    showRoleAccessMessage(
      "Data hak akses berhasil dimuat.",
      "success"
    );

  } catch (err) {

    tbody.innerHTML = `
      <tr>
        <td colspan="5">${escapeHtml(err.message)}</td>
      </tr>
    `;

    showRoleAccessMessage(err.message, "error");

  }

}


// ----------------------------------------
// MENAMPILKAN TABEL HAK AKSES
// ----------------------------------------

function renderRoleAccessTable() {

  const tbody = $("roleAccessTableBody");

  if (!tbody) {
    return;
  }

  const rows = roleAccessRows.filter(row =>
    String(row.role || "").toUpperCase() === selectedAccessRole
  );

  if (!rows.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          Belum ada modul untuk role ${escapeHtml(selectedAccessRole)}.
        </td>
      </tr>
    `;

    return;

  }

  tbody.innerHTML = rows.map(row => {

    const moduleName = String(row.module || "");

    return `

      <tr data-module="${escapeHtml(moduleName)}">

        <td>
          <b>${escapeHtml(moduleName)}</b>
        </td>

        <td>
          <input
            type="checkbox"
            data-permission="can_view"
            ${permissionValue(row.can_view) ? "checked" : ""}
          >
        </td>

        <td>
          <input
            type="checkbox"
            data-permission="can_add"
            ${permissionValue(row.can_add) ? "checked" : ""}
          >
        </td>

        <td>
          <input
            type="checkbox"
            data-permission="can_edit"
            ${permissionValue(row.can_edit) ? "checked" : ""}
          >
        </td>

        <td>
          <input
            type="checkbox"
            data-permission="can_delete"
            ${permissionValue(row.can_delete) ? "checked" : ""}
          >
        </td>

      </tr>

    `;

  }).join("");

}


// ----------------------------------------
// MENYIMPAN HAK AKSES
// ----------------------------------------

async function saveRoleAccess() {

  const tbody = $("roleAccessTableBody");

  const saveButton = $("saveRoleAccessBtn");

  if (!tbody || !saveButton) {
    return;
  }

  const tableRows = Array.from(
    tbody.querySelectorAll("tr[data-module]")
  );

  if (!tableRows.length) {

    showRoleAccessMessage(
      "Tidak ada data yang dapat disimpan.",
      "error"
    );

    return;

  }

  const changes = tableRows.map(row => {

    const getPermission = name => {

      const checkbox = row.querySelector(
        `[data-permission="${name}"]`
      );

      return checkbox ? checkbox.checked : false;

    };

    return {

      role: selectedAccessRole,

      module: row.dataset.module,

      can_view: getPermission("can_view"),

      can_add: getPermission("can_add"),

      can_edit: getPermission("can_edit"),

      can_delete: getPermission("can_delete")

    };

  });

  saveButton.disabled = true;

  saveButton.textContent = "Menyimpan...";

  try {

    for (const item of changes) {

      await api("saveRoleAccess", {
        data: item
      });

    }

    roleAccessRows = roleAccessRows.map(row => {

      if (
        String(row.role).toUpperCase() !== selectedAccessRole
      ) {
        return row;
      }

      const updated = changes.find(item =>
        String(item.module) === String(row.module)
      );

      return updated ? {...row, ...updated} : row;

    });

    showRoleAccessMessage(
      "Hak akses " + selectedAccessRole + " berhasil disimpan.",
      "success"
    );

  } catch (err) {

    showRoleAccessMessage(
      "Gagal menyimpan: " + err.message,
      "error"
    );

  } finally {

    saveButton.disabled = false;

    saveButton.textContent = "Simpan Hak Akses";

  }

}


// ----------------------------------------
// PESAN HAK AKSES
// ----------------------------------------

function showRoleAccessMessage(message, type = "success") {

  const target = $("roleAccessMessage");

  if (!target) {
    return;
  }

  target.innerHTML = `

    <div class="user-message ${type}">
      ${escapeHtml(message)}
    </div>

  `;

}


// ========================================
// KATALOG MENU
// ========================================

let catalogMenus = [];


async function loadCatalogMenus() {

  const result = await api("getMenus");

  catalogMenus = Array.isArray(result)
    ? result
    : (result?.menus || []);

  return catalogMenus;

}


function renderMenuCatalog() {

  renderMenuPage("Katalog", "");

}


function renderMenuByType(type) {

  renderMenuPage("Menu " + type, type);

}


async function renderMenuPage(title, selectedType) {

  const content = $("content");

  content.innerHTML = `
    <div class="panel">

      <div class="user-toolbar">
        <div>
          <h3>${escapeHtml(title)}</h3>
          <p class="muted">
            Daftar menu yang tersedia.
          </p>
        </div>

        <button class="btn" id="reloadMenuBtn">
          Muat Ulang
        </button>
      </div>

      <div class="user-toolbar">

        <input
          type="search"
          id="menuSearch"
          placeholder="Cari nama menu..."
        >

        <select id="menuCategoryFilter">
          <option value="">Semua Kategori</option>
          <option value="Makanan">Makanan</option>
          <option value="Minuman">Minuman</option>
          <option value="Paket">Paket</option>
        </select>

      </div>

      <div id="menuMessage" class="muted">
        Memuat data menu...
      </div>

      <div
        id="menuCatalogGrid"
        class="quick-grid">
      </div>

    </div>
  `;

  const categoryFilter = $("menuCategoryFilter");

  if (selectedType) {
    categoryFilter.value = selectedType;
    categoryFilter.disabled = true;
  }

  $("reloadMenuBtn").onclick = loadAndRenderMenus;

  $("menuSearch").addEventListener("input", renderMenuCards);

  categoryFilter.addEventListener("change", renderMenuCards);

  await loadAndRenderMenus();

}


async function loadAndRenderMenus() {

  const message = $("menuMessage");

  if (message) {
    message.textContent = "Memuat data menu...";
  }

  try {

    await loadCatalogMenus();

    renderMenuCards();

  } catch (err) {

    if (message) {
      message.textContent = err.message;
    }

  }

}


function renderMenuCards() {

  const grid = $("menuCatalogGrid");
  const message = $("menuMessage");

  if (!grid || !message) {
    return;
  }

  const keyword = $("menuSearch").value
    .trim()
    .toLowerCase();

  const selectedType = $("menuCategoryFilter").value;

  const filteredMenus = catalogMenus.filter(menu => {

    const matchesKeyword =
      String(menu.name || "").toLowerCase().includes(keyword) ||
      String(menu.sku || "").toLowerCase().includes(keyword);

    const matchesType =
      !selectedType ||
      String(menu.type).trim() === selectedType;

    return matchesKeyword && matchesType;

  });

  if (!filteredMenus.length) {

    grid.innerHTML = "";

    message.textContent = catalogMenus.length
      ? "Tidak ada menu yang sesuai dengan pencarian."
      : "Belum ada data menu aktif.";

    return;

  }

  message.textContent =
    "Menampilkan " + filteredMenus.length + " menu.";

  grid.innerHTML = filteredMenus.map(menu => {

    const image = menu.image_url
      ? `
        <img
          src="${escapeHtml(menu.image_url)}"
          alt="${escapeHtml(menu.name)}"
          style="width:100%;height:150px;object-fit:cover;border-radius:10px 10px 0 0;"
          onerror="this.style.display='none'"
        >
      `
      : "";

    return `
      <div class="panel" style="padding:12px;">

        ${image}

        <div style="padding:8px 0;">

          <span class="muted">
            ${escapeHtml(menu.type)}
          </span>

          <h3>
            ${escapeHtml(menu.name)}
          </h3>

          <p>
            Rp ${Number(menu.price || 0).toLocaleString("id-ID")}
          </p>

          <small class="muted">
            SKU: ${escapeHtml(menu.sku || "-")}
          </small>

        </div>

      </div>
    `;

  }).join("");

}


// ========================================
// DAFTAR MEJA
// ========================================

let tableList = [];


async function renderTableList() {

  $("content").innerHTML = `
    <div class="panel">

      <div class="user-toolbar">

        <div>
          <h3>Daftar Meja</h3>

          <p class="muted">
            Informasi meja dan kapasitas tempat duduk.
          </p>
        </div>

        <button class="btn" id="reloadTableBtn">
          Muat Ulang
        </button>

      </div>

      <div class="user-toolbar">

        <input
          type="search"
          id="tableSearch"
          placeholder="Cari nama meja atau area..."
        >

        <select id="tableStatusFilter">
          <option value="">Semua Status</option>
          <option value="AVAILABLE">Tersedia</option>
          <option value="OCCUPIED">Terisi</option>
          <option value="RESERVED">Dipesan</option>
        </select>

      </div>

      <div id="tableMessage" class="muted">
        Memuat data meja...
      </div>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>Nama Meja</th>
              <th>Kapasitas</th>
              <th>Area</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody id="tableListBody">
            <tr>
              <td colspan="4">Memuat data...</td>
            </tr>
          </tbody>

        </table>

      </div>

    </div>
  `;

  $("reloadTableBtn").onclick = loadAndRenderTables;

  $("tableSearch").addEventListener("input", renderTableRows);

  $("tableStatusFilter").addEventListener("change", renderTableRows);

  await loadAndRenderTables();

}


async function loadAndRenderTables() {

  const message = $("tableMessage");

  message.textContent = "Memuat data meja...";

  try {

    const result = await api("getTables");

    tableList = Array.isArray(result)
      ? result
      : (result?.tables || []);

    renderTableRows();

  } catch (err) {

    message.textContent = err.message;

    $("tableListBody").innerHTML = `
      <tr>
        <td colspan="4">
          ${escapeHtml(err.message)}
        </td>
      </tr>
    `;

  }

}


function renderTableRows() {

  const tbody = $("tableListBody");
  const message = $("tableMessage");

  if (!tbody || !message) {
    return;
  }

  const keyword = $("tableSearch").value
    .trim()
    .toLowerCase();

  const selectedStatus = $("tableStatusFilter").value;

  const filteredTables = tableList.filter(table => {

    const matchesKeyword =
      String(table.table_name || "").toLowerCase().includes(keyword) ||
      String(table.area || "").toLowerCase().includes(keyword);

    const matchesStatus =
      !selectedStatus ||
      String(table.status).toUpperCase() === selectedStatus;

    return matchesKeyword && matchesStatus;

  });

  message.textContent =
    "Total meja ditemukan: " + filteredTables.length;

  if (!filteredTables.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="4">
          Tidak ada data meja.
        </td>
      </tr>
    `;

    return;

  }

  tbody.innerHTML = filteredTables.map(table => {

    const status = String(table.status || "").toUpperCase();

    let statusLabel = status || "-";

    if (status === "AVAILABLE") statusLabel = "Tersedia";
    if (status === "OCCUPIED") statusLabel = "Terisi";
    if (status === "RESERVED") statusLabel = "Dipesan";

    return `
      <tr>

        <td>
          ${escapeHtml(table.table_name)}
        </td>

        <td>
          ${escapeHtml(table.capacity)}
          orang
        </td>

        <td>
          ${escapeHtml(table.area || "-")}
        </td>

        <td>
          ${escapeHtml(statusLabel)}
        </td>

      </tr>
    `;

  }).join("");

}

/* =====================================================
   PACKAGE MANAGEMENT - FRONTEND
===================================================== */

let packageList = [];
let packageMenuList = [];
let packageEditorId = null;


/**
 * Memuat data paket dari backend.
 */
async function loadPackages() {
  const result = await api("getPackages");

  packageList = Array.isArray(result)
    ? result
    : (result.packages || []);

  return packageList;
}


/**
 * Memuat menu aktif untuk komposisi paket.
 */
async function loadPackageMenus() {
  const result = await api("getMenus");

  packageMenuList = Array.isArray(result)
    ? result
    : (result.menus || []);

  packageMenuList = packageMenuList.filter(function(menu) {
    return String(menu.type).trim() !== "Paket" &&
      String(menu.active).toLowerCase() !== "false";
  });

  return packageMenuList;
}


/**
 * Halaman katalog paket untuk ORDER.
 */
async function renderPackageCatalog() {
  $("content").innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h3>Menu Paket</h3>
          <p class="muted">Daftar paket yang tersedia.</p>
        </div>
        <button class="btn" id="reloadPackageCatalog">
          Muat Ulang
        </button>
      </div>

      <input
        id="packageCatalogSearch"
        placeholder="Cari nama paket..."
      >

      <p id="packageCatalogMessage" class="muted">
        Memuat paket...
      </p>

      <div id="packageCatalogGrid" class="package-grid"></div>
    </div>
  `;

  $("reloadPackageCatalog").onclick = loadPackageCatalog;

  $("packageCatalogSearch").addEventListener(
    "input",
    renderPackageCatalogCards
  );

  await loadPackageCatalog();
}


/**
 * Memuat katalog paket.
 */
async function loadPackageCatalog() {
  const message = $("packageCatalogMessage");

  message.textContent = "Memuat paket...";

  try {
    await loadPackages();
    renderPackageCatalogCards();
  } catch (error) {
    message.textContent = error.message;
  }
}


/**
 * Menampilkan kartu paket.
 */
function renderPackageCatalogCards() {
  const grid = $("packageCatalogGrid");
  const message = $("packageCatalogMessage");

  if (!grid || !message) return;

  const keyword = $("packageCatalogSearch")
    .value
    .trim()
    .toLowerCase();

  const filtered = packageList.filter(function(item) {
    return String(item.name || "")
      .toLowerCase()
      .includes(keyword);
  });

  if (!filtered.length) {
    grid.innerHTML = "";
    message.textContent = "Belum ada paket yang tersedia.";
    return;
  }

  message.textContent = filtered.length + " paket tersedia.";

  grid.innerHTML = filtered.map(function(item) {
    return `
      <div class="package-card">
        <div class="package-card-body">
          <span class="package-label">PAKET</span>
          <h3>${escapeHtml(item.name)}</h3>
          <p>${escapeHtml(item.description || "")}</p>
          <strong>
            ${formatRupiah(item.price)}
          </strong>
        </div>
      </div>
    `;
  }).join("");
}


/**
 * Halaman pengelolaan paket untuk OWNER.
 */
async function renderPackageManagement() {
  $("content").innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h3>Pengaturan Paket</h3>
          <p class="muted">
            Tambah dan kelola paket menu kafe.
          </p>
        </div>

        <button class="btn primary" id="addPackageBtn">
          + Tambah Paket
        </button>
      </div>

      <input
        id="packageManagementSearch"
        placeholder="Cari paket..."
      >

      <p id="packageManagementMessage" class="muted">
        Memuat data...
      </p>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nama Paket</th>
              <th>Harga</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody id="packageManagementBody"></tbody>
        </table>
      </div>
    </div>
  `;

  $("addPackageBtn").onclick = function() {
    showPackageEditor();
  };

  $("packageManagementSearch").addEventListener(
    "input",
    renderPackageManagementRows
  );

  await loadPackageManagement();
}


/**
 * Memuat data pengelolaan paket.
 */
async function loadPackageManagement() {
  const message = $("packageManagementMessage");

  message.textContent = "Memuat data paket...";

  try {
    await loadPackages();
    renderPackageManagementRows();
  } catch (error) {
    message.textContent = error.message;
  }
}


/**
 * Menampilkan tabel paket.
 */
function renderPackageManagementRows() {
  const body = $("packageManagementBody");
  const message = $("packageManagementMessage");

  if (!body || !message) return;

  const keyword = $("packageManagementSearch")
    .value
    .trim()
    .toLowerCase();

  const filtered = packageList.filter(function(item) {
    return String(item.name || "")
      .toLowerCase()
      .includes(keyword);
  });

  if (!filtered.length) {
    body.innerHTML = `
      <tr>
        <td colspan="4">Belum ada data paket.</td>
      </tr>
    `;

    message.textContent = "Tidak ada paket ditemukan.";
    return;
  }

  message.textContent = filtered.length + " paket ditemukan.";

  body.innerHTML = filtered.map(function(item) {
    const active =
      String(item.active).toLowerCase() !== "false";

    return `
      <tr>
        <td>
          <b>${escapeHtml(item.name)}</b>
          <small>${escapeHtml(item.description || "")}</small>
        </td>

        <td>${formatRupiah(item.price)}</td>

        <td>
          ${active ? "Aktif" : "Nonaktif"}
        </td>

        <td>
          <button
            class="btn small"
            onclick="editPackage('${escapeHtml(item.package_id)}')"
          >
            Edit
          </button>

          <button
            class="btn small"
            onclick="togglePackage('${escapeHtml(item.package_id)}', ${!active})"
          >
            ${active ? "Nonaktifkan" : "Aktifkan"}
          </button>
        </td>
      </tr>
    `;
  }).join("");
}


/**
 * Menampilkan form tambah paket.
 */
async function showPackageEditor(packageId) {
  packageEditorId = packageId || null;

  try {
    await loadPackageMenus();

    let selectedPackage = null;
    let selectedDetails = [];

    if (packageEditorId) {
      await loadPackages();

      selectedPackage = packageList.find(function(item) {
        return String(item.package_id) === String(packageEditorId);
      });

      if (!selectedPackage) {
        throw new Error("Paket tidak ditemukan.");
      }

      const result = await api("getPackages");

      const details = result.details || [];

      selectedDetails = details.filter(function(item) {
        return String(item.package_id) === String(packageEditorId);
      });
    }

    const selectedMap = {};

    selectedDetails.forEach(function(item) {
      selectedMap[item.menu_id] = Number(item.qty);
    });

    $("content").innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3>${selectedPackage ? "Edit Paket" : "Tambah Paket"}</h3>
            <p class="muted">
              Atur informasi dan komposisi paket.
            </p>
          </div>
        </div>

        <form id="packageForm">

          <label>Nama Paket</label>
          <input
            id="packageName"
            required
            value="${escapeHtml(selectedPackage?.name || "")}"
            placeholder="Contoh: Paket Hemat A"
          >

          <label>Harga Paket</label>
          <input
            id="packagePrice"
            type="number"
            min="1"
            required
            value="${selectedPackage?.price || ""}"
            placeholder="30000"
          >

          <label>Deskripsi</label>
          <textarea
            id="packageDescription"
            placeholder="Deskripsi paket"
          >${escapeHtml(selectedPackage?.description || "")}</textarea>

          <h3>Komposisi Paket</h3>

          <p class="muted">
            Pilih menu dan tentukan jumlahnya.
          </p>

          <div class="package-menu-list">
            ${packageMenuList.map(function(menu) {
              const qty = selectedMap[menu.menu_id] || "";

              return `
                <div class="package-menu-row">
                  <label>
                    <input
                      type="checkbox"
                      class="package-menu-check"
                      value="${escapeHtml(menu.menu_id)}"
                      ${qty ? "checked" : ""}
                    >

                    <span>
                      <b>${escapeHtml(menu.name)}</b>
                      <small>${formatRupiah(menu.price)}</small>
                    </span>
                  </label>

                  <input
                    type="number"
                    class="package-menu-qty"
                    data-menu-id="${escapeHtml(menu.menu_id)}"
                    min="1"
                    value="${qty}"
                    placeholder="Qty"
                    ${qty ? "" : "disabled"}
                  >
                </div>
              `;
            }).join("")}
          </div>

          <div class="form-actions">
            <button type="button" class="btn" id="cancelPackageBtn">
              Kembali
            </button>

            <button type="submit" class="btn primary">
              Simpan Paket
            </button>
          </div>

          <p id="packageEditorMessage" class="error"></p>

        </form>
      </div>
    `;

    document.querySelectorAll(".package-menu-check").forEach(function(check) {
      check.addEventListener("change", function() {
        const row = check.closest(".package-menu-row");
        const qtyInput = row.querySelector(".package-menu-qty");

        qtyInput.disabled = !check.checked;

        if (check.checked && !qtyInput.value) {
          qtyInput.value = "1";
        }
      });
    });

    $("cancelPackageBtn").onclick = function() {
      renderPackageManagement();
    };

    $("packageForm").onsubmit = savePackage;

  } catch (error) {
    $("content").innerHTML = `
      <div class="panel">
        <p class="error">${escapeHtml(error.message)}</p>
        <button class="btn" onclick="renderPackageManagement()">
          Kembali
        </button>
      </div>
    `;
  }
}


/**
 * Mengambil data komposisi dari form.
 */
function collectPackageItems() {
  const items = [];

  document.querySelectorAll(".package-menu-check:checked")
    .forEach(function(check) {

      const row = check.closest(".package-menu-row");
      const qty = Number(
        row.querySelector(".package-menu-qty").value
      );

      items.push({
        menu_id: check.value,
        qty: qty
      });

    });

  return items;
}


/**
 * Menyimpan paket baru atau mengubah paket.
 */
async function savePackage(event) {
  event.preventDefault();

  const message = $("packageEditorMessage");

  const data = {
    name: $("packageName").value.trim(),
    price: Number($("packagePrice").value),
    description: $("packageDescription").value.trim(),
    items: collectPackageItems()
  };

  if (!data.items.length) {
    message.textContent = "Pilih minimal satu menu.";
    return;
  }

  if (data.items.some(function(item) {
    return !Number.isInteger(item.qty) || item.qty <= 0;
  })) {
    message.textContent = "Jumlah setiap menu harus lebih dari nol.";
    return;
  }

  try {
    if (packageEditorId) {
      data.package_id = packageEditorId;

      await api("updatePackage", {
        data: data
      });

    } else {
      await api("createPackage", {
        data: data
      });
    }

    alert("Paket berhasil disimpan.");

    await renderPackageManagement();

  } catch (error) {
    message.textContent = error.message;
  }
}


/**
 * Membuka editor paket.
 */
function editPackage(packageId) {
  showPackageEditor(packageId);
}


/**
 * Mengubah status paket.
 */
async function togglePackage(packageId, active) {
  const confirmation = confirm(
    active
      ? "Aktifkan paket ini?"
      : "Nonaktifkan paket ini?"
  );

  if (!confirmation) return;

  try {
    await api("setPackageActive", {
      data: {
        package_id: packageId,
        active: active
      }
    });

    await loadPackageManagement();

  } catch (error) {
    alert(error.message);
  }
}


// ========================================
// DATA CUSTOMER MANAGEMENT
// ========================================


// ----------------------------------------
// MENAMPILKAN HALAMAN DATA CUSTOMER
// ----------------------------------------

async function renderCustomerManagement() {

  customerEditor = null;

  customerFilter = "ALL";

  $("content").innerHTML = `

    <div class="panel">

      <h3>Data Customer</h3>

      <p class="muted">
        Mengelola informasi pelanggan kafe.
      </p>

      <div id="customerMessage"></div>

      <div class="user-stats">

        <div class="stat">
          <small>Total Customer</small>
          <strong id="totalCustomers">0</strong>
        </div>

        <div class="stat">
          <small>Memiliki Nomor Telepon</small>
          <strong id="customersWithPhone">0</strong>
        </div>

        <div class="stat">
          <small>Tanpa Nomor Telepon</small>
          <strong id="customersWithoutPhone">0</strong>
        </div>

      </div>

      <div class="user-toolbar">

        <h3>Daftar Customer</h3>

        <button
          class="btn primary"
          id="addCustomerBtn">
          + Tambah Customer
        </button>

      </div>

      <div id="customerEditor"></div>

      <div class="customer-toolbar">

        <input
          type="search"
          id="customerSearch"
          placeholder="Cari nama, telepon, atau email..."
        >

        <select id="customerFilter">

          <option value="ALL">
            Semua Customer
          </option>

          <option value="WITH_PHONE">
            Memiliki Nomor Telepon
          </option>

          <option value="WITHOUT_PHONE">
            Tanpa Nomor Telepon
          </option>

        </select>

      </div>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>Nama Customer</th>
              <th>Telepon</th>
              <th>Email</th>
              <th>Alamat</th>
              <th>Tanggal Daftar</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody id="customerTableBody">

            <tr>
              <td colspan="6">
                Memuat data customer...
              </td>
            </tr>

          </tbody>

        </table>

      </div>

    </div>

  `;

  $("addCustomerBtn").onclick = () => {
    showCustomerEditor();
  };

  $("customerSearch").addEventListener("input", () => {
    renderCustomerTable();
  });

  $("customerFilter").addEventListener("change", event => {
    customerFilter = event.target.value;
    renderCustomerTable();
  });

  $("customerTableBody").addEventListener(
    "click",
    handleCustomerAction
  );

  await loadCustomers();

}


// ----------------------------------------
// MENGAMBIL DATA CUSTOMER
// ----------------------------------------

async function loadCustomers() {

  const tbody = $("customerTableBody");

  try {

    const result = await api("getCustomers");

    customerList = Array.isArray(result)
      ? result
      : (result?.customers || []);

    renderCustomerTable();

  } catch (err) {

    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          ${escapeHtml(err.message)}
        </td>
      </tr>
    `;

  }

}


// ----------------------------------------
// MENAMPILKAN TABEL CUSTOMER
// ----------------------------------------

function renderCustomerTable() {

  const tbody = $("customerTableBody");

  if (!tbody) return;

  const search = $("customerSearch")
    .value
    .trim()
    .toLowerCase();

  const filtered = customerList.filter(customer => {

    const searchable = [
      customer.name,
      customer.phone,
      customer.email,
      customer.address
    ].join(" ").toLowerCase();

    const matchSearch = searchable.includes(search);

    const hasPhone = String(
      customer.phone || ""
    ).trim() !== "";

    let matchFilter = true;

    if (customerFilter === "WITH_PHONE") {
      matchFilter = hasPhone;
    }

    if (customerFilter === "WITHOUT_PHONE") {
      matchFilter = !hasPhone;
    }

    return matchSearch && matchFilter;

  });

  const withPhone = customerList.filter(customer =>
    String(customer.phone || "").trim() !== ""
  ).length;

  $("totalCustomers").textContent = customerList.length;

  $("customersWithPhone").textContent = withPhone;

  $("customersWithoutPhone").textContent =
    customerList.length - withPhone;


  if (!filtered.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          Tidak ada data customer yang sesuai.
        </td>
      </tr>
    `;

    return;

  }


  tbody.innerHTML = filtered.map(customer => {

    return `

      <tr>

        <td>
          <b>${escapeHtml(customer.name)}</b>
        </td>

        <td>
          ${escapeHtml(customer.phone || "-")}
        </td>

        <td>
          ${escapeHtml(customer.email || "-")}
        </td>

        <td>
          ${escapeHtml(customer.address || "-")}
        </td>

        <td>
          ${formatCustomerDate(customer.created_at)}
        </td>

        <td>

          <div class="user-actions">

            <button
              class="btn small"
              data-action="edit"
              data-id="${escapeHtml(customer.customer_id)}">
              Edit
            </button>

            <button
              class="btn small danger"
              data-action="delete"
              data-id="${escapeHtml(customer.customer_id)}">
              Hapus
            </button>

          </div>

        </td>

      </tr>

    `;

  }).join("");

}


// ----------------------------------------
// FORMAT TANGGAL CUSTOMER
// ----------------------------------------

function formatCustomerDate(value) {

  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return escapeHtml(value);
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

}


// ----------------------------------------
// FORM TAMBAH / EDIT CUSTOMER
// ----------------------------------------

function showCustomerEditor(customer = null) {

  customerEditor = customer;

  const editor = $("customerEditor");

  editor.innerHTML = `

    <div class="user-editor">

      <h3>
        ${customer ? "Edit Customer" : "Tambah Customer Baru"}
      </h3>

      <form id="customerForm">

        <label>Nama Customer *</label>

        <input
          name="name"
          required
          value="${escapeHtml(customer?.name || "")}"
          placeholder="Masukkan nama customer"
        >

        <label>Nomor Telepon</label>

        <input
          name="phone"
          type="tel"
          value="${escapeHtml(customer?.phone || "")}"
          placeholder="Contoh: 081234567890"
        >

        <label>Email</label>

        <input
          name="email"
          type="email"
          value="${escapeHtml(customer?.email || "")}"
          placeholder="Alamat email customer"
        >

        <label>Alamat</label>

        <textarea
          name="address"
          rows="3"
          placeholder="Alamat customer"
        >${escapeHtml(customer?.address || "")}</textarea>

        <label>Catatan</label>

        <textarea
          name="notes"
          rows="3"
          placeholder="Catatan tambahan"
        >${escapeHtml(customer?.notes || "")}</textarea>

        <div class="user-form-actions">

          <button
            class="btn primary"
            type="submit">
            Simpan
          </button>

          <button
            class="btn"
            type="button"
            id="cancelCustomerBtn">
            Batal
          </button>

        </div>

      </form>

    </div>

  `;

  $("cancelCustomerBtn").onclick = () => {

    customerEditor = null;

    editor.innerHTML = "";

  };

  $("customerForm").addEventListener(
    "submit",
    saveCustomer
  );

}


// ----------------------------------------
// SIMPAN CUSTOMER
// ----------------------------------------

async function saveCustomer(event) {

  event.preventDefault();

  const form = event.currentTarget;

  const values = Object.fromEntries(
    new FormData(form).entries()
  );

  const data = {
    name: values.name.trim(),
    phone: values.phone.trim(),
    email: values.email.trim(),
    address: values.address.trim(),
    notes: values.notes.trim()
  };

  try {

    if (customerEditor) {

      data.customer_id = customerEditor.customer_id;

      await api("updateCustomer", {
        data: data
      });

      showCustomerMessage(
        "Data customer berhasil diperbarui.",
        "success"
      );

    } else {

      await api("createCustomer", {
        data: data
      });

      showCustomerMessage(
        "Customer berhasil ditambahkan.",
        "success"
      );

    }

    customerEditor = null;

    $("customerEditor").innerHTML = "";

    await loadCustomers();

  } catch (err) {

    showCustomerMessage(
      err.message,
      "error"
    );

  }

}


// ----------------------------------------
// AKSI EDIT DAN HAPUS CUSTOMER
// ----------------------------------------

async function handleCustomerAction(event) {

  const button = event.target.closest("[data-action]");

  if (!button) return;

  const action = button.dataset.action;

  const customerId = button.dataset.id;

  const customer = customerList.find(item =>
    String(item.customer_id) === String(customerId)
  );

  if (!customer) return;


  try {

    if (action === "edit") {

      showCustomerEditor(customer);

      return;

    }


    if (action === "delete") {

      const confirmation = confirm(
        "Hapus customer " + customer.name + "?"
      );

      if (!confirmation) return;

      await api("deleteCustomer", {
        data: {
          customer_id: customerId
        }
      });

      customerEditor = null;

      $("customerEditor").innerHTML = "";

      showCustomerMessage(
        "Customer berhasil dihapus.",
        "success"
      );

      await loadCustomers();

    }

  } catch (err) {

    showCustomerMessage(
      err.message,
      "error"
    );

  }

}


// ----------------------------------------
// PESAN DATA CUSTOMER
// ----------------------------------------

function showCustomerMessage(message, type = "success") {

  const target = $("customerMessage");

  if (!target) return;

  target.innerHTML = `

    <div class="user-message ${type}">
      ${escapeHtml(message)}
    </div>

  `;

}

// ======================================
// DATA SUPPLIER
// ======================================

let supplierList = [];
let supplierEditor = null;
let supplierFilter = "ALL";


function renderSupplierManagement() {

  $("content").innerHTML = `

    <div class="panel">

      <div class="user-toolbar">

        <input
          type="text"
          id="supplierSearch"
          placeholder="Cari nama, kode, kontak, atau telepon..."
        >

        <select id="supplierFilter">
          <option value="ALL">Semua Supplier</option>
          <option value="ACTIVE">Aktif</option>
          <option value="INACTIVE">Tidak Aktif</option>
        </select>

        <button class="btn primary" id="addSupplierBtn">
          + Tambah Supplier
        </button>

      </div>

      <div id="supplierStats" class="user-stats"></div>

      <div id="supplierMessage" class="user-message"></div>

      <div id="supplierEditor"></div>

      <div id="supplierTable" class="table-wrap">
        Memuat data supplier...
      </div>

    </div>

  `;

  $("supplierSearch").addEventListener("input", renderSupplierTable);

  $("supplierFilter").addEventListener("change", function() {
    supplierFilter = this.value;
    renderSupplierTable();
  });

  $("addSupplierBtn").onclick = function() {
    showSupplierEditor();
  };

  loadSuppliers();

}


async function loadSuppliers() {

  try {

    const result = await api("getSuppliers");

    supplierList = Array.isArray(result)
      ? result
      : (result.suppliers || []);

    renderSupplierTable();

  } catch (error) {

    $("supplierTable").innerHTML = `
      <div class="panel">
        Gagal memuat supplier: ${escapeHtml(error.message)}
      </div>
    `;

  }

}


function isSupplierActive(value) {

  return value === true ||
    String(value).toLowerCase() === "true" ||
    String(value) === "1";

}


function renderSupplierTable() {

  const search = $("supplierSearch").value.toLowerCase();

  const filtered = supplierList.filter(supplier => {

    const text = [
      supplier.supplier_code,
      supplier.name,
      supplier.contact_person,
      supplier.phone,
      supplier.email
    ].join(" ").toLowerCase();

    const matchSearch = text.includes(search);

    const active = isSupplierActive(supplier.active);

    const matchFilter =
      supplierFilter === "ALL" ||
      (supplierFilter === "ACTIVE" && active) ||
      (supplierFilter === "INACTIVE" && !active);

    return matchSearch && matchFilter;

  });

  const activeCount = supplierList.filter(s =>
    isSupplierActive(s.active)
  ).length;

  const inactiveCount = supplierList.length - activeCount;

  $("supplierStats").innerHTML = `
    <div class="stat">
      <small>Total Supplier</small>
      <strong>${supplierList.length}</strong>
    </div>

    <div class="stat">
      <small>Aktif</small>
      <strong>${activeCount}</strong>
    </div>

    <div class="stat">
      <small>Tidak Aktif</small>
      <strong>${inactiveCount}</strong>
    </div>
  `;

  if (!filtered.length) {

    $("supplierTable").innerHTML = `
      <div class="empty-state">
        Tidak ada data supplier.
      </div>
    `;

    return;

  }

  $("supplierTable").innerHTML = `

    <table class="user-table">

      <thead>
        <tr>
          <th>Kode</th>
          <th>Nama Supplier</th>
          <th>Kontak</th>
          <th>Telepon</th>
          <th>Email</th>
          <th>Status</th>
          <th>Aksi</th>
        </tr>
      </thead>

      <tbody>

        ${filtered.map(supplier => {

          const active = isSupplierActive(supplier.active);

          return `
            <tr>

              <td>${escapeHtml(supplier.supplier_code || "-")}</td>

              <td>
                <b>${escapeHtml(supplier.name || "-")}</b>
              </td>

              <td>${escapeHtml(supplier.contact_person || "-")}</td>

              <td>${escapeHtml(supplier.phone || "-")}</td>

              <td>${escapeHtml(supplier.email || "-")}</td>

              <td>
                <span class="supplier-status ${active ? "active" : "inactive"}">
                  ${active ? "Aktif" : "Tidak Aktif"}
                </span>
              </td>

              <td class="user-actions">

                <button
                  class="btn"
                  onclick="handleSupplierAction('edit','${escapeHtml(supplier.supplier_id)}')">
                  Edit
                </button>

                <button
                  class="btn"
                  onclick="handleSupplierAction('toggle','${escapeHtml(supplier.supplier_id)}')">
                  ${active ? "Nonaktifkan" : "Aktifkan"}
                </button>

                <button
                  class="btn danger"
                  onclick="handleSupplierAction('delete','${escapeHtml(supplier.supplier_id)}')">
                  Hapus
                </button>

              </td>

            </tr>
          `;

        }).join("")}

      </tbody>

    </table>

  `;

}


function showSupplierEditor(supplier = null) {

  supplierEditor = supplier;

  const editing = !!supplier;

  $("supplierEditor").innerHTML = `

    <div class="panel">

      <h3>${editing ? "Edit Supplier" : "Tambah Supplier"}</h3>

      <form id="supplierForm">

        <div class="supplier-form-grid">

          <div>
            <label>Nama Supplier *</label>
            <input
              id="supplierName"
              required
              value="${escapeHtml(supplier?.name || "")}"
            >
          </div>

          <div>
            <label>Nama Kontak</label>
            <input
              id="supplierContact"
              value="${escapeHtml(supplier?.contact_person || "")}"
            >
          </div>

          <div>
            <label>Nomor Telepon</label>
            <input
              id="supplierPhone"
              value="${escapeHtml(supplier?.phone || "")}"
            >
          </div>

          <div>
            <label>Email</label>
            <input
              id="supplierEmail"
              type="email"
              value="${escapeHtml(supplier?.email || "")}"
            >
          </div>

          <div class="supplier-full">
            <label>Alamat</label>
            <textarea id="supplierAddress">${escapeHtml(supplier?.address || "")}</textarea>
          </div>

          <div class="supplier-full">
            <label>Catatan</label>
            <textarea id="supplierNotes">${escapeHtml(supplier?.notes || "")}</textarea>
          </div>

        </div>

        <div class="user-form-actions">

          <button type="submit" class="btn primary">
            Simpan
          </button>

          <button type="button" class="btn" id="cancelSupplierBtn">
            Batal
          </button>

        </div>

      </form>

    </div>

  `;

  $("supplierForm").onsubmit = saveSupplier;

  $("cancelSupplierBtn").onclick = function() {
    $("supplierEditor").innerHTML = "";
    supplierEditor = null;
  };

}


async function saveSupplier(event) {

  event.preventDefault();

  const data = {

    supplier_id: supplierEditor?.supplier_id || "",

    name: $("supplierName").value.trim(),

    contact_person: $("supplierContact").value.trim(),

    phone: $("supplierPhone").value.trim(),

    email: $("supplierEmail").value.trim(),

    address: $("supplierAddress").value.trim(),

    notes: $("supplierNotes").value.trim()

  };

  try {

    if (supplierEditor) {

      await api("updateSupplier", { data });

      showSupplierMessage("Supplier berhasil diperbarui.");

    } else {

      await api("createSupplier", { data });

      showSupplierMessage("Supplier berhasil ditambahkan.");

    }

    supplierEditor = null;

    $("supplierEditor").innerHTML = "";

    await loadSuppliers();

  } catch (error) {

    showSupplierMessage(error.message, true);

  }

}


async function handleSupplierAction(action, supplierId) {

  const supplier = supplierList.find(item =>
    String(item.supplier_id) === String(supplierId)
  );

  if (!supplier) return;

  try {

    if (action === "edit") {

      showSupplierEditor(supplier);

      return;

    }

    if (action === "delete") {

      if (!confirm("Yakin ingin menghapus supplier ini?")) return;

      await api("deleteSupplier", {
        data: { supplier_id: supplierId }
      });

      showSupplierMessage("Supplier berhasil dihapus.");

    }

    if (action === "toggle") {

      const active = isSupplierActive(supplier.active);

      await api("setSupplierActive", {
        data: {
          supplier_id: supplierId,
          active: !active
        }
      });

      showSupplierMessage("Status supplier berhasil diperbarui.");

    }

    await loadSuppliers();

  } catch (error) {

    showSupplierMessage(error.message, true);

  }

}


function showSupplierMessage(message, isError = false) {

  const element = $("supplierMessage");

  if (!element) return;

  element.innerHTML = `
    <div class="${isError ? "error-message" : "success-message"}">
      ${escapeHtml(message)}
    </div>
  `;

}


// ======================================
// DATA KARYAWAN
// ======================================

// --------------------------------------
// HALAMAN DATA KARYAWAN
// --------------------------------------

async function renderEmployeeManagement() {

  employeeEditor = null;
  employeeFilter = "ALL";

  $("content").innerHTML = `

    <div class="panel">

      <h3>Data Karyawan</h3>

      <p class="muted">
        Mengelola informasi dan status kepegawaian.
      </p>

      <div id="employeeMessage"></div>

      <div class="user-stats">

        <div class="stat">
          <small>Total Karyawan</small>
          <strong id="totalEmployees">0</strong>
        </div>

        <div class="stat">
          <small>Karyawan Aktif</small>
          <strong id="activeEmployees">0</strong>
        </div>

        <div class="stat">
          <small>Karyawan Tidak Aktif</small>
          <strong id="inactiveEmployees">0</strong>
        </div>

      </div>

      <div class="user-toolbar">

        <h3>Daftar Karyawan</h3>

        <button
          class="btn primary"
          id="addEmployeeBtn">
          + Tambah Karyawan
        </button>

      </div>

      <div id="employeeEditor"></div>

      <div class="customer-toolbar">

        <input
          type="search"
          id="employeeSearch"
          placeholder="Cari kode, nama, jabatan, atau telepon..."
        >

        <select id="employeeFilter">

          <option value="ALL">Semua Karyawan</option>
          <option value="ACTIVE">Aktif</option>
          <option value="INACTIVE">Tidak Aktif</option>

        </select>

      </div>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama Karyawan</th>
              <th>Jabatan</th>
              <th>Telepon</th>
              <th>Status Kerja</th>
              <th>Tanggal Bergabung</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody id="employeeTableBody">

            <tr>
              <td colspan="8">
                Memuat data karyawan...
              </td>
            </tr>

          </tbody>

        </table>

      </div>

    </div>

  `;

  $("addEmployeeBtn").onclick = function() {
    showEmployeeEditor();
  };

  $("employeeSearch").addEventListener("input", function() {
    renderEmployeeTable();
  });

  $("employeeFilter").addEventListener("change", function(event) {
    employeeFilter = event.target.value;
    renderEmployeeTable();
  });

  $("employeeTableBody").addEventListener(
    "click",
    handleEmployeeAction
  );

  await loadEmployees();

}

// --------------------------------------
// MENGAMBIL DATA KARYAWAN
// --------------------------------------

async function loadEmployees() {

  const tbody = $("employeeTableBody");

  try {

    const result = await api("getEmployees");

    employeeList = Array.isArray(result)
      ? result
      : (result?.employees || []);

    renderEmployeeTable();

  } catch (err) {

    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          ${escapeHtml(err.message)}
        </td>
      </tr>
    `;

  }

}

// --------------------------------------
// STATUS KARYAWAN
// --------------------------------------

function isEmployeeActive(value) {

  return value === true ||
    String(value).toLowerCase() === "true" ||
    String(value) === "1";

}

function getEmploymentStatusLabel(status) {

  const labels = {
    PERMANENT: "Tetap",
    CONTRACT: "Kontrak",
    DAILY: "Harian"
  };

  return labels[String(status || "").toUpperCase()] || "-";

}

// --------------------------------------
// FORMAT TANGGAL
// --------------------------------------

function formatEmployeeDate(value) {

  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return escapeHtml(value);
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

}

function formatEmployeeDateInput(value) {

  if (!value) return "";

  let date;

  if (value instanceof Date) {
    date = value;
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) {

    const text = String(value);

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      return text;
    }

    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;

}

// --------------------------------------
// MENAMPILKAN TABEL KARYAWAN
// --------------------------------------

function renderEmployeeTable() {

  const tbody = $("employeeTableBody");

  if (!tbody) return;

  const search = $("employeeSearch")
    .value
    .trim()
    .toLowerCase();

  const filtered = employeeList.filter(employee => {

    const searchable = [
      employee.employee_code,
      employee.full_name,
      employee.position,
      employee.phone,
      employee.email
    ].join(" ").toLowerCase();

    const matchSearch = searchable.includes(search);

    const active = isEmployeeActive(employee.active);

    let matchFilter = true;

    if (employeeFilter === "ACTIVE") {
      matchFilter = active;
    }

    if (employeeFilter === "INACTIVE") {
      matchFilter = !active;
    }

    return matchSearch && matchFilter;

  });

  const activeCount = employeeList.filter(employee =>
    isEmployeeActive(employee.active)
  ).length;

  $("totalEmployees").textContent = employeeList.length;

  $("activeEmployees").textContent = activeCount;

  $("inactiveEmployees").textContent =
    employeeList.length - activeCount;

  if (!filtered.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          Tidak ada data karyawan yang sesuai.
        </td>
      </tr>
    `;

    return;

  }

  tbody.innerHTML = filtered.map(employee => {

    const active = isEmployeeActive(employee.active);

    return `

      <tr>

        <td>
          <b>${escapeHtml(employee.employee_code || "-")}</b>
        </td>

        <td>
          ${escapeHtml(employee.full_name || "-")}
        </td>

        <td>
          ${escapeHtml(employee.position || "-")}
        </td>

        <td>
          ${escapeHtml(employee.phone || "-")}
        </td>

        <td>
          ${getEmploymentStatusLabel(employee.employment_status)}
        </td>

        <td>
          ${formatEmployeeDate(employee.join_date)}
        </td>

        <td>
          <span class="supplier-status ${active ? "active" : "inactive"}">
            ${active ? "Aktif" : "Tidak Aktif"}
          </span>
        </td>

        <td>

          <div class="user-actions">

            <button
              class="btn small"
              data-action="edit"
              data-id="${escapeHtml(employee.employee_id)}">
              Edit
            </button>

            <button
              class="btn small"
              data-action="toggle"
              data-id="${escapeHtml(employee.employee_id)}">
              ${active ? "Nonaktifkan" : "Aktifkan"}
            </button>

            <button
              class="btn small danger"
              data-action="delete"
              data-id="${escapeHtml(employee.employee_id)}">
              Hapus
            </button>

          </div>

        </td>

      </tr>

    `;

  }).join("");

}

// --------------------------------------
// FORM TAMBAH / EDIT KARYAWAN
// --------------------------------------

function showEmployeeEditor(employee = null) {

  employeeEditor = employee;

  const editor = $("employeeEditor");

  const joinDate = formatEmployeeDateInput(
    employee?.join_date
  );

  editor.innerHTML = `

    <div class="user-editor">

      <h3>
        ${employee ? "Edit Data Karyawan" : "Tambah Karyawan Baru"}
      </h3>

      <form id="employeeForm">

        <div class="supplier-form-grid">

          <div>
            <label>Nama Lengkap *</label>

            <input
              type="text"
              id="employeeName"
              required
              value="${escapeHtml(employee?.full_name || "")}"
              placeholder="Nama lengkap karyawan"
            >
          </div>

          <div>
            <label>Jabatan *</label>

            <input
              type="text"
              id="employeePosition"
              required
              value="${escapeHtml(employee?.position || "")}"
              placeholder="Contoh: Barista, Kasir, Koki"
            >
          </div>

          <div>
            <label>Nomor Telepon</label>

            <input
              type="text"
              id="employeePhone"
              value="${escapeHtml(employee?.phone || "")}"
              placeholder="Nomor telepon"
            >
          </div>

          <div>
            <label>Email</label>

            <input
              type="email"
              id="employeeEmail"
              value="${escapeHtml(employee?.email || "")}"
              placeholder="Alamat email"
            >
          </div>

          <div>
            <label>Tanggal Bergabung</label>

            <input
              type="date"
              id="employeeJoinDate"
              value="${joinDate}"
            >
          </div>

          <div>
            <label>Status Kepegawaian</label>

            <select id="employeeEmploymentStatus">

              <option value="PERMANENT"
                ${employee?.employment_status === "PERMANENT" ? "selected" : ""}>
                Tetap
              </option>

              <option value="CONTRACT"
                ${employee?.employment_status === "CONTRACT" ? "selected" : ""}>
                Kontrak
              </option>

              <option value="DAILY"
                ${employee?.employment_status === "DAILY" ? "selected" : ""}>
                Harian
              </option>

            </select>
          </div>

          <div class="supplier-full">
            <label>Alamat</label>

            <textarea
              id="employeeAddress"
              rows="3"
              placeholder="Alamat lengkap"
            >${escapeHtml(employee?.address || "")}</textarea>
          </div>

          <div class="supplier-full">
            <label>Catatan</label>

            <textarea
              id="employeeNotes"
              rows="3"
              placeholder="Catatan tambahan"
            >${escapeHtml(employee?.notes || "")}</textarea>
          </div>

        </div>

        <div class="user-form-actions">

          <button
            type="submit"
            class="btn primary">
            Simpan
          </button>

          <button
            type="button"
            class="btn"
            id="cancelEmployeeBtn">
            Batal
          </button>

        </div>

      </form>

    </div>

  `;

  $("employeeForm").onsubmit = saveEmployee;

  $("cancelEmployeeBtn").onclick = function() {

    employeeEditor = null;

    $("employeeEditor").innerHTML = "";

  };

}

// --------------------------------------
// SIMPAN KARYAWAN
// --------------------------------------

async function saveEmployee(event) {

  event.preventDefault();

  const data = {

    employee_id: employeeEditor?.employee_id || "",

    full_name: $("employeeName").value.trim(),

    position: $("employeePosition").value.trim(),

    phone: $("employeePhone").value.trim(),

    email: $("employeeEmail").value.trim(),

    address: $("employeeAddress").value.trim(),

    join_date: $("employeeJoinDate").value,

    employment_status: $("employeeEmploymentStatus").value,

    notes: $("employeeNotes").value.trim()

  };

  try {

    if (employeeEditor) {

      await api("updateEmployee", {
        data: data
      });

      showEmployeeMessage(
        "Data karyawan berhasil diperbarui.",
        "success"
      );

    } else {

      await api("createEmployee", {
        data: data
      });

      showEmployeeMessage(
        "Karyawan berhasil ditambahkan.",
        "success"
      );

    }

    employeeEditor = null;

    $("employeeEditor").innerHTML = "";

    await loadEmployees();

  } catch (err) {

    showEmployeeMessage(
      err.message,
      "error"
    );

  }

}

// --------------------------------------
// AKSI EDIT, HAPUS, AKTIF/NONAKTIF
// --------------------------------------

async function handleEmployeeAction(event) {

  const button = event.target.closest("[data-action]");

  if (!button) return;

  const action = button.dataset.action;
  const employeeId = button.dataset.id;

  const employee = employeeList.find(item =>
    String(item.employee_id) === String(employeeId)
  );

  if (!employee) return;

  try {

    if (action === "edit") {

      showEmployeeEditor(employee);

      return;

    }

    if (action === "delete") {

      const confirmation = confirm(
        "Hapus data karyawan " +
        employee.full_name +
        "?"
      );

      if (!confirmation) return;

      await api("deleteEmployee", {
        data: {
          employee_id: employeeId
        }
      });

      employeeEditor = null;

      $("employeeEditor").innerHTML = "";

      showEmployeeMessage(
        "Data karyawan berhasil dihapus.",
        "success"
      );

      await loadEmployees();

      return;

    }

    if (action === "toggle") {

      const active = isEmployeeActive(employee.active);

      await api("setEmployeeActive", {
        data: {
          employee_id: employeeId,
          active: !active
        }
      });

      showEmployeeMessage(
        "Status karyawan berhasil diperbarui.",
        "success"
      );

      await loadEmployees();

    }

  } catch (err) {

    showEmployeeMessage(
      err.message,
      "error"
    );

  }

}

// --------------------------------------
// PESAN DATA KARYAWAN
// --------------------------------------

function showEmployeeMessage(message, type = "success") {

  const target = $("employeeMessage");

  if (!target) return;

  target.innerHTML = `

    <div class="user-message ${type}">
      ${escapeHtml(message)}
    </div>

  `;

}

// ========================================
// DATA MENU - OWNER MANAGEMENT
// ========================================

let menuManagementList = [];
let menuManagementCategories = [];
let menuManagementEditor = null;
let menuManagementFilter = "ALL";


// ----------------------------------------
// HALAMAN DATA MENU
// ----------------------------------------

async function renderMenuManagement() {

  menuManagementEditor = null;
  menuManagementFilter = "ALL";

  $("content").innerHTML = `

    <div class="panel">

      <h3>Data Menu</h3>

      <p class="muted">
        Mengelola daftar makanan, minuman, dan paket menu.
      </p>

      <div id="menuManagementMessage"></div>

      <div class="user-stats">

        <div class="stat">
          <small>Total Menu</small>
          <strong id="managementTotalMenus">0</strong>
        </div>

        <div class="stat">
          <small>Menu Aktif</small>
          <strong id="managementActiveMenus">0</strong>
        </div>

        <div class="stat">
          <small>Menu Nonaktif</small>
          <strong id="managementInactiveMenus">0</strong>
        </div>

      </div>

      <div class="user-toolbar">

        <h3>Daftar Menu</h3>

        <button
          class="btn primary"
          id="addManagementMenuBtn">
          + Tambah Menu
        </button>

      </div>

      <div id="menuManagementEditor"></div>

      <div class="customer-toolbar">

        <input
          type="search"
          id="managementMenuSearch"
          placeholder="Cari SKU atau nama menu..."
        >

        <select id="managementMenuTypeFilter">
          <option value="ALL">Semua Tipe</option>
          <option value="Makanan">Makanan</option>
          <option value="Minuman">Minuman</option>
          <option value="Paket">Paket</option>
        </select>

        <select id="managementMenuStatusFilter">
          <option value="ALL">Semua Status</option>
          <option value="ACTIVE">Aktif</option>
          <option value="INACTIVE">Nonaktif</option>
        </select>

        <button class="btn" id="reloadManagementMenuBtn">
          Muat Ulang
        </button>

      </div>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>SKU</th>
              <th>Nama Menu</th>
              <th>Tipe</th>
              <th>Harga Jual</th>
              <th>Harga Modal</th>
              <th>Stasiun</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody id="managementMenuTableBody">

            <tr>
              <td colspan="8">Memuat data menu...</td>
            </tr>

          </tbody>

        </table>

      </div>

    </div>

  `;

  $("addManagementMenuBtn").onclick = function() {
    showMenuManagementEditor();
  };

  $("reloadManagementMenuBtn").onclick = loadMenuManagement;

  $("managementMenuSearch").addEventListener(
    "input",
    renderMenuManagementTable
  );

  $("managementMenuTypeFilter").addEventListener(
    "change",
    renderMenuManagementTable
  );

  $("managementMenuStatusFilter").addEventListener(
    "change",
    renderMenuManagementTable
  );

  $("managementMenuTableBody").addEventListener(
    "click",
    handleMenuManagementAction
  );

  await loadMenuManagement();

}


// ----------------------------------------
// MEMUAT DATA MENU
// ----------------------------------------

async function loadMenuManagement() {

  const tbody = $("managementMenuTableBody");

  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="8">Memuat data menu...</td>
    </tr>
  `;

  try {

    const result = await api("getMenuManagement");

    menuManagementList = Array.isArray(result?.menus)
      ? result.menus
      : [];

    menuManagementCategories = Array.isArray(result?.categories)
      ? result.categories
      : [];
console.log("HASIL API:", result);
console.log("KATEGORI:", menuManagementCategories);
    renderMenuManagementTable();

    showMenuManagementMessage(
      "Data menu berhasil dimuat.",
      "success"
    );

  } catch (err) {

    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          ${escapeHtml(err.message)}
        </td>
      </tr>
    `;

    showMenuManagementMessage(
      err.message,
      "error"
    );

  }

}


// ----------------------------------------
// CEK STATUS MENU
// ----------------------------------------

function isMenuManagementActive(value) {

  if (
    value === true ||
    value === 1 ||
    String(value).toLowerCase() === "true" ||
    String(value) === "1"
  ) {
    return true;
  }

  return false;

}


// ----------------------------------------
// TABEL DATA MENU
// ----------------------------------------

function renderMenuManagementTable() {

  const tbody = $("managementMenuTableBody");

  if (!tbody) return;

  const keyword = $("managementMenuSearch")
    .value
    .trim()
    .toLowerCase();

  const selectedType = $("managementMenuTypeFilter").value;

  const selectedStatus = $("managementMenuStatusFilter").value;

  const filtered = menuManagementList.filter(menu => {

    const searchable = [
      menu.sku,
      menu.name,
      menu.description
    ].join(" ").toLowerCase();

    const matchSearch = searchable.includes(keyword);

    const matchType =
      selectedType === "ALL" ||
      String(menu.type) === selectedType;

    const active = isMenuManagementActive(menu.active);

    const matchStatus =
      selectedStatus === "ALL" ||
      (selectedStatus === "ACTIVE" && active) ||
      (selectedStatus === "INACTIVE" && !active);

    return matchSearch && matchType && matchStatus;

  });

  const activeCount = menuManagementList.filter(menu =>
    isMenuManagementActive(menu.active)
  ).length;

  $("managementTotalMenus").textContent =
    menuManagementList.length;

  $("managementActiveMenus").textContent =
    activeCount;

  $("managementInactiveMenus").textContent =
    menuManagementList.length - activeCount;

  if (!filtered.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          Tidak ada data menu yang sesuai.
        </td>
      </tr>
    `;

    return;

  }

  tbody.innerHTML = filtered.map(menu => {

    const active = isMenuManagementActive(menu.active);

    return `

      <tr>

        <td>
          ${escapeHtml(menu.sku || "-")}
        </td>

        <td>
          <b>${escapeHtml(menu.name || "-")}</b>
        </td>

        <td>
          ${escapeHtml(menu.type || "-")}
        </td>

        <td>
          ${formatRupiah(menu.price)}
        </td>

        <td>
          ${formatRupiah(menu.cost)}
        </td>

        <td>
          ${escapeHtml(menu.station || "-")}
        </td>

        <td>
          <span class="supplier-status ${active ? "active" : "inactive"}">
            ${active ? "Aktif" : "Nonaktif"}
          </span>
        </td>

        <td>

          <div class="user-actions">

            <button
              class="btn small"
              data-action="edit"
              data-id="${escapeHtml(menu.menu_id)}">
              Edit
            </button>

            <button
              class="btn small ${active ? "" : "success"}"
              data-action="toggle"
              data-id="${escapeHtml(menu.menu_id)}">
              ${active ? "Nonaktifkan" : "Aktifkan"}
            </button>

            <button
              class="btn small danger"
              data-action="delete"
              data-id="${escapeHtml(menu.menu_id)}">
              Arsipkan
            </button>

          </div>

        </td>

      </tr>

    `;

  }).join("");

}


// ----------------------------------------
// FORM TAMBAH / EDIT MENU
// ----------------------------------------


function showMenuManagementEditor(menu = null) {

  menuManagementEditor = menu;

  const editing = !!menu;

  const categoryOptions = menuManagementCategories.map(category => {

    const selected =
      String(category.category_id) === String(menu?.category_id || "")
        ? "selected"
        : "";

    return `
      <option
        value="${escapeHtml(category.category_id)}"
        ${selected}>
        ${escapeHtml(category.name)}
      </option>
    `;

  }).join("");

  $("menuManagementEditor").innerHTML = `

    <div class="user-editor">

      <h3>
        ${editing ? "Edit Menu" : "Tambah Menu Baru"}
      </h3>

      <form id="menuManagementForm">

        <div class="supplier-form-grid">

          <div>
            <label>SKU / Kode Menu</label>

            <input
              type="text"
              value="${editing ? escapeHtml(menu?.sku || "") : "Otomatis dibuat saat disimpan"}"
              readonly
              style="background:#f1f1f1; color:#666;"
            >

            ${!editing ? `
              <small style="color:#777;">
                SKU akan dibuat otomatis oleh sistem.
              </small>
            ` : ""}
          </div>

          <div>
            <label>Nama Menu *</label>

            <input
              id="managementMenuName"
              required
              value="${escapeHtml(menu?.name || "")}"
              placeholder="Nama menu"
            >
          </div>

          <div>
            <label>Tipe Menu *</label>

            <select id="managementMenuType" required>

              <option value="">Pilih Tipe</option>

              <option value="Makanan"
                ${menu?.type === "Makanan" ? "selected" : ""}>
                Makanan
              </option>

              <option value="Minuman"
                ${menu?.type === "Minuman" ? "selected" : ""}>
                Minuman
              </option>

              <option value="Paket"
                ${menu?.type === "Paket" ? "selected" : ""}>
                Paket
              </option>

            </select>
          </div>

          <div>
            <label>Kategori</label>

            <select id="managementMenuCategory">

              <option value="">Tanpa Kategori</option>

              ${categoryOptions}

            </select>
          </div>

          <div>
            <label>Harga Jual *</label>

            <input
              type="number"
              id="managementMenuPrice"
              min="0"
              step="1"
              required
              value="${escapeHtml(menu?.price ?? "0")}"
            >
          </div>

          <div>
            <label>Harga Modal</label>

            <input
              type="number"
              id="managementMenuCost"
              min="0"
              step="1"
              value="${escapeHtml(menu?.cost ?? "0")}"
            >
          </div>

          <div>
            <label>Stasiun</label>

            <select id="managementMenuStation">

              <option value="KITCHEN"
                ${menu?.station === "KITCHEN" ? "selected" : ""}>
                KITCHEN
              </option>

              <option value="BAR"
                ${menu?.station === "BAR" ? "selected" : ""}>
                BAR
              </option>

              <option value="BOTH"
                ${menu?.station === "BOTH" ? "selected" : ""}>
                BOTH
              </option>

            </select>
          </div>

          <div>
            <label>Pelacakan Stok</label>

            <select id="managementMenuStockTracking">

              <option value="false"
                ${!menu?.stock_tracking || String(menu?.stock_tracking) === "false" ? "selected" : ""}>
                Tidak
              </option>

              <option value="true"
                ${menu?.stock_tracking === true || String(menu?.stock_tracking) === "true" ? "selected" : ""}>
                Ya
              </option>

            </select>
          </div>

          <div class="supplier-full">
            <label>URL Gambar Menu</label>

            <input
              type="url"
              id="managementMenuImage"
              value="${escapeHtml(menu?.image_url || "")}"
              placeholder="https://..."
            >
          </div>

          <div class="supplier-full">
            <label>Deskripsi</label>

            <textarea
              id="managementMenuDescription"
              rows="3"
              placeholder="Deskripsi menu..."
            >${escapeHtml(menu?.description || "")}</textarea>
          </div>

        </div>

        <div class="user-form-actions">

          <button type="submit" class="btn primary">
            Simpan Menu
          </button>

          <button
            type="button"
            class="btn"
            id="cancelManagementMenuBtn">
            Batal
          </button>

        </div>

      </form>

    </div>

  `;

  $("menuManagementForm").onsubmit = saveMenuManagement;

  $("cancelManagementMenuBtn").onclick = function() {

    menuManagementEditor = null;

    $("menuManagementEditor").innerHTML = "";

  };

}



// ----------------------------------------
// SIMPAN MENU
// ----------------------------------------


async function saveMenuManagement(event) {

  event.preventDefault();

  const data = {

    menu_id: menuManagementEditor?.menu_id || "",

    name: $("managementMenuName").value.trim(),

    type: $("managementMenuType").value,

    category_id: $("managementMenuCategory").value,

    price: Number($("managementMenuPrice").value),

    cost: Number($("managementMenuCost").value || 0),

    station: $("managementMenuStation").value,

    stock_tracking:
      $("managementMenuStockTracking").value === "true",

    image_url: $("managementMenuImage").value.trim(),

    description: $("managementMenuDescription").value.trim()

  };

  try {

    if (menuManagementEditor) {

      await api("updateMenu", { data });

      showMenuManagementMessage(
        "Menu berhasil diperbarui.",
        "success"
      );

    } else {

      const result = await api("createMenu", { data });

      showMenuManagementMessage(
        "Menu berhasil ditambahkan. SKU: " +
        (result?.sku || "berhasil dibuat"),
        "success"
      );

    }

    menuManagementEditor = null;

    $("menuManagementEditor").innerHTML = "";

    await loadMenuManagement();

  } catch (err) {

    showMenuManagementMessage(
      err.message,
      "error"
    );

  }

}



// ----------------------------------------
// AKSI EDIT, AKTIF/NONAKTIF, ARSIP
// ----------------------------------------

async function handleMenuManagementAction(event) {

  const button = event.target.closest("[data-action]");

  if (!button) return;

  const action = button.dataset.action;

  const menuId = button.dataset.id;

  const menu = menuManagementList.find(item =>
    String(item.menu_id) === String(menuId)
  );

  if (!menu) return;

  try {

    if (action === "edit") {

      showMenuManagementEditor(menu);

      return;

    }

    if (action === "toggle") {

      const active = isMenuManagementActive(menu.active);

      const confirmation = confirm(
        active
          ? "Nonaktifkan menu " + menu.name + "?"
          : "Aktifkan menu " + menu.name + "?"
      );

      if (!confirmation) return;

      await api("setMenuActive", {
        data: {
          menu_id: menuId,
          active: !active
        }
      });

      showMenuManagementMessage(
        "Status menu berhasil diperbarui.",
        "success"
      );

    }

    if (action === "delete") {

      const confirmation = confirm(
        "Arsipkan menu " + menu.name + "?\n\n" +
        "Menu tidak akan dihapus permanen."
      );

      if (!confirmation) return;

      await api("deleteMenu", {
        data: {
          menu_id: menuId
        }
      });

      showMenuManagementMessage(
        "Menu berhasil diarsipkan.",
        "success"
      );

    }

    await loadMenuManagement();

  } catch (err) {

    showMenuManagementMessage(
      err.message,
      "error"
    );

  }

}


// ----------------------------------------
// PESAN DATA MENU
// ----------------------------------------

function showMenuManagementMessage(message, type = "success") {

  const target = $("menuManagementMessage");

  if (!target) return;

  target.innerHTML = `

    <div class="user-message ${type}">
      ${escapeHtml(message)}
    </div>

  `;

}

//-------------

// ======================================
// KATEGORI MENU MANAGEMENT
// ======================================


// --------------------------------------
// TAMPILKAN HALAMAN KATEGORI MENU
// --------------------------------------

async function renderCategoryManagement() {

  categoryManagementEditor = null;

  $("content").innerHTML = `

    <div class="panel">

      <h3>Kategori Menu</h3>

      <p class="muted">
        Mengelola kategori makanan, minuman, dan paket.
      </p>

      <div id="categoryManagementMessage"></div>

      <div class="user-stats">

        <div class="stat">
          <small>Total Kategori</small>
          <strong id="totalCategories">0</strong>
        </div>

        <div class="stat">
          <small>Kategori Aktif</small>
          <strong id="activeCategories">0</strong>
        </div>

        <div class="stat">
          <small>Kategori Nonaktif</small>
          <strong id="inactiveCategories">0</strong>
        </div>

      </div>

      <div class="user-toolbar">

        <h3>Daftar Kategori</h3>

        <button
          class="btn primary"
          id="addCategoryBtn">
          + Tambah Kategori
        </button>

      </div>

      <div id="categoryManagementEditor"></div>

      <div class="customer-toolbar">

        <input
          type="search"
          id="categoryManagementSearch"
          placeholder="Cari ID atau nama kategori..."
        >

      </div>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>ID Kategori</th>
              <th>Nama Kategori</th>
              <th>Tipe</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody id="categoryManagementTableBody">

            <tr>
              <td colspan="5">
                Memuat kategori...
              </td>
            </tr>

          </tbody>

        </table>

      </div>

    </div>

  `;


  $("addCategoryBtn").onclick = function() {

    showCategoryManagementEditor();

  };


  $("categoryManagementSearch").oninput = function() {

    renderCategoryManagementTable();

  };


  $("categoryManagementTableBody").addEventListener(
    "click",
    handleCategoryManagementAction
  );


  await loadCategoryManagement();

}


// --------------------------------------
// MUAT DATA KATEGORI
// --------------------------------------

async function loadCategoryManagement() {

  const tbody = $("categoryManagementTableBody");

  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="5">Memuat kategori...</td>
    </tr>
  `;

  try {

    const result = await api("getCategoryManagement");

    categoryManagementList =
      Array.isArray(result?.categories)
        ? result.categories
        : [];

    renderCategoryManagementTable();

  } catch (err) {

    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          ${escapeHtml(err.message)}
        </td>
      </tr>
    `;

    showCategoryManagementMessage(
      err.message,
      "error"
    );

  }

}


// --------------------------------------
// STATUS KATEGORI
// --------------------------------------

function isCategoryManagementActive(value) {

  return (
    value === true ||
    String(value).trim().toLowerCase() === "true" ||
    String(value).trim() === "1"
  );

}


// --------------------------------------
// TABEL KATEGORI
// --------------------------------------

function renderCategoryManagementTable() {

  const tbody = $("categoryManagementTableBody");

  if (!tbody) return;

  const search = (
    $("categoryManagementSearch")?.value || ""
  ).trim().toLowerCase();


  const activeCount = categoryManagementList.filter(item =>
    isCategoryManagementActive(item.active)
  ).length;


  $("totalCategories").textContent =
    categoryManagementList.length;

  $("activeCategories").textContent =
    activeCount;

  $("inactiveCategories").textContent =
    categoryManagementList.length - activeCount;


  const filtered = categoryManagementList.filter(item => {

    return (
      String(item.category_id || "").toLowerCase().includes(search) ||
      String(item.name || "").toLowerCase().includes(search) ||
      String(item.type || "").toLowerCase().includes(search)
    );

  });


  if (!filtered.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          Tidak ada kategori ditemukan.
        </td>
      </tr>
    `;

    return;

  }


  tbody.innerHTML = filtered.map(item => {

    const active = isCategoryManagementActive(item.active);

    return `

      <tr>

        <td>
          ${escapeHtml(item.category_id)}
        </td>

        <td>
          <strong>
            ${escapeHtml(item.name)}
          </strong>
        </td>

        <td>
          ${escapeHtml(item.type)}
        </td>

        <td>
          ${active ? "Aktif" : "Nonaktif"}
        </td>

        <td>

          <button
            class="btn"
            data-action="edit"
            data-id="${escapeHtml(item.category_id)}">
            Edit
          </button>

          <button
            class="btn"
            data-action="toggle"
            data-id="${escapeHtml(item.category_id)}">
            ${active ? "Nonaktifkan" : "Aktifkan"}
          </button>

        </td>

      </tr>

    `;

  }).join("");

}


// --------------------------------------
// FORM TAMBAH / EDIT KATEGORI
// --------------------------------------

function showCategoryManagementEditor(category = null) {

  categoryManagementEditor = category;

  const editing = !!category;

  const editor = $("categoryManagementEditor");

  editor.innerHTML = `

    <div class="user-editor">

      <h3>
        ${editing ? "Edit Kategori" : "Tambah Kategori Baru"}
      </h3>

      <form id="categoryManagementForm">

        <div class="supplier-form-grid">

          <div>
            <label>ID Kategori</label>

            <input
              type="text"
              value="${editing
                ? escapeHtml(category.category_id)
                : "Otomatis dibuat sistem"}"
              readonly
              style="background:#f1f1f1;color:#666;"
            >
          </div>

          <div>
            <label>Nama Kategori *</label>

            <input
              type="text"
              id="managementCategoryName"
              required
              maxlength="100"
              value="${editing
                ? escapeHtml(category.name)
                : ""}"
              placeholder="Contoh: Kopi"
            >
          </div>

          <div>
            <label>Tipe Kategori *</label>

            <select
              id="managementCategoryType"
              required>

              <option value="">
                Pilih Tipe
              </option>

              <option value="FOOD"
                ${category?.type === "FOOD" ? "selected" : ""}>
                FOOD - Makanan
              </option>

              <option value="DRINK"
                ${category?.type === "DRINK" ? "selected" : ""}>
                DRINK - Minuman
              </option>

              <option value="PACKAGE"
                ${category?.type === "PACKAGE" ? "selected" : ""}>
                PACKAGE - Paket
              </option>

            </select>
          </div>

        </div>

        <div class="user-form-actions">

          <button
            type="submit"
            class="btn primary">
            Simpan Kategori
          </button>

          <button
            type="button"
            class="btn"
            id="cancelCategoryManagementBtn">
            Batal
          </button>

        </div>

      </form>

    </div>

  `;


  $("categoryManagementForm").onsubmit =
    saveCategoryManagement;


  $("cancelCategoryManagementBtn").onclick = function() {

    categoryManagementEditor = null;

    editor.innerHTML = "";

  };

}


// --------------------------------------
// SIMPAN KATEGORI
// --------------------------------------

async function saveCategoryManagement(event) {

  event.preventDefault();

  const data = {

    category_id:
      categoryManagementEditor?.category_id || "",

    name:
      $("managementCategoryName").value.trim(),

    type:
      $("managementCategoryType").value

  };


  try {

    if (categoryManagementEditor) {

      await api("updateCategory", {
        data: data
      });

      showCategoryManagementMessage(
        "Kategori berhasil diperbarui.",
        "success"
      );

    } else {

      const result = await api("createCategory", {
        data: data
      });

      showCategoryManagementMessage(
        "Kategori berhasil ditambahkan. ID: " +
        (result?.category_id || ""),
        "success"
      );

    }


    categoryManagementEditor = null;

    $("categoryManagementEditor").innerHTML = "";

    await loadCategoryManagement();

  } catch (err) {

    showCategoryManagementMessage(
      err.message,
      "error"
    );

  }

}


// --------------------------------------
// AKSI EDIT / AKTIF / NONAKTIF
// --------------------------------------

async function handleCategoryManagementAction(event) {

  const button = event.target.closest("[data-action]");

  if (!button) return;

  const action = button.dataset.action;

  const categoryId = button.dataset.id;

  const category = categoryManagementList.find(item =>
    String(item.category_id) === String(categoryId)
  );

  if (!category) return;


  try {

    // EDIT KATEGORI

    if (action === "edit") {

      showCategoryManagementEditor(category);

      return;

    }


    // AKTIFKAN / NONAKTIFKAN

    if (action === "toggle") {

      const nextActive =
        !isCategoryManagementActive(category.active);

      const confirmation = confirm(
        nextActive
          ? "Aktifkan kategori " + category.name + "?"
          : "Nonaktifkan kategori " + category.name + "?"
      );

      if (!confirmation) return;


      await api("setCategoryActive", {

        data: {
          category_id: categoryId,
          active: nextActive
        }

      });


      showCategoryManagementMessage(
        nextActive
          ? "Kategori berhasil diaktifkan."
          : "Kategori berhasil dinonaktifkan.",
        "success"
      );


      await loadCategoryManagement();

    }

  } catch (err) {

    showCategoryManagementMessage(
      err.message,
      "error"
    );

  }

}


// --------------------------------------
// PESAN KATEGORI
// --------------------------------------

function showCategoryManagementMessage(message, type = "success") {

  const target = $("categoryManagementMessage");

  if (!target) return;

  target.innerHTML = `

    <div class="user-message ${type}">
      ${escapeHtml(message)}
    </div>

  `;

}

  
// ==========================================
// PEMBELIAN - FRONTEND
// ==========================================

let purchaseData = {
  suppliers: [],
  items: [],
  purchases: [],
  details: [],
  receipts: [],
  receiptDetails: []
};

// TAMPILKAN MODUL PEMBELIAN
async function renderPurchaseManagement() {

  $("content").innerHTML = `
    <div class="panel">

      <div class="user-toolbar">
        <h3>Manajemen Pembelian</h3>

        <button class="btn primary" id="addPurchaseBtn">
          + Pembelian Baru
        </button>
      </div>

      <div id="purchaseMessage"></div>
      <div id="purchaseEditor"></div>

      <div class="user-stats" id="purchaseStats"></div>

      <div class="table-wrap" id="purchaseTable">
        Memuat data pembelian...
      </div>

    </div>
  `;

  $("addPurchaseBtn").onclick = showPurchaseEditor;

  await loadPurchaseData();
}

// MUAT DATA PEMBELIAN
async function loadPurchaseData() {

  try {

    purchaseData = await api("getPurchaseData");

    purchaseData.suppliers = purchaseData.suppliers || [];
    purchaseData.items = purchaseData.items || [];
    purchaseData.purchases = purchaseData.purchases || [];
    purchaseData.details = purchaseData.details || [];
    purchaseData.receipts = purchaseData.receipts || [];
    purchaseData.receiptDetails = purchaseData.receiptDetails || [];

    renderPurchaseTable();

  } catch (error) {

    $("purchaseTable").innerHTML = `
      <div class="empty-state">
        Gagal memuat pembelian:
        ${escapeHtml(error.message)}
      </div>
    `;

  }

}

// STATUS PEMBELIAN
function purchaseStatusLabel(status) {

  const labels = {
    DRAFT: "Belum Diterima",
    PARTIAL: "Diterima Sebagian",
    RECEIVED: "Sudah Diterima",
    CANCELLED: "Dibatalkan"
  };

  return labels[status] || status;

}

// HITUNG JUMLAH DITERIMA
function getPurchaseReceivedQty(detailId) {

  return purchaseData.receiptDetails
    .filter(x =>
      String(x.purchase_detail_id) === String(detailId)
    )
    .reduce((total, x) => total + Number(x.qty || 0), 0);

}

// TABEL PEMBELIAN
function renderPurchaseTable() {

  const purchases = purchaseData.purchases || [];

  const draft = purchases.filter(x => x.status === "DRAFT").length;
  const partial = purchases.filter(x => x.status === "PARTIAL").length;
  const received = purchases.filter(x => x.status === "RECEIVED").length;

  $("purchaseStats").innerHTML = `
    <div class="stat">
      <small>Total Pembelian</small>
      <strong>${purchases.length}</strong>
    </div>

    <div class="stat">
      <small>Belum Diterima</small>
      <strong>${draft}</strong>
    </div>

    <div class="stat">
      <small>Diterima Sebagian</small>
      <strong>${partial}</strong>
    </div>

    <div class="stat">
      <small>Selesai Diterima</small>
      <strong>${received}</strong>
    </div>
  `;

  if (!purchases.length) {

    $("purchaseTable").innerHTML = `
      <div class="empty-state">
        Belum ada transaksi pembelian.
      </div>
    `;

    return;

  }

  const sorted = [...purchases].reverse();

  $("purchaseTable").innerHTML = `
    <table class="user-table">

      <thead>
        <tr>
          <th>Tanggal</th>
          <th>Supplier</th>
          <th>No. Faktur</th>
          <th>Total</th>
          <th>Status</th>
          <th>Aksi</th>
        </tr>
      </thead>

      <tbody>

        ${sorted.map(p => {

          const supplier = purchaseData.suppliers.find(
            s => String(s.supplier_id) === String(p.supplier_id)
          );

          const canReceive = ["DRAFT", "PARTIAL"].includes(p.status);

          return `
            <tr>

              <td>
                ${escapeHtml(
                  p.date
                    ? new Date(p.date).toLocaleDateString("id-ID")
                    : "-"
                )}
              </td>

              <td>
                ${escapeHtml(supplier?.name || "-")}
              </td>

              <td>
                ${escapeHtml(p.invoice_no || "-")}
              </td>

              <td>
                ${formatRupiah(p.total)}
              </td>

              <td>
                ${escapeHtml(purchaseStatusLabel(p.status))}
              </td>

              <td class="user-actions">

                <button class="btn"
                  onclick="showPurchaseDetail('${escapeHtml(p.purchase_id)}')">
                  Detail
                </button>

                ${canReceive ? `
                  <button class="btn primary"
                    onclick="showPurchaseReceive('${escapeHtml(p.purchase_id)}')">
                    Terima Barang
                  </button>

                  <button class="btn danger"
                    onclick="cancelPurchaseAction('${escapeHtml(p.purchase_id)}')">
                    Batalkan
                  </button>
                ` : ""}

              </td>

            </tr>
          `;

        }).join("")}

      </tbody>

    </table>
  `;

}

// FORM PEMBELIAN BARU
function showPurchaseEditor() {

  if (!purchaseData.suppliers.length) {
    showPurchaseMessage("Belum ada supplier aktif.", "error");
    return;
  }

  if (!purchaseData.items.length) {
    showPurchaseMessage("Belum ada barang persediaan aktif.", "error");
    return;
  }

  $("purchaseEditor").innerHTML = `

    <div class="panel">

      <h3>Pesanan Pembelian Baru</h3>

      <form id="purchaseForm">

        <div class="supplier-form-grid">

          <div>
            <label>Tanggal Pembelian</label>
            <input type="date"
              name="date"
              value="${new Date().toISOString().slice(0,10)}"
              required>
          </div>

          <div>
            <label>Supplier</label>
            <select name="supplier_id" required>
              <option value="">Pilih Supplier</option>

              ${purchaseData.suppliers.map(s => `
                <option value="${escapeHtml(s.supplier_id)}">
                  ${escapeHtml(s.name)}
                </option>
              `).join("")}

            </select>
          </div>

          <div>
            <label>No. Faktur / Referensi</label>
            <input name="invoice_no"
              placeholder="Nomor faktur">
          </div>

          <div>
            <label>Diskon (Rp)</label>
            <input type="number"
              name="discount"
              min="0"
              value="0">
          </div>

          <div>
            <label>Pajak (Rp)</label>
            <input type="number"
              name="tax"
              min="0"
              value="0">
          </div>

        </div>

        <h3>Barang yang Dipesan</h3>

        <div id="purchaseItems"></div>

        <button type="button"
          class="btn"
          id="addPurchaseItemBtn">
          + Tambah Barang
        </button>

        <div id="purchaseTotal"
          style="margin-top:15px;font-weight:bold">
          Subtotal: Rp 0
        </div>

        <div style="margin-top:18px">

          <button class="btn primary" type="submit">
            Simpan Pesanan
          </button>

          <button class="btn" type="button"
            id="closePurchaseEditorBtn">
            Tutup
          </button>

        </div>

        <p class="muted">
          Menyimpan pesanan tidak akan menambah stok.
          Stok bertambah hanya setelah barang diterima.
        </p>

      </form>

    </div>

  `;

  $("addPurchaseItemBtn").onclick = addPurchaseItemRow;
  $("closePurchaseEditorBtn").onclick = () => {
    $("purchaseEditor").innerHTML = "";
  };

  addPurchaseItemRow();

  $("purchaseForm").addEventListener("submit", savePurchase);
}

// TAMBAH BARIS BARANG
function addPurchaseItemRow() {

  const container = $("purchaseItems");

  const row = document.createElement("div");

  row.className = "purchase-item-row";
  row.style.cssText =
    "display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:8px;margin:10px 0;align-items:center";

  row.innerHTML = `

    <select class="purchase-item-id" required>
      <option value="">Pilih Barang</option>

      ${purchaseData.items.map(item => `
        <option value="${escapeHtml(item.item_id)}">
          ${escapeHtml(item.name)} (${escapeHtml(item.unit || "")})
        </option>
      `).join("")}

    </select>

    <input class="purchase-item-qty"
      type="number"
      min="0.001"
      step="any"
      placeholder="Jumlah"
      required>

    <input class="purchase-item-cost"
      type="number"
      min="0"
      step="any"
      placeholder="Harga satuan"
      required>

    <button type="button" class="btn danger">
      Hapus
    </button>

  `;

  row.querySelector("button").onclick = function() {
    row.remove();
    calculatePurchaseTotal();
  };

  row.querySelectorAll("input,select").forEach(input => {
    input.addEventListener("input", calculatePurchaseTotal);
    input.addEventListener("change", calculatePurchaseTotal);
  });

  container.appendChild(row);

}

// HITUNG TOTAL FORM
function calculatePurchaseTotal() {

  const rows = document.querySelectorAll(".purchase-item-row");

  let subtotal = 0;

  rows.forEach(row => {

    const qty = Number(row.querySelector(".purchase-item-qty").value || 0);
    const cost = Number(row.querySelector(".purchase-item-cost").value || 0);

    subtotal += qty * cost;

  });

  const discount = Number(
    document.querySelector('[name="discount"]')?.value || 0
  );

  const tax = Number(
    document.querySelector('[name="tax"]')?.value || 0
  );

  $("purchaseTotal").textContent =
    "Total: " + formatRupiah(subtotal - discount + tax);

}

// SIMPAN PESANAN
async function savePurchase(event) {

  event.preventDefault();

  const form = event.target;

  const rows = [...document.querySelectorAll(".purchase-item-row")];

  const items = rows.map(row => ({
    item_id: row.querySelector(".purchase-item-id").value,
    qty: Number(row.querySelector(".purchase-item-qty").value),
    unit_cost: Number(row.querySelector(".purchase-item-cost").value)
  }));

  if (!items.length || items.some(x =>
    !x.item_id || !Number.isFinite(x.qty) || x.qty <= 0 ||
    !Number.isFinite(x.unit_cost) || x.unit_cost < 0
  )) {
    showPurchaseMessage("Periksa kembali barang, jumlah, dan harga.", "error");
    return;
  }

  const data = {
    date: form.date.value,
    supplier_id: form.supplier_id.value,
    invoice_no: form.invoice_no.value,
    discount: Number(form.discount.value || 0),
    tax: Number(form.tax.value || 0),
    items: items
  };

  try {

    const result = await api("createPurchase", { data: data });

    $("purchaseEditor").innerHTML = "";

    showPurchaseMessage(result.message, "success");

    await loadPurchaseData();

  } catch (error) {

    showPurchaseMessage(error.message, "error");

  }

}

// DETAIL PEMBELIAN
function showPurchaseDetail(purchaseId) {

  const purchase = purchaseData.purchases.find(
    x => String(x.purchase_id) === String(purchaseId)
  );

  if (!purchase) return;

  const details = purchaseData.details.filter(
    x => String(x.purchase_id) === String(purchaseId)
  );

  const supplier = purchaseData.suppliers.find(
    x => String(x.supplier_id) === String(purchase.supplier_id)
  );

  $("purchaseEditor").innerHTML = `

    <div class="panel">

      <h3>Detail Pembelian</h3>

      <p>Supplier: <b>${escapeHtml(supplier?.name || "-")}</b></p>
      <p>Nomor faktur: ${escapeHtml(purchase.invoice_no || "-")}</p>
      <p>Status: <b>${escapeHtml(purchaseStatusLabel(purchase.status))}</b></p>
      <p>Total: <b>${formatRupiah(purchase.total)}</b></p>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>Barang</th>
              <th>Pesanan</th>
              <th>Diterima</th>
              <th>Sisa</th>
              <th>Harga</th>
            </tr>
          </thead>

          <tbody>

            ${details.map(d => {

              const item = purchaseData.items.find(
                x => String(x.item_id) === String(d.item_id)
              );

              const received = getPurchaseReceivedQty(d.purchase_detail_id);
              const remaining = Math.max(0, Number(d.qty) - received);

              return `
                <tr>
                  <td>${escapeHtml(item?.name || d.item_id)}</td>
                  <td>${d.qty}</td>
                  <td>${received}</td>
                  <td>${remaining}</td>
                  <td>${formatRupiah(d.unit_cost)}</td>
                </tr>
              `;

            }).join("")}

          </tbody>

        </table>

      </div>

      <button class="btn" onclick="closePurchaseEditor()">
        Tutup
      </button>

    </div>

  `;

}

// FORM PENERIMAAN BARANG
function showPurchaseReceive(purchaseId) {

  const purchase = purchaseData.purchases.find(
    x => String(x.purchase_id) === String(purchaseId)
  );

  if (!purchase) return;

  const details = purchaseData.details.filter(
    x => String(x.purchase_id) === String(purchaseId)
  );

  const pending = details.filter(d =>
    Number(d.qty) - getPurchaseReceivedQty(d.purchase_detail_id) > 0.0000001
  );

  if (!pending.length) {
    showPurchaseMessage("Semua barang sudah diterima.", "error");
    return;
  }

  $("purchaseEditor").innerHTML = `

    <div class="panel">

      <h3>Penerimaan Barang</h3>

      <p class="muted">
        Masukkan jumlah barang yang benar-benar diterima.
        Barang yang belum datang tidak perlu diisi.
      </p>

      <form id="purchaseReceiveForm">

        <div class="table-wrap">

          <table class="user-table">

            <thead>
              <tr>
                <th>Barang</th>
                <th>Pesanan</th>
                <th>Sudah Diterima</th>
                <th>Sisa</th>
                <th>Diterima Sekarang</th>
              </tr>
            </thead>

            <tbody>

              ${pending.map(d => {

                const item = purchaseData.items.find(
                  x => String(x.item_id) === String(d.item_id)
                );

                const received = getPurchaseReceivedQty(d.purchase_detail_id);
                const remaining = Number(d.qty) - received;

                return `
                  <tr>

                    <td>${escapeHtml(item?.name || d.item_id)}</td>

                    <td>${d.qty}</td>

                    <td>${received}</td>

                    <td>${remaining}</td>

                    <td>
                      <input
                        type="number"
                        class="receive-qty"
                        data-detail-id="${escapeHtml(d.purchase_detail_id)}"
                        min="0"
                        max="${remaining}"
                        step="any"
                        value="0"
                        style="width:110px">
                    </td>

                  </tr>
                `;

              }).join("")}

            </tbody>

          </table>

        </div>

        <label>Catatan Penerimaan</label>

        <textarea name="notes"
          placeholder="Contoh: penerimaan tahap pertama"></textarea>

        <div style="margin-top:15px">

          <button type="submit" class="btn primary">
            Konfirmasi Penerimaan
          </button>

          <button type="button" class="btn"
            onclick="closePurchaseEditor()">
            Tutup
          </button>

        </div>

      </form>

    </div>

  `;

  $("purchaseReceiveForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const items = [...document.querySelectorAll(".receive-qty")]
      .filter(input => Number(input.value) > 0)
      .map(input => ({
        purchase_detail_id: input.dataset.detailId,
        qty: Number(input.value)
      }));

    if (!items.length) {
      showPurchaseMessage("Masukkan minimal satu jumlah barang diterima.", "error");
      return;
    }

    try {

      const result = await api("receivePurchase", {
        data: {
          purchase_id: purchaseId,
          notes: this.notes.value,
          items: items
        }
      });

      $("purchaseEditor").innerHTML = "";

      showPurchaseMessage(result.message, "success");

      await loadPurchaseData();

    } catch (error) {

      showPurchaseMessage(error.message, "error");

    }

  });

}

// BATALKAN PEMBELIAN
async function cancelPurchaseAction(purchaseId) {

  if (!confirm("Yakin ingin membatalkan pembelian ini?")) {
    return;
  }

  try {

    const result = await api("cancelPurchase", {
      data: { purchase_id: purchaseId }
    });

    showPurchaseMessage(result.message, "success");

    await loadPurchaseData();

  } catch (error) {

    showPurchaseMessage(error.message, "error");

  }

}

// PESAN MODUL
function showPurchaseMessage(message, type = "success") {

  const el = $("purchaseMessage");

  if (!el) return;

  el.innerHTML = `
    <div class="panel">
      ${escapeHtml(message)}
    </div>
  `;

}

// TUTUP EDITOR
function closePurchaseEditor() {

  $("purchaseEditor").innerHTML = "";

}


// ==========================================
// STOK BARANG - FRONTEND
// ==========================================

let inventoryManagementData = {
  items: [],
  mutations: []
};

let inventoryManagementEditor = null;


// ------------------------------------------
// TAMPILKAN MODUL
// ------------------------------------------

async function renderInventoryManagement() {

  $("content").innerHTML = `

    <div class="panel">

      <h3>Manajemen Stok Barang</h3>

      <p class="muted">
        Mengelola daftar barang persediaan dan stok awal.
      </p>

      <div id="inventoryMessage"></div>

      <div class="user-stats">

        <div class="stat">
          <small>Total Barang</small>
          <strong id="inventoryTotal">0</strong>
        </div>

        <div class="stat">
          <small>Barang Aktif</small>
          <strong id="inventoryActive">0</strong>
        </div>

        <div class="stat">
          <small>Stok Menipis</small>
          <strong id="inventoryLow">0</strong>
        </div>

      </div>

      <div class="user-toolbar">

        <h3>Daftar Barang</h3>

        <button
          class="btn primary"
          id="addInventoryBtn">
          + Tambah Barang
        </button>

      </div>

      <div id="inventoryEditor"></div>

      <div style="margin:15px 0">

        <input
          type="search"
          id="inventorySearch"
          placeholder="Cari SKU atau nama barang..."
          style="width:100%;max-width:400px">

      </div>

      <div class="table-wrap">

        <table class="user-table">

          <thead>
            <tr>
              <th>SKU</th>
              <th>Nama Barang</th>
              <th>Satuan</th>
              <th>Stok</th>
              <th>Stok Minimum</th>
              <th>Harga Rata-rata</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody id="inventoryTableBody">

            <tr>
              <td colspan="8">
                Memuat data barang...
              </td>
            </tr>

          </tbody>

        </table>

      </div>

    </div>

  `;


  $("addInventoryBtn").onclick = function() {
    showInventoryEditor();
  };


  $("inventorySearch").addEventListener("input", function() {
    renderInventoryTable(this.value);
  });


  $("inventoryTableBody").addEventListener(
    "click",
    handleInventoryAction
  );


  await loadInventoryManagement();

}


// ------------------------------------------
// AMBIL DATA BARANG
// ------------------------------------------

async function loadInventoryManagement() {

  const tbody = $("inventoryTableBody");

  try {

    const result = await api("getInventoryManagement");

    inventoryManagementData.items =
      Array.isArray(result?.items)
        ? result.items
        : [];

    inventoryManagementData.mutations =
      Array.isArray(result?.mutations)
        ? result.mutations
        : [];

    renderInventoryStats();

    renderInventoryTable(
      $("inventorySearch")?.value || ""
    );

  } catch (error) {

    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8">
            Gagal memuat data: ${escapeHtml(error.message)}
          </td>
        </tr>
      `;
    }

  }

}


// ------------------------------------------
// STATUS BARANG
// ------------------------------------------

function isInventoryActive(value) {

  return [
    true,
    1,
    "1",
    "true",
    "TRUE",
    "yes",
    "YES"
  ].includes(value);

}


// ------------------------------------------
// RINGKASAN STOK
// ------------------------------------------

function renderInventoryStats() {

  const items = inventoryManagementData.items;

  const activeItems = items.filter(item =>
    isInventoryActive(item.active)
  );

  const lowItems = activeItems.filter(item =>
    Number(item.stock || 0) <= Number(item.min_stock || 0)
  );

  $("inventoryTotal").textContent = items.length;

  $("inventoryActive").textContent =
    activeItems.length;

  $("inventoryLow").textContent =
    lowItems.length;

}


// ------------------------------------------
// TABEL BARANG
// ------------------------------------------

function renderInventoryTable(keyword = "") {

  const tbody = $("inventoryTableBody");

  if (!tbody) return;

  const search = String(keyword).toLowerCase().trim();

  const items = inventoryManagementData.items.filter(item => {

    const sku = String(item.sku || "").toLowerCase();
    const name = String(item.name || "").toLowerCase();

    return sku.includes(search) || name.includes(search);

  });


  if (!items.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          Belum ada barang yang sesuai.
        </td>
      </tr>
    `;

    return;

  }


  tbody.innerHTML = items.map(item => {

    const active = isInventoryActive(item.active);

    const stock = Number(item.stock || 0);

    const minimum = Number(item.min_stock || 0);

    const lowStock = active && stock <= minimum;

    return `

      <tr>

        <td>
          ${escapeHtml(item.sku || "-")}
        </td>

        <td>
          <b>${escapeHtml(item.name || "-")}</b>
        </td>

        <td>
          ${escapeHtml(item.unit || "-")}
        </td>

        <td>
          ${stock}
          ${lowStock
            ? `<span style="color:#c0392b;font-size:12px"> (Menipis)</span>`
            : ""}
        </td>

        <td>
          ${minimum}
        </td>

        <td>
          ${formatRupiah(item.avg_cost)}
        </td>

        <td>
          ${active ? "Aktif" : "Nonaktif"}
        </td>

        <td class="user-actions">

          <button
            class="btn"
            data-action="edit"
            data-id="${escapeHtml(item.item_id)}">
            Edit
          </button>

          <button
            class="btn ${active ? "danger" : "primary"}"
            data-action="toggle"
            data-id="${escapeHtml(item.item_id)}">
            ${active ? "Nonaktifkan" : "Aktifkan"}
          </button>

        </td>

      </tr>

    `;

  }).join("");

}


// ------------------------------------------
// FORM TAMBAH / EDIT BARANG
// ------------------------------------------

function showInventoryEditor(item = null) {

  inventoryManagementEditor = item;

  const editing = !!item;

  $("inventoryEditor").innerHTML = `

    <div class="panel">

      <h3>
        ${editing ? "Edit Barang" : "Tambah Barang Baru"}
      </h3>

      <form id="inventoryForm">

        <div class="supplier-form-grid">

          <div>

            <label>Nama Barang</label>

            <input
              type="text"
              id="inventoryName"
              value="${escapeHtml(item?.name || "")}"
              placeholder="Contoh: Biji Kopi Arabika"
              required>

          </div>


          <div>

            <label>Satuan</label>

            <select id="inventoryUnit" required>

              <option value="">Pilih Satuan</option>

              ${[
                "kg",
                "gram",
                "liter",
                "ml",
                "pcs",
                "pack",
                "botol",
                "dus",
                "ikat"
              ].map(unit => `
                <option
                  value="${unit}"
                  ${item?.unit === unit ? "selected" : ""}>
                  ${unit}
                </option>
              `).join("")}

            </select>

          </div>


          <div>

            <label>Stok Minimum</label>

            <input
              type="number"
              id="inventoryMinStock"
              min="0"
              step="any"
              value="${Number(item?.min_stock || 0)}"
              required>

          </div>


          ${!editing ? `

            <div>

              <label>Stok Awal</label>

              <input
                type="number"
                id="inventoryOpeningStock"
                min="0"
                step="any"
                value="0"
                required>

            </div>


            <div>

              <label>Harga Modal per Satuan</label>

              <input
                type="number"
                id="inventoryOpeningCost"
                min="0"
                step="any"
                value="0"
                required>

            </div>


            <div class="supplier-full">

              <label>Catatan Stok Awal</label>

              <textarea
                id="inventoryNotes"
                rows="2"
                placeholder="Catatan tambahan (opsional)"></textarea>

            </div>

          ` : ""}

        </div>


        ${editing ? `

          <p class="muted">
            SKU: <b>${escapeHtml(item.sku || "-")}</b>
          </p>

          <p class="muted">
            Stok dan harga rata-rata tidak dapat diubah melalui form edit.
            Gunakan transaksi stok agar riwayat tetap tercatat.
          </p>

        ` : `

          <p class="muted">
            SKU dan ID barang akan dibuat otomatis.
            Stok awal akan dicatat dalam riwayat mutasi stok.
          </p>

        `}


        <div class="user-form-actions">

          <button
            type="submit"
            class="btn primary">
            Simpan Barang
          </button>

          <button
            type="button"
            class="btn"
            id="cancelInventoryBtn">
            Batal
          </button>

        </div>

      </form>

    </div>

  `;


  $("inventoryForm").onsubmit = saveInventoryItem;


  $("cancelInventoryBtn").onclick = function() {

    inventoryManagementEditor = null;

    $("inventoryEditor").innerHTML = "";

  };

}


// ------------------------------------------
// SIMPAN BARANG
// ------------------------------------------

async function saveInventoryItem(event) {

  event.preventDefault();

  const editing = !!inventoryManagementEditor;


  const data = {

    item_id:
      inventoryManagementEditor?.item_id || "",

    name:
      $("inventoryName").value.trim(),

    unit:
      $("inventoryUnit").value,

    min_stock:
      Number($("inventoryMinStock").value || 0)

  };


  if (!editing) {

    data.opening_stock =
      Number($("inventoryOpeningStock").value || 0);

    data.opening_cost =
      Number($("inventoryOpeningCost").value || 0);

    data.notes =
      $("inventoryNotes").value.trim();

  }


  if (!data.name || !data.unit) {

    showInventoryMessage(
      "Nama barang dan satuan wajib diisi.",
      "error"
    );

    return;

  }


  if (
    !Number.isFinite(data.min_stock) ||
    data.min_stock < 0
  ) {

    showInventoryMessage(
      "Stok minimum tidak valid.",
      "error"
    );

    return;

  }


  if (
    !editing &&
    (
      !Number.isFinite(data.opening_stock) ||
      data.opening_stock < 0 ||
      !Number.isFinite(data.opening_cost) ||
      data.opening_cost < 0
    )
  ) {

    showInventoryMessage(
      "Stok awal atau harga modal tidak valid.",
      "error"
    );

    return;

  }


  try {

    let result;

    if (editing) {

      result = await api("updateInventoryItem", {
        data: data
      });

      showInventoryMessage(
        "Data barang berhasil diperbarui.",
        "success"
      );

    } else {

      result = await api("createInventoryItem", {
        data: data
      });

      showInventoryMessage(
        "Barang berhasil ditambahkan. SKU: " +
        (result?.sku || "-"),
        "success"
      );

    }


    inventoryManagementEditor = null;

    $("inventoryEditor").innerHTML = "";

    await loadInventoryManagement();

  } catch (error) {

    showInventoryMessage(
      error.message,
      "error"
    );

  }

}


// ------------------------------------------
// AKSI EDIT / AKTIF / NONAKTIF
// ------------------------------------------

async function handleInventoryAction(event) {

  const button = event.target.closest("[data-action]");

  if (!button) return;


  const action = button.dataset.action;

  const itemId = button.dataset.id;


  const item = inventoryManagementData.items.find(x =>
    String(x.item_id) === String(itemId)
  );

  if (!item) return;


  if (action === "edit") {

    showInventoryEditor(item);

    return;

  }


  if (action === "toggle") {

    const nextActive = !isInventoryActive(item.active);

    const confirmation = confirm(
      nextActive
        ? "Aktifkan barang " + item.name + "?"
        : "Nonaktifkan barang " + item.name + "?"
    );

    if (!confirmation) return;


    try {

      await api("setInventoryItemActive", {

        data: {
          item_id: itemId,
          active: nextActive
        }

      });


      showInventoryMessage(
        nextActive
          ? "Barang berhasil diaktifkan."
          : "Barang berhasil dinonaktifkan.",
        "success"
      );


      await loadInventoryManagement();

    } catch (error) {

      showInventoryMessage(
        error.message,
        "error"
      );

    }

  }

}


// ------------------------------------------
// PESAN MODUL
// ------------------------------------------

function showInventoryMessage(message, type = "success") {

  const target = $("inventoryMessage");

  if (!target) return;

  target.innerHTML = `

    <div class="user-message ${type}">
      ${escapeHtml(message)}
    </div>

  `;

}

