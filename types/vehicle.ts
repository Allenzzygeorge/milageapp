export interface Vehicle {
  id: string;
  name: string;
  model: string;
  initialMileage: number;
  currentMileage: number;
  startingOdometer: number;
  createdAt: string;
  color: string;
}

export interface FuelEntry {
  id: string;
  vehicleId: string;
  fuelQuantity: number;
  odometerReading: number;
  calculatedMileage: number;
  distanceTravelled: number;
  estimatedRange: number;
  pumpImageUri?: string;
  odometerImageUri?: string;
  date: string;
  notes?: string;
  isFreshEntry?: boolean;
}

export interface MileageData {
  date: string;
  mileage: number;
  distanceTravelled: number;
  fuelQuantity: number;
}