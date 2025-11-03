export enum AppState {
  Idle,
  CameraStarting,
  CameraActive,
  Processing,
  Result,
  Error,
}

export type FilterType = 'ANTHRO_DOG' | 'OIL_PAINTING' | 'OPPOSITE_BEAUTY';

export type Language = 'en' | 'es' | 'fr';