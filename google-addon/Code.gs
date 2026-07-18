var ADDON_NAME = "EzyCite";
var API_BASE   = "https://ezycite.vercel.app";

// ── Menu ──────────────────────────────────────────────────────────────────────

function onOpen() {
  // Top-level menu in the Docs menu bar (File / Edit / View / … / EzyCite)
  DocumentApp.getUi()
    .createMenu("EzyCite")
    .addItem("Open sidebar", "showSidebar")
    .addSeparator()
    .addItem("Insert bibliography", "menuInsertBibliography")
    .addToUi();

  // Also keep the Extensions → EzyCite entry
  DocumentApp.getUi()
    .createAddonMenu()
    .addItem("Open EzyCite", "showSidebar")
    .addToUi();
}

function menuInsertBibliography() {
  var result = generateBibliography(null);
  if (!result.ok) {
    DocumentApp.getUi().alert(result.message || "No citations yet.");
  }
}
function onInstall() { onOpen(); }

// ── Sidebar ───────────────────────────────────────────────────────────────────

function showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile("Sidebar")
    .setTitle(ADDON_NAME).setWidth(320);
  DocumentApp.getUi().showSidebar(html);
}

// ── Token storage ─────────────────────────────────────────────────────────────

function saveToken(token) {
  PropertiesService.getUserProperties().setProperty("ezc_token", token);
  return verifyToken(token);
}
function getToken() {
  return PropertiesService.getUserProperties().getProperty("ezc_token") || null;
}
function clearToken() {
  PropertiesService.getUserProperties().deleteProperty("ezc_token");
}
function verifyToken(token) {
  try {
    var r = UrlFetchApp.fetch(API_BASE + "/api/addon/library", {
      method: "GET", headers: { Authorization: "Bearer " + token }, muteHttpExceptions: true
    });
    return r.getResponseCode() === 200;
  } catch(e) { return false; }
}

// ── Library fetch ─────────────────────────────────────────────────────────────

function fetchLibrary() {
  var token = getToken();
  if (!token) return { error: "no_token" };
  try {
    var r = UrlFetchApp.fetch(API_BASE + "/api/addon/library", {
      method: "GET", headers: { Authorization: "Bearer " + token }, muteHttpExceptions: true
    });
    if (r.getResponseCode() === 401) { clearToken(); return { error: "unauthorized" }; }
    if (r.getResponseCode() !== 200)  return { error: "server_error" };
    return { collections: JSON.parse(r.getContentText()) };
  } catch(e) { return { error: "network_error" }; }
}

// ── Props helpers ─────────────────────────────────────────────────────────────

function getProps() {
  return PropertiesService.getDocumentProperties();
}
function loadState() {
  var p = getProps();
  return {
    cited:    JSON.parse(p.getProperty("ezc_cited")   || "[]"),
    works:    JSON.parse(p.getProperty("ezc_works")   || "{}"),
    markers:  JSON.parse(p.getProperty("ezc_markers") || "{}"), // paperId → last inserted marker text
    style:    p.getProperty("ezc_style") || "apa"
  };
}
function saveState(state) {
  var p = getProps();
  p.setProperty("ezc_cited",   JSON.stringify(state.cited));
  p.setProperty("ezc_works",   JSON.stringify(state.works));
  p.setProperty("ezc_markers", JSON.stringify(state.markers));
  p.setProperty("ezc_style",   state.style);
}

// ── Citation formatters ───────────────────────────────────────────────────────

function formatInlineMarker(work, style, num) {
  var authors = (work.authorships || []).map(function(a) {
    return a.author && a.author.display_name ? a.author.display_name : "Unknown";
  });
  var year     = work.publication_year || "n.d.";
  var lastName = (authors[0] || "Unknown").split(" ").pop();
  var etAl     = authors.length > 2 ? " et al." : authors.length === 2 ? " & " + authors[1].split(" ").pop() : "";

  if (style === "apa")     return "(" + lastName + etAl + ", " + year + ")";
  if (style === "mla")     return "(" + lastName + etAl + " " + year + ")";
  if (style === "chicago") return "(" + lastName + etAl + " " + year + ")";
  if (style === "ieee")    return "[" + num + "]";
  if (style === "bibtex")  return "\\cite{" + lastName.toLowerCase() + year + "}";
  return "(" + lastName + ", " + year + ")";
}

function formatCitation(work, style, num) {
  var authors = (work.authorships || []).map(function(a) {
    return a.author && a.author.display_name ? a.author.display_name : "Unknown";
  });
  var year    = work.publication_year || "n.d.";
  var title   = work.title || "Untitled";
  var journal = (work.primary_location && work.primary_location.source && work.primary_location.source.display_name) || "";
  var volume  = (work.biblio && work.biblio.volume) || "";
  var issue   = (work.biblio && work.biblio.issue)  || "";
  var pages   = (work.biblio && work.biblio.first_page && work.biblio.last_page)
    ? work.biblio.first_page + "–" + work.biblio.last_page : "";
  var doi     = work.doi ? work.doi.replace("https://doi.org/", "") : "";
  var doiUrl  = work.doi || "";

  if (style === "apa") {
    var a = formatAuthorsApa(authors);
    var p = [a + " (" + year + ").", title + "."];
    if (journal) { var s = journal; if (volume) s += ", " + volume; if (issue) s += "(" + issue + ")"; if (pages) s += ", " + pages; p.push(s + "."); }
    if (doiUrl) p.push("https://doi.org/" + doi);
    return p.join(" ");
  }
  if (style === "mla") {
    var a = authors.length > 0 ? formatAuthorMla(authors[0]) : "Unknown";
    if (authors.length > 1) a += ", et al";
    var p = [a + ".", "“" + title + ".”"];
    if (journal) p.push(journal + ",");
    if (volume)  p.push("vol. " + volume + ",");
    if (issue)   p.push("no. " + issue + ",");
    p.push(year + "."); if (pages) p.push("pp. " + pages + ".");
    return p.join(" ");
  }
  if (style === "chicago") {
    var a = authors.length > 0 ? formatAuthorChicago(authors) : "Unknown";
    var p = [a + ".", "“" + title + ".”"];
    if (journal) { var s = journal; if (volume) s += " " + volume; if (issue) s += ", no. " + issue; s += " (" + year + ")"; if (pages) s += ": " + pages; p.push(s + "."); }
    if (doiUrl) p.push("https://doi.org/" + doi + ".");
    return p.join(" ");
  }
  if (style === "ieee") {
    var a = authors.map(function(n) { var pts = n.split(" "); var l = pts.pop(); var i = pts.map(function(p){ return p[0]+"."; }).join(" "); return (i?i+" ":"")+l; }).join(", ");
    var p = ["[" + num + "] " + a + ",", "“" + title + ",”"];
    if (journal) p.push(journal + ",");
    if (volume)  p.push("vol. " + volume + ",");
    if (issue)   p.push("no. " + issue + ",");
    if (pages)   p.push("pp. " + pages + ",");
    p.push(year + "."); if (doi) p.push("doi: " + doi + ".");
    return p.join(" ");
  }
  if (style === "bibtex") {
    var key = (authors[0] ? authors[0].split(" ").pop() : "Unknown").toLowerCase() + year;
    var lines = ["@article{" + key + ",",
      '  author  = {' + authors.join(" and ") + "},",
      '  title   = {' + title + "},"];
    if (journal) lines.push('  journal = {' + journal + "},");
    lines.push('  year    = {' + year + "},");
    if (volume) lines.push('  volume  = {' + volume + "},");
    if (issue)  lines.push('  number  = {' + issue + "},");
    if (pages)  lines.push('  pages   = {' + pages + "},");
    if (doi)    lines.push('  doi     = {' + doi + "},");
    lines.push("}"); return lines.join("\n");
  }
  return title + " (" + year + ")";
}

function formatAuthorsApa(authors) {
  if (!authors.length) return "Unknown";
  var f = authors.map(function(n) { var pts = n.split(" "); var l = pts.pop(); var i = pts.map(function(p){return p[0]+".";}).join(" "); return l+(i?", "+i:""); });
  if (f.length === 1) return f[0];
  if (f.length <= 7)  return f.slice(0,-1).join(", ") + ", & " + f[f.length-1];
  return f.slice(0,6).join(", ") + ", … " + f[f.length-1];
}
function formatAuthorMla(name) {
  var pts = name.split(" "); if (pts.length < 2) return name;
  var l = pts.pop(); return l + ", " + pts.join(" ");
}
function formatAuthorChicago(authors) {
  if (!authors.length) return "Unknown";
  var first = formatAuthorMla(authors[0]);
  if (authors.length === 1) return first;
  return first + ", and " + authors.slice(1).join(", and ");
}

// ── Text replace helper ───────────────────────────────────────────────────────

function replaceAllInBody(body, oldText, newText) {
  var result = body.findText(escapeRegex(oldText));
  while (result) {
    var el    = result.getElement().asText();
    var start = result.getStartOffset();
    var end   = result.getEndOffsetInclusive();
    el.deleteText(start, end);
    if (newText) el.insertText(start, newText);
    result = body.findText(escapeRegex(oldText));
  }
}

// ── Insert citation at cursor ─────────────────────────────────────────────────

function insertCitation(workJson, style) {
  try {
    return insertCitationImpl(workJson, style);
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

function insertCitationImpl(workJson, style) {
  var work    = JSON.parse(workJson);
  var doc     = DocumentApp.getActiveDocument();
  var body    = doc.getBody();
  var state   = loadState();
  var paperId = work.id || work.title || "";
  var newStyle = style || "apa";

  // Zotero behavior: one style per document. If the style changed since the
  // last insert, migrate every existing inline marker first so the doc
  // never mixes styles.
  if (state.cited.length && state.style !== newStyle) {
    migrateMarkers(body, state, newStyle);
  }
  state.style = newStyle;

  var num = state.cited.indexOf(paperId);
  if (num === -1) {
    state.cited.push(paperId);
    state.works[paperId] = work;
    num = state.cited.length; // 1-based
  } else {
    num = num + 1;
  }

  var marker = formatInlineMarker(work, state.style, num);
  state.markers[paperId] = marker;

  // Insert at cursor or fall back to end of last paragraph
  var cursor = doc.getCursor();
  if (cursor) {
    cursor.insertText(marker);
  } else {
    var paras = body.getParagraphs();
    var last  = paras[paras.length - 1];
    var txt   = last.getText();
    last.editAsText().insertText(txt.length, (txt.length ? " " : "") + marker);
  }

  // Zotero behavior: keep an existing bibliography in sync automatically
  var refreshed = refreshBibliographyIfPresent(body, state);

  saveState(state);
  return { ok: true, marker: marker, bibRefreshed: refreshed };
}

// Rewrites every stored inline marker to the target style (used on style switch)
function migrateMarkers(body, state, newStyle) {
  var updated = 0;
  state.cited.forEach(function(paperId, i) {
    var work = state.works[paperId];
    if (!work) return;
    var oldMarker = state.markers[paperId];
    var newMarker = formatInlineMarker(work, newStyle, i + 1);
    if (oldMarker && oldMarker !== newMarker) {
      replaceAllInBody(body, oldMarker, newMarker);
      updated++;
    }
    state.markers[paperId] = newMarker;
  });
  return updated;
}

// ── Update all inline markers when style changes ──────────────────────────────

function updateCitationStyle(newStyle) {
  try {
    return updateCitationStyleImpl(newStyle);
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

function updateCitationStyleImpl(newStyle) {
  var state = loadState();
  if (!state.cited.length) return { ok: false, message: "No citations in this document yet." };

  var doc  = DocumentApp.getActiveDocument();
  var body = doc.getBody();

  var updated = migrateMarkers(body, state, newStyle);
  state.style = newStyle;

  // Re-render the bibliography in the new style too, if one exists
  var refreshed = refreshBibliographyIfPresent(body, state);

  saveState(state);
  return { ok: true, updated: updated, total: state.cited.length, bibRefreshed: refreshed };
}

// ── Remove a citation ─────────────────────────────────────────────────────────

function removeCitation(paperId) {
  try {
    return removeCitationImpl(paperId);
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

function removeCitationImpl(paperId) {
  var state = loadState();
  var idx   = state.cited.indexOf(paperId);
  if (idx === -1) return { ok: false, message: "Citation not found." };

  var doc  = DocumentApp.getActiveDocument();
  var body = doc.getBody();

  // Remove inline marker from document (plus a leading space if present)
  var oldMarker = state.markers[paperId];
  if (oldMarker) {
    replaceAllInBody(body, " " + oldMarker, "");
    replaceAllInBody(body, oldMarker, "");
  }

  state.cited.splice(idx, 1);
  delete state.works[paperId];
  delete state.markers[paperId];

  // IEEE numbers shift after removal — re-number remaining markers
  if (state.style === "ieee") {
    migrateMarkers(body, state, state.style);
  }

  // Keep an existing bibliography in sync
  var refreshed = refreshBibliographyIfPresent(body, state);

  saveState(state);
  return { ok: true, remaining: state.cited.length, bibRefreshed: refreshed };
}

// ── Generate bibliography ─────────────────────────────────────────────────────

var BIB_HEADINGS = ["References", "Works Cited", "Bibliography"];

function bibHeadingText(style) {
  return style === "mla" ? "Works Cited"
       : style === "chicago" ? "Bibliography"
       : "References";
}

// Appends the bibliography section (heading + entries) at the end of the body.
// No fonts are set — everything inherits the document's own text styles.
function writeBibliography(body, state, style) {
  body.appendParagraph("");
  var heading = body.appendParagraph(bibHeadingText(style));
  heading.setHeading(DocumentApp.ParagraphHeading.HEADING2);

  state.cited.forEach(function(paperId, i) {
    var work = state.works[paperId];
    if (!work) return;
    body.appendParagraph(formatCitation(work, style, i + 1));
  });
}

// True if an EzyCite bibliography heading exists in the document
function hasBibliography(body) {
  var n = body.getNumChildren();
  for (var i = 0; i < n; i++) {
    var child = body.getChild(i);
    if (child.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
    var para = child.asParagraph();
    if (para.getHeading() === DocumentApp.ParagraphHeading.HEADING2 &&
        BIB_HEADINGS.indexOf(para.getText().trim()) !== -1) {
      return true;
    }
  }
  return false;
}

// Zotero-style auto-refresh: if a bibliography already exists in the doc,
// rebuild it to match the current citation list. Returns true if refreshed.
function refreshBibliographyIfPresent(body, state) {
  if (!hasBibliography(body)) return false;
  removePreviousBibliography(body);
  if (state.cited.length) writeBibliography(body, state, state.style);
  return true;
}

function generateBibliography(style) {
  try {
    return generateBibliographyImpl(style);
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

function generateBibliographyImpl(style) {
  var state = loadState();
  if (!state.cited.length) return { ok: false, message: "No citations yet — click Cite on papers first." };

  var activeStyle = style || state.style;
  var doc  = DocumentApp.getActiveDocument();
  var body = doc.getBody();

  // If the requested style differs from what's in the doc, migrate inline
  // markers first so bibliography and in-text citations always match.
  if (state.style !== activeStyle) {
    migrateMarkers(body, state, activeStyle);
    state.style = activeStyle;
  }

  removePreviousBibliography(body);
  writeBibliography(body, state, activeStyle);

  saveState(state);
  return { ok: true, count: state.cited.length, style: activeStyle };
}

// Finds a previously inserted EzyCite bibliography (References / Works Cited /
// Bibliography at Heading 2 level) and deletes it along with its entries.
// Stops deletion at the next Heading 1 or Heading 2 so content after the
// bibliography is never touched.
function removePreviousBibliography(body) {
  var n = body.getNumChildren();

  for (var i = 0; i < n; i++) {
    var child = body.getChild(i);
    if (child.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
    var para = child.asParagraph();
    if (para.getHeading() !== DocumentApp.ParagraphHeading.HEADING2) continue;
    if (BIB_HEADINGS.indexOf(para.getText().trim()) === -1) continue;

    // Found the heading. Walk forward to find where to stop deleting.
    var startDel = i;
    var endDel   = n - 1; // default: delete to end of doc

    for (var j = i + 1; j < n; j++) {
      var c = body.getChild(j);
      if (c.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
      var ph = c.asParagraph().getHeading();
      if (ph === DocumentApp.ParagraphHeading.HEADING1 ||
          ph === DocumentApp.ParagraphHeading.HEADING2) {
        endDel = j - 1; // stop before the next section heading
        break;
      }
    }

    // Also pull in the blank spacer paragraph that precedes the heading
    if (startDel > 0) {
      var prev = body.getChild(startDel - 1);
      if (prev.getType() === DocumentApp.ElementType.PARAGRAPH &&
          prev.asParagraph().getText().trim() === "") {
        startDel--;
      }
    }

    // Delete in reverse order so indices stay valid.
    // Apps Script throws if you try to remove the last paragraph in a section —
    // catch it and clear the text instead so the loop never crashes.
    for (var j = endDel; j >= startDel; j--) {
      var el = body.getChild(j);
      try {
        el.removeFromParent();
      } catch (e) {
        if (el.getType() === DocumentApp.ElementType.PARAGRAPH) {
          var p = el.asParagraph();
          p.editAsText().setText(" "); // empty string not allowed; space is invisible
          p.setHeading(DocumentApp.ParagraphHeading.NORMAL);
        }
      }
    }
    return;
  }
}

// ── Get full state for sidebar ────────────────────────────────────────────────

function getSidebarState() {
  var state = loadState();
  return { cited: state.cited, style: state.style };
}

// Persist the user's chosen style as soon as they change the dropdown,
// so it survives sidebar reloads even before any cite happens.
function saveStylePref(style) {
  getProps().setProperty("ezc_style", style);
  return true;
}

function getCitationCount() {
  return loadState().cited.length;
}

function clearCitations() {
  var p = getProps();
  p.deleteProperty("ezc_cited");
  p.deleteProperty("ezc_works");
  p.deleteProperty("ezc_markers");
  p.deleteProperty("ezc_style");
  return true;
}

// ── Utility ───────────────────────────────────────────────────────────────────

function escapeRegex(str) {
  return str.replace(/[\[\]\\^$.|?*+(){}]/g, "\\$&");
}
