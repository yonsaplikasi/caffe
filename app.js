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
