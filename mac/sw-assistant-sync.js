"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// mac/plugin/index.mjs
var index_exports = {};
__export(index_exports, {
  battleEntry: () => battleEntry,
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);
var import_node_child_process = require("node:child_process");
var import_promises = require("node:fs/promises");
var import_node_os = __toESM(require("node:os"), 1);
var import_node_path = __toESM(require("node:path"), 1);

// src/import/trim.mjs
var FORMAT = 1;
var list = (v) => Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : [];
var trimRune = (r, unitId) => ({
  id: r.rune_id,
  unit: unitId,
  slot: r.slot_no,
  set: r.set_id,
  grade: r.class,
  quality: r.rank,
  // Qualité d'origine, avant les améliorations.
  origin: r.extra ?? null,
  level: r.upgrade_curr,
  main: r.pri_eff,
  innate: r.prefix_eff && r.prefix_eff[0] ? r.prefix_eff : null,
  // [statistique, valeur, gemme posée (0/1), meule]
  subs: list(r.sec_eff)
});
var trimArtifact = (a, unitId) => ({
  id: a.rid,
  unit: unitId,
  type: a.type,
  attribute: a.attribute,
  style: a.unit_style,
  quality: a.rank ?? a.natural_rank,
  origin: a.natural_rank,
  level: a.level,
  main: a.pri_effect,
  subs: list(a.sec_effects)
});
var trimRelic = (r) => ({ id: r.rid, type: r.type, level: r.upgrade_curr, durability: r.durability, main: r.pri_effect, sub: r.sec_effect });
var trimEquip = (e) => list(e).map((x) => ({ unit: x.unit_id, runes: list(x.rune_id_list), artifacts: list(x.artifact_id_list) }));
var trimDeck = (d, type, sub) => ({ type, sub, units: list(d.unit_id_list).map((u) => u?.unit_id ?? u).filter(Boolean), leader: d.leader_unit_id || null, equip: trimEquip(d.equip) });
var pairs = (v, idKey) => list(v).filter((x) => x && x[idKey] && x.occupied_id).map((x) => ({ id: x[idKey], unit: x.occupied_id }));
var agenda = (raw) => {
  const w = raw.wizard_info ?? {};
  const hole = raw.dimension_hole_info;
  const arena = raw.dimension_arena_user_info;
  const ends = raw.dimension_arena_status_info?.schedule_info?.battle_end_ts;
  return {
    energy: w.energy_max ? [w.wizard_energy, w.energy_max] : null,
    arena: w.arena_energy_max ? [w.arena_energy, w.arena_energy_max] : null,
    dimension: hole?.energy_max ? [hole.energy, hole.energy_max] : null,
    dimensionArena: arena ? { invitations: arena.dimension_arena_energy ?? 0, battles: arena.battle_count ?? 0, scrolls: arena.dimension_arena_scroll ?? 0, ends: ends ? new Date(ends * 1e3).toISOString() : null } : null
  };
};
function trimExport(raw, exportedAt) {
  if (!raw || typeof raw !== "object" || !raw.unit_list || !raw.runes) {
    throw new Error("Ce fichier n'est pas un export de compte SWEX : monstres ou runes absents.");
  }
  const extra = list(raw.unit_storage_normal_list);
  const second = new Set(extra.map((u) => u.unit_id));
  const units = [...list(raw.unit_list).filter((u) => !second.has(u.unit_id)), ...extra];
  const storage = list(raw.building_list).find((b) => b.building_master_id === 25);
  const runes = /* @__PURE__ */ new Map();
  const artifacts = /* @__PURE__ */ new Map();
  for (const r of list(raw.runes)) runes.set(r.rune_id, trimRune(r, null));
  for (const a of list(raw.artifacts)) artifacts.set(a.rid, trimArtifact(a, null));
  for (const u of units) {
    for (const r of list(u.runes)) runes.set(r.rune_id, trimRune(r, u.unit_id));
    for (const a of list(u.artifacts)) artifacts.set(a.rid, trimArtifact(a, u.unit_id));
  }
  return {
    format: FORMAT,
    exportedAt,
    units: units.map((u) => ({
      id: u.unit_id,
      master: u.unit_master_id,
      stars: u.class,
      level: u.unit_level,
      stored: second.has(u.unit_id) || Boolean(storage && u.building_id === storage.building_id),
      relic: list(u.relics)[0]?.rid ?? null,
      base: {
        hp: u.con * 15,
        atk: u.atk,
        def: u.def,
        spd: u.spd,
        cr: u.critical_rate,
        cd: u.critical_damage,
        res: u.resist,
        acc: u.accuracy
      },
      skills: list(u.skills).map((s) => [s[0], s[1]])
    })),
    runes: [...runes.values()],
    artifacts: [...artifacts.values()],
    worldArena: {
      runes: pairs(raw.world_arena_rune_equip_list, "rune_id"),
      artifacts: pairs(raw.world_arena_artifact_equip_list, "artifact_id")
    },
    relics: list(raw.relics).map(trimRelic),
    // Meules et gemmes : [sorte, code, quantité].
    crafts: list(raw.rune_craft_item_list).map((c) => [c.craft_type, c.craft_type_id, c.amount]),
    decks: list(raw.deck_list).map((d) => trimDeck(d, d.deck_type, d.deck_seq)),
    // Dernière équipe jouée dans chaque contenu.
    recent: list(raw.deck_recent_list).map((d) => trimDeck(d, d.type, d.sub_type)),
    // Meilleur temps gardé par le jeu pour chaque raid, avec son équipe.
    raidBest: list(raw.raid_best_clear_info_list).map((r) => ({ raid: r.raid_id, stage: r.stage_id, ms: r.clear_time, units: list(r.my_unit_deck_list).filter((u) => u.owner === 1).map((u) => u.unit_id) })),
    siege: list(raw.guildsiege_defense_deck_unit_list).map((d) => trimDeck({ ...d, equip: raw.guildsiege_defense_deck_equip_list?.[d.deck_id]?.equip }, 0, d.deck_id)),
    // Monstres posés en défense d'arène : leurs runes sont réservées.
    defense: list(raw.defense_deck_info?.unit_id_list).filter(Boolean),
    // Favoris du mode World Arena.
    favorites: [...new Set(list(raw.favorite_unit_list).filter((f) => f.type === 1).flatMap((f) => list(f.unit_id_list).flat()))].filter(Boolean),
    agenda: agenda(raw),
    // Noms des rubriques seulement, jamais leur contenu : sert à repérer présélections et reliques.
    sections: Object.keys(raw).sort()
  };
}

// mac/plugin/screens.mjs
var SCREENS = [
  { id: "dimension-arena", test: /dimensionarena/i },
  { id: "dimension", test: /dimensionhole/i },
  // connu : BattleDimensionHoleDungeonResult
  { id: "temple", test: /chaostemple|templeofchaos/i },
  // connu : BattleChaosTempleResult
  { id: "rift", test: /bestclearrift|riftdungeon|riftofworlds/i },
  // connu : GetBestClearRiftDungeon
  { id: "tribunal", test: /trialtower|challengetower|toweroftrial/i },
  // connu : BattleTrialTowerResult_v2
  { id: "world-arena", test: /rtpvp/i },
  // connu : BattleRTPvPStart
  { id: "cairos", test: /dungeon.*(rank|record|clear|best|info|list)|(rank|record|clear|best).*dungeon/i }
];
var PRIVATE = /name|session|token|country|channel|guild|chat|message|email|device|(^|_)(uid|did|ip)$/i;
var IDS = /^(opp_)?wizard_id$/;
var clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => !PRIVATE.test(k) && !IDS.test(k)).map(([k, v]) => [k, clean(v)]));
};
var screenOf = (command, resp) => {
  if (resp?.ret_code || Object.keys(resp ?? {}).filter((k) => !/^(command|ret_code|ts_val|tvalue.*|tzone|tzoffset|reqid|this_server_id)$/.test(k)).length === 0) return null;
  return SCREENS.find((s) => s.test.test(command))?.id ?? null;
};

// mac/plugin/index.mjs
var NAME = "SWAssistant";
var DIR = process.env.SW_ASSISTANT_DIR || import_node_path.default.join(import_node_os.default.homedir(), "Library", "Application Support", "sw-assistant");
var BATTLES = /* @__PURE__ */ new Set(["BattleDungeonResult", "BattleDungeonResult_V2", "BattleDimensionHoleDungeonResult", "BattleDimensionHoleDungeonResult_V2", "BattleRiftDungeonResult", "BattleChaosTempleResult", "BattleTrialTowerResult_v2", "BattleRiftOfWorldsRaidResult"]);
var SEND_DELAY = Number(process.env.SW_ASSISTANT_DELAY || 6e4);
var values = (v) => Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : [];
var readToken = () => new Promise((resolve) => {
  (0, import_node_child_process.execFile)("security", ["find-generic-password", "-s", "sw-assistant", "-w"], (error, out) => resolve(error ? "" : out.trim()));
});
var writeAtomic = async (dir, name, text) => {
  await (0, import_promises.mkdir)(dir, { recursive: true });
  const target = import_node_path.default.join(dir, name);
  await (0, import_promises.writeFile)(`${target}.tmp`, text, { mode: 384 });
  await (0, import_promises.rename)(`${target}.tmp`, target);
};
async function upload(repo, file, text) {
  const token = await readToken();
  if (!token) return false;
  const url = `https://api.github.com/repos/${repo}/contents/${file}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.object+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "sw-assistant" };
  const current = await fetch(url, { headers, cache: "no-store" });
  if (!current.ok && current.status !== 404) throw new Error(`GitHub a r\xE9pondu ${current.status} \xE0 la lecture.`);
  const sha = current.ok ? (await current.json()).sha : void 0;
  const body = JSON.stringify({ message: `Mise \xE0 jour de ${file}`, content: Buffer.from(text).toString("base64"), sha });
  const res = await fetch(url, { method: "PUT", headers, body });
  if (!res.ok) throw new Error(`GitHub a r\xE9pondu ${res.status} \xE0 l'envoi.`);
  return true;
}
var battleEntry = (req, resp) => ({
  at: (/* @__PURE__ */ new Date()).toISOString(),
  command: req.command,
  dungeon: req.dungeon_id ?? resp.dungeon_id ?? null,
  stage: req.stage_id ?? req.floor_id ?? resp.difficulty ?? req.difficulty ?? null,
  win: (resp.win_lose ?? req.win_lose) === 1,
  ms: req.clear_time ?? null,
  team: values(resp.unit_list).map((u) => u.unit_master_id),
  units: values(resp.unit_list).map((u) => u.unit_id),
  // Butin utile au tri : runes, artéfacts, meules et gemmes. Forme : fichier run-logger de SWEX.
  drops: [
    ...resp.reward?.crate?.rune ? [{ type: 8, info: clean(resp.reward.crate.rune) }] : [],
    ...values(resp.changed_item_list).filter((i) => [8, 29, 73].includes(i?.type)).map((i) => ({ type: i.type, info: clean(i.info) }))
  ]
});
var index_default = {
  defaultConfig: { enabled: true, sendToGithub: true, repo: "UgoSalles/sw-data" },
  defaultConfigDetails: { sendToGithub: { label: "Envoyer au d\xE9p\xF4t GitHub priv\xE9" }, repo: { label: "D\xE9p\xF4t priv\xE9 (compte/nom)" } },
  pluginName: NAME,
  pluginDescription: "Pr\xE9pare l'export pour l'assistant Summoners War.",
  init(proxy, config) {
    const settings = () => config.Config.Plugins[NAME];
    const files = () => config.Config.App.filesPath;
    const log = (type, message) => proxy.log({ type, source: "plugin", name: NAME, message });
    let queue = Promise.resolve();
    let timer = null;
    const enqueue = (job) => {
      queue = queue.then(job).catch((error) => log("error", error.message));
    };
    const saveProfile = (resp) => {
      if (!settings().enabled) return;
      if (!resp.building_list) return log("error", "Export incomplet envoy\xE9 par le jeu : relance le jeu pour r\xE9essayer.");
      enqueue(async () => {
        const text = JSON.stringify(trimExport(resp, (/* @__PURE__ */ new Date()).toISOString()));
        let status = "local";
        try {
          await writeAtomic(files(), "account.json", text);
          if (settings().sendToGithub && await upload(settings().repo, "account.json", text)) status = "envoye";
        } catch (error) {
          status = `erreur : ${error.message}`;
          log("error", error.message);
        }
        await writeAtomic(DIR, "status", `${status}
`);
        log(status.startsWith("erreur") ? "warning" : "success", status === "envoye" ? "Export envoy\xE9 \xE0 l'assistant." : "Export enregistr\xE9 sur ce Mac.");
      });
    };
    proxy.on("HubUserLogin", (_req, resp) => saveProfile(resp));
    proxy.on("GuestLogin", (_req, resp) => saveProfile(resp));
    const seen = {};
    const seenScreens = /* @__PURE__ */ new Set();
    const saveScreen = (req, resp) => {
      const known = seen[req.command];
      const names = [.../* @__PURE__ */ new Set([...known ?? [], ...Object.keys(resp ?? {})])].sort();
      const isNew = names.length !== known?.length;
      seen[req.command] = names;
      const screen = screenOf(req.command, resp);
      if (!isNew && !screen) return;
      enqueue(async () => {
        const dir = import_node_path.default.join(files(), "ecrans");
        await writeAtomic(dir, "commandes.json", JSON.stringify(seen, null, 1));
        if (!screen) return;
        await writeAtomic(dir, `${screen}-${String(req.command).replace(/\W/g, "")}.json`, JSON.stringify({ at: (/* @__PURE__ */ new Date()).toISOString(), command: req.command, data: clean(resp) }));
        if (seenScreens.has(screen)) return;
        seenScreens.add(screen);
        await (0, import_promises.appendFile)(import_node_path.default.join(DIR, "ecrans"), `${screen}
`);
      });
    };
    proxy.on("apiCommand", (req, resp) => {
      if (!settings().enabled || !req?.command) return;
      if (!/login|wizarddata/i.test(req.command)) saveScreen(req, resp);
      if (!BATTLES.has(req.command)) return;
      const line = `${JSON.stringify(battleEntry(req, resp))}
`;
      enqueue(async () => {
        await (0, import_promises.appendFile)(import_node_path.default.join(files(), "combats.jsonl"), line, { mode: 384 });
      });
      if (!settings().sendToGithub || timer) return;
      timer = setTimeout(() => {
        timer = null;
        enqueue(async () => upload(settings().repo, "combats.jsonl", await (0, import_promises.readFile)(import_node_path.default.join(files(), "combats.jsonl"), "utf8")));
      }, SEND_DELAY);
    });
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  battleEntry
});
module.exports = module.exports.default;
