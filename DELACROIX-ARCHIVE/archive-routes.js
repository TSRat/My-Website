import { periods, works } from "./data.js";
import { glossary, journalReadings, sourceLibrary, timelineEventDetails } from "./research-content.js";
import { exhibition } from "./museum-data.js";

const simple = new Set(["home", "studio", "writing", "notebooks", "works"]);
const includesId = (list, id) => list.some((item) => item.id === id);

// Defaults belong only to room entrances. Never substitute a different work
// for an explicit, malformed id, including before binding a note or an image.
export function readRoute(hash) {
  const path = hash.replace(/^#\/?/, "").replace(/\/$/, "") || "home";
  const [page, id, panel, extra] = path.split("/");
  const hasPanel = panel !== undefined;
  let valid = false;

  if (extra === undefined && id !== "" && panel !== "") {
    if (simple.has(page)) valid = !id;
    if (page === "work") {
      valid = includesId(works, id) && (!hasPanel || panel === "observe");
    }
    if (page === "lab") valid = !hasPanel && (!id || includesId(works, id));
    if (page === "compare") {
      valid = (!id || includesId(works, id)) && (!hasPanel || (panel !== id && includesId(works, panel)));
    }
    if (page === "exhibition") valid = !hasPanel && (!id || id === exhibition.id);
    if (page === "sources") {
      valid = id === "terms"
        ? !hasPanel || Object.hasOwn(glossary, panel)
        : !hasPanel && (!id || includesId(sourceLibrary, id));
    }
    if (page === "life") valid = !hasPanel && (!id || includesId(periods, id));
    if (page === "timeline") {
      valid = hasPanel
        ? (id === "period" && includesId(periods, panel)) || (id === "open" && includesId(timelineEventDetails, panel))
        : !id || includesId(timelineEventDetails, id);
    }
    if (page === "journal") {
      const group = journalReadings.find((item) => item.id === id);
      valid = !id || Boolean(group && (!hasPanel || (/^(0|[1-9]\d*)$/.test(panel) && Number(panel) < group.entries.length)));
    }
  }
  return valid
    ? { page, id, panel, key: path }
    : { page: "missing", object: ["work", "lab", "compare"].includes(page), key: "missing" };
}
