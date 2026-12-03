import type { Metadata } from "next";
import { WeatherMap } from "@/components/map/WeatherMap";

export const metadata: Metadata = {
  title: "Global weather map",
  description:
    "Interactive global weather map with temperature, rainfall, cloud and wind layers, animated wind particles and point inspection.",
};

export default function MapPage() {
  return <WeatherMap />;
}
