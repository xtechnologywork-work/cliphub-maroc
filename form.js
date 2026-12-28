(() => {
  const $ = (s) => document.querySelector(s);
  const home = $("#home"), form = $("#flow");
  const openedAt = Date.now();
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
  const answers = {};
  let current = "home", sending = false, finished = false, advance = 0;

  // Links
  const isReady = (url) => /^https:\/\//.test(url) && !url.includes("PUT-YOUR");
  for (const a of document.querySelectorAll("[data-link]")) {
    const url = LINKS[a.dataset.link].trim();
    if (isReady(url)) { a.href = url; a.hidden = false; }
  }

  const groups = [];
  if (isReady(LINKS.discord.trim())) groups.push("discord");
  if (isReady(LINKS.whatsappGroup.trim())) groups.push("whatsapp");

  // Where the visitor came from, e.g. cliphub.com/?utm_source=tiktok
  const query = new URLSearchParams(location.search);
  let referrer = "";
  try { referrer = new URL(document.referrer).hostname; } catch {}
  const source = (query.get("utm_source") || referrer || "direct").slice(0, 80);
  const campaign = (query.get("utm_campaign") || "").slice(0, 80);

  // Last question: when to start (academy), or which group to join (free, when there are two).
  const steps = () => ["contact", "level", "blocker", "hours", "path"].concat(
    answers.path === "academy" ? "start" : answers.path === "free" && groups.length > 1 ? "where" : []);
  const answered = (step) => step === "contact" ? answers.name && answers.phone : answers[step];

  function show(step) {
    clearTimeout(advance);
    advance = 0;
    if (finished) step = "done";
    else if (step !== "home") {
      const list = steps();
      const missing = list.find((s) => !answered(s));
      const at = list.indexOf(step);
      if (at < 0 || (missing && at > list.indexOf(missing))) step = missing || "path";
    }
    current = step;
    home.hidden = step !== "home";
    form.hidden = step === "home";
    for (const s of form.querySelectorAll("section")) s.hidden = s.dataset.step !== step;
    if (step === "home") return gate.show("home");
    form.classList.toggle("finished", step === "done");

    const list = steps();
    const at = step === "done" ? list.length : list.indexOf(step);
    // One small door per question.
    $("#progress").innerHTML = list.map((_, i) =>
      `<svg viewBox="0 0 20 26" class="${i < at ? "passed" : i === at ? "here" : ""}"><path fill-rule="evenodd" d="M2 0h16a2 2 0 0 1 2 2v24H0V2a2 2 0 0 1 2-2zM5.6 26h8.8V16.5C15.7 15.3 16.3 13.7 16.3 12 16.3 8.5 13.5 6.2 10 4 6.5 6.2 3.7 8.5 3.7 12c0 1.7.6 3.3 1.9 4.5z"/></svg>`).join("");
    $("#progress").setAttribute("aria-valuenow", Math.round(at / list.length * 100));
    $("#back").style.visibility = step === "done" ? "hidden" : "visible";
    refresh();
    if (step === "done") gate.show("done"); else gate.show("flow");
    window.scrollTo(0, 0);
    form.querySelector(`[data-step="${step}"] h2`).focus({ preventScroll: true });
  }

  function refresh() {
    for (const b of form.querySelectorAll(".option")) {
      b.setAttribute("aria-pressed", String(answers[b.dataset.key] === b.dataset.value));
    }
    for (const step of ["path", "start", "where"]) {
      const button = form.querySelector(`[data-step="${step}"] .join`);
      button.disabled = sending || !answers[step];
      const more = step === "path" && steps().at(-1) !== "path";
      button.textContent = sending ? "كنصيفطو..." : more ? "كمل" : "صيفط الطلب";
    }
  }

  // Each step is a history entry, so the phone's own back button works too.
  const go = (step) => { history.pushState({ step }, ""); show(step); };
  history.replaceState({ step: "home" }, "");
  addEventListener("popstate", (e) => { if (!sending) show(e.state?.step || "home"); });

  // Accepts 06/07, +212, 00212 and international numbers. Returns +212612345678 or "".
  function cleanPhone(raw) {
    let n = raw
      .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660)
      .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0)
      .replace(/[^\d+]/g, "")
      .replace(/^00/, "+");
    if (/^0?[67]\d{8}$/.test(n)) n = "+212" + n.replace(/^0/, "");
    if (/^212/.test(n)) n = "+" + n;
    n = n.replace(/^\+2120/, "+212");
    if (n.startsWith("+212")) return /^\+212[67]\d{8}$/.test(n) ? n : "";
    return /^\+[1-9]\d{7,14}$/.test(n) ? n : "";
  }

  function setError(input, message) {
    $(`#${input.id}-error`).textContent = message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
  }

  function saveContact() {
    const name = $("#name"), phone = $("#phone");
    const cleanName = name.value.trim().replace(/\s+/g, " ");
    const number = cleanPhone(phone.value);
    setError(name, cleanName.length < 2 ? "كتب الاسم ديالك" : "");
    setError(phone, number ? "" : "دخل رقم صحيح، بحال 06 12 34 56 78");
    if (cleanName.length < 2) return name.focus();
    if (!number) return phone.focus();
    answers.name = cleanName;
    answers.phone = number;
    go("level");
  }

  async function send() {
    if (sending) return;
    const error = form.querySelector(`[data-step="${current}"] .send-error`);
    error.textContent = "";
    if (!LINKS.leads.trim()) {
      error.textContent = "الفورم باقي ما مربوطش بـ Google Sheet.";
      return;
    }
    sending = true;
    refresh();
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 25000);
    try {
      const { start, where, ...rest } = answers;
      const academy = answers.path === "academy";
      const lead = { id, ...rest, start: academy ? start : "", where: academy ? "" : (groups.length > 1 ? where : groups[0]) || "", source, campaign,
        trap: form.elements.ch_extra.value, seconds: Math.round((Date.now() - openedAt) / 1000) };
      const res = await fetch(LINKS.leads.trim(), { method: "POST", body: JSON.stringify(lead), signal: stop.signal });
      if (!(await res.json()).ok) throw new Error("not saved");
      finished = true;
    } catch {
      error.textContent = "ما تصيفطش الطلب. شوف الكونيكسيون وعاود جرب.";
    } finally {
      clearTimeout(timer);
      sending = false;
      refresh();
    }
    if (finished) finish();
  }

  function finish() {
    const academy = answers.path === "academy";
    const where = groups.length > 1 ? answers.where : groups[0];
    const toDiscord = !academy && (where === "discord" || where === "both");
    const toWhatsapp = !academy && (where === "whatsapp" || where === "both");
    const number = LINKS.whatsapp.replace(/\D/g, "");
    const first = answers.name.split(" ")[0];
    const link = $("#done-link"), group = $("#done-group");

    $("#done-name").textContent = first.length > 14 ? "شكرا،" : `شكرا \u2068${first}\u2069،`;
    $("#done-phone").textContent = answers.phone.replace(/^\+212(\d{3})(\d{3})(\d{3})$/, "+212 $1 $2 $3");
    $("#done-phone").hidden = toDiscord || toWhatsapp;
    if (academy) {
      $("#done-text").textContent = "غادي نتواصلو معاك فواتساب على هاد الرقم:";
      if (number) {
        const hello = `سلام، أنا ${answers.name}. صيفطت طلب ديال ClipHub Academy.`;
        link.href = `https://wa.me/${number}?text=${encodeURIComponent(hello)}`;
        link.textContent = "هضر معانا فواتساب";
        link.hidden = false;
      }
    } else if (toDiscord || toWhatsapp) {
      $("#done-text").textContent = where === "both" ? "برك على كل وحدة باش تدخل ليها." : "باقي ليك غير تدخل للمجموعة.";
      if (toDiscord) { link.href = LINKS.discord.trim(); link.textContent = "دخل للـ Discord"; link.hidden = false; }
      if (toWhatsapp) { group.href = LINKS.whatsappGroup.trim(); group.hidden = false; }
      // One choice: open it directly. The button stays in case it does not open.
      if (where !== "both") setTimeout(() => location.assign((toDiscord ? link : group).href), 1500);
    } else {
      $("#done-text").textContent = "غادي نصيفطو ليك رابط المجموعة فواتساب على هاد الرقم:";
    }
    history.replaceState({ step: "done" }, "");
    show("done");
  }

  $("#open").addEventListener("click", () => go("contact"));
  $("#back").addEventListener("click", () => { if (!sending) history.back(); });
  for (const input of [$("#name"), $("#phone")]) {
    input.addEventListener("input", () => {
      setError(input, "");
      input.classList.toggle("good", input.id === "phone" ? Boolean(cleanPhone(input.value)) : input.value.trim().length > 1);
    });
  }

  form.addEventListener("click", (e) => {
    const option = e.target.closest(".option");
    if (!option || sending || advance) return;
    const { key, value } = option.dataset;
    answers[key] = value;
    refresh();
    // Let the visitor see the choice light up before the next question.
    if (!["path", "start", "where"].includes(key)) advance = setTimeout(() => go(steps()[steps().indexOf(key) + 1]), 180);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (current === "contact") saveContact();
    else if (current === "path" && answers.path && steps().at(-1) !== "path") go(steps().at(-1));
    else if (["path", "start", "where"].includes(current) && answers[current]) send();
  });
})();
