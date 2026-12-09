import { readCalendarOverlayFile } from "../bot/lib/draw-state.js";
import { writeUpcomingDrawsFeedFile } from "../bot/lib/upcoming-draws-feed.js";

const overlay = await readCalendarOverlayFile();
const file = await writeUpcomingDrawsFeedFile(overlay);
console.log(file);
