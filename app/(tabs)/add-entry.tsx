import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Image,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Upload, Zap, Calculator, RefreshCw, Info } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useVehicleStore } from '@/hooks/vehicle-store';
import { useTheme } from '@/hooks/theme-store';

export default function AddEntryScreen() {
  const { theme, isDark } = useTheme();
  const {
    selectedVehicle,
    vehicles,
    setSelectedVehicleId,
    addFuelEntry,
    getVehicleEntries,
    calculateIntelligentMileage,
    calculateEstimatedRange,
  } = useVehicleStore();

  const [pumpImage, setPumpImage] = useState<string | null>(null);
  const [odometerImage, setOdometerImage] = useState<string | null>(null);
  const [fuelQuantity, setFuelQuantity] = useState('');
  const [odometerReading, setOdometerReading] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [notes, setNotes] = useState('');
  const [isFreshEntry, setIsFreshEntry] = useState(false);

  const pickImage = async (type: 'pump' | 'odometer') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions to upload images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      if (type === 'pump') {
        setPumpImage(imageUri);
        await extractTextFromImage(imageUri, 'fuel');
      } else {
        setOdometerImage(imageUri);
        await extractTextFromImage(imageUri, 'odometer');
      }
    }
  };

  const takePhoto = async (type: 'pump' | 'odometer') => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera permissions to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      if (type === 'pump') {
        setPumpImage(imageUri);
        await extractTextFromImage(imageUri, 'fuel');
      } else {
        setOdometerImage(imageUri);
        await extractTextFromImage(imageUri, 'odometer');
      }
    }
  };

  const extractTextFromImage = async (imageUri: string, type: 'fuel' | 'odometer') => {
    setIsProcessing(true);
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]);
        };
        reader.readAsDataURL(blob);
      });

      const aiResponse = await fetch('https://toolkit.rork.com/text/llm/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: type === 'fuel' 
                    ? 'Extract the fuel quantity in liters from this petrol pump display. Look for numbers like 2.5, 3.0, 1.75 etc. Return only the numeric value, no units or extra text. If you see multiple numbers, return the fuel quantity amount.'
                    : 'Extract the odometer reading in kilometers from this vehicle dashboard or speedometer. Look for the total distance traveled (usually a 4-6 digit number). Return only the numeric value, no units or extra text.'
                },
                {
                  type: 'image',
                  image: base64
                }
              ]
            }
          ]
        }),
      });

      const data = await aiResponse.json();
      const extractedValue = data.completion?.trim();
      
      // Try to extract number from the response
      const numberMatch = extractedValue?.match(/\d+\.?\d*/);
      const numericValue = numberMatch ? numberMatch[0] : null;
      
      if (numericValue && !isNaN(parseFloat(numericValue))) {
        if (type === 'fuel') {
          setFuelQuantity(numericValue);
          Alert.alert('OCR Success', `Detected fuel quantity: ${numericValue}L`);
        } else {
          setOdometerReading(numericValue);
          Alert.alert('OCR Success', `Detected odometer reading: ${numericValue}km`);
        }
      } else {
        Alert.alert(
          'OCR Result',
          `Could not extract ${type} value automatically. Please enter manually.\n\nDetected text: ${extractedValue || 'No text found'}`
        );
      }
    } catch (error) {
      console.error('OCR Error:', error);
      Alert.alert(
        'Error',
        `Failed to extract ${type} value. Please enter manually.`
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const calculateAndSave = () => {
    if (!selectedVehicle) {
      Alert.alert('Error', 'Please select a vehicle first');
      return;
    }

    if (!fuelQuantity.trim() || !odometerReading.trim()) {
      Alert.alert('Error', 'Please enter both fuel quantity and odometer reading');
      return;
    }

    const fuel = parseFloat(fuelQuantity);
    const odometer = parseFloat(odometerReading);

    if (isNaN(fuel) || isNaN(odometer) || fuel <= 0 || odometer <= 0) {
      Alert.alert('Error', 'Please enter valid positive numbers');
      return;
    }

    // Check if odometer is less than starting odometer
    if (odometer < (selectedVehicle.startingOdometer || 0)) {
      Alert.alert(
        'Error',
        `Odometer reading cannot be less than starting odometer (${selectedVehicle.startingOdometer || 0} km)`
      );
      return;
    }

    const vehicleEntries = getVehicleEntries(selectedVehicle.id);
    const lastEntry = vehicleEntries[0];
    const lastOdometer = lastEntry ? lastEntry.odometerReading : (selectedVehicle.startingOdometer || 0);

    // For fresh entries, allow any odometer reading >= starting odometer
    if (!isFreshEntry && odometer <= lastOdometer) {
      Alert.alert(
        'Error',
        `Odometer reading must be greater than the last reading (${lastOdometer} km). Check "Fresh Entry" if you missed some intermediate data.`
      );
      return;
    }

    const distanceTravelled = odometer - lastOdometer;
    
    // Use intelligent mileage calculation
    const calculatedMileage = calculateIntelligentMileage(
      selectedVehicle.id,
      fuel,
      distanceTravelled,
      isFreshEntry
    );
    
    const estimatedRange = calculateEstimatedRange(
      selectedVehicle.id,
      fuel,
      distanceTravelled,
      isFreshEntry
    );

    addFuelEntry({
      vehicleId: selectedVehicle.id,
      fuelQuantity: fuel,
      odometerReading: odometer,
      calculatedMileage,
      distanceTravelled,
      estimatedRange,
      pumpImageUri: pumpImage || undefined,
      odometerImageUri: odometerImage || undefined,
      notes: notes.trim() || undefined,
      isFreshEntry,
    });

    // Reset form
    setPumpImage(null);
    setOdometerImage(null);
    setFuelQuantity('');
    setOdometerReading('');
    setNotes('');
    setIsFreshEntry(false);

    const mileageType = isFreshEntry ? 'Initial' : 'Intelligent';
    Alert.alert(
      'Entry Added',
      `${mileageType} Mileage: ${calculatedMileage.toFixed(2)} km/l\nEstimated Range: ${estimatedRange.toFixed(1)} km\nDistance: ${distanceTravelled.toFixed(1)} km`,
      [{ text: 'OK' }]
    );
  };

  if (vehicles.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.emptyState}>
          <Zap size={64} color={theme.colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No Vehicles Found</Text>
          <Text style={[styles.emptyDescription, { color: theme.colors.textMuted }]}>
            Please add a vehicle first to start tracking fuel entries
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Add Fuel Entry</Text>
        {selectedVehicle && (
          <View style={styles.vehicleSelector}>
            <View style={[styles.colorDot, { backgroundColor: selectedVehicle.color }]} />
            <Text style={[styles.selectedVehicle, { color: theme.colors.textMuted }]}>{selectedVehicle.name}</Text>
          </View>
        )}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Vehicle Selector */}
        {vehicles.length > 1 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Vehicle</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.vehicleList}>
                {vehicles.map((vehicle) => (
                  <TouchableOpacity
                    key={vehicle.id}
                    style={[
                      styles.vehicleChip,
                      selectedVehicle?.id === vehicle.id && styles.selectedChip
                    ]}
                    onPress={() => setSelectedVehicleId(vehicle.id)}
                  >
                    <View style={[styles.chipDot, { backgroundColor: vehicle.color }]} />
                    <Text style={[
                      styles.chipText,
                      selectedVehicle?.id === vehicle.id && styles.selectedChipText
                    ]}>
                      {vehicle.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Fuel Pump Image */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fuel Pump Reading</Text>
          <View style={styles.imageSection}>
            {pumpImage ? (
              <View style={styles.imageContainer}>
                <Image source={{ uri: pumpImage }} style={styles.image} />
                <TouchableOpacity
                  style={styles.retakeButton}
                  onPress={() => setPumpImage(null)}
                >
                  <Text style={styles.retakeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.imagePlaceholder}>
                <Camera size={32} color="#94a3b8" />
                <Text style={styles.placeholderText}>Capture fuel pump display</Text>
                <View style={styles.imageButtons}>
                  <TouchableOpacity
                    style={styles.imageButton}
                    onPress={() => takePhoto('pump')}
                  >
                    <Camera size={20} color="#2563eb" />
                    <Text style={styles.buttonText}>Camera</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.imageButton}
                    onPress={() => pickImage('pump')}
                  >
                    <Upload size={20} color="#2563eb" />
                    <Text style={styles.buttonText}>Gallery</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Fuel Quantity (Liters)</Text>
            <TextInput
              style={styles.input}
              value={fuelQuantity}
              onChangeText={setFuelQuantity}
              placeholder="e.g., 2.5"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Odometer Image */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Odometer Reading</Text>
          <View style={styles.imageSection}>
            {odometerImage ? (
              <View style={styles.imageContainer}>
                <Image source={{ uri: odometerImage }} style={styles.image} />
                <TouchableOpacity
                  style={styles.retakeButton}
                  onPress={() => setOdometerImage(null)}
                >
                  <Text style={styles.retakeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.imagePlaceholder}>
                <Camera size={32} color="#94a3b8" />
                <Text style={styles.placeholderText}>Capture odometer reading</Text>
                <View style={styles.imageButtons}>
                  <TouchableOpacity
                    style={styles.imageButton}
                    onPress={() => takePhoto('odometer')}
                  >
                    <Camera size={20} color="#2563eb" />
                    <Text style={styles.buttonText}>Camera</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.imageButton}
                    onPress={() => pickImage('odometer')}
                  >
                    <Upload size={20} color="#2563eb" />
                    <Text style={styles.buttonText}>Gallery</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Odometer Reading (KM)</Text>
            <TextInput
              style={styles.input}
              value={odometerReading}
              onChangeText={setOdometerReading}
              placeholder="e.g., 15420"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Fresh Entry Toggle */}
        <View style={styles.section}>
          <View style={styles.toggleSection}>
            <View style={styles.toggleHeader}>
              <RefreshCw size={20} color="#2563eb" />
              <Text style={styles.sectionTitle}>Fresh Entry</Text>
              <TouchableOpacity style={styles.infoButton}>
                <Info size={16} color="#64748b" />
              </TouchableOpacity>
            </View>
            <Text style={styles.toggleDescription}>
              Check this if you missed some intermediate fuel entries. This will use your vehicle's initial mileage for calculation instead of historical data.
            </Text>
            <View style={styles.switchContainer}>
              <Text style={[styles.switchLabel, { color: theme.colors.textSecondary }]}>Consider as fresh entry</Text>
              <Switch
                value={isFreshEntry}
                onValueChange={setIsFreshEntry}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={isFreshEntry ? theme.colors.surface : theme.colors.textMuted}
              />
            </View>
          </View>
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes (Optional)</Text>
          <TextInput
            style={[styles.input, styles.notesInput]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Add any notes about this fuel entry..."
            placeholderTextColor="#94a3b8"
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Calculate Button */}
        <TouchableOpacity
          style={[styles.calculateButton, isProcessing && styles.disabledButton]}
          onPress={calculateAndSave}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <Calculator size={20} color="#ffffff" />
              <Text style={styles.calculateButtonText}>Calculate & Save</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  vehicleSelector: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  selectedVehicle: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  vehicleList: {
    flexDirection: 'row',
    gap: 12,
  },
  vehicleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  selectedChip: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  chipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  chipText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  selectedChipText: {
    color: '#ffffff',
  },
  imageSection: {
    marginBottom: 16,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  retakeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  retakeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },
  imagePlaceholder: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 8,
    marginBottom: 16,
  },
  imageButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  imageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  buttonText: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1f2937',
  },
  notesInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  calculateButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 20,
    marginBottom: 40,
  },
  disabledButton: {
    backgroundColor: '#94a3b8',
  },
  calculateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
  },
  toggleSection: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  toggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoButton: {
    marginLeft: 8,
    padding: 4,
  },
  toggleDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 16,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
});