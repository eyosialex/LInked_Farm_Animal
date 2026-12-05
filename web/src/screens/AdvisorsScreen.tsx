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
import { api, parseJsonList } from '../services/api';
import {
  Advisor,
  AdvisorBooking,
  AdvisorReview,
  Animal,
  BookingMessage,
  FeedRecord,
  HealthRecord,
} from '../types/api';
import {
  AvatarCircle,
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorBanner,
  formatCurrency,
  formatDate,
  Input,
  LoadingState,
  ModalSheet,
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

export function AdvisorsScreen({ onRequireAuth }: { onRequireAuth: () => void }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdvisor = user?.role === 'advisor';

  const [tab, setTab] = useState<'directory' | 'bookings' | 'my_profile'>(
    isAdvisor ? 'bookings' : 'directory'
  );
  const [bookingFilter, setBookingFilter] = useState<string>('all');
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [bookings, setBookings] = useState<AdvisorBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [specSearch, setSpecSearch] = useState('');
  const [locSearch, setLocSearch] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  // Advisor detail
  const [selectedAdvisor, setSelectedAdvisor] = useState<Advisor | null>(null);
  const [advisorReviews, setAdvisorReviews] = useState<AdvisorReview[]>([]);

  // Booking modal
  const [bookTarget, setBookTarget] = useState<Advisor | null>(null);
  const [farmerAnimals, setFarmerAnimals] = useState<Animal[]>([]);
  const [selectedAnimalId, setSelectedAnimalId] = useState<string>('none');
  const [grantAccessOnBook, setGrantAccessOnBook] = useState<boolean>(true);
  const [bookingType, setBookingType] = useState<'online' | 'in_person'>('online');
  const [issueDesc, setIssueDesc] = useState('');
  const [farmLoc, setFarmLoc] = useState('');
  const [prefDate, setPrefDate] = useState(new Date().toISOString().slice(0, 10));
  const [prefTime, setPrefTime] = useState('10:00');
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Animal status check-in modal (Advisor asks / Farmer grants access & replies)
  const [statusBooking, setStatusBooking] = useState<AdvisorBooking | null>(null);
  const [statusMessages, setStatusMessages] = useState<BookingMessage[]>([]);
  const [statusAnimal, setStatusAnimal] = useState<{
    id: number;
    name?: string | null;
    tag_id?: string | null;
    species?: string | null;
    breed?: string | null;
    status?: string | null;
    weight_kg?: number | string | null;
  } | null>(null);
  const [statusAccessState, setStatusAccessState] = useState<string>('none');
  const [statusHealthRecords, setStatusHealthRecords] = useState<HealthRecord[]>([]);
  const [statusFeedRecords, setStatusFeedRecords] = useState<FeedRecord[]>([]);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusInput, setStatusInput] = useState('');
  const [farmerReplyStatus, setFarmerReplyStatus] = useState('sick');
  const [sendingStatusMsg, setSendingStatusMsg] = useState(false);

  // Visit report modal (advisor)
  const [reportBooking, setReportBooking] = useState<AdvisorBooking | null>(null);
  const [observations, setObservations] = useState('');
  const [assessment, setAssessment] = useState('');
  const [recommendations, setRecommendations] = useState('');

  // Review modal (farmer)
  const [reviewBooking, setReviewBooking] = useState<AdvisorBooking | null>(null);
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewText, setReviewText] = useState('');

  // Advisor profile editor
  const [mySpec, setMySpec] = useState('');
  const [myExp, setMyExp] = useState('');
  const [myLoc, setMyLoc] = useState('');
  const [myServiceArea, setMyServiceArea] = useState('');
  const [myOnlineFee, setMyOnlineFee] = useState('');
  const [myInPersonFee, setMyInPersonFee] = useState('');
  const [myBio, setMyBio] = useState('');

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.advisors.list({
        specialization: specSearch.trim() || undefined,
        location: locSearch.trim() || undefined,
        verified: verifiedOnly,
      });
      setAdvisors(res.advisors);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load advisors');
    } finally {
      setLoading(false);
    }
  }, [specSearch, locSearch, verifiedOnly]);

  const loadBookings = useCallback(async () => {
    if (!user || (user.role !== 'farmer' && user.role !== 'advisor')) return;
    try {
      const res = await api.advisors.bookings.list();
      setBookings(res.bookings);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to load bookings', 'error');
    }
  }, [user, showToast]);

  const loadMyAdvisorProfile = useCallback(async () => {
    if (!user || user.role !== 'advisor') return;
    try {
      const res = await api.advisors.myProfile();
      const a = res.advisor;
      setMySpec(a.specialization || '');
      setMyExp(a.experience_years ? String(a.experience_years) : '');
      setMyLoc(a.location || '');
      setMyServiceArea(a.service_area || '');
      setMyOnlineFee(a.online_fee ? String(a.online_fee) : '');
      setMyInPersonFee(a.in_person_fee ? String(a.in_person_fee) : '');
      setMyBio(a.bio || '');
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (isAdvisor) {
      if (tab === 'directory') setTab('bookings');
    } else if (tab === 'my_profile') {
      setTab('directory');
    }
  }, [isAdvisor, tab]);

  useEffect(() => {
    if (!isAdvisor) {
      loadDirectory();
    }
  }, [isAdvisor, loadDirectory]);

  useEffect(() => {
    if (tab === 'bookings') {
      setLoading(true);
      loadBookings().finally(() => setLoading(false));
    }
    if (tab === 'my_profile') loadMyAdvisorProfile();
  }, [tab, loadBookings, loadMyAdvisorProfile]);

  const openAdvisorDetail = async (adv: Advisor) => {
    setSelectedAdvisor(adv);
    setAdvisorReviews([]);
    try {
      const res = await api.advisors.get(adv.id);
      setSelectedAdvisor(res.advisor);
      setAdvisorReviews(res.reviews);
    } catch {
      // keep summary
    }
  };

  const startBooking = (adv: Advisor) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (user.role !== 'farmer') {
      showToast('Only Farmer accounts can book advisor consultations', 'info');
      return;
    }
    setBookTarget(adv);
    setBookingType('online');
    setSelectedAnimalId('none');
    setGrantAccessOnBook(true);
    setIssueDesc('');
    setFarmLoc('');
    api.animals
      .list()
      .then((res) => setFarmerAnimals(res.animals))
      .catch(() => setFarmerAnimals([]));
  };

  const submitBooking = async () => {
    if (!bookTarget || !issueDesc.trim()) {
      showToast('Please describe the animal or farm issue', 'error');
      return;
    }
    setSubmittingBooking(true);
    try {
      const fee =
        bookingType === 'online'
          ? Number(bookTarget.online_fee || 0)
          : Number(bookTarget.in_person_fee || 0);
      await api.advisors.bookings.create({
        advisor_id: bookTarget.id,
        booking_type: bookingType,
        animal_id: selectedAnimalId !== 'none' ? Number(selectedAnimalId) : null,
        grant_animal_access: selectedAnimalId !== 'none' ? grantAccessOnBook : false,
        issue_description: issueDesc.trim(),
        farm_location: farmLoc.trim() || null,
        preferred_date: prefDate.trim() || null,
        preferred_time: prefTime.trim() || null,
        fee,
      });
      setBookTarget(null);
      setSelectedAdvisor(null);
      showToast('Booking request sent!', 'success');
      setTab('bookings');
      loadBookings();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to create booking', 'error');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const openStatusModal = async (booking: AdvisorBooking) => {
    setStatusBooking(booking);
    setStatusInput('');
    setFarmerReplyStatus(booking.animal_status || 'sick');
    setStatusAccessState(booking.animal_access_status || 'none');
    setStatusHealthRecords([]);
    setStatusFeedRecords([]);
    setStatusLoading(true);
    try {
      const [msgRes, detailRes] = await Promise.all([
        api.advisors.bookings.messages(booking.id),
        api.advisors.bookings.animalStatus(booking.id),
      ]);
      setStatusMessages(msgRes.messages);
      setStatusAccessState(detailRes.access_status);
      setStatusAnimal(detailRes.animal || msgRes.animal);
      setStatusHealthRecords(detailRes.health_records);
      setStatusFeedRecords(detailRes.feed_records);
      if ((detailRes.animal || msgRes.animal)?.status) {
        setFarmerReplyStatus((detailRes.animal || msgRes.animal)?.status || 'sick');
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to load animal status', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const sendStatusQuestionOrReply = async (presetText?: string, grantDecision = true) => {
    if (!statusBooking) return;
    const text = (presetText ?? statusInput).trim();
    if (isAdvisor && !text) {
      showToast('Enter a question or access request for the farmer', 'error');
      return;
    }
    setSendingStatusMsg(true);
    try {
      if (isAdvisor) {
        await api.advisors.bookings.askStatus(statusBooking.id, text);
        showToast('Animal status access request sent to farmer', 'success');
      } else {
        await api.advisors.bookings.replyStatus(statusBooking.id, {
          message:
            text ||
            (grantDecision
              ? `Granted access to animal status (${farmerReplyStatus}).`
              : 'Declined animal status access.'),
          animal_status: grantDecision ? farmerReplyStatus : undefined,
          grant_access: grantDecision,
        });
        showToast(
          grantDecision ? 'Permission granted & animal status sent' : 'Access declined',
          grantDecision ? 'success' : 'info'
        );
      }
      setStatusInput('');
      const [msgRes, detailRes] = await Promise.all([
        api.advisors.bookings.messages(statusBooking.id),
        api.advisors.bookings.animalStatus(statusBooking.id),
      ]);
      setStatusMessages(msgRes.messages);
      setStatusAccessState(detailRes.access_status);
      setStatusAnimal(detailRes.animal || msgRes.animal);
      setStatusHealthRecords(detailRes.health_records);
      setStatusFeedRecords(detailRes.feed_records);
      loadBookings();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to send update', 'error');
    } finally {
      setSendingStatusMsg(false);
    }
  };

  const updateBookingStatus = async (id: number, status: string) => {
    try {
      await api.advisors.bookings.updateStatus(id, status);
      showToast(`Booking marked ${status}`, 'success');
      loadBookings();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update status', 'error');
    }
  };

  const submitVisitReport = async () => {
    if (!reportBooking || !observations.trim()) {
      showToast('Observations are required', 'error');
      return;
    }
    try {
      await api.advisors.bookings.submitReport(reportBooking.id, {
        observations: observations.trim(),
        assessment: assessment.trim() || undefined,
        recommendations: recommendations.trim() || undefined,
      });
      setReportBooking(null);
      setObservations('');
      setAssessment('');
      setRecommendations('');
      showToast('Visit report submitted & booking completed', 'success');
      loadBookings();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to submit report', 'error');
    }
  };

  const submitReview = async () => {
    if (!reviewBooking) return;
    try {
      await api.advisors.bookings.submitReview(reviewBooking.id, {
        rating: Number(reviewRating) || 5,
        review_text: reviewText.trim() || undefined,
      });
      setReviewBooking(null);
      setReviewText('');
      showToast('Thank you for your review!', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to submit review', 'error');
    }
  };

  const saveMyAdvisorProfile = async () => {
    try {
      await api.advisors.updateMyProfile({
        specialization: mySpec.trim() || null,
        experience_years: myExp ? Number(myExp) : 0,
        location: myLoc.trim() || null,
        service_area: myServiceArea.trim() || null,
        online_fee: myOnlineFee ? Number(myOnlineFee) : 0,
        in_person_fee: myInPersonFee ? Number(myInPersonFee) : 0,
        bio: myBio.trim() || null,
      });
      showToast('Advisor profile updated', 'success');
      loadDirectory();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update profile', 'error');
    }
  };

  const filteredBookings =
    bookingFilter === 'all'
      ? bookings
      : bookings.filter((b) => b.status === bookingFilter);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.toolbar}>
        <ChipGroup
          options={
            isAdvisor
              ? [
                  { label: `Visits & Requests (${bookings.length})`, value: 'bookings' },
                  { label: 'My Profile', value: 'my_profile' },
                ]
              : [
                  { label: 'Find Advisors', value: 'directory' },
                  ...(user?.role === 'farmer' ? [{ label: 'My Visits', value: 'bookings' }] : []),
                ]
          }
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
        />
      </View>

      {tab === 'directory' && !isAdvisor ? (
        <>
          <Card style={styles.filterCard}>
            <View style={styles.filterRow}>
              <Input
                containerStyle={{ flex: 1, minWidth: 200, marginBottom: 0 }}
                icon="search-outline"
                placeholder="Specialization (e.g. Cattle Vet, Poultry)"
                value={specSearch}
                onChangeText={setSpecSearch}
                onSubmitEditing={loadDirectory}
              />
              <Input
                containerStyle={{ flex: 1, minWidth: 180, marginBottom: 0 }}
                icon="location-outline"
                placeholder="Location"
                value={locSearch}
                onChangeText={setLocSearch}
                onSubmitEditing={loadDirectory}
              />
              <Pressable
                onPress={() => setVerifiedOnly((v) => !v)}
                style={[styles.verifiedToggle, verifiedOnly && styles.verifiedToggleActive]}
              >
                <Ionicons
                  name={verifiedOnly ? 'checkmark-circle' : 'ellipse-outline'}
                  size={16}
                  color={verifiedOnly ? '#FFFFFF' : colors.textSecondary}
                />
                <Text style={[styles.verifiedText, verifiedOnly && { color: '#FFFFFF' }]}>
                  Verified Only
                </Text>
              </Pressable>
              <Button label="Search" icon="search" onPress={loadDirectory} />
            </View>
          </Card>

          <ErrorBanner message={error} onRetry={loadDirectory} />

          {loading ? (
            <LoadingState message="Loading advisors..." />
          ) : advisors.length === 0 ? (
            <EmptyState
              icon="medkit-outline"
              title="No advisors found"
              subtitle="Try clearing your filters or check back as new veterinary advisors register."
            />
          ) : (
            <View style={styles.grid}>
              {advisors.map((adv) => {
                const langs = parseJsonList(adv.languages);
                return (
                  <Card
                    key={adv.id}
                    onPress={() => openAdvisorDetail(adv)}
                    style={styles.advisorCard}
                  >
                    <View style={styles.cardHeader}>
                      <AvatarCircle name={adv.full_name} size={48} />
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.cardTitle}>{adv.full_name}</Text>
                          {adv.is_verified ? (
                            <Ionicons name="checkmark-circle" size={16} color={colors.primaryMid} />
                          ) : null}
                        </View>
                        <Text style={styles.cardSub}>
                          {adv.specialization || 'Livestock & Veterinary Advisor'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.metaRow}>
                      <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={13} color={colors.accent} />
                        <Text style={styles.ratingText}>
                          {Number(adv.rating || 0).toFixed(1)} ({adv.review_count || 0})
                        </Text>
                      </View>
                      {adv.location ? (
                        <Text style={styles.metaText}>
                          <Ionicons name="location-outline" size={12} /> {adv.location}
                        </Text>
                      ) : null}
                      {adv.experience_years ? (
                        <Text style={styles.metaText}>{adv.experience_years} yrs exp</Text>
                      ) : null}
                    </View>

                    {adv.bio ? (
                      <Text style={styles.bioText} numberOfLines={2}>
                        {adv.bio}
                      </Text>
                    ) : null}

                    {langs.length > 0 ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {langs.map((l) => (
                          <View key={l} style={styles.langChip}>
                            <Text style={styles.langText}>{l}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <View style={styles.feeBar}>
                      <View>
                        <Text style={styles.feeLabel}>Online / In-Person</Text>
                        <Text style={styles.feeValue}>
                          {formatCurrency(adv.online_fee)} / {formatCurrency(adv.in_person_fee)}
                        </Text>
                      </View>
                      <Button
                        label="Book Visit"
                        size="sm"
                        onPress={() => startBooking(adv)}
                      />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </>
      ) : tab === 'bookings' ? (
        <View style={{ gap: 14 }}>
          {isAdvisor ? (
            <ChipGroup
              options={[
                { label: 'All', value: 'all' },
                { label: `Pending (${bookings.filter((b) => b.status === 'pending').length})`, value: 'pending' },
                { label: `Confirmed (${bookings.filter((b) => b.status === 'confirmed').length})`, value: 'confirmed' },
                { label: `Completed (${bookings.filter((b) => b.status === 'completed').length})`, value: 'completed' },
              ]}
              value={bookingFilter}
              onChange={setBookingFilter}
            />
          ) : null}

          {loading ? (
            <LoadingState message="Loading visits..." />
          ) : filteredBookings.length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title="No visits found"
              subtitle={
                isAdvisor
                  ? 'Farmer consultation requests will appear here.'
                  : 'Your booked visits with vets and advisors will appear here.'
              }
            />
          ) : (
            <View style={styles.grid}>
              {filteredBookings.map((b) => (
              <Card key={b.id} style={styles.bookingCard}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {user?.role === 'advisor'
                        ? `Farmer: ${b.farmer_name || `#${b.farmer_id}`}`
                        : `Advisor: ${b.advisor_name || `#${b.advisor_id}`}`}
                    </Text>
                    <Text style={styles.cardSub}>
                      {b.booking_type.replace(/_/g, ' ').toUpperCase()} • {formatDate(b.preferred_date)} {b.preferred_time || ''}
                    </Text>
                  </View>
                  <StatusPill label={b.status} />
                </View>

                {b.animal_species ? (
                  <View style={styles.animalBanner}>
                    <Ionicons name="paw-outline" size={15} color={colors.primaryMid} />
                    <Text style={styles.animalBannerText}>
                      Animal to treat: {b.animal_name || b.animal_tag_id || b.animal_species} ({b.animal_species}
                      {b.animal_breed ? ` • ${b.animal_breed}` : ''})
                    </Text>
                    {b.animal_access_status === 'granted' && b.animal_status ? (
                      <StatusPill label={b.animal_status} />
                    ) : b.animal_access_status === 'requested' ? (
                      <StatusPill label="Access Requested" status="pending" />
                    ) : !isAdvisor && b.animal_status ? (
                      <StatusPill label={b.animal_status} />
                    ) : null}
                  </View>
                ) : null}

                {b.issue_description ? (
                  <Text style={styles.bioText}>{b.issue_description}</Text>
                ) : null}
                {b.farm_location ? (
                  <Text style={styles.metaText}>Location: {b.farm_location}</Text>
                ) : null}
                {b.fee !== null && b.fee !== undefined ? (
                  <Text style={styles.feeValue}>Fee: {formatCurrency(b.fee)}</Text>
                ) : null}

                {b.latest_message ? (
                  <Pressable onPress={() => openStatusModal(b)} style={styles.latestMsgBox}>
                    <Text style={styles.latestMsgRole}>
                      {b.latest_message_role === 'advisor'
                        ? 'Advisor asked for animal status:'
                        : 'Farmer animal status update:'}
                    </Text>
                    <Text style={styles.latestMsgText} numberOfLines={2}>
                      {b.latest_message}
                    </Text>
                  </Pressable>
                ) : null}

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  <Button
                    label={
                      isAdvisor
                        ? b.animal_access_status === 'granted'
                          ? 'View Animal Status'
                          : 'Ask Status Access'
                        : b.animal_access_status === 'requested'
                          ? 'Grant Access & Send Status'
                          : 'Animal Status'
                    }
                    size="sm"
                    variant={
                      !isAdvisor && b.animal_access_status === 'requested' ? 'primary' : 'outline'
                    }
                    icon={
                      isAdvisor && b.animal_access_status === 'granted'
                        ? 'paw-outline'
                        : 'chatbubble-ellipses-outline'
                    }
                    onPress={() => openStatusModal(b)}
                  />
                  {user?.role === 'advisor' && b.status === 'pending' ? (
                    <>
                      <Button
                        label="Confirm"
                        size="sm"
                        onPress={() => updateBookingStatus(b.id, 'confirmed')}
                      />
                      <Button
                        label="Decline"
                        size="sm"
                        variant="danger"
                        onPress={() => updateBookingStatus(b.id, 'cancelled')}
                      />
                    </>
                  ) : null}
                  {user?.role === 'advisor' &&
                  (b.status === 'confirmed' || b.status === 'in_progress') ? (
                    <Button
                      label="Submit Visit Report"
                      size="sm"
                      variant="secondary"
                      onPress={() => setReportBooking(b)}
                    />
                  ) : null}
                  {user?.role === 'farmer' && b.status === 'completed' ? (
                    <Button
                      label="Leave Review"
                      size="sm"
                      variant="outline"
                      icon="star-outline"
                      onPress={() => setReviewBooking(b)}
                    />
                  ) : null}
                </View>
              </Card>
            ))}
          </View>
          )}
        </View>
      ) : (
        <Card style={{ maxWidth: 680 }}>
          <Text style={[styles.cardTitle, { marginBottom: 14 }]}>My Advisor Profile</Text>
          <Input label="Specialization" value={mySpec} onChangeText={setMySpec} placeholder="e.g. Large Animal Veterinarian" />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Input containerStyle={{ flex: 1 }} label="Years Experience" keyboardType="numeric" value={myExp} onChangeText={setMyExp} />
            <Input containerStyle={{ flex: 1 }} label="Location" value={myLoc} onChangeText={setMyLoc} />
          </View>
          <Input label="Service Area" value={myServiceArea} onChangeText={setMyServiceArea} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Input containerStyle={{ flex: 1 }} label="Online Fee ($)" keyboardType="numeric" value={myOnlineFee} onChangeText={setMyOnlineFee} />
            <Input containerStyle={{ flex: 1 }} label="In-Person Fee ($)" keyboardType="numeric" value={myInPersonFee} onChangeText={setMyInPersonFee} />
          </View>
          <Input label="Bio" multiline value={myBio} onChangeText={setMyBio} />
          <Button label="Save Profile" onPress={saveMyAdvisorProfile} />
        </Card>
      )}

      {/* Advisor Detail Modal */}
      <ModalSheet
        visible={!!selectedAdvisor}
        title={selectedAdvisor?.full_name || ''}
        subtitle={selectedAdvisor?.specialization || 'Veterinary & Farm Advisor'}
        onClose={() => setSelectedAdvisor(null)}
      >
        {selectedAdvisor ? (
          <View style={{ gap: 14 }}>
            <Text style={styles.bioText}>
              {selectedAdvisor.bio || 'Experienced agricultural & livestock advisor.'}
            </Text>
            <View style={styles.feeBar}>
              <Text style={styles.feeValue}>
                Online: {formatCurrency(selectedAdvisor.online_fee)} • In-Person:{' '}
                {formatCurrency(selectedAdvisor.in_person_fee)}
              </Text>
              <Button label="Book Now" size="sm" onPress={() => startBooking(selectedAdvisor)} />
            </View>
            <Text style={styles.cardTitle}>Verified Farmer Reviews</Text>
            {advisorReviews.length === 0 ? (
              <Text style={styles.metaText}>No reviews yet.</Text>
            ) : (
              advisorReviews.map((rev) => (
                <Card key={rev.id} style={{ padding: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.cardTitle}>{rev.farmer_name || 'Farmer'}</Text>
                    <Text style={styles.ratingText}>★ {rev.rating}/5</Text>
                  </View>
                  {rev.review_text ? <Text style={styles.bioText}>{rev.review_text}</Text> : null}
                </Card>
              ))
            )}
          </View>
        ) : null}
      </ModalSheet>

      {/* Book Advisor Modal */}
      <ModalSheet
        visible={!!bookTarget}
        title={`Book ${bookTarget?.full_name || 'Advisor'}`}
        onClose={() => setBookTarget(null)}
      >
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.metaText}>Consultation Type</Text>
          <ChipGroup
            options={[
              { label: `Online (${formatCurrency(bookTarget?.online_fee)})`, value: 'online' },
              { label: `In-Person (${formatCurrency(bookTarget?.in_person_fee)})`, value: 'in_person' },
            ]}
            value={bookingType}
            onChange={(v) => setBookingType(v as 'online' | 'in_person')}
          />
        </View>
        <View style={{ marginBottom: 12, gap: 8 }}>
          <Text style={styles.metaText}>Select Animal to Be Treated</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pressable
              onPress={() => setSelectedAnimalId('none')}
              style={[
                styles.animalSelectCard,
                selectedAnimalId === 'none' && styles.animalSelectCardActive,
              ]}
            >
              <Text
                style={[
                  styles.animalSelectTitle,
                  selectedAnimalId === 'none' && { color: colors.primary },
                ]}
              >
                General Farm Visit
              </Text>
              <Text style={styles.animalSelectSub}>No specific animal</Text>
            </Pressable>
            {farmerAnimals.map((a) => {
              const selected = selectedAnimalId === String(a.id);
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setSelectedAnimalId(String(a.id))}
                  style={[
                    styles.animalSelectCard,
                    selected && styles.animalSelectCardActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.animalSelectTitle,
                      selected && { color: colors.primary },
                    ]}
                  >
                    {a.name || a.tag_id || a.species}
                  </Text>
                  <Text style={styles.animalSelectSub}>
                    {a.species} • {a.status}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {farmerAnimals.length === 0 ? (
            <Text style={styles.cardSub}>
              No registered animals yet. You can add animals in My Animals or book a general visit.
            </Text>
          ) : null}

          {selectedAnimalId !== 'none' ? (
            <View style={styles.permissionBox}>
              <Text style={styles.msgSender}>Animal Status Access Permission</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Pressable
                  onPress={() => setGrantAccessOnBook(true)}
                  style={[
                    styles.permOption,
                    grantAccessOnBook && styles.permOptionActive,
                  ]}
                >
                  <Ionicons
                    name={grantAccessOnBook ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={grantAccessOnBook ? colors.primary : colors.textMuted}
                  />
                  <Text style={styles.permText}>Give Permission Now</Text>
                </Pressable>
                <Pressable
                  onPress={() => setGrantAccessOnBook(false)}
                  style={[
                    styles.permOption,
                    !grantAccessOnBook && styles.permOptionActive,
                  ]}
                >
                  <Ionicons
                    name={!grantAccessOnBook ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={!grantAccessOnBook ? colors.primary : colors.textMuted}
                  />
                  <Text style={styles.permText}>Advisor Must Ask Permission</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
        <Input label="Issue Description *" multiline placeholder="Describe symptoms or what needs treatment..." value={issueDesc} onChangeText={setIssueDesc} />
        <Input label="Farm Location" placeholder="Address or area" value={farmLoc} onChangeText={setFarmLoc} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input containerStyle={{ flex: 1 }} label="Preferred Date" placeholder="YYYY-MM-DD" value={prefDate} onChangeText={setPrefDate} />
          <Input containerStyle={{ flex: 1 }} label="Preferred Time" placeholder="10:00" value={prefTime} onChangeText={setPrefTime} />
        </View>
        <Button label="Confirm Booking Request" loading={submittingBooking} onPress={submitBooking} />
      </ModalSheet>

      {/* Visit Report Modal */}
      <ModalSheet
        visible={!!reportBooking}
        title="Submit Visit Report"
        onClose={() => setReportBooking(null)}
      >
        <Input label="Observations *" multiline value={observations} onChangeText={setObservations} />
        <Input label="Assessment" multiline value={assessment} onChangeText={setAssessment} />
        <Input label="Recommendations" multiline value={recommendations} onChangeText={setRecommendations} />
        <Button label="Submit & Complete Booking" onPress={submitVisitReport} />
      </ModalSheet>

      {/* Review Modal */}
      <ModalSheet
        visible={!!reviewBooking}
        title="Rate Your Advisor"
        onClose={() => setReviewBooking(null)}
      >
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.metaText}>Rating (1 - 5)</Text>
          <ChipGroup
            options={['5', '4', '3', '2', '1'].map((n) => ({ label: `${n} ★`, value: n }))}
            value={reviewRating}
            onChange={setReviewRating}
          />
        </View>
        <Input label="Review Comments" multiline value={reviewText} onChangeText={setReviewText} />
        <Button label="Submit Review" onPress={submitReview} />
      </ModalSheet>

      {/* Animal Status Access & Check-In Modal */}
      <ModalSheet
        visible={!!statusBooking}
        title={
          isAdvisor
            ? statusAccessState === 'granted'
              ? 'Animal Status & Health Access'
              : 'Request Animal Status Access'
            : 'Share Animal Status with Advisor'
        }
        subtitle={
          statusBooking
            ? isAdvisor
              ? `Request #${statusBooking.id} • ${statusBooking.farmer_name || 'Farmer'}`
              : `Request #${statusBooking.id} • ${statusBooking.advisor_name || 'Advisor'}`
            : ''
        }
        width={640}
        onClose={() => setStatusBooking(null)}
      >
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={styles.metaText}>Animal Status Access</Text>
            <StatusPill
              label={
                statusAccessState === 'granted'
                  ? 'Access Granted'
                  : statusAccessState === 'requested'
                    ? 'Waiting Farmer Approval'
                    : 'Not Requested'
              }
              status={
                statusAccessState === 'granted'
                  ? 'active'
                  : statusAccessState === 'requested'
                    ? 'pending'
                    : 'none'
              }
            />
          </View>

          {statusAnimal && (!isAdvisor || statusAccessState === 'granted') ? (
            <View style={{ gap: 10 }}>
              <View style={styles.animalBanner}>
                <Ionicons name="paw" size={16} color={colors.primaryMid} />
                <Text style={styles.animalBannerText}>
                  {statusAnimal.name || statusAnimal.tag_id || statusAnimal.species} •{' '}
                  {statusAnimal.species}
                  {statusAnimal.breed ? ` (${statusAnimal.breed})` : ''}
                  {statusAnimal.weight_kg ? ` • ${statusAnimal.weight_kg} kg` : ''}
                </Text>
                {statusAnimal.status ? <StatusPill label={statusAnimal.status} /> : null}
              </View>

              {statusHealthRecords.length > 0 ? (
                <Card style={{ padding: 12, gap: 6 }}>
                  <Text style={styles.msgSender}>Recent Health Records</Text>
                  {statusHealthRecords.slice(0, 3).map((hr) => (
                    <Text key={hr.id} style={styles.msgBody}>
                      • {formatDate(hr.record_date)} [{hr.record_type}]: {hr.description}
                      {hr.medication ? ` (${hr.medication})` : ''}
                    </Text>
                  ))}
                </Card>
              ) : null}

              {statusFeedRecords.length > 0 ? (
                <Card style={{ padding: 12, gap: 6 }}>
                  <Text style={styles.msgSender}>Recent Feeding Logs</Text>
                  {statusFeedRecords.slice(0, 3).map((fr) => (
                    <Text key={fr.id} style={styles.msgBody}>
                      • {formatDate(fr.feed_date)}: {fr.feed_type}
                      {fr.quantity_kg ? ` (${fr.quantity_kg} kg)` : ''}
                    </Text>
                  ))}
                </Card>
              ) : null}
            </View>
          ) : isAdvisor && statusBooking?.animal_species ? (
            <View style={styles.animalBanner}>
              <Ionicons name="lock-closed-outline" size={16} color={colors.primaryMid} />
              <Text style={styles.animalBannerText}>
                {statusBooking.animal_name || statusBooking.animal_species} ({statusBooking.animal_species}) — Full animal status & records locked until farmer approves access
              </Text>
            </View>
          ) : null}

          {statusLoading ? (
            <LoadingState message="Loading status history..." />
          ) : statusMessages.length === 0 ? (
            <EmptyState
              icon="chatbubble-outline"
              title="No status updates yet"
              subtitle={
                isAdvisor
                  ? 'Ask the farmer about appetite, temperature, behavior, or current symptoms.'
                  : 'Send an update on how your animal is doing.'
              }
            />
          ) : (
            <View style={{ gap: 8 }}>
              {statusMessages.map((m) => {
                const mine =
                  (isAdvisor && m.sender_role === 'advisor') ||
                  (!isAdvisor && m.sender_role === 'farmer');
                return (
                  <View
                    key={m.id}
                    style={[styles.msgBubble, mine ? styles.msgBubbleMine : styles.msgBubbleOther]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={styles.msgSender}>
                        {m.sender_name || m.sender_role} ({m.sender_role})
                      </Text>
                      {m.animal_status ? <StatusPill label={m.animal_status} /> : null}
                    </View>
                    <Text style={styles.msgBody}>{m.message}</Text>
                    <Text style={styles.msgDate}>{formatDate(m.created_at)}</Text>
                  </View>
                );
              })}
            </View>
          )}

          {isAdvisor ? (
            <View style={{ gap: 10 }}>
              <Text style={styles.metaText}>Quick requests:</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {[
                  'Please grant access to your animal status and health records.',
                  'How is the animal eating and drinking today?',
                  'Please share current symptoms, temperature, and status.',
                ].map((q) => (
                  <Pressable
                    key={q}
                    onPress={() => sendStatusQuestionOrReply(q)}
                    style={styles.quickAskChip}
                  >
                    <Text style={styles.quickAskText}>{q}</Text>
                  </Pressable>
                ))}
              </View>
              <Input
                label="Ask Farmer for Status / Access"
                multiline
                placeholder="Write a specific question for the farmer..."
                value={statusInput}
                onChangeText={setStatusInput}
              />
              <Button
                label="Send Access Request to Farmer"
                icon="send"
                loading={sendingStatusMsg}
                onPress={() => sendStatusQuestionOrReply()}
              />
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={styles.metaText}>Animal Status to Share</Text>
              <ChipGroup
                options={[
                  { label: 'Active / Healthy', value: 'active' },
                  { label: 'Sick', value: 'sick' },
                  { label: 'Pregnant', value: 'pregnant' },
                  { label: 'Recovering', value: 'recovering' },
                ]}
                value={farmerReplyStatus}
                onChange={setFarmerReplyStatus}
              />
              <Input
                label="Status Note for Advisor"
                multiline
                placeholder="Describe appetite, temperature, behavior, or changes..."
                value={statusInput}
                onChangeText={setStatusInput}
              />
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Button
                  label={
                    statusAccessState === 'granted'
                      ? 'Send Status Update to Advisor'
                      : 'Grant Permission & Send Status'
                  }
                  icon="checkmark-circle-outline"
                  loading={sendingStatusMsg}
                  onPress={() => sendStatusQuestionOrReply(undefined, true)}
                />
                {statusAccessState !== 'declined' ? (
                  <Button
                    label="Decline Access"
                    variant="danger"
                    icon="close-circle-outline"
                    loading={sendingStatusMsg}
                    onPress={() => sendStatusQuestionOrReply(undefined, false)}
                  />
                ) : null}
              </View>
            </View>
          )}
        </View>
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 32 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filterCard: { padding: 14 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
  verifiedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  verifiedToggleActive: {
    backgroundColor: colors.primaryMid,
    borderColor: colors.primaryMid,
  },
  verifiedText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  advisorCard: { flex: 1, minWidth: 300, maxWidth: 440, gap: 10 },
  bookingCard: { flex: 1, minWidth: 300, maxWidth: 460, gap: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  cardSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  ratingText: { fontSize: 12, fontWeight: '700', color: colors.accentDark },
  metaText: { fontSize: 12, color: colors.textSecondary },
  bioText: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  langChip: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  langText: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  feeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  feeLabel: { fontSize: 11, color: colors.textMuted },
  feeValue: { fontSize: 13, fontWeight: '700', color: colors.primaryMid },
  animalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radii.md,
  },
  animalBannerText: { fontSize: 12, fontWeight: '700', color: colors.primary, flex: 1 },
  latestMsgBox: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 10,
    gap: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  latestMsgRole: { fontSize: 11, fontWeight: '700', color: colors.primaryMid },
  latestMsgText: { fontSize: 12, color: colors.textSecondary },
  msgBubble: {
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 4,
  },
  msgBubbleMine: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primaryLight,
  },
  msgBubbleOther: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  },
  msgSender: { fontSize: 12, fontWeight: '700', color: colors.text },
  msgBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  msgDate: { fontSize: 11, color: colors.textMuted },
  quickAskChip: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  quickAskText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  animalSelectCard: {
    minWidth: 135,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
    gap: 2,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  animalSelectCardActive: {
    borderColor: colors.primaryMid,
    backgroundColor: colors.primarySoft,
  },
  animalSelectTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  animalSelectSub: { fontSize: 11, color: colors.textMuted },
  permissionBox: {
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
    marginTop: 4,
  },
  permOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  permOptionActive: {
    borderColor: colors.primaryMid,
    backgroundColor: colors.primarySoft,
  },
  permText: { fontSize: 12, fontWeight: '600', color: colors.text },
});
