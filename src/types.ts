export type BeaconState =
  | "idle"
  | "hover"
  | "charging"
  | "charged"
  | "activating"
  | "active"
  | "deactivating";
export interface Settings {
  sound: boolean;
  volume: number;
  beam: number;
  glow: number;
  duration: number;
  speed: number;
  grid: boolean;
}
export const defaultSettings: Settings = {
  sound: true,
  volume: 100,
  beam: 100,
  glow: 100,
  duration: 1.5,
  speed: 1,
  grid: true,
};
