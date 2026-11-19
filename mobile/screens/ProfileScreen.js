import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { Button, Card, Field, HeroCard, Notice, Page, SelectField, SectionTitle } from '../components'
import { colors, styles } from '../theme'

export default function ProfileScreen({ user, request }) {
  const [household, setHousehold] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [barangays, setBarangays] = useState([])
  const [address, setAddress] = useState('')
  const [barangay, setBarangay] = useState('')
  const [householdSize, setHouseholdSize] = useState('1')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    try {
      const [householdResponse, barangaysResponse] = await Promise.all([
        request('/household'),
        request('/locations/barangays'),
      ])
      const data = householdResponse?.data || {}
      const profile = data.household || householdResponse?.household || data
      setHousehold(profile)
      setDashboard(data.dashboard || householdResponse?.dashboard || null)
      setAddress(profile?.address || '')
      setBarangay(profile?.barangay || '')
      setHouseholdSize(String(profile?.household_size || 1))
      const values = barangaysResponse?.data
      if (!Array.isArray(values) || values.length !== 20) {
        throw new Error('The Roxas barangay list could not be verified.')
      }
      setBarangays(values)
    } catch (loadError) {
      setError(loadError.message || 'Could not load your household profile.')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    const initialLoad = setTimeout(() => load(), 0)
    return () => clearTimeout(initialLoad)
  }, [load, refreshKey])

  async function saveProfile() {
    const size = Number(householdSize)
    if (!address.trim() || !barangays.includes(barangay) || !Number.isInteger(size) || size < 1) {
      setError('Enter an address, choose a current Roxas barangay, and enter a valid household size.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const response = await request('/household', {
        method: 'PUT',
        body: JSON.stringify({
          address: address.trim(),
          barangay,
          household_size: size,
        }),
      })
      const updated = response?.household?.data
        || response?.household
        || response?.data?.household
        || response?.data
        || {}
      setHousehold((current) => ({ ...current, ...updated }))
      setAddress(updated.address || address.trim())
      setBarangay(updated.barangay || barangay)
      setHouseholdSize(String(updated.household_size || size))
      setSuccess(response?.message || 'Your household profile was updated.')
    } catch (saveError) {
      setError(saveError.message || 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  const name = household?.name || household?.household_name || user?.name || 'Household'
  const level = Math.max(1, Number(dashboard?.level ?? household?.level ?? 1))
  const xp = Number(dashboard?.xp ?? household?.xp ?? 0)
  const ecoPoints = Number(dashboard?.eco_points ?? household?.eco_points ?? 0)
  const levelName = level <= 1 ? 'Seedling' : level <= 3 ? 'Sprout' : level <= 5 ? 'Sapling' : 'Eco Guardian'

  return (
    <Page
      eyebrow="YOUR HOUSEHOLD ACCOUNT"
      title="My profile"
      subtitle="Keep your household details up to date so local services can reach your community."
      refreshing={loading}
      onRefresh={() => {
        setError('')
        setLoading(true)
        setRefreshKey((key) => key + 1)
      }}
    >
      <Notice message={error} />
      <Notice message={success} success />
      <HeroCard
        eyebrow="⌂  YOUR COMMUNITY PROFILE"
        title="One household."
        accent="One greener future."
        subtitle="Your details connect your household to local schedules, recovery facilities, and community reports."
      />

      <Card>
        <SectionTitle eyebrow="HOUSEHOLD EXPLORER" title={name} />
        <Text style={styles.muted}>{user?.email || 'Account email not available'}</Text>
        <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 12, gap: 8 }}>
          <View style={styles.row}>
            <Text style={styles.muted}>⌖  {household?.barangay || 'Barangay not set'}</Text>
            <Text style={{ color: colors.green, fontWeight: '800' }}>{levelName} · Lvl {level}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.muted}>⚡  {xp.toLocaleString()} XP</Text>
            <Text style={{ color: colors.green, fontWeight: '800' }}>{ecoPoints.toLocaleString()} eco points</Text>
          </View>
        </View>
      </Card>

      <Card>
        <SectionTitle
          eyebrow="LOCAL SERVICE DETAILS"
          title="Household information"
          detail="Used to connect your account with the right collection updates."
        />
        <Field
          autoComplete="street-address"
          label="Home address"
          onChangeText={setAddress}
          placeholder="House no., street, or purok"
          value={address}
        />
        <SelectField
          label="Barangay"
          onChange={setBarangay}
          options={[
            ...(barangay && !barangays.includes(barangay)
              ? [{ label: `${barangay} · choose a current barangay`, value: barangay }]
              : []),
            ...barangays.map((value) => ({ label: value, value })),
          ]}
          placeholder="Select your barangay"
          value={barangay}
        />
        <Field
          keyboardType="number-pad"
          label="Household size"
          onChangeText={setHouseholdSize}
          placeholder="Number of people"
          value={householdSize}
        />
        <Text style={styles.muted}>Your account name and email are managed by your sign-in profile.</Text>
        <Button
          disabled={loading || !address.trim() || !barangay}
          label="Save changes  ✓"
          loading={saving}
          onPress={saveProfile}
        />
      </Card>
    </Page>
  )
}
