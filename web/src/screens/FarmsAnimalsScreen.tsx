import React, { useCallback, useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { Animal, BreedingRecord, Farm, FeedRecord, HealthRecord } from '../types/api';
import {
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorBanner,
  formatDate,
  Input,
  LoadingState,
  ModalSheet,
  SectionHeader,
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

const SPECIES_OPTIONS = [
  { label: 'All Species', value: 'all' },
  { label: 'Cattle', value: 'cattle' },
  { label: 'Goat', value: 'goat' },
  { label: 'Sheep', value: 'sheep' },
  { label: 'Poultry', value: 'poultry' },
  { label: 'Pig', value: 'pig' },
  { label: 'Other', value: 'other' },
];

const STATUS_OPTIONS = [
  { label: 'All Status', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Sick', value: 'sick' },
  { label: 'Pregnant', value: 'pregnant' },
  { label: 'Sold', value: 'sold' },
];

export function FarmsAnimalsScreen({
  initialSection = 'animals',
  onAskAiAboutAnimal,
}: {
  initialSection?: 'farms' | 'animals';
  onAskAiAboutAnimal?: (animal: Animal) => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [section, setSection] = useState<'farms' | 'animals'>(initialSection);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [speciesFilter, setSpeciesFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [farmFilter, setFarmFilter] = useState('all');

  // Farm modal
  const [farmModalOpen, setFarmModalOpen] = useState(false);
  const [editingFarm, setEditingFarm] = useState<Farm | null>(null);
  const [farmName, setFarmName] = useState('');
  const [farmType, setFarmType] = useState('');
  const [farmLocation, setFarmLocation] = useState('');
  const [farmSize, setFarmSize] = useState('');
  const [farmNotes, setFarmNotes] = useState('');

  // Animal modal
  const [animalModalOpen, setAnimalModalOpen] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const [animalFarmId, setAnimalFarmId] = useState<string>('');
  const [animalName, setAnimalName] = useState('');
  const [animalTag, setAnimalTag] = useState('');
  const [animalSpecies, setAnimalSpecies] = useState('cattle');
  const [animalBreed, setAnimalBreed] = useState('');
  const [animalSex, setAnimalSex] = useState('female');
  const [animalWeight, setAnimalWeight] = useState('');
  const [animalStatus, setAnimalStatus] = useState('active');
  const [animalNotes, setAnimalNotes] = useState('');

  // Animal Detail Drawer/Modal
  const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null);
  const [detailTab, setDetailTab] = useState<'info' | 'health' | 'feed' | 'breeding'>('info');
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
  const [feedRecords, setFeedRecords] = useState<FeedRecord[]>([]);
  const [breedingRecords, setBreedingRecords] = useState<BreedingRecord[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);

  // Record forms
  const [healthType, setHealthType] = useState('vaccination');
  const [healthDesc, setHealthDesc] = useState('');
  const [healthMed, setHealthMed] = useState('');
  const [healthDue, setHealthDue] = useState('');

  const [feedType, setFeedType] = useState('');
  const [feedQty, setFeedQty] = useState('');
  const [feedFreq, setFeedFreq] = useState('Twice daily');

  const [breedDate, setBreedDate] = useState(new Date().toISOString().slice(0, 10));
  const [breedMethod, setBreedMethod] = useState('natural');
  const [breedExpected, setBreedExpected] = useState('');
  const [breedNotes, setBreedNotes] = useState('');

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const loadData = useCallback(async () => {
    if (!user || user.role !== 'farmer') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [fRes, aRes] = await Promise.all([
        api.farms.list(),
        api.animals.list({
          species: speciesFilter !== 'all' ? speciesFilter : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          farm_id: farmFilter !== 'all' ? Number(farmFilter) : undefined,
        }),
      ]);
      setFarms(fRes.farms);
      setAnimals(aRes.animals);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load farm data');
    } finally {
      setLoading(false);
    }
  }, [user, speciesFilter, statusFilter, farmFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!user || user.role !== 'farmer') {
    return (
      <EmptyState
        icon="lock-closed-outline"
        title="Farmer Account Required"
        subtitle="Farms and livestock management are available for registered Farmer accounts."
      />
    );
  }

  const openFarmModal = (f?: Farm) => {
    setEditingFarm(f || null);
    setFarmName(f?.name || '');
    setFarmType(f?.farm_type || '');
    setFarmLocation(f?.location || '');
    setFarmSize(f?.size_hectares ? String(f.size_hectares) : '');
    setFarmNotes(f?.notes || '');
    setFarmModalOpen(true);
  };

  const saveFarm = async () => {
    if (!farmName.trim()) {
      showToast('Farm name is required', 'error');
      return;
    }
    try {
      const payload = {
        name: farmName.trim(),
        farm_type: farmType.trim() || null,
        location: farmLocation.trim() || null,
        size_hectares: farmSize ? Number(farmSize) : null,
        notes: farmNotes.trim() || null,
      };
      if (editingFarm) {
        await api.farms.update(editingFarm.id, payload);
        showToast('Farm updated', 'success');
      } else {
        await api.farms.create(payload);
        showToast('Farm created', 'success');
      }
      setFarmModalOpen(false);
      loadData();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to save farm', 'error');
    }
  };

  const deleteFarm = async (id: number) => {
    try {
      await api.farms.remove(id);
      showToast('Farm removed', 'success');
      loadData();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to delete farm', 'error');
    }
  };

  const openAnimalModal = (a?: Animal) => {
    if (farms.length === 0) {
      showToast('Create a farm first before adding animals', 'info');
      openFarmModal();
      return;
    }
    setEditingAnimal(a || null);
    setAnimalFarmId(String(a?.farm_id || farms[0].id));
    setAnimalName(a?.name || '');
    setAnimalTag(a?.tag_id || '');
    setAnimalSpecies(a?.species || 'cattle');
    setAnimalBreed(a?.breed || '');
    setAnimalSex(a?.sex || 'female');
    setAnimalWeight(a?.weight_kg ? String(a.weight_kg) : '');
    setAnimalStatus(a?.status || 'active');
    setAnimalNotes(a?.notes || '');
    setAnimalModalOpen(true);
  };

  const saveAnimal = async () => {
    if (!animalFarmId || !animalSpecies.trim()) {
      showToast('Farm and species are required', 'error');
      return;
    }
    try {
      const payload = {
        farm_id: Number(animalFarmId),
        name: animalName.trim() || null,
        tag_id: animalTag.trim() || null,
        species: animalSpecies.trim().toLowerCase(),
        breed: animalBreed.trim() || null,
        sex: animalSex.trim() || null,
        weight_kg: animalWeight ? Number(animalWeight) : null,
        status: animalStatus,
        notes: animalNotes.trim() || null,
      };
      if (editingAnimal) {
        const res = await api.animals.update(editingAnimal.id, payload);
        if (selectedAnimal?.id === editingAnimal.id) setSelectedAnimal(res.animal);
        showToast('Animal updated', 'success');
      } else {
        await api.animals.create(payload);
        showToast('Animal registered', 'success');
      }
      setAnimalModalOpen(false);
      loadData();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to save animal', 'error');
    }
  };

  const deleteAnimal = async (id: number) => {
    try {
      await api.animals.remove(id);
      if (selectedAnimal?.id === id) setSelectedAnimal(null);
      showToast('Animal deleted', 'success');
      loadData();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to delete animal', 'error');
    }
  };

  const openAnimalDetail = async (animal: Animal) => {
    setSelectedAnimal(animal);
    setDetailTab('info');
    setRecordsLoading(true);
    try {
      const [h, f, b] = await Promise.all([
        api.animals.health.list(animal.id),
        api.animals.feed.list(animal.id),
        api.animals.breeding.list(animal.id),
      ]);
      setHealthRecords(h.records);
      setFeedRecords(f.records);
      setBreedingRecords(b.records);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to load animal records', 'error');
    } finally {
      setRecordsLoading(false);
    }
  };

  const addHealthRecord = async () => {
    if (!selectedAnimal || !healthDesc.trim()) {
      showToast('Description is required', 'error');
      return;
    }
    try {
      await api.animals.health.create(selectedAnimal.id, {
        record_type: healthType,
        description: healthDesc.trim(),
        medication: healthMed.trim() || null,
        next_due_date: healthDue.trim() || null,
      });
      setHealthDesc('');
      setHealthMed('');
      setHealthDue('');
      showToast('Health record logged', 'success');
      const res = await api.animals.health.list(selectedAnimal.id);
      setHealthRecords(res.records);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to add health record', 'error');
    }
  };

  const addFeedRecord = async () => {
    if (!selectedAnimal || !feedType.trim()) {
      showToast('Feed type is required', 'error');
      return;
    }
    try {
      await api.animals.feed.create(selectedAnimal.id, {
        feed_type: feedType.trim(),
        quantity_kg: feedQty ? Number(feedQty) : null,
        frequency: feedFreq.trim() || null,
      });
      setFeedType('');
      setFeedQty('');
      showToast('Feed record logged', 'success');
      const res = await api.animals.feed.list(selectedAnimal.id);
      setFeedRecords(res.records);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to add feed record', 'error');
    }
  };

  const addBreedingRecord = async () => {
    if (!selectedAnimal || !breedDate.trim()) {
      showToast('Breeding date is required', 'error');
      return;
    }
    try {
      await api.animals.breeding.create(selectedAnimal.id, {
        breeding_date: breedDate.trim(),
        method: breedMethod,
        expected_birth: breedExpected.trim() || null,
        notes: breedNotes.trim() || null,
      });
      setBreedExpected('');
      setBreedNotes('');
      showToast('Breeding record logged', 'success');
      const res = await api.animals.breeding.list(selectedAnimal.id);
      setBreedingRecords(res.records);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to add breeding record', 'error');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Switcher + Actions */}
      <View style={styles.toolbar}>
        <View style={styles.segmented}>
          <Pressable
            onPress={() => setSection('animals')}
            style={[styles.segBtn, section === 'animals' && styles.segBtnActive]}
          >
            <Ionicons
              name="paw-outline"
              size={16}
              color={section === 'animals' ? '#FFFFFF' : colors.textSecondary}
            />
            <Text style={[styles.segText, section === 'animals' && styles.segTextActive]}>
              Animals ({animals.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSection('farms')}
            style={[styles.segBtn, section === 'farms' && styles.segBtnActive]}
          >
            <Ionicons
              name="business-outline"
              size={16}
              color={section === 'farms' ? '#FFFFFF' : colors.textSecondary}
            />
            <Text style={[styles.segText, section === 'farms' && styles.segTextActive]}>
              Farms ({farms.length})
            </Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Add Farm"
            variant="outline"
            icon="add-circle-outline"
            onPress={() => openFarmModal()}
          />
          <Button
            label="Register Animal"
            icon="add"
            onPress={() => openAnimalModal()}
          />
        </View>
      </View>

      <ErrorBanner message={error} onRetry={loadData} />

      {loading ? (
        <LoadingState message="Loading farms & livestock..." />
      ) : section === 'farms' ? (
        farms.length === 0 ? (
          <EmptyState
            icon="business-outline"
            title="No farms registered"
            subtitle="Add your first farm so you can organize animals, health logs, and job posts."
            action={<Button label="Create First Farm" icon="add" onPress={() => openFarmModal()} />}
          />
        ) : (
          <View style={styles.grid}>
            {farms.map((farm) => {
              const count = animals.filter((a) => a.farm_id === farm.id).length;
              return (
                <Card key={farm.id} style={styles.farmCard}>
                  <View style={styles.cardTop}>
                    <View style={styles.farmBadge}>
                      <Ionicons name="leaf" size={20} color={colors.primaryMid} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{farm.name}</Text>
                      <Text style={styles.cardSub}>
                        {farm.farm_type || 'Mixed Livestock'} • {farm.location || 'Location unset'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <View style={styles.metaChip}>
                      <Ionicons name="paw-outline" size={14} color={colors.primaryMid} />
                      <Text style={styles.metaText}>{count} animals</Text>
                    </View>
                    {farm.size_hectares ? (
                      <View style={styles.metaChip}>
                        <Ionicons name="resize-outline" size={14} color={colors.primaryMid} />
                        <Text style={styles.metaText}>{farm.size_hectares} ha</Text>
                      </View>
                    ) : null}
                  </View>

                  {farm.notes ? <Text style={styles.notesText}>{farm.notes}</Text> : null}

                  <View style={styles.cardActions}>
                    <Button
                      label="View Herd"
                      size="sm"
                      variant="secondary"
                      onPress={() => {
                        setFarmFilter(String(farm.id));
                        setSection('animals');
                      }}
                    />
                    <Button
                      label="Edit"
                      size="sm"
                      variant="outline"
                      onPress={() => openFarmModal(farm)}
                    />
                    <Button
                      label="Delete"
                      size="sm"
                      variant="ghost"
                      onPress={() => deleteFarm(farm.id)}
                    />
                  </View>
                </Card>
              );
            })}
          </View>
        )
      ) : (
        <>
          {/* Filters */}
          <Card style={styles.filterCard}>
            <View style={{ gap: 10 }}>
              <ChipGroup
                options={SPECIES_OPTIONS}
                value={speciesFilter}
                onChange={setSpeciesFilter}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <ChipGroup
                  options={STATUS_OPTIONS}
                  value={statusFilter}
                  onChange={setStatusFilter}
                />
                {farms.length > 0 ? (
                  <ChipGroup
                    options={[
                      { label: 'All Farms', value: 'all' },
                      ...farms.map((f) => ({ label: f.name, value: String(f.id) })),
                    ]}
                    value={farmFilter}
                    onChange={setFarmFilter}
                  />
                ) : null}
              </View>
            </View>
          </Card>

          {animals.length === 0 ? (
            <EmptyState
              icon="paw-outline"
              title="No animals match your filters"
              subtitle="Register a new animal or clear filters to see your herd."
              action={<Button label="Register Animal" icon="add" onPress={() => openAnimalModal()} />}
            />
          ) : (
            <View style={styles.grid}>
              {animals.map((animal) => (
                <Card
                  key={animal.id}
                  onPress={() => openAnimalDetail(animal)}
                  style={styles.animalCard}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.animalBadge}>
                      <Ionicons name="paw" size={20} color={colors.primaryMid} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>
                        {animal.name || animal.tag_id || `${animal.species} #${animal.id}`}
                      </Text>
                      <Text style={styles.cardSub}>
                        {animal.species.toUpperCase()}
                        {animal.breed ? ` • ${animal.breed}` : ''}
                      </Text>
                    </View>
                    <StatusPill label={animal.status} />
                  </View>

                  <View style={styles.metaRow}>
                    {animal.tag_id ? (
                      <View style={styles.metaChip}>
                        <Text style={styles.metaText}>Tag: {animal.tag_id}</Text>
                      </View>
                    ) : null}
                    {animal.weight_kg ? (
                      <View style={styles.metaChip}>
                        <Text style={styles.metaText}>{animal.weight_kg} kg</Text>
                      </View>
                    ) : null}
                    {animal.farm_name ? (
                      <View style={styles.metaChip}>
                        <Text style={styles.metaText}>{animal.farm_name}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardActions}>
                    <Button
                      label="Records & Logs"
                      size="sm"
                      variant="secondary"
                      icon="document-text-outline"
                      onPress={() => openAnimalDetail(animal)}
                    />
                    {onAskAiAboutAnimal ? (
                      <Button
                        label="Ask AI"
                        size="sm"
                        variant="outline"
                        icon="sparkles-outline"
                        onPress={() => onAskAiAboutAnimal(animal)}
                      />
                    ) : null}
                  </View>
                </Card>
              ))}
            </View>
          )}
        </>
      )}

      {/* Farm Create/Edit Modal */}
      <ModalSheet
        visible={farmModalOpen}
        title={editingFarm ? 'Edit Farm' : 'Create New Farm'}
        onClose={() => setFarmModalOpen(false)}
      >
        <Input label="Farm Name *" placeholder="e.g. Green Valley Dairy" value={farmName} onChangeText={setFarmName} />
        <Input label="Farm Type" placeholder="e.g. Dairy, Poultry, Mixed" value={farmType} onChangeText={setFarmType} />
        <Input label="Location" placeholder="Region / City" value={farmLocation} onChangeText={setFarmLocation} />
        <Input label="Size (Hectares)" placeholder="e.g. 12.5" keyboardType="numeric" value={farmSize} onChangeText={setFarmSize} />
        <Input label="Notes" placeholder="Pasture details, water source..." multiline value={farmNotes} onChangeText={setFarmNotes} />
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <Button label="Cancel" variant="ghost" onPress={() => setFarmModalOpen(false)} />
          <Button label={editingFarm ? 'Save Changes' : 'Create Farm'} onPress={saveFarm} />
        </View>
      </ModalSheet>

      {/* Animal Create/Edit Modal */}
      <ModalSheet
        visible={animalModalOpen}
        title={editingAnimal ? 'Edit Animal' : 'Register Animal'}
        onClose={() => setAnimalModalOpen(false)}
      >
        {!editingAnimal ? (
          <View style={{ marginBottom: 12 }}>
            <Text style={styles.fieldLabel}>Select Farm *</Text>
            <ChipGroup
              options={farms.map((f) => ({ label: f.name, value: String(f.id) }))}
              value={animalFarmId}
              onChange={setAnimalFarmId}
            />
          </View>
        ) : null}
        <Input label="Animal Name" placeholder="e.g. Bessie" value={animalName} onChangeText={setAnimalName} />
        <Input label="Tag Number" placeholder="e.g. ET-1042" value={animalTag} onChangeText={setAnimalTag} />
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.fieldLabel}>Species *</Text>
          <ChipGroup
            options={SPECIES_OPTIONS.filter((s) => s.value !== 'all')}
            value={animalSpecies}
            onChange={setAnimalSpecies}
          />
        </View>
        <Input label="Breed" placeholder="e.g. Holstein Friesian" value={animalBreed} onChangeText={setAnimalBreed} />
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.fieldLabel}>Sex</Text>
          <ChipGroup
            options={[
              { label: 'Female', value: 'female' },
              { label: 'Male', value: 'male' },
            ]}
            value={animalSex}
            onChange={setAnimalSex}
          />
        </View>
        <Input label="Weight (kg)" placeholder="e.g. 420" keyboardType="numeric" value={animalWeight} onChangeText={setAnimalWeight} />
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.fieldLabel}>Status</Text>
          <ChipGroup
            options={STATUS_OPTIONS.filter((s) => s.value !== 'all')}
            value={animalStatus}
            onChange={setAnimalStatus}
          />
        </View>
        <Input label="Notes" multiline placeholder="Medical history or markings" value={animalNotes} onChangeText={setAnimalNotes} />
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <Button label="Cancel" variant="ghost" onPress={() => setAnimalModalOpen(false)} />
          <Button label={editingAnimal ? 'Save Changes' : 'Register'} onPress={saveAnimal} />
        </View>
      </ModalSheet>

      {/* Animal Detail Modal */}
      <ModalSheet
        visible={!!selectedAnimal}
        title={
          selectedAnimal
            ? selectedAnimal.name || selectedAnimal.tag_id || `${selectedAnimal.species} #${selectedAnimal.id}`
            : ''
        }
        subtitle={
          selectedAnimal
            ? `${selectedAnimal.species.toUpperCase()}${selectedAnimal.breed ? ` • ${selectedAnimal.breed}` : ''}`
            : ''
        }
        width={720}
        onClose={() => setSelectedAnimal(null)}
      >
        {selectedAnimal ? (
          <View style={{ gap: 16 }}>
            <ChipGroup
              options={[
                { label: 'Overview', value: 'info' },
                { label: `Health (${healthRecords.length})`, value: 'health' },
                { label: `Feed (${feedRecords.length})`, value: 'feed' },
                { label: `Breeding (${breedingRecords.length})`, value: 'breeding' },
              ]}
              value={detailTab}
              onChange={(v) => setDetailTab(v as typeof detailTab)}
            />

            {detailTab === 'info' ? (
              <View style={{ gap: 12 }}>
                <View style={styles.detailGrid}>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Tag ID</Text>
                    <Text style={styles.detailVal}>{selectedAnimal.tag_id || '—'}</Text>
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Farm</Text>
                    <Text style={styles.detailVal}>{selectedAnimal.farm_name || `#${selectedAnimal.farm_id}`}</Text>
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Sex</Text>
                    <Text style={styles.detailVal}>{selectedAnimal.sex || '—'}</Text>
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Weight</Text>
                    <Text style={styles.detailVal}>
                      {selectedAnimal.weight_kg ? `${selectedAnimal.weight_kg} kg` : '—'}
                    </Text>
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Status</Text>
                    <StatusPill label={selectedAnimal.status} />
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Registered</Text>
                    <Text style={styles.detailVal}>{formatDate(selectedAnimal.created_at)}</Text>
                  </View>
                </View>
                {selectedAnimal.notes ? (
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Notes</Text>
                    <Text style={styles.detailVal}>{selectedAnimal.notes}</Text>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                  <Button
                    label="Edit Animal"
                    variant="outline"
                    icon="create-outline"
                    onPress={() => openAnimalModal(selectedAnimal)}
                  />
                  {onAskAiAboutAnimal ? (
                    <Button
                      label="Consult AI About Animal"
                      icon="sparkles-outline"
                      onPress={() => {
                        const a = selectedAnimal;
                        setSelectedAnimal(null);
                        onAskAiAboutAnimal(a);
                      }}
                    />
                  ) : null}
                  <Button
                    label="Delete"
                    variant="danger"
                    icon="trash-outline"
                    onPress={() => deleteAnimal(selectedAnimal.id)}
                  />
                </View>
              </View>
            ) : recordsLoading ? (
              <LoadingState message="Loading records..." />
            ) : detailTab === 'health' ? (
              <View style={{ gap: 14 }}>
                <Card style={styles.subForm}>
                  <Text style={styles.subFormTitle}>Add Health Note</Text>
                  <ChipGroup
                    options={[
                      { label: 'Vaccination', value: 'vaccination' },
                      { label: 'Treatment', value: 'treatment' },
                      { label: 'Checkup', value: 'checkup' },
                      { label: 'Illness', value: 'illness' },
                    ]}
                    value={healthType}
                    onChange={setHealthType}
                  />
                  <Input label="Description *" placeholder="Symptoms, vaccine, or findings" value={healthDesc} onChangeText={setHealthDesc} />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Input containerStyle={{ flex: 1 }} label="Medication" placeholder="Optional" value={healthMed} onChangeText={setHealthMed} />
                    <Input containerStyle={{ flex: 1 }} label="Next Visit Date" placeholder="2026-12-30" value={healthDue} onChangeText={setHealthDue} />
                  </View>
                  <Button label="Save Health Note" size="sm" onPress={addHealthRecord} />
                </Card>
                {healthRecords.length === 0 ? (
                  <EmptyState icon="medkit-outline" title="No health records yet" />
                ) : (
                  healthRecords.map((r) => (
                    <View key={r.id} style={styles.recordItem}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <StatusPill label={r.record_type} />
                        <Text style={styles.recordDate}>{formatDate(r.record_date)}</Text>
                      </View>
                      <Text style={styles.recordTitle}>{r.description}</Text>
                      {r.medication ? <Text style={styles.recordMeta}>Medication: {r.medication}</Text> : null}
                      {r.next_due_date ? <Text style={styles.recordMeta}>Next due: {formatDate(r.next_due_date)}</Text> : null}
                    </View>
                  ))
                )}
              </View>
            ) : detailTab === 'feed' ? (
              <View style={{ gap: 14 }}>
                <Card style={styles.subForm}>
                  <Text style={styles.subFormTitle}>Add Feeding Note</Text>
                  <Input label="Feed Type *" placeholder="e.g. Alfalfa Hay + Concentrates" value={feedType} onChangeText={setFeedType} />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Input containerStyle={{ flex: 1 }} label="Amount (kg)" keyboardType="numeric" placeholder="e.g. 8.5" value={feedQty} onChangeText={setFeedQty} />
                    <Input containerStyle={{ flex: 1 }} label="Schedule" placeholder="e.g. Twice daily" value={feedFreq} onChangeText={setFeedFreq} />
                  </View>
                  <Button label="Save Feeding Note" size="sm" onPress={addFeedRecord} />
                </Card>
                {feedRecords.length === 0 ? (
                  <EmptyState icon="nutrition-outline" title="No feed logs yet" />
                ) : (
                  feedRecords.map((r) => (
                    <View key={r.id} style={styles.recordItem}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={styles.recordTitle}>{r.feed_type}</Text>
                        <Text style={styles.recordDate}>{formatDate(r.feed_date)}</Text>
                      </View>
                      <Text style={styles.recordMeta}>
                        {r.quantity_kg ? `${r.quantity_kg} kg` : ''} {r.frequency ? `• ${r.frequency}` : ''}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                <Card style={styles.subForm}>
                  <Text style={styles.subFormTitle}>Add Breeding Note</Text>
                  <ChipGroup
                    options={[
                      { label: 'Natural', value: 'natural' },
                      { label: 'Assisted Breeding', value: 'artificial_insemination' },
                    ]}
                    value={breedMethod}
                    onChange={setBreedMethod}
                  />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Input containerStyle={{ flex: 1 }} label="Breeding Date *" placeholder="2026-12-05" value={breedDate} onChangeText={setBreedDate} />
                    <Input containerStyle={{ flex: 1 }} label="Expected Birth" placeholder="2027-09-10" value={breedExpected} onChangeText={setBreedExpected} />
                  </View>
                  <Input label="Notes" placeholder="Sire tag or observations" value={breedNotes} onChangeText={setBreedNotes} />
                  <Button label="Save Breeding Note" size="sm" onPress={addBreedingRecord} />
                </Card>
                {breedingRecords.length === 0 ? (
                  <EmptyState icon="heart-outline" title="No breeding records yet" />
                ) : (
                  breedingRecords.map((r) => (
                    <View key={r.id} style={styles.recordItem}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <StatusPill label={r.outcome || 'pending'} />
                        <Text style={styles.recordDate}>{formatDate(r.breeding_date)}</Text>
                      </View>
                      <Text style={styles.recordTitle}>Method: {(r.method || 'natural').replace(/_/g, ' ')}</Text>
                      {r.expected_birth ? (
                        <Text style={styles.recordMeta}>Expected birth: {formatDate(r.expected_birth)}</Text>
                      ) : null}
                      {r.notes ? <Text style={styles.recordMeta}>{r.notes}</Text> : null}
                    </View>
                  ))
                )}
              </View>
            )}
          </View>
        ) : null}
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    paddingBottom: 32,
  },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.sm,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  segBtnActive: {
    backgroundColor: colors.primaryMid,
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  segTextActive: {
    color: '#FFFFFF',
  },
  filterCard: {
    padding: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  farmCard: {
    flex: 1,
    minWidth: 290,
    maxWidth: 440,
    gap: 12,
  },
  animalCard: {
    flex: 1,
    minWidth: 290,
    maxWidth: 420,
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  farmBadge: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  animalBadge: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  cardSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  notesText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  detailBox: {
    flex: 1,
    minWidth: 140,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  detailVal: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  subForm: {
    backgroundColor: colors.surfaceMuted,
    gap: 8,
  },
  subFormTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  recordItem: {
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  recordTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  recordDate: {
    fontSize: 12,
    color: colors.textMuted,
  },
  recordMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});
