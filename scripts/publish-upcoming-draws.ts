import { publishUpcomingDrawsFeed } from "../bot/lib/publish-upcoming-draws-feed.js";

const result = await publishUpcomingDrawsFeed();
console.log(JSON.stringify(result, null, 2));
if (!result.ok) {
  process.exit(1);
}
