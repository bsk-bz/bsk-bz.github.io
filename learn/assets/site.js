/* Local enhancement only. Every lesson remains readable without JavaScript. */
(function () {
  "use strict";
  var root = document.documentElement;
  var body = document.body;
  var course = body.dataset.course || "";
  function read(key, fallback) {
    try { var value = localStorage.getItem(key); return value === null ? fallback : value; }
    catch (error) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (error) { /* Storage is optional. */ }
  }
  function doneOf(slug) {
    try { var list = JSON.parse(read("learn:" + slug + ":done", "[]")); return Array.isArray(list) ? list.filter(function (item) { return typeof item === "string"; }) : []; }
    catch (error) { return []; }
  }
  if (window.matchMedia("(max-width: 759px)").matches) document.querySelectorAll(".contents > details").forEach(function (detail) { detail.open = false; });
  var savedTheme = read("learn:theme", "");
  if (savedTheme === "light" || savedTheme === "dark") root.dataset.theme = savedTheme;
  var theme = document.querySelector(".theme");
  function themeLabel() {
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (theme) { theme.setAttribute("aria-label", "Use " + (dark ? "light" : "dark") + " theme"); }
    return dark;
  }
  themeLabel();
  if (theme) theme.addEventListener("click", function () { root.dataset.theme = themeLabel() ? "light" : "dark"; write("learn:theme", root.dataset.theme); themeLabel(); });

  function language(value) {
    if (["en", "hi", "both"].indexOf(value) < 0) value = "en";
    body.dataset.language = value;
    document.querySelectorAll("[data-language]").forEach(function (button) {
      if (button !== body) button.setAttribute("aria-pressed", String(button.dataset.language === value));
    });
    document.querySelectorAll("details.hi").forEach(function (detail) { detail.open = value !== "en"; });
  }
  language(read("learn:language", "en"));
  document.querySelectorAll("button[data-language]").forEach(function (button) { button.addEventListener("click", function () { language(button.dataset.language); write("learn:language", button.dataset.language); }); });

  function progress() {
    document.querySelectorAll("[data-progress]").forEach(function (card) {
      var codes = (card.dataset.codes || "").split(" ");
      var n = doneOf(card.dataset.progress || course).filter(function (code) { return !card.dataset.codes || codes.indexOf(code) >= 0; }).length;
      var label = card.querySelector(".done-count");
      if (label) label.textContent = n ? " · " + n + " completed" : "";
      else if (card.tagName === "P") card.textContent = n ? n + " lessons completed on this device" : "Your progress stays on this device.";
    });
    var done = doneOf(course);
    document.querySelectorAll(".ep[data-code]").forEach(function (row) { row.classList.toggle("done", done.indexOf(row.dataset.code) >= 0); });
    document.querySelectorAll("[data-mark],#done").forEach(function (button) {
      var episode = document.querySelector(".episode");
      var code = button.dataset.code || button.dataset.mark || (episode && episode.dataset.code);
      var complete = doneOf(button.dataset.course || course).indexOf(code) >= 0;
      button.setAttribute("aria-pressed", String(complete));
      button.textContent = complete ? "Completed. Undo" : "Mark as completed";
    });
    var go = document.getElementById("continue");
    if (go && done.length) {
      var all = (go.dataset.codes || "").split(" ").filter(Boolean);
      var path = (go.dataset.core || go.dataset.codes || "").split(" ").filter(Boolean);
      var next = path.concat(all).find(function (code) { return done.indexOf(code) < 0; });
      var nextRow = Array.from(document.querySelectorAll(".ep[data-code]")).find(function (row) { return row.dataset.code === next; });
      if (nextRow && nextRow.querySelector("a")) { go.href = nextRow.querySelector("a").href; go.textContent = "Continue with lesson " + next; }
      var box = document.querySelector(".progress");
      if (box && all.length) {
        var got = done.filter(function (code) { return all.indexOf(code) >= 0; }).length;
        box.hidden = false;
        var bar = box.querySelector(".bar span");
        var meta = box.querySelector(".meta");
        if (bar) bar.style.width = 100 * got / all.length + "%";
        if (meta) meta.textContent = got + " of " + all.length + " lessons completed";
      }
    }
  }
  document.querySelectorAll("[data-mark],#done").forEach(function (button) {
    button.addEventListener("click", function () {
      var episode = document.querySelector(".episode");
      var code = button.dataset.code || button.dataset.mark || (episode && episode.dataset.code);
      if (!code) return;
      var slug = button.dataset.course || course;
      var list = doneOf(slug);
      var at = list.indexOf(code);
      if (at >= 0) list.splice(at, 1); else list.push(code);
      write("learn:" + slug + ":done", JSON.stringify(list)); progress();
    });
  });
  progress();
  window.addEventListener("storage", progress);

  var routeButtons = document.querySelectorAll("button[data-route]");
  function route(value) {
    routeButtons.forEach(function (button) { button.setAttribute("aria-pressed", String(button.dataset.route === value)); });
    document.querySelectorAll(".ep[data-core]").forEach(function (row) { row.hidden = value === "core" && row.dataset.core !== "1"; });

  }
  if (routeButtons.length) route("core");
  routeButtons.forEach(function (button) { button.addEventListener("click", function () { route(button.dataset.route); }); });

  document.querySelectorAll("form.quiz").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var selected = form.querySelector("input:checked");
      var feedback = form.querySelector(".feedback");
      if (!feedback) return;
      feedback.hidden = false;
      feedback.setAttribute("role", "status");
      if (!selected) { feedback.textContent = "Choose an answer first."; return; }
      feedback.textContent = selected.value === form.dataset.answer ? "Correct. Read why below." : "Not quite. Read the explanation, then try again.";
      var explanation = form.querySelector("details");
      if (explanation) explanation.open = true;
    });
  });
  document.querySelectorAll("[data-copy],.copy").forEach(function (button) {
    button.addEventListener("click", function () {
      var prompt = button.closest(".prompt");
      var pre = prompt && prompt.querySelector("pre");
      if (!pre) return;
      var label = button.textContent;
      function say(text) { button.textContent = text; setTimeout(function () { button.textContent = label; }, 2200); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pre.textContent).then(function () { say("Copied"); }, function () { say("Select text to copy"); });
      else say("Select text to copy");
    });
  });
  document.querySelectorAll("[data-print]").forEach(function (button) { button.addEventListener("click", function () { window.print(); }); });
  document.querySelectorAll(".play[data-youtube]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (!/^[A-Za-z0-9_-]{11}$/.test(button.dataset.youtube)) return;
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(button.dataset.youtube) + "?autoplay=1";
      frame.title = "Lesson video"; frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; frame.allowFullscreen = true;
      button.replaceWith(frame); frame.focus();
    });
  });

  var find = document.getElementById("find");
  var results = document.getElementById("results");
  var index = null;
  var loading = null;
  function showResults() {
    if (!find || !results || !index) return;
    var query = find.value.trim().toLocaleLowerCase();
    results.replaceChildren();
    if (!query) { var found = document.getElementById("found"); if (found) found.textContent = ""; return; }
    var terms = query.split(/\s+/);
    var matches = index.filter(function (entry) { var text = (entry.title + " " + entry.text).toLocaleLowerCase(); return terms.every(function (word) { return text.indexOf(word) >= 0; }); }).slice(0, 30);
    var count = document.getElementById("found");
    if (count) count.textContent = matches.length ? matches.length + (matches.length === 30 ? "+" : "") + " results" : "No lessons found. Try another word.";
    matches.forEach(function (entry) {
      var url = new URL(entry.url, location.href);
      if (url.origin !== location.origin) return;
      var item = document.createElement("li");
      var link = document.createElement("a"); link.href = url.href; link.textContent = entry.title;
      var excerpt = document.createElement("p");
      var source = entry.text || "";
      var at = source.toLocaleLowerCase().indexOf(terms[0]);
      var start = Math.max(0, at - 65);
      excerpt.textContent = (start ? "…" : "") + source.slice(start, start + 220) + (source.length > start + 220 ? "…" : "");
      item.append(link, excerpt); results.append(item);
    });
  }
  function searchJSON(url) {
    if (url.origin !== location.origin) return Promise.reject(new Error("Search files must be local."));
    return fetch(url.href, {redirect: "error"}).then(function (response) {
      if (!response.ok) throw new Error("Search unavailable");
      return response.json();
    });
  }
  function searchEntries(data) {
    var entries = Array.isArray(data) ? data : data && data.entries;
    if (!Array.isArray(entries) || !entries.every(function (entry) {
      return entry && typeof entry.title === "string" && typeof entry.text === "string" && typeof entry.url === "string";
    })) throw new Error("Invalid search entries.");
    return entries;
  }
  function loadSearch() {
    var indexURL = new URL(body.dataset.search, location.href);
    return searchJSON(indexURL).then(function (data) {
      if (data && !Array.isArray(data) && Array.isArray(data.chunks)) {
        var urls = data.chunks.map(function (file) {
          if (typeof file !== "string") throw new Error("Invalid search chunk.");
          var url = new URL(file, indexURL);
          if (url.origin !== location.origin) throw new Error("Search files must be local.");
          return url;
        });
        return Promise.all(urls.map(function (url) { return searchJSON(url).then(searchEntries); })).then(function (chunks) {
          return [].concat.apply([], chunks);
        });
      }
      return searchEntries(data);
    });
  }
  if (find && results && body.dataset.search) {
    find.addEventListener("input", function () {
      if (index) { showResults(); return; }
      if (loading || !find.value.trim()) return;
      var count = document.getElementById("found"); if (count) count.textContent = "Loading lesson search…";
      loading = loadSearch().then(function (entries) { index = entries; showResults(); }).catch(function () {
        var count = document.getElementById("found"); if (count) count.textContent = "Search is not available yet. Browse the learning path below.";
        loading = null;
      });
    });
  }
  var offline = document.getElementById("save-offline");
  var workerReady = null;
  if (body.dataset.worker && "serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    workerReady = navigator.serviceWorker.register(body.dataset.worker).then(function () { return navigator.serviceWorker.ready; });
    workerReady.catch(function () { /* Reading remains available without offline caching. */ });
  }
  if (offline) {
    var offlineStatus = document.getElementById("offline-status");
    if (!offlineStatus) { offlineStatus = document.createElement("p"); offlineStatus.className = "meta"; offlineStatus.setAttribute("role", "status"); offline.after(offlineStatus); }
    offline.addEventListener("click", function () {
      if (!workerReady || !body.dataset.offline) { offlineStatus.textContent = "Offline saving needs HTTPS or a local preview server with service worker support."; return; }
      offline.disabled = true; offline.textContent = "Saving course…"; offlineStatus.textContent = "Keep this page open while the lessons are saved.";
      var manifestURL = new URL(body.dataset.offline, location.href);
      Promise.all([workerReady, fetch(manifestURL).then(function (response) { if (!response.ok) throw new Error("Cannot load the course file list."); return response.json(); })]).then(function (values) {
        var registration = values[0];
        var files = values[1].files;
        if (!registration.active || !Array.isArray(files)) throw new Error("Offline worker is not ready. Try again.");
        var urls = files.map(function (file) { var url = new URL(file, manifestURL); if (url.origin !== location.origin) throw new Error("Invalid offline file."); return url.href; });
        return new Promise(function (resolve, reject) {
          var channel = new MessageChannel();
          var timeout = setTimeout(function () { channel.port1.close(); reject(new Error("Saving took too long. Check your connection and try again.")); }, 180000);
          channel.port1.onmessage = function (event) {
            clearTimeout(timeout); channel.port1.close();
            if (event.data && (event.data.error || event.data.ok === false)) reject(new Error(event.data.error || "Could not save all lessons."));
            else resolve();
          };
          registration.active.postMessage({type: "SAVE", urls: urls}, [channel.port2]);
        });
      }).then(function () { offline.textContent = "Refresh offline copy"; offlineStatus.textContent = "Course saved. Lessons and search are available offline on this device. Videos still need a connection."; }).catch(function (error) { offline.textContent = "Try saving again"; offlineStatus.textContent = error.message || "Could not save the course. Check your connection and try again."; }).finally(function () { offline.disabled = false; });
    });
  }
  root.classList.add("js");
})();
