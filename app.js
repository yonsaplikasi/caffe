const $ = id => document.getElementById(id);
let session = null;
const menusByRole = {
  OWNER: ["Dashboard","Data Customer","Data Supplier","Data Karyawan","Hak Akses Pengguna","Data Menu","Kategori Menu","Pembelian","Stok Barang","Stok Opname","Mutasi Stok","Resep / Komposisi","Meja","Kamar Hotel","Tarif Kamar","Reservasi","Biaya Operasional","Hutang & Piutang","Kas & Bank","Laporan Penjualan","Laporan Pembelian","Laporan Laba Rugi","Analisa Keuangan","Laporan Stok","Pengaturan","Pengaturan Pengguna","Data Menu"],
  ORDER: ["Dashboard Order","Menu Makanan","Menu Minuman","Menu Paket","Daftar Meja","Buat Pesanan","Tambah Pesanan","Catatan Pesanan","Pesanan Berjalan","Riwayat Pesanan","Pesanan Take Away","Pesanan Delivery","Panggil Kasir"],
  KASIR: ["Dashboard Kasir","Pesanan Masuk","Pembayaran","Pembayaran Tunai","Pembayaran Non Tunai","Split Bill","Gabung Tagihan","Diskon & Promo","Pajak & Service","Cetak Struk","Kirim Struk Digital","Riwayat Transaksi","Refund / Pembatalan","Buka Kas","Tutup Kas","Laporan Shift"],
  DAPUR: ["Dashboard Dapur","Daftar Pesanan","Pesanan Baru","Proses Pesanan","Pesanan Selesai","Riwayat Pesanan","Detail Pesanan","Prioritas Pesanan","Pembagian Stasiun","Bahan Habis","Panggilan Pelayan"]
};
async function api(action, data={}) {
  const response = await fetch(window.KAFE_CONFIG.API_URL, {
    method:"POST",
    headers:{"Content-Type":"text/plain;charset=utf-8"},
    body:JSON.stringify({action, token:session?.token, ...data})
  });
  const result = await response.json();
  if (!result.ok) throw new Error(result.error || "Terjadi kesalahan");
  return result.data;
}
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault(); $("loginError").textContent="";
  try {
    const response=await api("login",{username:$("username").value,password:$("password").value});
    session=response; showApp();
  } catch(err) {$("loginError").textContent=err.message;}
});
function showApp(){
  $("loginView").classList.add("hidden");$("mainView").classList.remove("hidden");
  $("userName").textContent=session.user.full_name;$("userRole").textContent=session.user.role;
  $("avatar").textContent=session.user.full_name.charAt(0).toUpperCase();
  $("today").textContent=new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  renderNavigation(); renderPage(menusByRole[session.user.role][0]);
}
function renderNavigation(){
  $("navigation").innerHTML="";
  (menusByRole[session.user.role]||[]).forEach((name,i)=>{
    const b=document.createElement("button");b.textContent=(i===0?"▦  ":"•  ")+name;
    b.onclick=()=>{document.querySelectorAll("nav button").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderPage(name);$("sidebar").classList.remove("open");};
    if(i===0)b.classList.add("active");$("navigation").appendChild(b);
  });
}
function renderPage(name){
  $("pageTitle").textContent=name;$("sectionLabel").textContent=session.user.role+" WORKSPACE";
  $("content").innerHTML="";
  if(name.toLowerCase().includes("dashboard")){
    $("content").innerHTML=`<div class="welcome"><h3>Selamat bekerja, ${escapeHtml(session.user.full_name)}!</h3><span class="muted">Berikut ringkasan aktivitas aplikasi.</span></div>
    <div class="stats"><div class="stat"><small>Pesanan aktif</small><strong id="activeCount">—</strong></div><div class="stat"><small>Penjualan hari ini</small><strong>Rp 0</strong></div><div class="stat"><small>Menu tersedia</small><strong>—</strong></div><div class="stat"><small>Status pengguna</small><strong style="font-size:17px">Aktif</strong></div></div>
    <div class="panel"><h3>Akses Cepat</h3><div class="quick-grid">${(menusByRole[session.user.role]||[]).slice(1,7).map(x=>`<button class="quick" data-page="${escapeHtml(x)}"><b>${escapeHtml(x)}</b><small>Buka modul</small></button>`).join("")}</div></div>`;
    $("content").querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>renderPage(b.dataset.page));
    loadDashboard();
    } else if (name === "Pengaturan Pengguna") {
    renderUserManagement();

  } else {
    $("content").innerHTML=`<div class="panel"><h3>${escapeHtml(name)}</h3><p class="muted">Modul ini sudah disiapkan dalam struktur aplikasi. Tahap berikutnya adalah mengaktifkan form, tabel, filter, dan proses sesuai alur kerja modul.</p><p><b>Pengguna:</b> ${escapeHtml(session.user.role)}</p></div>`;
  }
}
async function loadDashboard(){
  try{
    const [orders,menus]=await Promise.all([api("getOrders"),api("getMenus")]);
    $("activeCount").textContent=orders.orders.filter(o=>!["PAID","CANCELLED"].includes(String(o.status))).length;
    const menuStat=document.querySelectorAll(".stat strong")[2];if(menuStat)menuStat.textContent=menus.menus.length;
  }catch(e){console.warn(e);}
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("logoutBtn").onclick=async()=>{try{await api("logout");}catch(e){}session=null;$("mainView").classList.add("hidden");$("loginView").classList.remove("hidden");$("password").value="";};
$("menuToggle").onclick=()=>$("sidebar").classList.toggle("open");
document.querySelector(".sidebar").id="sidebar";


// ========================================
// USER MANAGEMENT
// ========================================

let userList = [];
let userEditor = null;

async function renderUserManagement() {
  $("content").innerHTML = `
    <div class="panel">
      <h3>Pengaturan Pengguna</h3>
      <p class="muted">Mengelola akun dan hak akses karyawan.</p>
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
              <td colspan="5">Memuat data pengguna...</td>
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

  $("userTableBody").addEventListener("click", handleUserAction);

  $("myPasswordForm").addEventListener("submit", handleMyPassword);

  await loadUsers();
}

async function loadUsers() {
  const tbody = $("userTableBody");

  try {
    const result = await api("getUsers");

    userList = Array.isArray(result)
      ? result
      : (result.users || []);

    renderUserTable();

  } catch (err) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5">${escapeHtml(err.message)}</td>
      </tr>
    `;
  }
}

function renderUserTable() {
  const tbody = $("userTableBody");

  const activeCount = userList.filter(
    user => isUserActive(user.active)
  ).length;

  $("totalUsers").textContent = userList.length;
  $("activeUsers").textContent = activeCount;
  $("inactiveUsers").textContent = userList.length - activeCount;

  if (!userList.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5">Belum ada data pengguna.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = userList.map(user => {
    const active = isUserActive(user.active);

    return `
      <tr>
        <td>${escapeHtml(user.full_name)}</td>
        <td>${escapeHtml(user.username)}</td>
        <td>${escapeHtml(user.role)}</td>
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

function isUserActive(value) {
  return !["false", "0", "", "null"].includes(
    String(value).toLowerCase()
  );
}

function showUserEditor(user = null) {
  userEditor = user;

  const editor = $("userEditor");

  editor.innerHTML = `
    <div class="user-editor">
      <h3>${user ? "Edit Pengguna" : "Tambah Pengguna Baru"}</h3>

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
          <option value="OWNER" ${user?.role === "OWNER" ? "selected" : ""}>OWNER</option>
          <option value="ORDER" ${user?.role === "ORDER" ? "selected" : ""}>ORDER</option>
          <option value="KASIR" ${user?.role === "KASIR" ? "selected" : ""}>KASIR</option>
          <option value="DAPUR" ${user?.role === "DAPUR" ? "selected" : ""}>DAPUR</option>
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

          <button class="btn" type="button" id="cancelUserBtn">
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

  $("userForm").addEventListener("submit", saveUser);
}

async function saveUser(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());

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

      showUserMessage("Data pengguna berhasil diperbarui.", "success");

    } else {
      await api("createUser", {
        data: {
          full_name: values.full_name,
          username: values.username,
          role: values.role,
          password: values.password
        }
      });

      showUserMessage("Pengguna berhasil ditambahkan.", "success");
    }

    userEditor = null;
    $("userEditor").innerHTML = "";

    await loadUsers();

  } catch (err) {
    showUserMessage(err.message, "error");
  }
}

async function handleUserAction(event) {
  const button = event.target.closest("[data-action]");

  if (!button) return;

  const action = button.dataset.action;
  const userId = button.dataset.id;

  const user = userList.find(
    item => String(item.user_id) === String(userId)
  );

  if (!user) return;

  try {
    if (action === "edit") {
      showUserEditor(user);
      return;
    }

    if (action === "reset") {
      const password = prompt(
        "Masukkan password baru untuk " + user.username
      );

      if (password === null) return;

      if (password.length < 6) {
        throw new Error("Password minimal 6 karakter.");
      }

      await api("resetUserPassword", {
        data: {
          user_id: userId,
          new_password: password
        }
      });

      showUserMessage("Password berhasil direset.", "success");
    }

    if (action === "toggle") {
      const nextActive = !isUserActive(user.active);

      const confirmation = confirm(
        nextActive
          ? "Aktifkan akun " + user.username + "?"
          : "Nonaktifkan akun " + user.username + "?"
      );

      if (!confirmation) return;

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
    showUserMessage(err.message, "error");
  }
}

async function handleMyPassword(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());

  if (values.new_password.length < 6) {
    showUserMessage("Password minimal 6 karakter.", "error");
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
    showUserMessage(err.message, "error");
  }
}

function showUserMessage(message, type = "success") {
  const target = $("userMessage");

  if (!target) return;

  target.innerHTML = `
    <div class="user-message ${type}">
      ${escapeHtml(message)}
    </div>
  `;
}

