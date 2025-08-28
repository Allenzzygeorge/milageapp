import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  Download, 
  Upload, 
  Trash2, 
  Info, 
  FileText,
  Database,
  Smartphone,
  HelpCircle,
  Plus,
  Car,
  Edit3,
  X,
  Moon,
  Sun,
  Monitor,
  Palette
} from 'lucide-react-native';
import { useVehicleStore } from '@/hooks/vehicle-store';
import { useTheme, ThemeMode } from '@/hooks/theme-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Vehicle } from '@/types/vehicle';

export default function SettingsScreen() {
  const { theme, isDark, themeMode, setThemeMode } = useTheme();
  const { vehicles, fuelEntries, addVehicle, updateVehicle, deleteVehicle } = useVehicleStore();
  const [isExporting, setIsExporting] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vehicleForm, setVehicleForm] = useState({
    name: '',
    model: '',
    initialMileage: '',
    startingOdometer: '',
    color: '#2563eb',
  });

  const vehicleColors = [
    '#2563eb', '#dc2626', '#059669', '#d97706', 
    '#7c3aed', '#db2777', '#0891b2', '#65a30d'
  ];

  const exportData = async () => {
    setIsExporting(true);
    try {
      const exportData = {
        vehicles,
        fuelEntries,
        exportDate: new Date().toISOString(),
        version: '1.0',
      };

      const csvData = generateCSV();
      
      await Share.share({
        message: csvData,
        title: 'Fuel Tracker Data Export',
      });
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Error', 'Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  const generateCSV = () => {
    let csv = 'Vehicle,Date,Fuel Quantity (L),Odometer (km),Distance (km),Mileage (km/l),Notes\n';
    
    fuelEntries.forEach(entry => {
      const vehicle = vehicles.find(v => v.id === entry.vehicleId);
      const date = new Date(entry.date).toLocaleDateString();
      const notes = entry.notes?.replace(/,/g, ';') || '';
      
      csv += `${vehicle?.name || 'Unknown'},${date},${entry.fuelQuantity},${entry.odometerReading},${entry.distanceTravelled},${entry.calculatedMileage.toFixed(2)},${notes}\n`;
    });
    
    return csv;
  };

  const clearAllData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all vehicles and fuel entries. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove(['vehicles', 'fuel_entries']);
              Alert.alert('Success', 'All data has been cleared. Please restart the app.');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear data');
            }
          },
        },
      ]
    );
  };

  const showAppInfo = () => {
    Alert.alert(
      'Fuel Tracker',
      'Version 1.0\n\nA modern scooter mileage tracking app with OCR capabilities.\n\nBuilt with React Native and Expo.',
      [{ text: 'OK' }]
    );
  };

  const showHelp = () => {
    Alert.alert(
      'How to Use',
      '1. Add your vehicles with initial mileage and starting odometer\n2. Take photos of fuel pump and odometer\n3. App will extract readings using OCR\n4. View history and track mileage trends\n5. Use "Fresh Entry" for missed intermediate data\n\nTips:\n• Ensure images are clear and well-lit\n• You can manually edit readings if OCR fails\n• Starting odometer prevents ambiguous mileage data\n• Fresh entries use initial mileage for calculation',
      [{ text: 'Got it' }]
    );
  };

  const getThemeIcon = (mode: ThemeMode) => {
    switch (mode) {
      case 'light': return <Sun size={20} color={theme.colors.warning} />;
      case 'dark': return <Moon size={20} color={theme.colors.info} />;
      case 'system': return <Monitor size={20} color={theme.colors.secondary} />;
    }
  };

  const getThemeLabel = (mode: ThemeMode) => {
    switch (mode) {
      case 'light': return 'Light';
      case 'dark': return 'Dark';
      case 'system': return 'System';
    }
  };

  const ThemeOption = ({ mode }: { mode: ThemeMode }) => (
    <TouchableOpacity
      style={[
        styles.themeOption,
        { 
          backgroundColor: theme.colors.surface,
          borderColor: themeMode === mode ? theme.colors.primary : theme.colors.border,
        }
      ]}
      onPress={() => {
        setThemeMode(mode);
        setShowThemeModal(false);
      }}
    >
      <View style={styles.themeOptionContent}>
        {getThemeIcon(mode)}
        <Text style={[styles.themeOptionText, { color: theme.colors.text }]}>
          {getThemeLabel(mode)}
        </Text>
      </View>
      {themeMode === mode && (
        <View style={[styles.selectedIndicator, { backgroundColor: theme.colors.primary }]} />
      )}
    </TouchableOpacity>
  );

  const openVehicleModal = (vehicle?: Vehicle) => {
    if (vehicle) {
      setEditingVehicle(vehicle);
      setVehicleForm({
        name: vehicle.name,
        model: vehicle.model,
        initialMileage: vehicle.initialMileage.toString(),
        startingOdometer: vehicle.startingOdometer.toString(),
        color: vehicle.color,
      });
    } else {
      setEditingVehicle(null);
      setVehicleForm({
        name: '',
        model: '',
        initialMileage: '',
        startingOdometer: '',
        color: '#2563eb',
      });
    }
    setShowVehicleModal(true);
  };

  const closeVehicleModal = () => {
    setShowVehicleModal(false);
    setEditingVehicle(null);
  };

  const saveVehicle = () => {
    if (!vehicleForm.name.trim() || !vehicleForm.model.trim() || 
        !vehicleForm.initialMileage.trim() || !vehicleForm.startingOdometer.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const initialMileage = parseFloat(vehicleForm.initialMileage);
    const startingOdometer = parseFloat(vehicleForm.startingOdometer);

    if (isNaN(initialMileage) || isNaN(startingOdometer) || 
        initialMileage <= 0 || startingOdometer < 0) {
      Alert.alert('Error', 'Please enter valid numbers for mileage and odometer');
      return;
    }

    const vehicleData = {
      name: vehicleForm.name.trim(),
      model: vehicleForm.model.trim(),
      initialMileage,
      startingOdometer,
      currentMileage: initialMileage,
      color: vehicleForm.color,
    };

    if (editingVehicle) {
      updateVehicle(editingVehicle.id, vehicleData);
      Alert.alert('Success', 'Vehicle updated successfully');
    } else {
      addVehicle(vehicleData);
      Alert.alert('Success', 'Vehicle added successfully');
    }

    closeVehicleModal();
  };

  const handleDeleteVehicle = (vehicle: Vehicle) => {
    Alert.alert(
      'Delete Vehicle',
      `Are you sure you want to delete "${vehicle.name}"? This will also delete all associated fuel entries.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteVehicle(vehicle.id);
            Alert.alert('Success', 'Vehicle deleted successfully');
          },
        },
      ]
    );
  };

  const SettingItem = ({ 
    icon, 
    title, 
    subtitle, 
    onPress, 
    color = '#64748b',
    loading = false 
  }: {
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    onPress: () => void;
    color?: string;
    loading?: boolean;
  }) => (
    <TouchableOpacity 
      style={styles.settingItem} 
      onPress={onPress}
      disabled={loading}
    >
      <View style={styles.settingIcon}>
        {icon}
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, { color }]}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {loading && (
        <View style={styles.loadingIndicator}>
          <Text style={styles.loadingText}>...</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Settings</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Vehicle Management */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Vehicles</Text>
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => openVehicleModal()}
            >
              <Plus size={16} color="#ffffff" />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
          
          {vehicles.length === 0 ? (
            <View style={styles.emptyVehicles}>
              <Car size={32} color="#cbd5e1" />
              <Text style={styles.emptyText}>No vehicles added yet</Text>
              <Text style={styles.emptySubtext}>Add your first vehicle to get started</Text>
            </View>
          ) : (
            vehicles.map((vehicle) => (
              <View key={vehicle.id} style={styles.vehicleCard}>
                <View style={styles.vehicleInfo}>
                  <View style={[styles.vehicleColor, { backgroundColor: vehicle.color }]} />
                  <View style={styles.vehicleDetails}>
                    <Text style={styles.vehicleName}>{vehicle.name}</Text>
                    <Text style={styles.vehicleModel}>{vehicle.model}</Text>
                    <Text style={styles.vehicleStats}>
                      Initial: {vehicle.initialMileage} km/l • Starting: {vehicle.startingOdometer} km
                    </Text>
                  </View>
                </View>
                <View style={styles.vehicleActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => openVehicleModal(vehicle)}
                  >
                    <Edit3 size={16} color="#64748b" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleDeleteVehicle(vehicle)}
                  >
                    <Trash2 size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Appearance</Text>
          
          <SettingItem
            icon={<Palette size={20} color={theme.colors.primary} />}
            title="Theme"
            subtitle={`Currently using ${getThemeLabel(themeMode).toLowerCase()} theme`}
            onPress={() => setShowThemeModal(true)}
          />
        </View>

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Data Management</Text>
          
          <SettingItem
            icon={<Download size={20} color="#059669" />}
            title="Export Data"
            subtitle="Export fuel history as CSV"
            onPress={exportData}
            loading={isExporting}
          />
          
          <SettingItem
            icon={<Trash2 size={20} color="#dc2626" />}
            title="Clear All Data"
            subtitle="Delete all vehicles and entries"
            onPress={clearAllData}
            color="#dc2626"
          />
        </View>

        {/* Statistics */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Statistics</Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Smartphone size={24} color="#2563eb" />
              <Text style={styles.statValue}>{vehicles.length}</Text>
              <Text style={styles.statLabel}>Vehicles</Text>
            </View>
            
            <View style={styles.statCard}>
              <Database size={24} color="#059669" />
              <Text style={styles.statValue}>{fuelEntries.length}</Text>
              <Text style={styles.statLabel}>Fuel Entries</Text>
            </View>
            
            <View style={styles.statCard}>
              <FileText size={24} color="#dc2626" />
              <Text style={styles.statValue}>
                {fuelEntries.reduce((sum, entry) => sum + entry.fuelQuantity, 0).toFixed(1)}L
              </Text>
              <Text style={styles.statLabel}>Total Fuel</Text>
            </View>
          </View>
        </View>

        {/* Support */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Support</Text>
          
          <SettingItem
            icon={<HelpCircle size={20} color="#2563eb" />}
            title="How to Use"
            subtitle="Learn how to use the app"
            onPress={showHelp}
          />
          
          <SettingItem
            icon={<Info size={20} color="#64748b" />}
            title="About"
            subtitle="App version and information"
            onPress={showAppInfo}
          />
        </View>

        {/* Features */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Features</Text>
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <Text style={styles.featureText}>📸 AI-Powered OCR</Text>
              <Text style={styles.featureSubtext}>Automatically extract readings from images</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureText}>📊 Smart Analytics</Text>
              <Text style={styles.featureSubtext}>Track mileage trends and patterns</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureText}>🚗 Multi-Vehicle Support</Text>
              <Text style={styles.featureSubtext}>Manage multiple scooters and bikes</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureText}>📈 Visual Charts</Text>
              <Text style={styles.featureSubtext}>Beautiful mileage trend visualization</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureText}>💾 Data Export</Text>
              <Text style={styles.featureSubtext}>Export your data as CSV for analysis</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureText}>🔒 Privacy First</Text>
              <Text style={styles.featureSubtext}>All data stored locally on your device</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Vehicle Modal */}
      <Modal
        visible={showVehicleModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}
            </Text>
            <TouchableOpacity onPress={closeVehicleModal}>
              <X size={24} color="#64748b" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Vehicle Name *</Text>
              <TextInput
                style={styles.input}
                value={vehicleForm.name}
                onChangeText={(text) => setVehicleForm(prev => ({ ...prev, name: text }))}
                placeholder="e.g., My Scooter"
                placeholderTextColor="#94a3b8"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Model *</Text>
              <TextInput
                style={styles.input}
                value={vehicleForm.model}
                onChangeText={(text) => setVehicleForm(prev => ({ ...prev, model: text }))}
                placeholder="e.g., Honda Activa 6G"
                placeholderTextColor="#94a3b8"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Initial Mileage (km/l) *</Text>
              <TextInput
                style={styles.input}
                value={vehicleForm.initialMileage}
                onChangeText={(text) => setVehicleForm(prev => ({ ...prev, initialMileage: text }))}
                placeholder="e.g., 45"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
              />
              <Text style={styles.inputHint}>
                This will be used for the first entry and fresh entries
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Starting Odometer Reading (km) *</Text>
              <TextInput
                style={styles.input}
                value={vehicleForm.startingOdometer}
                onChangeText={(text) => setVehicleForm(prev => ({ ...prev, startingOdometer: text }))}
                placeholder="e.g., 12500"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
              />
              <Text style={styles.inputHint}>
                Current odometer reading when you start tracking
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Color</Text>
              <View style={styles.colorPicker}>
                {vehicleColors.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.colorOption,
                      { backgroundColor: color },
                      vehicleForm.color === color && styles.selectedColor
                    ]}
                    onPress={() => setVehicleForm(prev => ({ ...prev, color }))}
                  />
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={closeVehicleModal}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={saveVehicle}
            >
              <Text style={styles.saveButtonText}>
                {editingVehicle ? 'Update' : 'Add'} Vehicle
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Theme Modal */}
      <Modal
        visible={showThemeModal}
        animationType="slide"
        presentationStyle="pageSheet"
        transparent
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.colors.overlay }]}>
          <View style={[styles.themeModal, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.themeModalHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.themeModalTitle, { color: theme.colors.text }]}>Choose Theme</Text>
              <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                <X size={24} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.themeOptions}>
              <ThemeOption mode="light" />
              <ThemeOption mode="dark" />
              <ThemeOption mode="system" />
            </View>
            
            <Text style={[styles.themeDescription, { color: theme.colors.textMuted }]}>
              System theme will automatically switch between light and dark based on your device settings.
            </Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  settingIcon: {
    marginRight: 16,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  loadingIndicator: {
    paddingHorizontal: 12,
  },
  loadingText: {
    color: '#64748b',
    fontSize: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  featuresList: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  featureItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  featureText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  featureSubtext: {
    fontSize: 12,
    color: '#64748b',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyVehicles: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  vehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  vehicleInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  vehicleDetails: {
    flex: 1,
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  vehicleModel: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  vehicleStats: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
  },
  vehicleActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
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
  inputHint: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  colorPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedColor: {
    borderColor: '#1e293b',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  themeModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    overflow: 'hidden',
  },
  themeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  themeModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  themeOptions: {
    padding: 20,
    gap: 12,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  themeOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  themeOptionText: {
    fontSize: 16,
    fontWeight: '500',
  },
  selectedIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  themeDescription: {
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 20,
    paddingBottom: 20,
    textAlign: 'center',
  },
});