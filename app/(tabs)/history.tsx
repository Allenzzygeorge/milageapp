import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, Trash2, TrendingUp, Fuel, Navigation, StickyNote, BarChart3, RefreshCw } from 'lucide-react-native';
import { useVehicleStore } from '@/hooks/vehicle-store';
import { useTheme } from '@/hooks/theme-store';
import { FuelEntry } from '@/types/vehicle';

const { width: screenWidth } = Dimensions.get('window');

export default function HistoryScreen() {
  const { theme, isDark } = useTheme();
  const {
    vehicles,
    selectedVehicle,
    setSelectedVehicleId,
    getVehicleEntries,
    deleteFuelEntry,
    getVehicleAverageMileage,
  } = useVehicleStore();

  const [expandedEntry, setExpandedEntry] = useState<string | null>(null);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDeleteEntry = (entry: FuelEntry) => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this fuel entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteFuelEntry(entry.id),
        },
      ]
    );
  };

  const MileageChart = ({ entries }: { entries: FuelEntry[] }) => {
    if (entries.length < 2) return null;

    const chartData = entries.slice(0, 10).reverse(); // Show last 10 entries
    const mileageValues = chartData.map(e => e.calculatedMileage || 0);
    const maxMileage = Math.max(...mileageValues);
    const minMileage = Math.min(...mileageValues);
    const chartHeight = 120;
    const chartWidth = screenWidth - 80;
    const barWidth = chartWidth / chartData.length - 8;

    return (
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <BarChart3 size={20} color="#2563eb" />
          <Text style={styles.chartTitle}>Mileage Trend</Text>
        </View>
        <View style={styles.chart}>
          <View style={styles.chartContainer}>
            {chartData.map((entry, index) => {
              const mileage = entry.calculatedMileage || 0;
              const barHeight = maxMileage > minMileage ? ((mileage - minMileage) / (maxMileage - minMileage)) * chartHeight : chartHeight / 2;
              const normalizedHeight = Math.max(barHeight, 10); // Minimum height for visibility
              
              return (
                <View key={entry.id} style={styles.barContainer}>
                  <View 
                    style={[
                      styles.bar, 
                      { 
                        height: normalizedHeight, 
                        width: barWidth,
                        backgroundColor: mileage >= (selectedVehicle?.initialMileage || 0) ? '#059669' : '#dc2626'
                      }
                    ]} 
                  />
                  <Text style={styles.barLabel}>{mileage.toFixed(1)}</Text>
                  <Text style={styles.barDate}>
                    {new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </Text>
                </View>
              );
            })}
          </View>
          <View style={styles.chartLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#059669' }]} />
              <Text style={styles.legendText}>Above Average</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#dc2626' }]} />
              <Text style={styles.legendText}>Below Average</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const EntryCard = ({ entry }: { entry: FuelEntry }) => {
    const isExpanded = expandedEntry === entry.id;
    
    // Fix the null error by providing default values
    const calculatedMileage = entry.calculatedMileage || 0;
    const fuelQuantity = entry.fuelQuantity || 0;
    const distanceTravelled = entry.distanceTravelled || 0;
    const odometerReading = entry.odometerReading || 0;
    const estimatedRange = entry.estimatedRange || 0;
    
    return (
      <View style={[styles.entryCard, { backgroundColor: theme.colors.card, shadowColor: theme.colors.shadow }]}>
        <TouchableOpacity
          style={styles.entryHeader}
          onPress={() => setExpandedEntry(isExpanded ? null : entry.id)}
        >
          <View style={styles.entryInfo}>
            <View style={styles.entryMeta}>
              <Calendar size={14} color="#64748b" />
              <Text style={styles.entryDate}>{formatDate(entry.date)}</Text>
            </View>
            <View style={styles.entryStats}>
              <View style={styles.statBadge}>
                <TrendingUp size={12} color="#059669" />
                <Text style={styles.statText}>{(entry.calculatedMileage || 0).toFixed(1)} km/l</Text>
              </View>
              <View style={styles.statBadge}>
                <Fuel size={12} color="#dc2626" />
                <Text style={styles.statText}>{entry.fuelQuantity || 0}L</Text>
              </View>
              <View style={styles.statBadge}>
                <Navigation size={12} color="#2563eb" />
                <Text style={styles.statText}>{(entry.distanceTravelled || 0).toFixed(0)} km</Text>
              </View>
              {entry.isFreshEntry && (
                <View style={[styles.statBadge, styles.freshBadge]}>
                  <RefreshCw size={12} color="#f59e0b" />
                  <Text style={[styles.statText, styles.freshText]}>Fresh</Text>
                </View>
              )}
            </View>
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteEntry(entry)}
          >
            <Trash2 size={16} color="#ef4444" />
          </TouchableOpacity>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.entryDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Odometer Reading:</Text>
              <Text style={styles.detailValue}>{entry.odometerReading || 0} km</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Estimated Range:</Text>
              <Text style={styles.detailValue}>{(entry.estimatedRange || 0).toFixed(1)} km</Text>
            </View>
            
            {entry.notes && (
              <View style={styles.notesSection}>
                <View style={styles.notesHeader}>
                  <StickyNote size={14} color="#64748b" />
                  <Text style={styles.notesLabel}>Notes:</Text>
                </View>
                <Text style={styles.notesText}>{entry.notes}</Text>
              </View>
            )}

            {(entry.pumpImageUri || entry.odometerImageUri) && (
              <View style={styles.imagesSection}>
                <Text style={styles.imagesLabel}>Images:</Text>
                <View style={styles.imagesList}>
                  {entry.pumpImageUri && (
                    <View style={styles.imageItem}>
                      <Image source={{ uri: entry.pumpImageUri }} style={styles.thumbnail} />
                      <Text style={styles.imageLabel}>Pump</Text>
                    </View>
                  )}
                  {entry.odometerImageUri && (
                    <View style={styles.imageItem}>
                      <Image source={{ uri: entry.odometerImageUri }} style={styles.thumbnail} />
                      <Text style={styles.imageLabel}>Odometer</Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  if (vehicles.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Calendar size={64} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>No Vehicles Found</Text>
          <Text style={styles.emptyDescription}>
            Please add a vehicle first to view fuel history
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const entries = selectedVehicle ? getVehicleEntries(selectedVehicle.id) : [];
  const averageMileage = selectedVehicle ? getVehicleAverageMileage(selectedVehicle.id) : 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Fuel History</Text>
        {selectedVehicle && (
          <View style={styles.vehicleInfo}>
            <View style={[styles.colorDot, { backgroundColor: selectedVehicle.color }]} />
            <Text style={styles.selectedVehicle}>{selectedVehicle.name}</Text>
          </View>
        )}
      </View>

      {/* Vehicle Selector */}
      {vehicles.length > 1 && (
        <View style={styles.vehicleSelector}>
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

      {/* Summary Stats */}
      {selectedVehicle && entries.length > 0 && (
        <View style={styles.summaryCard}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Average Mileage</Text>
            <Text style={styles.summaryValue}>{averageMileage.toFixed(1)} km/l</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Entries</Text>
            <Text style={styles.summaryValue}>{entries.length}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Latest Mileage</Text>
            <Text style={styles.summaryValue}>
              {(entries[0]?.calculatedMileage || 0).toFixed(1)} km/l
            </Text>
          </View>
        </View>
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {entries.length === 0 ? (
          <View style={styles.emptyEntries}>
            <Fuel size={48} color="#cbd5e1" />
            <Text style={styles.emptyEntriesTitle}>No Fuel Entries</Text>
            <Text style={styles.emptyEntriesDescription}>
              Add your first fuel entry to start tracking mileage
            </Text>
          </View>
        ) : (
          <>
            <MileageChart entries={entries} />
            {entries.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </>
        )}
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
  vehicleInfo: {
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
  vehicleSelector: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  vehicleList: {
    flexDirection: 'row',
    gap: 12,
  },
  vehicleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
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
  summaryCard: {
    backgroundColor: '#ffffff',
    margin: 20,
    marginBottom: 0,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  entryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  entryInfo: {
    flex: 1,
  },
  entryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  entryDate: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 6,
  },
  entryStats: {
    flexDirection: 'row',
    gap: 8,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  deleteButton: {
    padding: 8,
  },
  entryDetails: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  notesSection: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginLeft: 6,
  },
  notesText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  imagesSection: {
    marginTop: 12,
  },
  imagesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  imagesList: {
    flexDirection: 'row',
    gap: 12,
  },
  imageItem: {
    alignItems: 'center',
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  imageLabel: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 4,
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
  emptyEntries: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyEntriesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyEntriesDescription: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  chartCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginLeft: 8,
  },
  chart: {
    alignItems: 'center',
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    marginBottom: 16,
  },
  barContainer: {
    alignItems: 'center',
    flex: 1,
  },
  bar: {
    borderRadius: 4,
    marginBottom: 4,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  barDate: {
    fontSize: 8,
    color: '#64748b',
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#64748b',
  },
  freshBadge: {
    backgroundColor: '#fef3c7',
  },
  freshText: {
    color: '#f59e0b',
  },
});