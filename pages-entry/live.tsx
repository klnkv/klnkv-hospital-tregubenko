import StudioAtlas from "@/components/StudioAtlas";
import CityAtlas from "@/components/CityAtlas";
import { createRoot } from "react-dom/client";
import SetBrowser from "@/components/SetBrowser";
import { isLive } from "@/game/liveLocations";

const initial = new URLSearchParams(location.search).get("sets") ?? "";
createRoot(document.getElementById("root")!).render(
  new URLSearchParams(location.search).get("atlas") === "studio" ? (
    <StudioAtlas />
  ) : new URLSearchParams(location.search).has("atlas") ? (
    <CityAtlas />
  ) : (
    <SetBrowser
      liveOnly
      initial={isLive(initial) ? initial : ""}
      onExit={() => {}}
      onWalk={() => {}}
    />
  ),
);
