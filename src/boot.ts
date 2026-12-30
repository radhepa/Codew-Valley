import { opening, reveal, stalled } from "./ui/opening.ts";

opening(.075);
import("./main.ts").then(reveal).catch(error => {
  console.error("Opening Codew Valley", error);
  stalled();
});
