import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://ykexfyaknkvytmlmsisz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_0m00ji9WmlGmOPKZTurzzA_pMTPUTR3";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = (id) => document.getElementById(id);
let videos = [];
let selectedCategory = "Semua";
let isSignUp = false;
let currentUser = null;
let activeWatch = null;

$("year").textContent = new Date().getFullYear();

function safeEmbedUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const allowed = ["www.youtube.com","youtube.com","www.youtube-nocookie.com","player.vimeo.com"];
    if (!allowed.includes(url.hostname)) return null;
    return url.href;
  } catch { return null; }
}

function renderVideos() {
  const query = $("searchInput").value.trim().toLowerCase();
  const filtered = videos.filter(v =>
    (selectedCategory === "Semua" || (v.category || "").toLowerCase() === selectedCategory.toLowerCase()) &&
    (!query || (v.title + " " + (v.description || "")).toLowerCase().includes(query))
  );
  $("videoCount").textContent = filtered.length + " video";
  const grid = $("videoGrid");
  grid.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = videos.length ? "Belum ada video yang cocok. Coba kata kunci atau kategori lain." : "Katalog sedang disiapkan. Video akan muncul setelah admin menambahkan konten dari sumber yang diizinkan.";
    grid.append(empty); return;
  }
  filtered.forEach(video => {
    const card = document.createElement("article");
    card.className = "video-card"; card.tabIndex = 0; card.setAttribute("role","button");
    const img = document.createElement("img"); img.className = "thumb"; img.loading = "lazy"; img.alt = "";
    if (video.thumbnail_url && /^https:\/\//i.test(video.thumbnail_url)) img.src = video.thumbnail_url;
    else img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360'%3E%3Crect width='100%25' height='100%25' fill='%23202d4c'/%3E%3Ctext x='50%25' y='52%25' fill='%23f4c65e' font-size='28' text-anchor='middle' font-family='Arial'%3ENontonCuan%3C/text%3E%3C/svg%3E";
    const meta = document.createElement("div"); meta.className = "video-meta";
    const title = document.createElement("h3"); title.textContent = video.title;
    const category = document.createElement("p"); category.textContent = video.category || "Video";
    meta.append(title,category); card.append(img,meta);
    const play = () => openVideo(video);
    card.addEventListener("click",play); card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();play();}});
    grid.append(card);
  });
}

async function loadVideos() {
  const { data, error } = await supabase.from("videos").select("id,title,description,category,provider,embed_url,thumbnail_url,duration_seconds").eq("is_published",true).order("created_at",{ascending:false});
  if (error) { $("videoGrid").textContent = "Katalog belum dapat dimuat. Silakan coba lagi nanti."; console.error(error); return; }
  videos = data || []; renderVideos();
}

function openVideo(video) {
  const embed = safeEmbedUrl(video.embed_url);
  if (!embed) { alert("Tautan video belum valid atau penyedianya belum didukung."); return; }
  $("playerTitle").textContent = video.title;
  $("playerDescription").textContent = video.description || "";
  $("videoFrame").src = embed;
  $("playerSection").hidden = false;
  $("playerSection").scrollIntoView({behavior:"smooth",block:"start"});
  if (currentUser) {
    activeWatch = { user_id: currentUser.id, video_id: video.id, started_at: new Date().toISOString() };
  }
}

async function closePlayer() {
  $("videoFrame").src = "about:blank";
  $("playerSection").hidden = true;
  if (activeWatch) {
    const seconds = Math.max(0,Math.min(86400,Math.floor((Date.now()-Date.parse(activeWatch.started_at))/1000)));
    if (seconds > 0) {
      const {error} = await supabase.from("watch_events").insert({...activeWatch,ended_at:new Date().toISOString(),watched_seconds:seconds});
      if (error) console.warn("Watch event was not saved:",error.message);
    }
    activeWatch = null;
  }
}

function updateAccount(user) {
  currentUser = user;
  $("accountBtn").textContent = user ? "Keluar" : "Masuk";
  refreshAdminAccess();
}

async function refreshAdminAccess() {
  $("adminPanel").hidden = true;
  if (!currentUser) return;
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", currentUser.id).maybeSingle();
  if (!error && data?.role === "admin") $("adminPanel").hidden = false;
}

function youtubeVideoId(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    let id = null;
    if (url.hostname === "youtu.be") id = url.pathname.slice(1);
    else if (["youtube.com","www.youtube.com","m.youtube.com"].includes(url.hostname)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v");
      else if (url.pathname.startsWith("/embed/")) id = url.pathname.split("/")[2];
      else if (url.pathname.startsWith("/shorts/")) id = url.pathname.split("/")[2];
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

$("videoAdminForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || $("adminPanel").hidden) return;
  const title = $("newVideoTitle").value.trim();
  const category = $("newVideoCategory").value;
  const sourceUrl = $("newVideoUrl").value.trim();
  const videoId = youtubeVideoId(sourceUrl);
  if (!videoId) {
    $("adminMessage").textContent = "Tautan YouTube tidak valid. Gunakan tautan video YouTube biasa.";
    return;
  }
  $("saveVideoBtn").disabled = true;
  $("adminMessage").textContent = "Menyimpan video…";
  const { error } = await supabase.from("videos").insert({
    title,
    category,
    description: $("newVideoDescription").value.trim(),
    provider: "youtube",
    embed_url: `https://www.youtube-nocookie.com/embed/${videoId}`,
    thumbnail_url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    is_published: true
  });
  $("saveVideoBtn").disabled = false;
  if (error) {
    $("adminMessage").textContent = "Gagal menyimpan: " + error.message;
    return;
  }
  $("videoAdminForm").reset();
  $("adminMessage").textContent = "Video berhasil diterbitkan.";
  await loadVideos();
});

async function refreshSession() {
  const {data:{session}} = await supabase.auth.getSession();
  updateAccount(session?.user || null);
}

$("accountBtn").addEventListener("click",async()=>{
  if(currentUser){
    await supabase.auth.signOut(); updateAccount(null); return;
  }
  $("authMessage").textContent=""; $("authDialog").showModal();
});
$("authClose").addEventListener("click",()=>$("authDialog").close());
$("authMode").addEventListener("click",()=>{
  isSignUp=!isSignUp;
  $("authHeading").textContent=isSignUp?"Buat akun":"Masuk";
  $("authSubmit").textContent=isSignUp?"Daftar":"Masuk";
  $("authMode").textContent=isSignUp?"Sudah punya akun? Masuk":"Belum punya akun? Daftar";
  $("password").autocomplete=isSignUp?"new-password":"current-password";
  $("authMessage").textContent="";
});
$("authForm").addEventListener("submit",async(e)=>{
  e.preventDefault(); $("authSubmit").disabled=true; $("authMessage").textContent="Memproses…";
  const email=$("email").value.trim(),password=$("password").value;
  const result=isSignUp?await supabase.auth.signUp({email,password}):await supabase.auth.signInWithPassword({email,password});
  $("authSubmit").disabled=false;
  if(result.error){$("authMessage").textContent=result.error.message;return;}
  if(isSignUp&&!result.data.session){$("authMessage").textContent="Pendaftaran berhasil. Periksa email untuk konfirmasi akun.";return;}
  updateAccount(result.data.user); $("authMessage").textContent="Berhasil masuk."; setTimeout(()=>$("authDialog").close(),700);
});
$("categories").addEventListener("click",e=>{
  const button=e.target.closest("button[data-category]"); if(!button)return;
  selectedCategory=button.dataset.category;
  document.querySelectorAll(".chip").forEach(chip=>chip.classList.toggle("active",chip===button));
  renderVideos();
});
$("searchInput").addEventListener("input",renderVideos);
$("closePlayer").addEventListener("click",closePlayer);
supabase.auth.onAuthStateChange((_event,session)=>updateAccount(session?.user||null));
await refreshSession();
await loadVideos();