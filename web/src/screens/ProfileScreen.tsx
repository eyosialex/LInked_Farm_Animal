import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { FarmerProfile } from '../types/api';
import { AvatarCircle, Button, Card, Input, StatusPill } from '../components/ui';
import { colors } from '../theme/tokens';

export function ProfileScreen({ onRequireAuth }: { onRequireAuth: () => void }) {
  const { user, profile, refreshMe, logout } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone_number || '');

  const [location, setLocation] = useState('');
  const [language, setLanguage] = useState('en');
  const [bio, setBio] = useState('');

  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setPhone(user.phone_number);
    }
    if (user?.role === 'farmer' && profile) {
      const fp = profile as FarmerProfile;
      setLocation(fp.location || '');
      setLanguage(fp.preferred_language || 'en');
      setBio(fp.bio || '');
    }
  }, [user, profile]);

  const saveAccount = async () => {
    if (!user) return;
    try {
      await api.auth.updateMe({ full_name: fullName.trim(), phone_number: phone.trim() });
      if (user.role === 'farmer') {
        await api.farmers.updateProfile({
          location: location.trim(),
          preferred_language: language.trim() || 'en',
          bio: bio.trim(),
        });
      }
      await refreshMe();
      showToast('Profile saved', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to save profile', 'error');
    }
  };

  const changePassword = async () => {
    if (!curPass || newPass.length < 6) {
      showToast('Enter your current password and a new password (6+ characters)', 'error');
      return;
    }
    try {
      await api.auth.changePassword(curPass, newPass);
      setCurPass('');
      setNewPass('');
      showToast('Password updated', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to change password', 'error');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {user ? (
        <View style={styles.grid}>
          <Card style={styles.card}>
            <View style={styles.profileHead}>
              <AvatarCircle name={user.full_name} size={64} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name}>{user.full_name}</Text>
                <Text style={styles.email}>{user.email}</Text>
                <StatusPill label={user.role} />
              </View>
            </View>

            <Input label="Full Name" value={fullName} onChangeText={setFullName} />
            <Input label="Phone Number" value={phone} onChangeText={setPhone} />

            {user.role === 'farmer' ? (
              <>
                <Input label="Farm Location" value={location} onChangeText={setLocation} />
                <Input label="Language" value={language} onChangeText={setLanguage} placeholder="English" />
                <Input label="About My Farm" multiline value={bio} onChangeText={setBio} />
              </>
            ) : null}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Save Changes" onPress={saveAccount} />
              <Button label="Sign Out" variant="danger" onPress={logout} />
            </View>
          </Card>

          <Card style={{ flex: 1, minWidth: 290, gap: 8 }}>
            <Text style={styles.sectionTitle}>Change Password</Text>
            <Input label="Current Password" secureTextEntry value={curPass} onChangeText={setCurPass} />
            <Input label="New Password" secureTextEntry value={newPass} onChangeText={setNewPass} />
            <Button label="Update Password" variant="outline" onPress={changePassword} />
          </Card>
        </View>
      ) : (
        <Card style={{ maxWidth: 460, gap: 12 }}>
          <Text style={styles.sectionTitle}>Sign In Required</Text>
          <Text style={styles.hint}>Sign in or create an account to view and edit your profile.</Text>
          <Button label="Sign In / Register" onPress={onRequireAuth} />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 32 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  card: { flex: 1.2, minWidth: 310, gap: 6 },
  profileHead: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  email: { fontSize: 13, color: colors.textMuted },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  hint: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
});
