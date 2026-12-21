import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { CurrentFareStrip } from "./CurrentFareStrip";
import { FareWorkModes } from "./FareWorkModes";
import { PointToPointMatrix } from "./PointToPointMatrix";
import { RouteDiagram } from "./RouteDiagram";
import { RoutePlacards } from "./RoutePlacards";

interface FareGuidePageProps {
  capabilities: DeviceCapabilities;
}

export function FareGuidePage({ capabilities }: FareGuidePageProps) {
  return (
    <div className="flex flex-col gap-4">
      <RoutePlacards capabilities={capabilities} />
      <CurrentFareStrip />
      <RouteDiagram />
      <div className="kalsada-divider" aria-hidden="true" />
      <FareWorkModes />
      <PointToPointMatrix />
    </div>
  );
}
