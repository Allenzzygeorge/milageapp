import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useCallback, useEffect, useState } from 'react';
import { Vehicle, FuelEntry } from '@/types/vehicle';

const VEHICLES_KEY = 'vehicles';
const FUEL_ENTRIES_KEY = 'fuel_entries';

export const [VehicleProvider, useVehicleStore] = createContextHook(() => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fuelEntries, setFuelEntries] = useState<FuelEntry[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [vehiclesData, entriesData] = await Promise.all([
        AsyncStorage.getItem(VEHICLES_KEY),
        AsyncStorage.getItem(FUEL_ENTRIES_KEY),
      ]);

      if (vehiclesData) {
        const parsedVehicles = JSON.parse(vehiclesData);
        setVehicles(parsedVehicles);
        if (parsedVehicles.length > 0 && !selectedVehicleId) {
          setSelectedVehicleId(parsedVehicles[0].id);
        }
      }

      if (entriesData) {
        setFuelEntries(JSON.parse(entriesData));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedVehicleId]);

  const saveVehicles = useCallback(async (newVehicles: Vehicle[]) => {
    try {
      await AsyncStorage.setItem(VEHICLES_KEY, JSON.stringify(newVehicles));
      setVehicles(newVehicles);
    } catch (error) {
      console.error('Error saving vehicles:', error);
    }
  }, []);

  const saveFuelEntries = useCallback(async (newEntries: FuelEntry[]) => {
    try {
      await AsyncStorage.setItem(FUEL_ENTRIES_KEY, JSON.stringify(newEntries));
      setFuelEntries(newEntries);
    } catch (error) {
      console.error('Error saving fuel entries:', error);
    }
  }, []);

  const addVehicle = useCallback((vehicle: Omit<Vehicle, 'id' | 'createdAt' | 'startingOdometer'> & { startingOdometer?: number }) => {
    const newVehicle: Vehicle = {
      ...vehicle,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      startingOdometer: vehicle.startingOdometer || 0,
    };
    const updatedVehicles = [...vehicles, newVehicle];
    saveVehicles(updatedVehicles);
    
    if (!selectedVehicleId) {
      setSelectedVehicleId(newVehicle.id);
    }
  }, [vehicles, selectedVehicleId, saveVehicles]);

  const updateVehicle = useCallback((id: string, updates: Partial<Vehicle>) => {
    const updatedVehicles = vehicles.map(v => 
      v.id === id ? { ...v, ...updates } : v
    );
    saveVehicles(updatedVehicles);
  }, [vehicles, saveVehicles]);

  const deleteVehicle = useCallback((id: string) => {
    const updatedVehicles = vehicles.filter(v => v.id !== id);
    const updatedEntries = fuelEntries.filter(e => e.vehicleId !== id);
    
    saveVehicles(updatedVehicles);
    saveFuelEntries(updatedEntries);
    
    if (selectedVehicleId === id) {
      setSelectedVehicleId(updatedVehicles.length > 0 ? updatedVehicles[0].id : null);
    }
  }, [vehicles, fuelEntries, selectedVehicleId, saveVehicles, saveFuelEntries]);

  const addFuelEntry = useCallback((entry: Omit<FuelEntry, 'id' | 'date'>) => {
    const newEntry: FuelEntry = {
      ...entry,
      id: Date.now().toString(),
      date: new Date().toISOString(),
    };
    
    const updatedEntries = [...fuelEntries, newEntry];
    saveFuelEntries(updatedEntries);

    // Update vehicle's current mileage
    updateVehicle(entry.vehicleId, { currentMileage: entry.calculatedMileage });
  }, [fuelEntries, saveFuelEntries, updateVehicle]);

  const deleteFuelEntry = useCallback((id: string) => {
    const updatedEntries = fuelEntries.filter(e => e.id !== id);
    saveFuelEntries(updatedEntries);
  }, [fuelEntries, saveFuelEntries]);

  const getVehicleEntries = useCallback((vehicleId: string) => {
    return fuelEntries
      .filter(entry => entry.vehicleId === vehicleId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [fuelEntries]);

  const getVehicleAverageMileage = useCallback((vehicleId: string) => {
    const entries = getVehicleEntries(vehicleId).filter(entry => !entry.isFreshEntry);
    if (entries.length === 0) return 0;
    
    const totalMileage = entries.reduce((sum, entry) => sum + entry.calculatedMileage, 0);
    return totalMileage / entries.length;
  }, [getVehicleEntries]);

  const calculateIntelligentMileage = useCallback((vehicleId: string, fuelQuantity: number, distanceTravelled: number, isFreshEntry: boolean) => {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return 0;

    const entries = getVehicleEntries(vehicleId).filter(entry => !entry.isFreshEntry);
    
    if (entries.length === 0 || isFreshEntry) {
      // Use initial mileage for first entry or fresh entries
      return vehicle.initialMileage;
    }
    
    // Calculate current mileage based on distance and fuel
    const currentMileage = distanceTravelled / fuelQuantity;
    
    // Get average of past entries (excluding fresh entries)
    const avgMileage = getVehicleAverageMileage(vehicleId);
    
    // Weight the calculation: 70% current, 30% historical average
    const intelligentMileage = (currentMileage * 0.7) + (avgMileage * 0.3);
    
    return intelligentMileage;
  }, [vehicles, getVehicleEntries, getVehicleAverageMileage]);

  const calculateEstimatedRange = useCallback((vehicleId: string, fuelQuantity: number, distanceTravelled: number, isFreshEntry: boolean) => {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return 0;

    const entries = getVehicleEntries(vehicleId).filter(entry => !entry.isFreshEntry);
    
    if (entries.length === 0 || isFreshEntry) {
      // Use initial mileage for range calculation
      return fuelQuantity * vehicle.initialMileage;
    }
    
    // Use intelligent mileage calculation
    const intelligentMileage = calculateIntelligentMileage(vehicleId, fuelQuantity, distanceTravelled, isFreshEntry);
    return fuelQuantity * intelligentMileage;
  }, [vehicles, getVehicleEntries, calculateIntelligentMileage]);

  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId) || null;

  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    vehicles,
    fuelEntries,
    selectedVehicleId,
    selectedVehicle,
    isLoading,
    setSelectedVehicleId,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    addFuelEntry,
    deleteFuelEntry,
    getVehicleEntries,
    getVehicleAverageMileage,
    calculateIntelligentMileage,
    calculateEstimatedRange,
  };
});