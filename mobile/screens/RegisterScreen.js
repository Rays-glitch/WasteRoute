import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { API_BASE_URL, apiRequest } from '../api'
import { Button, Card, Field, Notice, SelectField } from '../components'
import { colors, styles } from '../theme'

const initialForm = {
  name: '',
  email: '',
  address: '',
  barangay: '',
  password: '',
  password_confirmation: '',
}

export default function RegisterScreen({ onBack, onRegistered }) {
  const [form, setForm] = useState(initialForm)
  const [barangays, setBarangays] = useState([])
  const [loadingBarangays, setLoadingBarangays] = useState(true)
  const [barangaysError, setBarangaysError] = useState('')
  const [barangayLoadAttempt, setBarangayLoadAttempt] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest('/locations/barangays')
      .then((response) => {
        const values = response?.data
        if (
          !Array.isArray(values)
          || values.length === 0
          || values.some((value) => typeof value !== 'string' || !value.trim())
        ) {
          throw new Error('The Roxas barangay list could not be verified.')
        }
        if (active) setBarangays(values)
      })
      .catch((loadError) => {
        if (!active) return
        const message = /network|fetch|connect|timed out|wasteroute api/i.test(loadError.message || '')
          ? `Cannot reach WasteRoute API at ${API_BASE_URL}. Open ${API_BASE_URL}/locations/barangays on your phone to test it. If it does not load, start Laravel and check Wi-Fi and firewall access.`
          : loadError.message || 'Could not load Roxas barangays.'
        setBarangaysError(message)
      })
      .finally(() => {
        if (active) setLoadingBarangays(false)
      })

    return () => {
      active = false
    }
  }, [barangayLoadAttempt])

  function retryBarangays() {
    setError('')
    setBarangaysError('')
    setLoadingBarangays(true)
    setBarangayLoadAttempt((attempt) => attempt + 1)
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit() {
    setError('')
    if (form.password !== form.password_confirmation) {
      setError('Passwords do not match.')
      return
    }
    if (barangaysError || !barangays.includes(form.barangay)) {
      setError(barangaysError || 'Choose a barangay in Roxas, Oriental Mindoro.')
      return
    }

    setLoading(true)
    try {
      await apiRequest('/register', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
        }),
      })
      onRegistered(form.email.trim())
    } catch (registerError) {
      setError(registerError.message || 'Unable to create your account. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 30, gap: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.row}>
          <Text style={styles.brand}>♻ Waste<Text style={styles.brandAccent}>Route</Text></Text>
          <TouchableOpacity onPress={onBack}>
            <Text style={{ color: colors.green, fontSize: 12, fontWeight: '800' }}>Sign in</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.heroCard}>
          <View pointerEvents="none" style={[styles.heroOrb, { width: 150, height: 150, right: -40, top: -50 }]} />
          <Text style={styles.pillText}>YOUR HOUSEHOLD ECO-PORTAL</Text>
          <Text style={styles.heroTitle}>
            Better habits{'\n'}
            <Text style={styles.heroAccent}>start at home.</Text>
          </Text>
          <Text style={styles.muted}>
            Join neighbors across Roxas in building cleaner streets and a healthier community.
          </Text>
        </View>

        <Card>
          <View style={{ gap: 4 }}>
            <Text style={styles.cardTitle}>Create household account</Text>
            <Text style={styles.muted}>Your details and sign-in credentials are saved to the WasteRoute system.</Text>
          </View>
          <Notice message={error || barangaysError} />
          {barangaysError ? (
            <TouchableOpacity accessibilityRole="button" onPress={retryBarangays}>
              <Text style={{ color: colors.green, fontSize: 12, fontWeight: '800' }}>
                Retry loading barangays
              </Text>
            </TouchableOpacity>
          ) : null}
          <Field
            autoCapitalize="words"
            autoComplete="name"
            label="Full name"
            onChangeText={(value) => updateField('name', value)}
            placeholder="Enter your full name"
            value={form.name}
          />
          <Field
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            label="Email address"
            onChangeText={(value) => updateField('email', value)}
            placeholder="you@example.com"
            value={form.email}
          />
          <Field
            autoComplete="street-address"
            label="Complete address"
            onChangeText={(value) => updateField('address', value)}
            placeholder="House no., street, or purok"
            value={form.address}
          />
          <SelectField
            disabled={loadingBarangays || Boolean(barangaysError)}
            label="Barangay"
            onChange={(value) => updateField('barangay', value)}
            options={barangays.map((barangay) => ({ label: barangay, value: barangay }))}
            placeholder={loadingBarangays ? 'Loading barangays…' : 'Select your barangay'}
            value={form.barangay}
          />
          <Field
            autoCapitalize="none"
            autoComplete="new-password"
            label="Password"
            onChangeText={(value) => updateField('password', value)}
            placeholder="At least 8 characters"
            secureTextEntry
            value={form.password}
          />
          <Field
            autoCapitalize="none"
            autoComplete="new-password"
            label="Confirm password"
            onChangeText={(value) => updateField('password_confirmation', value)}
            placeholder="Enter your password again"
            secureTextEntry
            value={form.password_confirmation}
          />
          <Text style={styles.muted}>Use at least 8 characters. Your password is never stored in this app.</Text>
          <Button
            disabled={
              !form.name.trim()
              || !form.email.trim()
              || !form.address.trim()
              || !form.barangay
              || !form.password
              || !form.password_confirmation
              || loadingBarangays
            }
            label="Create account  →"
            loading={loading}
            onPress={submit}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
