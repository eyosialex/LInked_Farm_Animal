import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, parseJsonList } from '../services/api';
import { FarmJob, JobApplication } from '../types/api';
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
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

const JOB_TYPES = [
  { label: 'All Types', value: 'all' },
  { label: 'Full Time', value: 'full_time' },
  { label: 'Part Time', value: 'part_time' },
  { label: 'Seasonal', value: 'seasonal' },
  { label: 'Contract', value: 'contract' },
];

export function JobsScreen({ onRequireAuth }: { onRequireAuth: () => void }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isFarmer = user?.role === 'farmer';

  const [tab, setTab] = useState<'browse' | 'my_posts' | 'applied'>('browse');
  const [jobs, setJobs] = useState<FarmJob[]>([]);
  const [myJobs, setMyJobs] = useState<FarmJob[]>([]);
  const [myApps, setMyApps] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('all');

  // Post job modal
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('full_time');
  const [compensation, setCompensation] = useState('');
  const [duration, setDuration] = useState('');
  const [skillsText, setSkillsText] = useState('');

  // Apply modal
  const [applyJob, setApplyJob] = useState<FarmJob | null>(null);
  const [coverMessage, setCoverMessage] = useState('');
  const [experience, setExperience] = useState('');
  const [availability, setAvailability] = useState('Immediate');

  // Applicants modal
  const [applicantsForJob, setApplicantsForJob] = useState<FarmJob | null>(null);
  const [applicants, setApplicants] = useState<JobApplication[]>([]);

  const loadBrowse = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.jobs.list({
        search: search.trim() || undefined,
        job_type: jobTypeFilter !== 'all' ? jobTypeFilter : undefined,
      });
      setJobs(res.jobs);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [search, jobTypeFilter]);

  const loadPersonal = useCallback(async () => {
    if (!user) return;
    try {
      const [mp, ma] = await Promise.all([
        isFarmer ? api.jobs.myPosted() : Promise.resolve({ jobs: [] as FarmJob[] }),
        api.jobs.myApplications(),
      ]);
      setMyJobs(mp.jobs);
      setMyApps(ma.applications);
    } catch {
      // ignore
    }
  }, [user, isFarmer]);

  useEffect(() => {
    loadBrowse();
  }, [loadBrowse]);

  useEffect(() => {
    if (!isFarmer && tab === 'my_posts') {
      setTab('browse');
    }
    loadPersonal();
  }, [loadPersonal, tab, isFarmer]);

  const createJob = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!isFarmer) {
      showToast('Only farmers can post farm job opportunities', 'error');
      return;
    }
    if (!title.trim() || !desc.trim()) {
      showToast('Job title and description are required', 'error');
      return;
    }
    try {
      const required_skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api.jobs.create({
        title: title.trim(),
        description: desc.trim(),
        location: location.trim() || null,
        job_type: jobType,
        compensation: compensation.trim() || null,
        duration: duration.trim() || null,
        required_skills,
      });
      setPostModalOpen(false);
      setTitle('');
      setDesc('');
      setLocation('');
      setCompensation('');
      setDuration('');
      setSkillsText('');
      showToast('Job posted!', 'success');
      loadBrowse();
      loadPersonal();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to post job', 'error');
    }
  };

  const closeJob = async (jobId: number) => {
    try {
      await api.jobs.close(jobId);
      showToast('Job listing closed', 'success');
      loadBrowse();
      loadPersonal();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to close job', 'error');
    }
  };

  const submitApplication = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!applyJob) return;
    try {
      await api.jobs.apply(applyJob.id, {
        cover_message: coverMessage.trim() || null,
        experience: experience.trim() || null,
        availability: availability.trim() || null,
      });
      setApplyJob(null);
      setCoverMessage('');
      setExperience('');
      showToast('Application submitted!', 'success');
      loadPersonal();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to apply', 'error');
    }
  };

  const openApplicants = async (job: FarmJob) => {
    setApplicantsForJob(job);
    try {
      const res = await api.jobs.applications(job.id);
      setApplicants(res.applications);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to load applicants', 'error');
    }
  };

  const updateApplicantStatus = async (appId: number, status: string) => {
    if (!applicantsForJob) return;
    try {
      await api.jobs.updateApplicationStatus(appId, status);
      showToast(`Application ${status}`, 'success');
      const res = await api.jobs.applications(applicantsForJob.id);
      setApplicants(res.applications);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update status', 'error');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.toolbar}>
        <ChipGroup
          options={[
            { label: 'Browse Jobs', value: 'browse' },
            ...(isFarmer ? [{ label: `My Posts (${myJobs.length})`, value: 'my_posts' }] : []),
            ...(user ? [{ label: `My Applications (${myApps.length})`, value: 'applied' }] : []),
          ]}
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
        />
        {isFarmer ? (
          <Button
            label="Post a Farm Job"
            icon="add-circle-outline"
            onPress={() => setPostModalOpen(true)}
          />
        ) : null}
      </View>

      {tab === 'browse' ? (
        <>
          <Card style={styles.filterCard}>
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Input
                  containerStyle={{ flex: 1, marginBottom: 0 }}
                  icon="search-outline"
                  placeholder="Search farm roles, herdsman, poultry tech..."
                  value={search}
                  onChangeText={setSearch}
                  onSubmitEditing={loadBrowse}
                />
                <Button label="Filter" onPress={loadBrowse} />
              </View>
              <ChipGroup options={JOB_TYPES} value={jobTypeFilter} onChange={setJobTypeFilter} />
            </View>
          </Card>

          <ErrorBanner message={error} onRetry={loadBrowse} />

          {loading ? (
            <LoadingState message="Loading farm jobs..." />
          ) : jobs.length === 0 ? (
            <EmptyState
              icon="briefcase-outline"
              title="No open farm jobs"
              subtitle={
                isFarmer
                  ? 'Be the first to post an agricultural opportunity.'
                  : 'Check back soon for new farm job opportunities.'
              }
            />
          ) : (
            <View style={styles.grid}>
              {jobs.map((job) => {
                const skills = parseJsonList(job.required_skills);
                const isOwnPost = Boolean(user && job.posted_by === user.id);
                const existingApp = myApps.find((a) => a.job_id === job.id);
                return (
                  <Card key={job.id} style={styles.jobCard}>
                    <View style={styles.headerRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.title}>{job.title}</Text>
                        <Text style={styles.sub}>
                          {job.farm_name || job.poster_name || 'Farm Employer'}
                          {job.location ? ` • ${job.location}` : ''}
                        </Text>
                      </View>
                      <StatusPill label={job.job_type} />
                    </View>

                    <Text style={styles.desc} numberOfLines={3}>
                      {job.description}
                    </Text>

                    {skills.length > 0 ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {skills.map((s) => (
                          <View key={s} style={styles.skillChip}>
                            <Text style={styles.skillText}>{s}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <View style={styles.footerRow}>
                      <Text style={styles.compText}>
                        {job.compensation || 'Negotiable compensation'}
                      </Text>
                      {isOwnPost ? (
                        <Button
                          label="View Applicants"
                          size="sm"
                          variant="secondary"
                          icon="people-outline"
                          onPress={() => openApplicants(job)}
                        />
                      ) : existingApp ? (
                        <StatusPill label={`Applied (${existingApp.status})`} />
                      ) : (
                        <Button
                          label="Apply Now"
                          size="sm"
                          icon="send-outline"
                          onPress={() => {
                            if (!user) onRequireAuth();
                            else setApplyJob(job);
                          }}
                        />
                      )}
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </>
      ) : tab === 'my_posts' ? (
        myJobs.length === 0 ? (
          <EmptyState
            icon="briefcase-outline"
            title="You haven't posted any jobs"
            action={<Button label="Post Job" onPress={() => setPostModalOpen(true)} />}
          />
        ) : (
          <View style={styles.grid}>
            {myJobs.map((job) => (
              <Card key={job.id} style={styles.jobCard}>
                <View style={styles.headerRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{job.title}</Text>
                    <Text style={styles.sub}>{job.location || 'Remote / On-farm'}</Text>
                  </View>
                  <StatusPill label={job.status} />
                </View>
                <Text style={styles.desc} numberOfLines={2}>
                  {job.description}
                </Text>
                <View style={styles.footerRow}>
                  <Button
                    label="View Applicants"
                    size="sm"
                    variant="secondary"
                    icon="people-outline"
                    onPress={() => openApplicants(job)}
                  />
                  {job.status === 'open' ? (
                    <Button
                      label="Close Job"
                      size="sm"
                      variant="outline"
                      onPress={() => closeJob(job.id)}
                    />
                  ) : null}
                </View>
              </Card>
            ))}
          </View>
        )
      ) : myApps.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title="No applications submitted yet"
          subtitle="Browse open jobs to apply."
        />
      ) : (
        <View style={styles.grid}>
          {myApps.map((app) => (
            <Card key={app.id} style={styles.jobCard}>
              <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{app.job_title || `Job #${app.job_id}`}</Text>
                  <Text style={styles.sub}>
                    {app.job_location || 'Location'} • Applied {formatDate(app.created_at)}
                  </Text>
                </View>
                <StatusPill label={app.status} />
              </View>
              {app.cover_message ? <Text style={styles.desc}>{app.cover_message}</Text> : null}
            </Card>
          ))}
        </View>
      )}

      {/* Post Job Modal */}
      <ModalSheet visible={postModalOpen} title="Post a Farm Job" onClose={() => setPostModalOpen(false)}>
        <Input label="Job Title *" value={title} onChangeText={setTitle} placeholder="e.g. Dairy Herdsman" />
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.sub}>Job Type</Text>
          <ChipGroup
            options={JOB_TYPES.filter((j) => j.value !== 'all')}
            value={jobType}
            onChange={setJobType}
          />
        </View>
        <Input label="Location" value={location} onChangeText={setLocation} placeholder="Farm town / region" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input containerStyle={{ flex: 1 }} label="Compensation" value={compensation} onChangeText={setCompensation} placeholder="e.g. $450 / month" />
          <Input containerStyle={{ flex: 1 }} label="Duration" value={duration} onChangeText={setDuration} placeholder="e.g. Permanent" />
        </View>
        <Input label="Required Skills (comma separated)" value={skillsText} onChangeText={setSkillsText} placeholder="Milking, Feeding, Record Keeping" />
        <Input label="Job Description *" multiline value={desc} onChangeText={setDesc} placeholder="Responsibilities and requirements..." />
        <Button label="Publish Job" onPress={createJob} />
      </ModalSheet>

      {/* Apply Modal */}
      <ModalSheet
        visible={!!applyJob}
        title={`Apply: ${applyJob?.title || ''}`}
        onClose={() => setApplyJob(null)}
      >
        <Input label="Cover Message" multiline value={coverMessage} onChangeText={setCoverMessage} placeholder="Introduce yourself and why you fit this farm role..." />
        <Input label="Relevant Farm Experience" multiline value={experience} onChangeText={setExperience} placeholder="Years and livestock experience..." />
        <Input label="Availability" value={availability} onChangeText={setAvailability} placeholder="e.g. Immediate / Next week" />
        <Button label="Submit Application" onPress={submitApplication} />
      </ModalSheet>

      {/* Applicants Modal */}
      <ModalSheet
        visible={!!applicantsForJob}
        title={`Applicants: ${applicantsForJob?.title || ''}`}
        width={640}
        onClose={() => setApplicantsForJob(null)}
      >
        {applicants.length === 0 ? (
          <EmptyState icon="people-outline" title="No applicants yet" />
        ) : (
          <View style={{ gap: 12 }}>
            {applicants.map((a) => (
              <Card key={a.id} style={{ padding: 14, gap: 8 }}>
                <View style={styles.headerRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{a.full_name || `Applicant #${a.applicant_id}`}</Text>
                    <Text style={styles.sub}>
                      {a.email} {a.phone_number ? `• ${a.phone_number}` : ''}
                    </Text>
                  </View>
                  <StatusPill label={a.status} />
                </View>
                {a.experience ? <Text style={styles.desc}>Experience: {a.experience}</Text> : null}
                {a.cover_message ? <Text style={styles.desc}>{a.cover_message}</Text> : null}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {['reviewed', 'shortlisted', 'hired', 'rejected'].map((st) => (
                    <Button
                      key={st}
                      label={st}
                      size="sm"
                      variant={a.status === st ? 'primary' : 'outline'}
                      onPress={() => updateApplicantStatus(a.id, st)}
                    />
                  ))}
                </View>
              </Card>
            ))}
          </View>
        )}
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 32 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  filterCard: { padding: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  jobCard: { flex: 1, minWidth: 300, maxWidth: 460, gap: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  desc: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  skillChip: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  skillText: { fontSize: 11, fontWeight: '600', color: colors.primary },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  compText: { fontSize: 13, fontWeight: '700', color: colors.primaryMid },
});
