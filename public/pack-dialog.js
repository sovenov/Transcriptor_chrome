import { bundledPack, githubCatalog } from "./packs.js";
import { downloadPack } from "./pack-download.js";
import { removePack, storePack } from "./pack-store.js";
import { packDescription } from "./language-names.js";

const $ = id => document.getElementById(id);
const t = key => chrome.i18n.getMessage(key);
const locale = chrome.i18n.getUILanguage();
const megabytes = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const size = bytes => megabytes.format(bytes / 1e6) + " " + t("unit");

export function setupPackDialog(installed, onChange) {
  const dialog = $("packDialog");
  const search = $("packSearch");
  search.placeholder = t("packSearch");
  search.setAttribute("aria-label", t("packSearch"));
  let active, rows;

  function message(key, error = false) {
    const banner = $("packMessage");
    banner.hidden = !key;
    banner.classList.toggle("error", error);
    banner.textContent = key ? t(key) : "";
  }

  function filter() {
    const query = search.value.trim().toLowerCase();
    let local = 0, extra = 0;
    for (const { row, description, pack } of rows) {
      row.hidden = !description.keywords.includes(query);
      if (!row.hidden) {
        if (pack === bundledPack || installed.has(pack.id)) local++;
        else extra++;
      }
    }
    $("installedHeading").hidden = !local;
    $("extraHeading").hidden = !extra;
    $("packCount").textContent = extra;
    $("noPacks").hidden = !!(local || extra);
    $("packResults").scrollTop = 0;
  }

  function render() {
    if (!rows) {
      rows = [bundledPack, ...githubCatalog.packs].map(pack => {
        const codes = pack.codes || pack.languages.map(language => language.code);
        const description = packDescription(codes, locale);
        const row = document.createElement("div");
        row.className = "pack";
        row.dataset.pack = pack.id;
        const info = document.createElement("div");
        info.textContent = description.label;
        info.title = description.options;
        const detail = document.createElement("small");
        detail.textContent = size(pack.bytes);
        if (description.variants) detail.textContent += " · " + t("packVariants") + " " + codes.length;
        info.append(detail);
        const action = document.createElement(pack === bundledPack ? "span" : "button");
        row.append(info, action);
        return { pack, description, row, action };
      });
      const [base, ...extras] = rows;
      rows = [base, ...extras.sort((a, b) => a.description.label.localeCompare(b.description.label, locale))];
    }
    for (const { pack, description, row, action } of rows) {
      const included = pack === bundledPack;
      const local = included || installed.has(pack.id);
      if (included) {
        action.textContent = t("included");
        action.className = "included";
      } else {
        action.textContent = t(local ? "packRemove" : "packDownload");
        action.setAttribute("aria-label", action.textContent + " " + description.label);
        action.onclick = () => local ? uninstall(pack, description) : install(pack, description);
      }
      $(local ? "installed" : "catalog").append(row);
    }
    filter();
  }

  function lock(value) {
    for (const { action } of rows) action.disabled = value;
  }

  async function uninstall(pack, description) {
    if (active || !confirm(t("packConfirm") + "\n" + description.label)) return;
    lock(true);
    try {
      await removePack(pack);
      installed.delete(pack.id);
      onChange();
      render();
      message("packRemoved");
    } catch {
      message("packStorage", true);
    } finally {
      lock(false);
    }
  }

  async function install(pack, description) {
    if (active) return;
    const controller = new AbortController();
    active = controller;
    lock(true);
    message();
    $("packTransfer").hidden = false;
    $("cancelPack").disabled = false;
    $("transferName").textContent = description.label;
    const bar = $("packProgress");
    bar.max = pack.bytes;
    let previous = -1;
    function progress(received) {
      const percent = Math.floor(received / pack.bytes * 100);
      if (percent === previous) return;
      previous = percent;
      bar.value = received;
      $("transferSize").textContent = percent === 100 ? t("packVerifying")
        : percent + "% · " + size(received) + " / " + size(pack.bytes);
      $("packIndicator").textContent = "· " + percent + "%";
    }
    progress(0);
    $("packIndicator").hidden = false;
    let saving = false;
    try {
      const buffer = await downloadPack(pack.id, controller.signal, progress);
      saving = true;
      $("cancelPack").disabled = true;
      await storePack(pack, buffer);
      navigator.storage.persist?.().catch(() => {});
      installed.add(pack.id);
      onChange();
      render();
      message("packReady");
    } catch (err) {
      if (controller.signal.aborted) message("packCancelled");
      else if (saving) message("packStorage", true);
      else message(err.message === "packInvalid" ? "packInvalid" : "packNetwork", true);
    } finally {
      active = null;
      lock(false);
      $("packTransfer").hidden = $("packIndicator").hidden = true;
    }
  }

  search.oninput = filter;
  $("cancelPack").onclick = () => active?.abort();
  $("packs").onclick = () => {
    search.value = "";
    render();
    dialog.showModal();
  };
  dialog.onclose = () => { if (!active) message(); };
  $("closeDialog").onclick = () => dialog.close();
}
