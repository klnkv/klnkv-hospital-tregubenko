import { createRoot } from "react-dom/client";
import SetBrowser from "@/components/SetBrowser";
import { isLive } from "@/game/liveLocations";

const initial = new URLSearchParams(location.search).get("sets") ?? "";
createRoot(document.getElementById("root")!).render(
  <SetBrowser
    liveOnly
    initial={isLive(initial) ? initial : ""}
    onExit={() => {}}
    onWalk={() => {}}
  />,
);
