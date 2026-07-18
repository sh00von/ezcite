var ADDON_NAME = "EzyCite";
var API_BASE = "https://ezycite.vercel.app";

// ── Menu ──────────────────────────────────────────────────────────────────────

function onOpen() {
  DocumentApp.getUi()
    .createAddonMenu()
    .addItem("Open EzyCite", "showSidebar")
    .addToUi();
}

function onInstall() {
  onOpen();
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

function showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile("Sidebar")
    .setTitle(ADDON_NAME)
    .setWidth(320);
  DocumentApp.getUi().showSidebar(html);
}

// ── Token storage (per-user, encrypted by Apps Script) ────────────────────────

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
    var response = UrlFetchApp.fetch(API_BASE + "/api/addon/library", {
      method: "GET",
      headers: { Authorization: "Bearer " + token },
      muteHttpExceptions: true,
    });
    return response.getResponseCode() === 200;
  } catch (e) {
    return false;
  }
}

// ── Library fetch ─────────────────────────────────────────────────────────────

function fetchLibrary() {
  var token = getToken();
  if (!token) return { error: "no_token" };

  try {
    var response = UrlFetchApp.fetch(API_BASE + "/api/addon/library", {
      method: "GET",
      headers: { Authorization: "Bearer " + token },
      muteHttpExceptions: true,
    });

    if (response.getResponseCode() === 401) {
      clearToken();
      return { error: "unauthorized" };
    }
    if (response.getResponseCode() !== 200) {
      return { error: "server_error" };
    }

    return { collections: JSON.parse(response.getContentText()) };
  } catch (e) {
    return { error: "network_error" };
  }
}

// ── Citation formatters ───────────────────────────────────────────────────────

function formatCitation(work, style) {
  var authors = (work.authorships || []).map(function (a) {
    return a.author && a.author.display_name ? a.author.display_name : "Unknown";
  });

  var year = work.publication_year || "n.d.";
  var title = work.title || "Untitled";
  var journal = (work.primary_location && work.primary_location.source && work.primary_location.source.display_name) || "";
  var volume = work.biblio && work.biblio.volume ? work.biblio.volume : "";
  var issue = work.biblio && work.biblio.issue ? work.biblio.issue : "";
  var pages = (work.biblio && work.biblio.first_page && work.biblio.last_page)
    ? work.biblio.first_page + "–" + work.biblio.last_page : "";
  var doi = work.doi ? work.doi.replace("https://doi.org/", "") : "";
  var doiUrl = work.doi || "";

  if (style === "apa") {
    var authorStr = formatAuthorsApa(authors);
    var parts = [authorStr + " (" + year + ").", title + "."];
    if (journal) {
      var src = journal;
      if (volume) src += ", " + volume;
      if (issue) src += "(" + issue + ")";
      if (pages) src += ", " + pages;
      parts.push(src + ".");
    }
    if (doiUrl) parts.push("https://doi.org/" + doi);
    return parts.join(" ");
  }

  if (style === "mla") {
    var authorMla = authors.length > 0 ? formatAuthorMla(authors[0]) : "Unknown";
    if (authors.length > 1) authorMla += ", et al";
    var parts = [authorMla + ".", '"' + title + '."'];
    if (journal) parts.push(journal + ",");
    if (volume) parts.push("vol. " + volume + ",");
    if (issue) parts.push("no. " + issue + ",");
    parts.push(year + ".");
    if (pages) parts.push("pp. " + pages + ".");
    return parts.join(" ");
  }

  if (style === "chicago") {
    var authorChi = authors.length > 0 ? formatAuthorChicago(authors) : "Unknown";
    var parts = [authorChi + "."];
    parts.push('"' + title + '."');
    if (journal) {
      var src = journal;
      if (volume) src += " " + volume;
      if (issue) src += ", no. " + issue;
      src += " (" + year + ")";
      if (pages) src += ": " + pages;
      parts.push(src + ".");
    }
    if (doiUrl) parts.push("https://doi.org/" + doi + ".");
    return parts.join(" ");
  }

  if (style === "bibtex") {
    var key = (authors[0] ? authors[0].split(" ").pop() : "Unknown") + year;
    var lines = ["@article{" + key + ","];
    lines.push('  author = {' + authors.join(" and ") + "},");
    lines.push('  title = {' + title + "},");
    if (journal) lines.push('  journal = {' + journal + "},");
    if (year) lines.push('  year = {' + year + "},");
    if (volume) lines.push('  volume = {' + volume + "},");
    if (issue) lines.push('  number = {' + issue + "},");
    if (pages) lines.push('  pages = {' + pages + "},");
    if (doi) lines.push('  doi = {' + doi + "},");
    lines.push("}");
    return lines.join("\n");
  }

  return title + " (" + year + ")";
}

function formatAuthorsApa(authors) {
  if (authors.length === 0) return "Unknown";
  var formatted = authors.map(function (name) {
    var parts = name.split(" ");
    var last = parts.pop();
    var initials = parts.map(function (p) { return p[0] + "."; }).join(" ");
    return last + (initials ? ", " + initials : "");
  });
  if (formatted.length === 1) return formatted[0];
  if (formatted.length <= 7) return formatted.slice(0, -1).join(", ") + ", & " + formatted[formatted.length - 1];
  return formatted.slice(0, 6).join(", ") + ", ... " + formatted[formatted.length - 1];
}

function formatAuthorMla(name) {
  var parts = name.split(" ");
  if (parts.length < 2) return name;
  var last = parts.pop();
  return last + ", " + parts.join(" ");
}

function formatAuthorChicago(authors) {
  if (authors.length === 0) return "Unknown";
  var first = formatAuthorMla(authors[0]);
  if (authors.length === 1) return first;
  return first + ", and " + authors.slice(1).join(", and ");
}

// ── Insert citation at cursor ─────────────────────────────────────────────────

function insertCitation(workJson, style) {
  var work = JSON.parse(workJson);
  var citation = formatCitation(work, style || "apa");

  var doc = DocumentApp.getActiveDocument();
  var cursor = doc.getCursor();

  if (cursor) {
    var element = cursor.insertText(citation);
    if (!element) {
      doc.getBody().appendParagraph(citation);
    }
  } else {
    doc.getBody().appendParagraph(citation);
  }

  // Track cited paper id for bibliography
  var props = PropertiesService.getDocumentProperties();
  var cited = JSON.parse(props.getProperty("ezc_cited") || "[]");
  var id = work.id || work.display_name || work.title;
  if (cited.indexOf(id) === -1) cited.push(id);
  props.setProperty("ezc_cited", JSON.stringify(cited));
  props.setProperty("ezc_style", style || "apa");

  return true;
}

// ── Generate bibliography ─────────────────────────────────────────────────────

function generateBibliography(worksJson, style) {
  var works = JSON.parse(worksJson);
  if (works.length === 0) return false;

  var doc = DocumentApp.getActiveDocument();
  var body = doc.getBody();

  body.appendParagraph("").setAttributes({});
  var heading = body.appendParagraph(style === "mla" ? "Works Cited" : style === "chicago" ? "Bibliography" : "References");
  heading.setHeading(DocumentApp.ParagraphHeading.HEADING2);

  works.forEach(function (work) {
    var citation = formatCitation(work, style || "apa");
    body.appendParagraph(citation);
  });

  return true;
}
