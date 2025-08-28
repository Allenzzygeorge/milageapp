import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  Animated,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Car, Fuel, TrendingUp, Edit3, Trash2, X, Navigation, Gauge, Sparkles } from 'lucide-react-native';
import { useVehicleStore } from '@/hooks/vehicle-store';
import { useTheme } from '@/hooks/theme-store';
import { Vehicle } from '@/types/vehicle';

const VEHICLE_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', 
  '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
];

export default function VehiclesScreen() {
  const { theme, isDark } = useTheme();
  const {
    vehicles,
    selectedVehicleId,
    selectedVehicle,
    setSelectedVehicleId,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    getVehicleEntries,
    getVehicleAverageMileage,
    isLoading,
  } = useVehicleStore();

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    model: '',
    initialMileage: '',
    startingOdometer: '',
  });

  const resetForm = () => {
    setFormData({ name: '', model: '', initialMileage: '', startingOdometer: '' });
    setEditingVehicle(null);
  };

  const handleAddVehicle = () => {
    if (!formData.name.trim() || !formData.model.trim() || !formData.initialMileage.trim() || !formData.startingOdometer.trim()) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const mileage = parseFloat(formData.initialMileage);
    const startingOdo = parseFloat(formData.startingOdometer);
    
    if (isNaN(mileage) || mileage <= 0) {
      Alert.alert('Error', 'Please enter a valid mileage');
      return;
    }
    
    if (isNaN(startingOdo) || startingOdo < 0) {
      Alert.alert('Error', 'Please enter a valid starting odometer reading');
      return;
    }

    addVehicle({
      name: formData.name.trim(),
      model: formData.model.trim(),
      initialMileage: mileage,
      currentMileage: mileage,
      startingOdometer: startingOdo,
      color: VEHICLE_COLORS[vehicles.length % VEHICLE_COLORS.length],
    });

    resetForm();
    setShowAddModal(false);
  };

  const handleEditVehicle = () => {
    if (!editingVehicle || !formData.name.trim() || !formData.model.trim() || !formData.initialMileage.trim() || !formData.startingOdometer.trim()) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const mileage = parseFloat(formData.initialMileage);
    const startingOdo = parseFloat(formData.startingOdometer);
    
    if (isNaN(mileage) || mileage <= 0) {
      Alert.alert('Error', 'Please enter a valid mileage');
      return;
    }
    
    if (isNaN(startingOdo) || startingOdo < 0) {
      Alert.alert('Error', 'Please enter a valid starting odometer reading');
      return;
    }

    updateVehicle(editingVehicle.id, {
      name: formData.name.trim(),
      model: formData.model.trim(),
      initialMileage: mileage,
      startingOdometer: startingOdo,
    });

    resetForm();
    setShowAddModal(false);
  };

  const handleDeleteVehicle = (vehicle: Vehicle) => {
    Alert.alert(
      'Delete Vehicle',
      `Are you sure you want to delete ${vehicle.name}? This will also delete all fuel entries for this vehicle.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteVehicle(vehicle.id),
        },
      ]
    );
  };

  const openEditModal = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      name: vehicle.name,
      model: vehicle.model,
      initialMileage: vehicle.initialMileage.toString(),
      startingOdometer: (vehicle.startingOdometer || 0).toString(),
    });
    setShowAddModal(true);
  };

  const VehicleCard = ({ vehicle }: { vehicle: Vehicle }) => {
    const entries = getVehicleEntries(vehicle.id);
    const averageMileage = getVehicleAverageMileage(vehicle.id);
    const isSelected = selectedVehicleId === vehicle.id;
    const latestEntry = entries[0];
    const [scaleAnim] = useState(new Animated.Value(1));
    
    // Calculate current range and predicted odometer reading
    const currentRange = latestEntry ? latestEntry.estimatedRange : 0;
    const currentOdometer = latestEntry ? latestEntry.odometerReading : vehicle.startingOdometer;
    const predictedOdometer = currentOdometer + currentRange;

    const handlePressIn = () => {
      Animated.spring(scaleAnim, {
        toValue: 0.98,
        useNativeDriver: true,
      }).start();
    };

    const handlePressOut = () => {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    };

    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          style={[
            styles.vehicleCard,
            { 
              backgroundColor: theme.colors.card,
              borderColor: isSelected ? theme.colors.primary : theme.colors.border,
              borderLeftColor: vehicle.color,
              shadowColor: theme.colors.shadow,
            }
          ]}
          onPress={() => setSelectedVehicleId(vehicle.id)}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
        <View style={styles.cardHeader}>
          <View style={styles.vehicleInfo}>
            <View style={[styles.colorDot, { backgroundColor: vehicle.color }]} />
            <View>
              <Text style={[styles.vehicleName, { color: theme.colors.text }]}>{vehicle.name}</Text>
              <Text style={[styles.vehicleModel, { color: theme.colors.textMuted }]}>{vehicle.model}</Text>
            </View>
            {isSelected && (
              <View style={[styles.selectedBadge, { backgroundColor: theme.colors.primary }]}>
                <Sparkles size={12} color={theme.colors.surface} />
              </View>
            )}
          </View>
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.borderLight }]}
              onPress={() => openEditModal(vehicle)}
            >
              <Edit3 size={16} color={theme.colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.borderLight }]}
              onPress={() => handleDeleteVehicle(vehicle)}
            >
              <Trash2 size={16} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: theme.colors.success + '20' }]}>
              <Fuel size={16} color={theme.colors.success} />
            </View>
            <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>Avg Mileage</Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {averageMileage > 0 ? `${averageMileage.toFixed(1)} km/l` : 'No data'}
            </Text>
          </View>
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: theme.colors.info + '20' }]}>
              <Navigation size={16} color={theme.colors.info} />
            </View>
            <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>Current Range</Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {currentRange > 0 ? `${currentRange.toFixed(0)} km` : 'No data'}
            </Text>
          </View>
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: theme.colors.warning + '20' }]}>
              <Gauge size={16} color={theme.colors.warning} />
            </View>
            <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>Will Reach</Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {currentRange > 0 ? `${predictedOdometer.toFixed(0)} km` : 'No data'}
            </Text>
          </View>
        </View>
      </Pressable>
      </Animated.View>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>My Vehicles</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.textMuted }]}>Loading your vehicles...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>My Vehicles</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowAddModal(true)}
        >
          <Plus size={20} color={theme.colors.surface} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {vehicles.length === 0 ? (
          <View style={styles.emptyState}>
            <Car size={64} color={theme.colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>Welcome to Fuel Tracker!</Text>
            <Text style={[styles.emptyDescription, { color: theme.colors.textMuted }]}>
              Track your scooter's mileage with AI-powered OCR
            </Text>
            <View style={styles.onboardingSteps}>
              <View style={styles.stepItem}>
                <View style={[styles.stepNumber, { backgroundColor: theme.colors.primary }]}>
                  <Text style={[styles.stepNumberText, { color: theme.colors.surface }]}>1</Text>
                </View>
                <Text style={[styles.stepText, { color: theme.colors.textSecondary }]}>Add your vehicle with initial mileage</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={[styles.stepNumber, { backgroundColor: theme.colors.primary }]}>
                  <Text style={[styles.stepNumberText, { color: theme.colors.surface }]}>2</Text>
                </View>
                <Text style={[styles.stepText, { color: theme.colors.textSecondary }]}>Take photos of fuel pump & odometer</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={[styles.stepNumber, { backgroundColor: theme.colors.primary }]}>
                  <Text style={[styles.stepNumberText, { color: theme.colors.surface }]}>3</Text>
                </View>
                <Text style={[styles.stepText, { color: theme.colors.textSecondary }]}>AI extracts readings automatically</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={[styles.stepNumber, { backgroundColor: theme.colors.primary }]}>
                  <Text style={[styles.stepNumberText, { color: theme.colors.surface }]}>4</Text>
                </View>
                <Text style={[styles.stepText, { color: theme.colors.textSecondary }]}>View mileage trends & history</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.getStartedButton, { backgroundColor: theme.colors.primary, shadowColor: theme.colors.primary }]}
              onPress={() => setShowAddModal(true)}
            >
              <Text style={[styles.getStartedText, { color: theme.colors.surface }]}>Get Started</Text>
            </TouchableOpacity>
          </View>
        ) : (
          vehicles.map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} />
          ))
        )}
      </ScrollView>

      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
            </Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => {
                setShowAddModal(false);
                resetForm();
              }}
            >
              <X size={24} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Vehicle Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }]}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="e.g., My Activa"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Model</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }]}
                value={formData.model}
                onChangeText={(text) => setFormData({ ...formData, model: text })}
                placeholder="e.g., Honda Activa 6G"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Initial Mileage (km/l)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }]}
                value={formData.initialMileage}
                onChangeText={(text) => setFormData({ ...formData, initialMileage: text })}
                placeholder="e.g., 45"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Starting Odometer Reading (km)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }]}
                value={formData.startingOdometer}
                onChangeText={(text) => setFormData({ ...formData, startingOdometer: text })}
                placeholder="e.g., 12500"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="numeric"
              />
            </View>

            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
              onPress={editingVehicle ? handleEditVehicle : handleAddVehicle}
            >
              <Text style={[styles.submitButtonText, { color: theme.colors.surface }]}>
                {editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  vehicleCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  selectedBadge: {
    position: 'absolute',
    right: -8,
    top: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  vehicleModel: {
    fontSize: 14,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 40,
    marginBottom: 32,
  },
  onboardingSteps: {
    width: '100%',
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  getStartedButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 24,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  getStartedText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  submitButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
});