/* Kantor AI Bekhu Gatua: logika dashboard. Tanpa library, tanpa backend. Semua teks dari luar dipasang dengan textContent. */
(function () {
  "use strict";
  var CFG = window.BEKHU_CONFIG;
  var KEY = "bekhu.v1";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  /* ---------- Penyimpanan lokal (hanya browser ini) ---------- */
  var mem = { endpoints: {}, status: {}, log: [], demo: false, last: null, tampilan: "persis" };
  function load() {
    try { var r = localStorage.getItem(KEY); if (r) { var o = JSON.parse(r); Object.keys(mem).forEach(function (k) { if (o[k] != null) mem[k] = o[k]; }); } } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  function agent(id) { return CFG.agen.filter(function (a) { return a.id === id; })[0]; }
  function hasUrl(id) { return !!mem.endpoints[id]; }
  function fmtTime(ts) { try { return new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeStyle: "short", timeZone: CFG.zona }).format(new Date(ts)); } catch (e) { return ""; } }
  function hm(ts) { try { return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: CFG.zona }).format(new Date(ts)).replace(".", ":"); } catch (e) { return ""; } }
  function addLog(entry) { entry.at = Date.now(); mem.log.unshift(entry); mem.log = mem.log.slice(0, 100); save(); }

  /* ---------- Kirim ke Make ---------- */
  function urlOk(u) {
    try { var x = new URL(u); return x.protocol === "https:" && /(^|\.)(make\.com|make\.celonis\.com|integromat\.cc)$/.test(x.hostname) && x.hostname.indexOf("hook.") === 0; } catch (e) { return false; }
  }
  async function kirim(id, teks, uji) {
    var a = agent(id), url = mem.endpoints[id];
    if (!url) return { ok: false, err: "URL webhook untuk " + id + " belum diisi. Buka Pengaturan." };
    if (!urlOk(url)) return { ok: false, err: "URL webhook tidak valid. Harus berupa https://hook.<zona>.make.com/..." };
    var ctl = new AbortController(), t0 = Date.now(), timer = setTimeout(function () { ctl.abort(); }, CFG.batasWaktuDetik * 1000);
    try {
      var res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ pertanyaan: teks, peran: a.peranKantor }).toString(), signal: ctl.signal });
      var body = await res.text(); var ms = Date.now() - t0;
      if (!res.ok) return fin(id, uji, { ok: false, ms: ms, err: "Make menjawab kode " + res.status + (body ? ": " + body.slice(0, 160) : "") });
      if (!body.trim()) return fin(id, uji, { ok: false, ms: ms, err: "Make menerima pesan tetapi tidak mengembalikan isi jawaban. Scenario perlu modul Webhook Response." });
      return fin(id, uji, { ok: true, ms: ms, text: body });
    } catch (e) {
      var msg = e && e.name === "AbortError" ? "Waktu habis (" + CFG.batasWaktuDetik + " detik)." : "Gagal terhubung. Kemungkinan: URL salah, scenario nonaktif, atau jawaban Make diblokir browser karena tidak ada header CORS (Access-Control-Allow-Origin).";
      return fin(id, uji, { ok: false, ms: Date.now() - t0, err: msg });
    } finally { clearTimeout(timer); }
  }
  function fin(id, uji, r) {
    mem.status[id] = { s: r.ok ? "ok" : "fail", at: Date.now(), ms: r.ms, err: r.ok ? "" : r.err };
    addLog({ agen: id, jenis: uji ? "uji" : "perintah", ok: r.ok, ms: r.ms, ket: r.ok ? "Jawaban diterima" : r.err });
    if (r.ok && !uji) mem.last = { agen: id, at: Date.now(), teks: r.text };
    save(); return r;
  }
  function stat(id) {
    if (!hasUrl(id)) return ["", "URL belum diisi"];
    var s = mem.status[id];
    if (!s) return ["", "Belum diuji"];
    return s.s === "ok" ? ["ok", "Terhubung (diuji di sini)"] : ["bad", "Gagal"];
  }
  function anyOk() { return CFG.agen.filter(function (a) { return mem.status[a.id] && mem.status[a.id].s === "ok"; }).length; }

  /* ---------- Suara ---------- */
  function speak(text) {
    try {
      if (!window.speechSynthesis || !$("speakOn") || !$("speakOn").checked) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text).slice(0, 700)); u.lang = "id-ID"; window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function attachMic(btn, area, note) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { btn.hidden = true; return; }
    var rec = null, on = false, base = "";
    btn.addEventListener("click", function () {
      if (on && rec) { try { rec.stop(); } catch (e) {} return; }
      try {
        rec = new SR(); rec.lang = "id-ID"; rec.interimResults = true; rec.continuous = false;
        base = area.value ? area.value.replace(/\s+$/, "") + " " : "";
        rec.onresult = function (ev) { var t = ""; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; area.value = base + t; };
        rec.onend = function () { on = false; btn.setAttribute("aria-pressed", "false"); btn.textContent = "Bicara"; };
        rec.onerror = function (ev) { on = false; btn.setAttribute("aria-pressed", "false"); btn.textContent = "Bicara"; note.textContent = ev.error === "not-allowed" ? "Izin mikrofon ditolak. Anda tetap bisa mengetik." : "Mikrofon tidak bisa dipakai (" + ev.error + ")."; };
        rec.start(); on = true; btn.setAttribute("aria-pressed", "true"); btn.textContent = "Berhenti"; note.textContent = "";
      } catch (e) { note.textContent = "Mikrofon tidak bisa dimulai di browser ini."; }
    });
  }

  /* ---------- Menu ---------- */
  var ICON = {
    dashboard: "M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    agen: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0z",
    otomasi: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9 5v-2l-2.2-.5a7 7 0 0 0-.8-1.9l1.2-1.9-1.4-1.4-1.9 1.2a7 7 0 0 0-1.9-.8L13 3h-2l-.5 2.2a7 7 0 0 0-1.9.8L6.7 4.8 5.3 6.2l1.2 1.9a7 7 0 0 0-.8 1.9L3.5 11v2l2.2.5c.2.7.5 1.3.8 1.9l-1.2 1.9 1.4 1.4 1.9-1.2c.6.3 1.2.6 1.9.8L11 21h2l.5-2.2c.7-.2 1.3-.5 1.9-.8l1.9 1.2 1.4-1.4-1.2-1.9c.3-.6.6-1.2.8-1.9z",
    riset: "M10 3a7 7 0 1 0 4.3 12.5l5.1 5.1 1.4-1.4-5.1-5.1A7 7 0 0 0 10 3z",
    konten: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 5v2h8V8zm0 4v2h8v-2zm0 4v2h5v-2z",
    publikasi: "M5 3h14a2 2 0 0 1 2 2v14l-4-3H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
    affiliate: "M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z",
    laporan: "M4 4h16v16H4zm3 10v3h2v-3zm4-5v8h2V9zm4 2v6h2v-6z",
    pengaturan: "M12 2l2.4 2.4h3.4v3.4L20 10l-2.2 2.2v3.4h-3.4L12 18l-2.4-2.4H6.2v-3.4L4 10l2.2-2.2V4.4h3.4z"
  };
  var VIEWS = [
    ["dashboard", "Dashboard"], ["agen", "Agen AI"], ["otomasi", "Otomasi"], ["riset", "Riset & Tren"], ["konten", "Konten AI"],
    ["publikasi", "Publishing"], ["affiliate", "Affiliate & Bisnis"], ["laporan", "Laporan"], ["pengaturan", "Pengaturan"]
  ];
  function buildNav() {
    var nav = $("nav"); clear(nav);
    VIEWS.forEach(function (v) {
      var b = el("button"); b.type = "button"; b.dataset.view = v[0];
      var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", ICON[v[0]]); p.setAttribute("fill", "currentColor"); s.appendChild(p);
      b.appendChild(s); b.appendChild(el("span", null, v[1]));
      b.addEventListener("click", function () { go(v[0]); });
      nav.appendChild(b);
    });
  }
  function go(name) {
    if (!VIEWS.some(function (v) { return v[0] === name; })) name = "dashboard";
    try { if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name); } catch (e) {}
    Array.prototype.forEach.call($("nav").children, function (b) { if (b.dataset.view === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    var dash = $("v-dashboard"), oth = $("v-other");
    if (name === "dashboard") { oth.hidden = true; dash.hidden = false; renderDash(); }
    else { dash.hidden = true; oth.hidden = false; clear(oth); VIEW[name](oth); }
    window.scrollTo(0, 0);
  }

  /* ---------- Dashboard ---------- */
  function li(left, sub, pillCls, pillText) {
    var r = el("li"); var a = el("span", null, left); if (sub) { a.appendChild(el("span", "sub", sub)); } r.appendChild(a);
    if (pillText) r.appendChild(el("span", "pill " + pillCls, pillText)); return r;
  }
  function renderDash() {
    var chip = $("chipSistem"), n = anyOk();
    if (mem.demo) { chip.className = "chip demo"; chip.textContent = "DEMO: contoh dari gambar, bukan status nyata"; }
    else if (n > 0) { chip.className = "chip ok"; chip.textContent = "Terhubung: " + n + " dari " + CFG.agen.length + " agen teruji di sini"; }
    else { chip.className = "chip"; chip.textContent = "Belum ada koneksi yang diuji"; }
    var rows = $("statusRows"); clear(rows);
    CFG.statusBaris.forEach(function (b) {
      var cls, txt;
      if (mem.demo) { cls = "demo"; txt = b.belumDibuat ? "DEMO Aktif" : "DEMO Aktif"; }
      else if (b.belumDibuat) { cls = "warn"; txt = "Belum dibuat"; }
      else if (b.agen === "*") { cls = n ? "ok" : ""; txt = n ? "Terhubung" : "Belum diuji"; }
      else { var s = stat(b.agen); cls = s[0]; txt = s[1]; }
      rows.appendChild(li(b.nama, b.agen && b.agen !== "*" ? "Diwakili " + b.agen : "", cls, txt));
    });
    $("statusNote").textContent = mem.demo ? "Mode demo menampilkan nilai contoh dari gambar referensi. Matikan di Pengaturan." : "Status hanya berubah setelah Anda menjalankan Uji koneksi di menu Agen AI.";

    var act = $("actRows"); clear(act);
    if (mem.demo) CFG.demo.aktivitas.forEach(function (x) { act.appendChild(li(x[1], x[0], "demo", "DEMO")); });
    else if (!mem.log.length) act.appendChild(el("li", "empty", "Belum ada aktivitas di browser ini."));
    else mem.log.slice(0, 5).forEach(function (e) { act.appendChild(li((e.jenis === "uji" ? "Uji " : "Perintah ke ") + e.agen, hm(e.at) + " · " + (e.ok ? "berhasil" : "gagal"), e.ok ? "ok" : "bad", e.ok ? "OK" : "Gagal")); });

    var out = $("outBox"); clear(out);
    if (mem.demo) { var ul = el("ul", "rows"); CFG.demo.output.forEach(function (t) { ul.appendChild(li(t, "", "demo", "DEMO")); }); out.appendChild(ul); }
    else if (!mem.last) out.appendChild(el("p", "empty", "Belum ada jawaban agen. Kirim perintah dari kolom di tengah."));
    else {
      out.appendChild(el("div", "mini", "Dari " + mem.last.agen + " · " + fmtTime(mem.last.at)));
      out.appendChild(el("div", "ans", mem.last.teks));
      var cb = el("button", "small", "Salin"); cb.type = "button";
      cb.addEventListener("click", function () { try { navigator.clipboard.writeText(mem.last.teks).then(function () { cb.textContent = "Tersalin"; }, function () { cb.textContent = "Gagal menyalin"; }); } catch (e) { cb.textContent = "Gagal menyalin"; } });
      out.appendChild(cb);
    }

    $("perfTag").textContent = mem.demo ? "(Contoh · DEMO)" : "(data nyata)";
    var pr = $("perfRows"); clear(pr);
    if (mem.demo) CFG.demo.kinerja.forEach(function (x) { pr.appendChild(li(x[0], "", "demo", x[1])); });
    else {
      var perintah = mem.log.filter(function (e) { return e.jenis === "perintah"; }), okc = perintah.filter(function (e) { return e.ok; }).length;
      pr.appendChild(li("Perintah terkirim", "", "", String(perintah.length)));
      pr.appendChild(li("Jawaban berhasil", "", okc ? "ok" : "", String(okc)));
      pr.appendChild(li("Gagal", "", perintah.length - okc ? "bad" : "", String(perintah.length - okc)));
      pr.appendChild(li("Agen teruji", "", n ? "ok" : "", n + " / " + CFG.agen.length));
      pr.appendChild(li("Laporan harian", "Berjalan di Make, tidak dibaca di sini", "warn", "Belum terhubung"));
    }

    var f = $("flow"); clear(f);
    var nodes = [
      ["Pesan / Perintah", "Kolom perintah", "live", function () { $("cmdText").focus(); }],
      ["Riset & Analisis", "FLOWER", "", "riset"],
      ["Ide & Strategi", "PINTA", "", "agen"],
      ["Produksi Konten AI", "KITTY", "", "konten"],
      ["Jadwal & Publikasi", "Belum dibuat", "todo", "publikasi"],
      ["Analisis Hasil", "Menu Laporan", "", "laporan"],
      ["Rekomendasi Bisnis / Affiliate", "WINCAH", "", "affiliate"]
    ];
    nodes.forEach(function (nd) {
      var b = el("button", "node " + nd[2]); b.type = "button"; b.appendChild(el("b", null, nd[0])); b.appendChild(el("span", null, nd[1]));
      b.addEventListener("click", function () { typeof nd[3] === "function" ? nd[3]() : go(nd[3]); }); f.appendChild(b);
    });
  }

  function fillAgentSelect(sel, pick) {
    clear(sel);
    CFG.agen.forEach(function (a) { var o = el("option", null, a.nama + " · " + a.peran); o.value = a.id; sel.appendChild(o); });
    if (pick) sel.value = pick;
  }

  function wireCommand() {
    fillAgentSelect($("cmdAgent"), "PINTA");
    attachMic($("micBtn"), $("cmdText"), $("cmdMsg"));
    $("cmdForm").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var id = $("cmdAgent").value, q = $("cmdText").value.trim(), msg = $("cmdMsg");
      if (!q) { msg.textContent = "Tulis perintah dulu."; return; }
      if (!hasUrl(id)) { msg.textContent = "URL webhook " + id + " belum diisi. Buka Pengaturan."; return; }
      $("cmdGo").disabled = true; $("cmdGo").textContent = "Mengirim…"; msg.textContent = ""; $("orbState").className = "orbline busy"; $("orbState").textContent = id + " sedang bekerja…";
      var r = await kirim(id, q, false);
      $("cmdGo").disabled = false; $("cmdGo").textContent = "Kirim";
      $("orbState").className = "orbline";
      if (r.ok) { $("orbState").textContent = "Jawaban dari " + id + " diterima (" + Math.round(r.ms / 1000) + " dtk)."; msg.textContent = "Jawaban dari " + id + " diterima. Lihat Output Terbaru."; $("cmdText").value = ""; speak(r.text); }
      else { $("orbState").textContent = "Gagal."; msg.textContent = r.err; }
      renderDash();
    });
  }

  /* ---------- Tampilan lain ---------- */
  function head(root, title, desc) { var c = el("article", "card"); c.appendChild(el("h2", null, title)); if (desc) c.appendChild(el("p", "mini", desc)); root.appendChild(c); return c; }
  function banner(parent, cls, text) { var b = el("div", "banner " + cls, text); parent.appendChild(b); return b; }

  function workbench(root, agentId, title, desc) {
    var c = head(root, title, desc);
    var f = el("div", "field"); var l = el("label", null, "Agen tujuan"); l.htmlFor = "wb-agent"; var sel = el("select"); sel.id = "wb-agent"; fillAgentSelect(sel, agentId); f.appendChild(l); f.appendChild(sel); c.appendChild(f);
    var f2 = el("div", "field"); f2.style.marginTop = "8px"; var l2 = el("label", null, "Perintah"); l2.htmlFor = "wb-text"; var ta = el("textarea"); ta.id = "wb-text"; ta.rows = 4; f2.appendChild(l2); f2.appendChild(ta); c.appendChild(f2);
    var row = el("div", "btnrow"); row.style.marginTop = "8px";
    var mic = el("button", "ghost", "Bicara"); mic.type = "button"; mic.setAttribute("aria-pressed", "false");
    var send = el("button", "go", "Kirim"); send.type = "button"; var note = el("span", "mini"); note.setAttribute("role", "status");
    row.appendChild(mic); row.appendChild(send); row.appendChild(note); c.appendChild(row);
    var ans = el("div"); c.appendChild(ans);
    attachMic(mic, ta, note);
    send.addEventListener("click", async function () {
      var q = ta.value.trim(), id = sel.value;
      if (!q) { note.textContent = "Tulis perintah dulu."; return; }
      if (!hasUrl(id)) { note.textContent = "URL webhook " + id + " belum diisi. Buka Pengaturan."; return; }
      send.disabled = true; send.textContent = "Mengirim…"; note.textContent = ""; clear(ans);
      var r = await kirim(id, q, false);
      send.disabled = false; send.textContent = "Kirim";
      if (r.ok) { ans.appendChild(el("div", "mini", "Jawaban " + id + " · " + Math.round(r.ms / 1000) + " dtk")); ans.appendChild(el("div", "ans", r.text)); }
      else banner(ans, "bad", r.err);
    });
  }

  var VIEW = {
    agen: function (root) {
      var c = head(root, "Agen AI", "Lima agen. Status koneksi hanya berubah setelah Uji koneksi nyata dari browser ini. Catatan Make adalah hasil pemeriksaan bertanggal, bukan status langsung.");
      var g = el("div", "grid5"); root.appendChild(g);
      CFG.agen.forEach(function (a) {
        var card = el("article", "card acard"); g.appendChild(card);
        card.appendChild(el("h3", null, a.nama)); card.appendChild(el("div", "role", a.peran + " · " + a.deskripsi));
        var s = stat(a.id); var r1 = el("div", "btnrow"); r1.appendChild(el("span", "pill " + s[0], "Dashboard: " + s[1]));
        var tk = { ok: ["ok", "Catatan Make: terbukti"], belum: ["", "Catatan Make: belum diuji"] }[a.catatan.tingkat]; r1.appendChild(el("span", "pill " + tk[0], tk[1])); card.appendChild(r1);
        card.appendChild(el("div", "note", a.catatan.tanggal + ": " + a.catatan.teks));
        var st = mem.status[a.id]; if (st) card.appendChild(el("div", "mini", "Uji terakhir di sini: " + fmtTime(st.at) + (st.s === "ok" ? " · " + Math.round(st.ms / 1000) + " dtk" : " · " + st.err)));
        var br = el("div", "btnrow"); card.appendChild(br);
        var slot = el("div"); card.appendChild(slot);
        var test = el("button", "small", "Uji koneksi"); test.type = "button"; br.appendChild(test);
        var use = el("button", "small", "Kirim perintah"); use.type = "button"; br.appendChild(use);
        use.addEventListener("click", function () { go("dashboard"); $("cmdAgent").value = a.id; $("cmdText").focus(); });
        test.addEventListener("click", function () {
          clear(slot);
          if (!hasUrl(a.id)) { banner(slot, "", "URL webhook belum diisi. Buka Pengaturan."); return; }
          var b = banner(slot, "", "Uji ini mengirim 1 pesan ke Make dan memakai sekitar 4 kredit (kuota Free 1000 operasi per bulan). Lanjutkan?");
          var y = el("button", "small", "Ya, uji"); y.type = "button"; var n = el("button", "small", "Batal"); n.type = "button";
          var rr = el("div", "btnrow"); rr.style.marginTop = "8px"; rr.appendChild(y); rr.appendChild(n); b.appendChild(rr);
          n.addEventListener("click", function () { clear(slot); });
          y.addEventListener("click", async function () {
            y.disabled = true; y.textContent = "Menguji…";
            var res = await kirim(a.id, "Balas hanya dengan satu kata: OK.", true);
            clear(slot); if (res.ok) { banner(slot, "ok", "Berhasil. Make menjawab dalam " + Math.round(res.ms / 1000) + " dtk."); slot.appendChild(el("div", "ans", res.text)); } else banner(slot, "bad", res.err);
          });
        });
      });
    },
    otomasi: function (root) {
      var c = head(root, "Otomasi", "Jadwal dan pemicu dibuat di Make.com. Dashboard ini tidak mengubah jadwal.");
      banner(c, "", "Laporan harian: " + CFG.laporanHarian.jadwal + ". " + CFG.laporanHarian.catatan);
      banner(c, "bad", "Batas paket Make Free: hanya 2 scenario boleh aktif bersamaan, interval minimum 15 menit, 1000 operasi per bulan. Mengaktifkan scenario ketiga membutuhkan menonaktifkan salah satu atau paket berbayar. Tidak ada pembelian yang dilakukan dari dashboard ini.");
    },
    riset: function (root) { workbench(root, "FLOWER", "Riset & Tren", "Kirim pertanyaan riset ke FLOWER. Angka hasil riset perlu Anda periksa sumbernya sebelum dipakai."); },
    konten: function (root) { workbench(root, "KITTY", "Konten AI", "Minta ide, naskah, caption, atau prompt. Agen hanya menulis. Tidak ada yang diposting."); },
    publikasi: function (root) {
      var c = head(root, "Publishing", "Belum dibuat. Tidak ada agen yang memposting ke TikTok, Shopee, atau platform lain.");
      banner(c, "", "Untuk membuatnya diperlukan: akun platform, izin resmi (OAuth/API) dari Anda, modul Make untuk platform itu, pengujian, dan kemungkinan paket Make berbayar. Tidak ada yang dijalankan tanpa persetujuan Anda.");
    },
    affiliate: function (root) { workbench(root, "WINCAH", "Affiliate & Bisnis", "Minta bantuan pemasaran dan evaluasi peluang. Tidak ada data komisi atau penjualan yang terhubung. Angka dari agen hanya perkiraan."); },
    laporan: function (root) {
      var c = head(root, "Laporan", "Riwayat perintah dan uji yang Anda jalankan di browser ini.");
      if (!mem.log.length) c.appendChild(el("p", "empty", "Belum ada riwayat."));
      else {
        var w = el("div", "tbl"), t = el("table"), hd = el("tr");
        ["Waktu", "Agen", "Jenis", "Hasil", "Detik", "Keterangan"].forEach(function (h) { hd.appendChild(el("th", null, h)); }); t.appendChild(hd);
        mem.log.slice(0, 30).forEach(function (e) { var r = el("tr"); [fmtTime(e.at), e.agen, e.jenis, e.ok ? "Berhasil" : "Gagal", e.ms != null ? String(Math.round(e.ms / 1000)) : "-", e.ket || ""].forEach(function (v) { r.appendChild(el("td", null, v)); }); t.appendChild(r); });
        w.appendChild(t); c.appendChild(w);
      }
      var row = el("div", "btnrow"); row.style.marginTop = "8px"; c.appendChild(row);
      var dl = el("button", "small", "Unduh riwayat (JSON)"); dl.type = "button"; row.appendChild(dl);
      var del = el("button", "small", "Hapus riwayat"); del.type = "button"; row.appendChild(del);
      dl.addEventListener("click", function () { try { var b = new Blob([JSON.stringify(mem.log, null, 2)], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "riwayat-bekhu.json"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {} });
      del.addEventListener("click", function () { mem.log = []; mem.last = null; save(); go("laporan"); });
      var c2 = head(root, "Laporan harian otomatis", "Dibuat di Make, tidak dibaca di sini.");
      banner(c2, "", CFG.laporanHarian.jadwal + ". " + CFG.laporanHarian.catatan);
    },
    pengaturan: function (root) {
      var c = head(root, "Pengaturan integrasi", "Masukkan URL webhook Make untuk setiap agen. URL disimpan hanya di browser ini (localStorage). Jangan pernah menaruhnya di file yang diunggah ke GitHub.");
      banner(c, "", "Syarat agar jawaban terbaca: scenario aktif, memakai modul Webhook Response, dan menambahkan header Access-Control-Allow-Origin. Perintah dikirim sebagai form dengan field \"pertanyaan\" dan \"peran\".");
      var inputs = {};
      CFG.agen.forEach(function (a) {
        var f = el("div", "field"); f.style.marginTop = "10px"; var l = el("label", null, a.nama + " · " + a.peran); l.htmlFor = "ep-" + a.id;
        var i = el("input"); i.type = "password"; i.id = "ep-" + a.id; i.autocomplete = "off"; i.spellcheck = false; i.placeholder = "https://hook.eu1.make.com/…"; i.value = mem.endpoints[a.id] || "";
        f.appendChild(l); f.appendChild(i); c.appendChild(f); inputs[a.id] = i;
      });
      var show = el("label", "chk"); var cb = el("input"); cb.type = "checkbox"; show.appendChild(cb); show.appendChild(document.createTextNode(" Tampilkan URL")); show.style.marginTop = "8px"; c.appendChild(show);
      cb.addEventListener("change", function () { CFG.agen.forEach(function (a) { inputs[a.id].type = cb.checked ? "text" : "password"; }); });
      var row = el("div", "btnrow"); row.style.marginTop = "10px"; c.appendChild(row);
      var sv = el("button", "go", "Simpan"); sv.type = "button"; var msg = el("span", "mini"); msg.setAttribute("role", "status"); row.appendChild(sv); row.appendChild(msg);
      sv.addEventListener("click", function () {
        var bad = [];
        CFG.agen.forEach(function (a) { var v = inputs[a.id].value.trim(); if (!v) { delete mem.endpoints[a.id]; delete mem.status[a.id]; } else if (!urlOk(v)) bad.push(a.id); else { if (mem.endpoints[a.id] !== v) delete mem.status[a.id]; mem.endpoints[a.id] = v; } });
        save(); msg.textContent = bad.length ? "Tidak disimpan (URL tidak valid): " + bad.join(", ") : "Tersimpan. Status uji direset bila URL berubah.";
      });
      var c2 = head(root, "Tampilan", "Pisahkan contoh dari data nyata dan pilih gaya tampilan.");
      var tl = el("label", "chk"); var tcb = el("input"); tcb.type = "checkbox"; tcb.checked = mem.tampilan !== "standar"; tl.appendChild(tcb); tl.appendChild(document.createTextNode(" Tampilan Persis (mengikuti gambar referensi; hanya aktif di layar selebar 1000 px atau lebih)")); c2.appendChild(tl);
      tcb.addEventListener("change", function () { mem.tampilan = tcb.checked ? "persis" : "standar"; save(); applyMode(); });
      var dl = el("label", "chk"); var dcb = el("input"); dcb.type = "checkbox"; dcb.checked = !!mem.demo; dl.appendChild(dcb); dl.appendChild(document.createTextNode(" Mode demo: tampilkan nilai contoh dari gambar referensi (selalu diberi label DEMO)")); c2.appendChild(dl);
      dcb.addEventListener("change", function () { mem.demo = dcb.checked; save(); });
      var c3 = head(root, "Data lokal", "Menghapus URL, status, dan riwayat dari browser ini.");
      var wipe = el("button", "small", "Hapus semua data lokal"); wipe.type = "button"; c3.appendChild(wipe);
      wipe.addEventListener("click", function () { mem = { endpoints: {}, status: {}, log: [], demo: false, last: null, tampilan: "persis" }; save(); applyMode(); go("pengaturan"); });
      var c4 = head(root, "Keamanan", "Catatan penting.");
      banner(c4, "", "URL webhook Make bersifat rahasia: siapa pun yang memilikinya bisa memicu scenario Anda dan memakai kredit. Karena dashboard ini situs statis publik, URL tidak boleh ditanam di kodenya. Untuk perlindungan lebih kuat, gunakan perantara server (lihat PANDUAN.md, bagian Arsitektur).");
    }
  };

  /* ---------- Mode tampilan: Persis (panggung 1536x864 yang diskalakan) atau Standar ---------- */
  function applyMode() {
    var cw = document.documentElement.clientWidth, ch = window.innerHeight;
    var persis = cw >= 1000 && mem.tampilan !== "standar";
    document.body.classList.toggle("persis", persis);
    var fit = $("fit"), sh = document.querySelector(".shell");
    if (persis) {
      var s = Math.min(cw / 1536, ch / 864, 1.6);
      sh.style.transform = "scale(" + s + ")"; fit.style.width = (1536 * s) + "px"; fit.style.height = (864 * s) + "px";
    } else { sh.style.transform = ""; fit.style.width = ""; fit.style.height = ""; }
  }

  /* ---------- Mulai ---------- */
  function tick() { try { $("clock").textContent = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: CFG.zona }).format(new Date()).replace(".", ":"); } catch (e) {} }
  load(); applyMode(); buildNav(); wireCommand(); tick(); window.addEventListener("resize", applyMode); setInterval(tick, 15000);
  if (!window.speechSynthesis) { $("speakOn").parentNode.hidden = true; }
  window.addEventListener("hashchange", function () { go(location.hash.slice(1)); });
  go(location.hash.slice(1) || "dashboard");
})();
