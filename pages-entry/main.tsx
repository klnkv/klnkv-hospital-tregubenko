import { createRoot } from "react-dom/client";
import { HospitalApp } from "@/components/HospitalApp";
import "@/styles.css";

if (
  typeof matchMedia !== "undefined" &&
  (matchMedia("(max-width: 820px)").matches || matchMedia("(pointer: coarse)").matches)
) {
  void import("@/game/phone");
}

const root = document.getElementById("root");
if (!root) throw new Error("root missing");

createRoot(root).render(<HospitalApp />);
