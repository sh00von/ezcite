import {
  getCitingWorks,
  getWork,
  getWorksBatchWithRefs,
  openAlexIdToShort,
} from "./openalex";
import type { Work } from "./types";

export interface NetNode {
  id: string;
  work: Work;
  isSeed: boolean;
  /** graph-centrality importance (0..1, normalised) */
  importance: number;
  /** shared references + co-citation with seeds */
  similarity: number;
  inDegree: number;
  outDegree: number;
  sharedRefsCount?: number;
  isSecondary?: boolean;
}

export interface NetEdge {
  source: string; // citing paper
  target: string; // cited paper
}

export interface Network {
  nodes: NetNode[];
  edges: NetEdge[];
  seedIds: string[];
}

const MAX_CITING_PER_SEED = 80;
const MAX_REFS_PER_SEED = 80;

/**
 * Build a citation network around one or more seed papers.
 * Nodes = seeds + papers they cite + papers that cite them.
 * Edges = citation relationships among that node set.
 */
/**
 * Cached entry point. The network only depends on the exact set of seed ids,
 * so we key the cache on their sorted signature. Adding/removing a paper changes
 * the signature and rebuilds automatically — no manual invalidation needed.
 *
 * - In-flight requests are de-duped so two quick mounts don't double-fetch.
 * - Results live in module memory (survives client-side navigation) and are
 *   mirrored to localStorage (survives a tab reload) with a TTL.
 */
const NETWORK_CACHE_TTL = 1000 * 60 * 60 * 24 * 7; // 7 days
const netMemCache = new Map<string, { at: number; net: Network }>();
const netInflight = new Map<string, Promise<Network>>();

function seedSignature(seedIdsRaw: string[], scope: string): string {
  return (
    [...new Set(seedIdsRaw.map(openAlexIdToShort))].sort().join(",") +
    `:${scope}`
  );
}

/** Synchronous cache check — returns the network if cached, null otherwise. */
export function getCachedNetwork(
  seedIdsRaw: string[],
  scope: "focused" | "broad" = "focused",
): Network | null {
  const sig = seedSignature(seedIdsRaw, scope);

  const mem = netMemCache.get(sig);
  if (mem && Date.now() - mem.at < NETWORK_CACHE_TTL) return mem.net;

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(`ezycite:netcache:${sig}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { at: number; net: Network };
        if (Date.now() - parsed.at < NETWORK_CACHE_TTL) {
          netMemCache.set(sig, parsed);
          return parsed.net;
        }
      }
    } catch {}
  }

  return null;
}

export async function buildNetwork(
  seedIdsRaw: string[],
  scope: "focused" | "broad" = "focused",
): Promise<Network> {
  const sig = seedSignature(seedIdsRaw, scope);

  // 1. Fresh in-memory hit
  const mem = netMemCache.get(sig);
  if (mem && Date.now() - mem.at < NETWORK_CACHE_TTL) return mem.net;

  // 2. De-dupe concurrent builds for the same seed set
  const pending = netInflight.get(sig);
  if (pending) return pending;

  // 3. localStorage hit (survives a reload within the tab)
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(`ezycite:netcache:${sig}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { at: number; net: Network };
        if (Date.now() - parsed.at < NETWORK_CACHE_TTL) {
          netMemCache.set(sig, parsed);
          return parsed.net;
        }
      }
    } catch {
      /* ignore corrupt/oversized cache */
    }
  }

  // 4. Build, cache, persist
  const p = buildNetworkUncached(seedIdsRaw, scope)
    .then((net) => {
      const entry = { at: Date.now(), net };
      netMemCache.set(sig, entry);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`ezycite:netcache:${sig}`, JSON.stringify(entry));
        } catch {
          /* quota exceeded — memory cache still applies */
        }
      }
      netInflight.delete(sig);
      return net;
    })
    .catch((e) => {
      netInflight.delete(sig);
      throw e;
    });
  netInflight.set(sig, p);
  return p;
}

async function buildNetworkUncached(
  seedIdsRaw: string[],
  scope: "focused" | "broad" = "focused",
): Promise<Network> {
  const seedIds = seedIdsRaw.map(openAlexIdToShort);

  // 1. Fetch each seed (full, with referenced_works)
  const seeds = await Promise.all(seedIds.map((id) => getWork(id)));

  // 2. Fetch citing works for each seed (incoming citations)
  const citingLists = await Promise.all(
    seedIds.map((id) => getCitingWorks(id, MAX_CITING_PER_SEED)),
  );

  // 3. Collect candidate node ids: seeds + refs + citing
  const candidateIds = new Set<string>();
  for (const s of seeds) {
    candidateIds.add(openAlexIdToShort(s.id));
    for (const r of (s.referenced_works ?? []).slice(0, MAX_REFS_PER_SEED)) {
      candidateIds.add(openAlexIdToShort(r));
    }
  }
  const citingById = new Map<string, Work>();
  for (const list of citingLists) {
    for (const w of list) {
      const sid = openAlexIdToShort(w.id);
      candidateIds.add(sid);
      citingById.set(sid, w);
    }
  }

  // 4. Fetch full details (with referenced_works) for candidates we don't have yet.
  const haveRefs = new Map<string, Work>();
  for (const s of seeds) haveRefs.set(openAlexIdToShort(s.id), s);
  for (const [id, w] of citingById) if (w.referenced_works) haveRefs.set(id, w);

  const missing = [...candidateIds].filter((id) => !haveRefs.has(id));
  const fetched = await getWorksBatchWithRefs(missing);
  for (const w of fetched) haveRefs.set(openAlexIdToShort(w.id), w);

  // 4b. BROAD SCOPE EXPANSION (2-Degree Bibliographic Coupling)
  if (scope === "broad") {
    const refCounts = new Map<string, number>();
    for (const [_, w] of haveRefs) {
      for (const refRaw of w.referenced_works ?? []) {
        const ref = openAlexIdToShort(refRaw);
        refCounts.set(ref, (refCounts.get(ref) ?? 0) + 1);
      }
    }

    const seedSet = new Set(seedIds);
    const secondaryCandidates = [...refCounts.entries()]
      .filter(
        ([id, count]) => count >= 2 && !haveRefs.has(id) && !seedSet.has(id),
      )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([id]) => id);

    if (secondaryCandidates.length > 0) {
      const secondaryFetched = await getWorksBatchWithRefs(secondaryCandidates);
      for (const w of secondaryFetched) {
        const sid = openAlexIdToShort(w.id);
        haveRefs.set(sid, w);
      }
    }
  }

  // Final node set = everything we actually have work data for
  const nodeIds = new Set([...haveRefs.keys()]);

  // 5. Build directed edges (citing -> cited) among node set
  const edges: NetEdge[] = [];
  const inDeg = new Map<string, number>();
  const outDeg = new Map<string, number>();
  for (const [id, w] of haveRefs) {
    for (const refRaw of w.referenced_works ?? []) {
      const ref = openAlexIdToShort(refRaw);
      if (nodeIds.has(ref)) {
        edges.push({ source: id, target: ref });
        outDeg.set(id, (outDeg.get(id) ?? 0) + 1);
        inDeg.set(ref, (inDeg.get(ref) ?? 0) + 1);
      }
    }
  }

  // 6. PageRank importance
  const importance = pageRank(nodeIds, edges);
  const maxImp = Math.max(...importance.values(), 1e-9);

  // 7. Similarity to seeds (bibliographic coupling: shared references)
  const seedRefSets = seeds.map(
    (s) => new Set((s.referenced_works ?? []).map(openAlexIdToShort)),
  );
  const seedSet = new Set(seedIds);

  const similarity = new Map<string, number>();
  const sharedCountMap = new Map<string, number>();
  for (const [id, w] of haveRefs) {
    if (seedSet.has(id)) continue;
    const refs = new Set((w.referenced_works ?? []).map(openAlexIdToShort));
    let shared = 0;
    for (const seedRefs of seedRefSets) {
      for (const r of refs) if (seedRefs.has(r)) shared++;
    }
    // also: does it directly cite or get cited by a seed?
    let direct = 0;
    for (const sid of seedIds) {
      if (refs.has(sid)) direct += 2; // it cites the seed
    }
    similarity.set(id, shared + direct);
    sharedCountMap.set(id, shared);
  }
  const maxSim = Math.max(...similarity.values(), 1);

  const directRefs = new Set(
    seeds.flatMap((s) => (s.referenced_works ?? []).map(openAlexIdToShort)),
  );

  // 8. Assemble nodes
  const nodes: NetNode[] = [];
  for (const [id, w] of haveRefs) {
    const isSeed = seedSet.has(id);
    const isSecondary = !isSeed && !citingById.has(id) && !directRefs.has(id);
    nodes.push({
      id,
      work: w,
      isSeed,
      importance: (importance.get(id) ?? 0) / maxImp,
      similarity: (similarity.get(id) ?? 0) / maxSim,
      inDegree: inDeg.get(id) ?? 0,
      outDegree: outDeg.get(id) ?? 0,
      sharedRefsCount: sharedCountMap.get(id) ?? 0,
      isSecondary,
    });
  }

  return { nodes, edges, seedIds };
}

/** Standard PageRank over a directed graph. */
export function pageRank(
  nodeIds: Set<string>,
  edges: NetEdge[],
  damping = 0.85,
  iterations = 40,
): Map<string, number> {
  const n = nodeIds.size;
  const ids = [...nodeIds];
  const rank = new Map<string, number>();
  for (const id of ids) rank.set(id, 1 / n);

  // outgoing adjacency
  const outLinks = new Map<string, string[]>();
  for (const id of ids) outLinks.set(id, []);
  for (const e of edges) {
    if (outLinks.has(e.source)) outLinks.get(e.source)!.push(e.target);
  }

  for (let iter = 0; iter < iterations; iter++) {
    const next = new Map<string, number>();
    for (const id of ids) next.set(id, (1 - damping) / n);

    let danglingSum = 0;
    for (const id of ids) {
      const outs = outLinks.get(id)!;
      if (outs.length === 0) danglingSum += rank.get(id)! / n;
      else {
        const share = (damping * rank.get(id)!) / outs.length;
        for (const t of outs) next.set(t, (next.get(t) ?? 0) + share);
      }
    }
    // redistribute dangling mass
    for (const id of ids) {
      next.set(id, next.get(id)! + damping * danglingSum);
    }
    for (const id of ids) rank.set(id, next.get(id)!);
  }
  return rank;
}

export interface PathResult {
  paths: string[][]; // each path is a list of node ids from a -> b
}

/**
 * Find shortest citation paths between two papers, treating citations as
 * an undirected graph (a connects to b if either cites the other).
 */
export function findPaths(
  network: Network,
  aId: string,
  bId: string,
  maxPaths = 3,
): string[][] {
  const a = openAlexIdToShort(aId);
  const b = openAlexIdToShort(bId);

  // undirected adjacency
  const adj = new Map<string, Set<string>>();
  const add = (x: string, y: string) => {
    if (!adj.has(x)) adj.set(x, new Set());
    adj.get(x)!.add(y);
  };
  for (const e of network.edges) {
    add(e.source, e.target);
    add(e.target, e.source);
  }

  if (!adj.has(a) || !adj.has(b)) return [];

  // BFS for shortest path length, then collect a few shortest paths
  const queue: string[][] = [[a]];
  const visitedDepth = new Map<string, number>([[a, 0]]);
  const found: string[][] = [];
  let shortest = Infinity;

  while (queue.length) {
    const path = queue.shift()!;
    const last = path[path.length - 1];
    if (path.length - 1 > shortest) break;

    if (last === b) {
      shortest = path.length - 1;
      found.push(path);
      if (found.length >= maxPaths) break;
      continue;
    }
    for (const nb of adj.get(last) ?? []) {
      const d = visitedDepth.get(nb);
      if (d === undefined || d >= path.length) {
        visitedDepth.set(nb, path.length);
        queue.push([...path, nb]);
      }
    }
  }
  return found;
}

/** Aggregate top authors across the network. */
export function topAuthors(network: Network, limit = 10) {
  const counts = new Map<
    string,
    { name: string; papers: number; citations: number }
  >();
  for (const node of network.nodes) {
    for (const a of node.work.authorships ?? []) {
      const name = a.author.display_name;
      if (!name) continue;
      const cur = counts.get(name) ?? { name, papers: 0, citations: 0 };
      cur.papers += 1;
      cur.citations += node.work.cited_by_count ?? 0;
      counts.set(name, cur);
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.papers - a.papers)
    .slice(0, limit);
}

/** Aggregate top institutions across the network. */
export function topInstitutions(network: Network, limit = 10) {
  const counts = new Map<string, { name: string; papers: number }>();
  for (const node of network.nodes) {
    const seen = new Set<string>();
    for (const a of node.work.authorships ?? []) {
      for (const inst of a.institutions ?? []) {
        const name = inst.display_name;
        if (!name || seen.has(name)) continue;
        seen.add(name);
        const cur = counts.get(name) ?? { name, papers: 0 };
        cur.papers += 1;
        counts.set(name, cur);
      }
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.papers - a.papers)
    .slice(0, limit);
}

/** Year colour scale shared by the citation graph and its legends/cards. */
export function nodeColor(year: number, isSeed: boolean): string {
  if (isSeed) return "#6366f1";
  if (!year || year < 1900) return "#94a3b8";
  if (year >= 2020) return "#f43f5e";
  if (year >= 2015) return "#f97316";
  if (year >= 2010) return "#eab308";
  if (year >= 2000) return "#22c55e";
  if (year >= 1990) return "#06b6d4";
  return "#8b5cf6";
}
