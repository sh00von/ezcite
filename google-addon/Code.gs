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
    var response = UrlFetchApp.fetch(API_BASE + "/api/addon/library", {
      method: "GET",
      headers: { Authorization: "Bearer " + token },
      muteHttpExceptions: true,
    });
    return response.getResponseCode() === 200;
  } catch (e) {
    Logger.log("verifyToken error: " + e.toString());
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

// ── Inline citation marker (short, like Zotero) ───────────────────────────────

function formatInlineMarker(work, style, citationNumber) {
  var authors = (work.authorships || []).map(function (a) {
    return a.author && a.author.display_name ? a.author.display_name : "Unknown";
  });
  var year = work.publication_year || "n.d.";

  // Last name of first author
  var firstAuthor = authors.length > 0 ? authors[0] : "Unknown";
  var lastName = firstAuthor.split(" ").pop();
  var etAl = authors.length > 2 ? " et al." : (authors.length === 2 ? " & " + authors[1].split(" ").pop() : "");

  if (style === "apa") {
    return "(" + lastName + etAl + ", " + year + ")";
  }
  if (style === "mla") {
    return "(" + lastName + etAl + " " + year + ")";
  }
  if (style === "chicago") {
    return "(" + lastName + etAl + " " + year + ")";
  }
  if (style === "ieee") {
    return "[" + citationNumber + "]";
  }
  if (style === "bibtex") {
    return "\\cite{" + lastName.toLowerCase() + year + "}";
  }
  return "(" + lastName + ", " + year + ")";
}

// ── Full citation formatter (for bibliography) ────────────────────────────────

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
      var src = "*" + journal + "*";
      if (volume) src += ", *" + volume + "*";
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
    var parts = [authorMla + ".", "“" + title + ".”"];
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
    parts.push("“" + title + ".”");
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

  if (style === "ieee") {
    var authorIeee = authors.map(function(name) {
      var parts = name.split(" ");
      var last = parts.pop();
      var initials = parts.map(function(p) { return p[0] + "."; }).join(" ");
      return (initials ? initials + " " : "") + last;
    }).join(", ");
    var ieeeParts = [authorIeee + ",", '"' + title + ',"'];
    if (journal) ieeeParts.push(journal + ",");
    if (volume) ieeeParts.push("vol. " + volume + ",");
    if (issue) ieeeParts.push("no. " + issue + ",");
    if (pages) ieeeParts.push("pp. " + pages + ",");
    ieeeParts.push(year + ".");
    if (doi) ieeeParts.push("doi: " + doi + ".");
    return ieeeParts.join(" ");
  }

  if (style === "bibtex") {
    var key = (authors[0] ? authors[0].split(" ").pop() : "Unknown").toLowerCase() + year;
    var lines = ["@article{" + key + ","];
    lines.push('  author    = {' + authors.join(" and ") + "},");
    lines.push('  title     = {' + title + "},");
    if (journal) lines.push('  journal   = {' + journal + "},");
    if (year) lines.push('  year      = {' + year + "},");
    if (volume) lines.push('  volume    = {' + volume + "},");
    if (issue) lines.push('  number    = {' + issue + "},");
    if (pages) lines.push('  pages     = {' + pages + "},");
    if (doi) lines.push('  doi       = {' + doi + "},");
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
  return formatted.slice(0, 6).join(", ") + ", … " + formatted[formatted.length - 1];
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

// ── Insert inline marker at cursor ────────────────────────────────────────────

function insertCitation(workJson, style) {
  var work = JSON.parse(workJson);
  var doc = DocumentApp.getActiveDocument();
  var body = doc.getBody();

  // Track this paper in document properties
  var props = PropertiesService.getDocumentProperties();
  var citedRaw = props.getProperty("ezc_cited") || "[]";
  var cited = JSON.parse(citedRaw);
  var paperId = work.id || work.title || "";

  // Assign citation number (position in cited list, 1-based)
  var citationNumber = cited.indexOf(paperId);
  if (citationNumber === -1) {
    cited.push(paperId);
    citationNumber = cited.length;
    // Store full work for bibliography generation
    var worksRaw = props.getProperty("ezc_works") || "{}";
    var works = JSON.parse(worksRaw);
    works[paperId] = work;
    props.setProperty("ezc_works", JSON.stringify(works));
    props.setProperty("ezc_cited", JSON.stringify(cited));
  } else {
    citationNumber = citationNumber + 1;
  }
  props.setProperty("ezc_style", style || "apa");

  var marker = formatInlineMarker(work, style || "apa", citationNumber);

  // Insert at cursor — sidebar click causes focus loss so cursor may be null.
  // We append to the last paragraph as a reliable fallback.
  var cursor = doc.getCursor();
  if (cursor) {
    cursor.insertText(marker);
  } else {
    // Find last non-empty paragraph and append there
    var paragraphs = body.getParagraphs();
    var lastPara = paragraphs[paragraphs.length - 1];
    lastPara.appendText(" " + marker);
  }

  return { ok: true, marker: marker };
}

// ── Generate bibliography (only cited papers) ─────────────────────────────────

function generateBibliography() {
  var props = PropertiesService.getDocumentProperties();
  var cited = JSON.parse(props.getProperty("ezc_cited") || "[]");
  var works = JSON.parse(props.getProperty("ezc_works") || "{}");
  var style = props.getProperty("ezc_style") || "apa";

  if (cited.length === 0) {
    return { ok: false, message: "No citations inserted yet. Click Cite on papers first." };
  }

  var doc = DocumentApp.getActiveDocument();
  var body = doc.getBody();

  // Add heading
  body.appendParagraph("");
  var headingText = style === "mla" ? "Works Cited" : style === "chicago" ? "Bibliography" : "References";
  var heading = body.appendParagraph(headingText);
  heading.setHeading(DocumentApp.ParagraphHeading.HEADING2);

  // Add only the papers that were actually cited, in citation order
  cited.forEach(function (paperId) {
    var work = works[paperId];
    if (!work) return;
    var citation = formatCitation(work, style);
    body.appendParagraph(citation);
  });

  return { ok: true, count: cited.length };
}

// ── Clear citation tracking for this document ─────────────────────────────────

function clearCitations() {
  var props = PropertiesService.getDocumentProperties();
  props.deleteProperty("ezc_cited");
  props.deleteProperty("ezc_works");
  props.deleteProperty("ezc_style");
  return true;
}

// ── Get citation count for this doc (shown in sidebar) ───────────────────────

function getCitationCount() {
  var cited = JSON.parse(PropertiesService.getDocumentProperties().getProperty("ezc_cited") || "[]");
  return cited.length;
}
