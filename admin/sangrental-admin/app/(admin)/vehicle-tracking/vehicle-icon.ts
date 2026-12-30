import { faCar, faLocationDot, faMotorcycle } from "@fortawesome/free-solid-svg-icons";

export function vehicleIcon(family: string | null | undefined) {
  if (family === "Car") return faCar;
  if (family === "Motorcycle") return faMotorcycle;
  return faLocationDot;
}
