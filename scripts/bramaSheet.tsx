import { writeFileSync, mkdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { BramaSection } from "../src/components/BramaSection";

function BramaSheet() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={3300}
      height={2580}
      viewBox="0 0 1100 860"
      fontFamily="Arial, sans-serif"
      fill="#eef7f0"
    >
      <title>Львівська брама · Черноводдя</title>
      <desc>
        Концепт подземного зала для Last Resort Town. Аксонометрия с открытой
        боковой стороной, поперечный разрез и настенный светильник. Масштаб
        условный.
      </desc>
      <rect width="1100" height="860" fill="#08171c" />
      <text
        x="25"
        y="33"
        fontSize="15"
        fontWeight="bold"
        fill="#97dfce"
        letterSpacing="2.7"
      >
        LAST RESORT TOWN / ЧЕРНОВОДДЯ
      </text>
      <text x="23" y="87" fontSize="46" fontWeight="bold" letterSpacing="-1.2">
        Львівська брама
      </text>
      <text
        x="1075"
        y="48"
        textAnchor="end"
        fontSize="23"
        fontWeight="bold"
        fill="#ffce80"
      >
        Подземный зал
      </text>
      <text x="1075" y="84" textAnchor="end" fontSize="18" fill="#b7cfce">
        Концепт декорации · Условный масштаб
      </text>
      <svg y="110" width="1100" height="750" viewBox="0 0 1100 750">
        <BramaSection />
      </svg>
    </svg>
  );
}
mkdirSync("public/maps", { recursive: true });
writeFileSync("public/maps/brama.svg", renderToStaticMarkup(<BramaSheet />));
