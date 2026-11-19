import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Button, Card, Field, Notice } from '../components'
import { colors, styles } from '../theme'

export default function LoginScreen({ onLogin, onRegisterPress, notice }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    setError('')
    setLoading(true)
    try {
      await onLogin({ email: email.trim(), password })
    } catch (loginError) {
      setError(loginError.message || 'Unable to log in. Please try again.')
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
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: 14 }}>
          <Text style={styles.brand}>♻ Waste<Text style={styles.brandAccent}>Route</Text></Text>
          <View style={styles.heroCard}>
            <View pointerEvents="none" style={[styles.heroOrb, { width: 185, height: 185, right: -40, top: -55 }]} />
            <Text style={styles.pillText}>ROXAS, ORIENTAL MINDORO</Text>
            <Text style={[styles.heroTitle, { fontSize: 31, marginTop: 4 }]}>
              Small actions.{'\n'}
              <Text style={styles.heroAccent}>Cleaner communities.</Text>
            </Text>
            <Text style={styles.muted}>
              Learn better waste habits, follow collection days, and keep your barangay moving forward.
            </Text>
            <View style={styles.wrapRow}>
              {['♻ Sort smarter', '✦ Earn eco points', '⌖ Find local services'].map((item) => (
                <View key={item} style={styles.pill}>
                  <Text style={[styles.pillText, { letterSpacing: 0 }]}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <Card>
          <View style={{ gap: 4, marginBottom: 3 }}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.muted}>Sign in to pick up where you left off.</Text>
          </View>
          {notice ? <Notice message={notice} success /> : null}
          <Notice message={error} />
          <Field
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            label="Email address"
            onChangeText={setEmail}
            placeholder="you@example.com"
            value={email}
          />
          <View style={{ gap: 7 }}>
            <View style={styles.row}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity onPress={() => setShowPassword((value) => !value)}>
                <Text style={{ color: colors.green, fontSize: 11, fontWeight: '700' }}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            </View>
            <Field
              autoCapitalize="none"
              autoComplete="current-password"
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              value={password}
            />
          </View>
          <Button
            label="Sign in to WasteRoute  →"
            loading={loading}
            onPress={submit}
            disabled={!email.trim() || !password}
          />
          <View style={[styles.row, { justifyContent: 'center', flexWrap: 'wrap' }]}>
            <Text style={styles.muted}>New to WasteRoute? </Text>
            <TouchableOpacity onPress={onRegisterPress}>
              <Text style={{ color: colors.green, fontSize: 12, fontWeight: '800' }}>Create household account</Text>
            </TouchableOpacity>
          </View>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
