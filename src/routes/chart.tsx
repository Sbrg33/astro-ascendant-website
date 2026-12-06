import { createFileRoute } from "@tanstack/react-router";
import { Chart } from "@/components/chart";
import { ChartPage } from "@/components/chart/page";
import { siteName } from "@/lib/shared";

export const Route = createFileRoute("/chart")({
  component: ChartRoute,
  head: () => ({
    meta: [
      { title: `${siteName} - Calculate Horoscope` },
      {
        name: "description",
        content:
          "Calculate your horoscope online for free. Enter a birth date, time, and place to get your Rashi chart, Navamsha, Vimshottari Dasha, and Jaimini karakas.",
      },
      {
        property: "og:title",
        content: `${siteName} - Calculate Horoscope`,
      },
      {
        property: "og:description",
        content:
          "Calculate your horoscope online for free. Enter a birth date, time, and place to get your Rashi chart, Navamsha, Vimshottari Dasha, and Jaimini karakas.",
      },
    ],
  }),
});

function ChartRoute() {
  return (
    <Chart.Provider>
      <ChartPage />
    </Chart.Provider>
  );
}
