import { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { colors, styles } from './theme'

export function Page({ eyebrow, title, subtitle, children, refreshing, onRefresh }) {
  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={Boolean(refreshing)}
            onRefresh={onRefresh}
            tintColor={colors.green}
          />
        ) : undefined
      }
    >
      <View style={styles.pageHeader}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {children}
    </ScrollView>
  )
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function HeroCard({ eyebrow, title, accent, subtitle, badge, children }) {
  return (
    <View style={styles.heroCard}>
      <View pointerEvents="none" style={styles.heroOrb} />
      {eyebrow ? <Text style={styles.pillText}>{eyebrow}</Text> : null}
      <Text style={styles.heroTitle}>
        {title}
        {accent ? (
          <>
            {'\n'}
            <Text style={styles.heroAccent}>{accent}</Text>
          </>
        ) : null}
      </Text>
      {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
      {badge ? <Pill>{badge}</Pill> : null}
      {children}
    </View>
  )
}

export function Button({
  label,
  onPress,
  disabled,
  secondary,
  danger,
  loading,
  style,
}) {
  const textStyle = danger
    ? styles.dangerButtonText
    : secondary
      ? styles.secondaryButtonText
      : styles.buttonText
  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.82}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        danger && styles.dangerButton,
        (disabled || loading) && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary || danger ? colors.green : colors.greenDark} />
      ) : (
        <Text style={textStyle}>{label}</Text>
      )}
    </TouchableOpacity>
  )
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  multiline,
  autoCapitalize,
  editable,
  maxLength,
  autoComplete,
}) {
  return (
    <View style={{ gap: 7 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize || 'sentences'}
        autoComplete={autoComplete}
        editable={editable}
        keyboardType={keyboardType || 'default'}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        secureTextEntry={secureTextEntry}
        style={[
          styles.input,
          multiline && { minHeight: 92, paddingTop: 12, textAlignVertical: 'top' },
          editable === false && { opacity: 0.6 },
        ]}
        value={value}
      />
    </View>
  )
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Choose one',
  disabled = false,
}) {
  const [visible, setVisible] = useState(false)
  const selected = options.find((option) => String(option.value) === String(value))
  const isDisabled = disabled || options.length === 0

  return (
    <>
      <View style={{ gap: 7 }}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${label || 'Select'}: ${selected?.label || placeholder}`}
          disabled={isDisabled}
          onPress={() => setVisible(true)}
          style={[
            styles.input,
            styles.row,
            { justifyContent: 'space-between', paddingVertical: 13 },
            isDisabled && { opacity: 0.6 },
          ]}
        >
          <Text style={{ color: selected ? colors.text : colors.muted, fontSize: 14, flex: 1 }}>
            {selected?.label || placeholder}
          </Text>
          <Text style={{ color: colors.green, fontWeight: '800' }}>⌄</Text>
        </TouchableOpacity>
      </View>
      <Modal
        animationType="slide"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.row}>
              <Text style={styles.cardTitle}>{label || 'Choose an option'}</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Text style={{ color: colors.green, fontWeight: '800', padding: 8 }}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {options.map((option) => {
                const isSelected = String(option.value) === String(value)
                return (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    key={String(option.value)}
                    onPress={() => {
                      onChange(option.value)
                      setVisible(false)
                    }}
                    style={[
                      styles.modalOption,
                      isSelected && { borderWidth: 1, borderColor: colors.green },
                    ]}
                  >
                    <Text style={{ color: isSelected ? colors.green : colors.text, fontSize: 14 }}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  )
}

export function Notice({ message, success = false }) {
  if (!message) return null
  return (
    <View
      accessibilityRole="alert"
      style={[styles.notice, success && styles.successNotice]}
    >
      <Text style={[styles.noticeText, success && styles.successText]}>{message}</Text>
    </View>
  )
}

export function EmptyState({ title, message }) {
  return (
    <Card>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.muted}>{message}</Text>
    </Card>
  )
}

export function Pill({ children, style, textStyle }) {
  return (
    <View style={[styles.pill, style]}>
      <Text style={[styles.pillText, textStyle]}>{children}</Text>
    </View>
  )
}

export function StatCard({ label, value, detail, accent = colors.green }) {
  return (
    <Card style={{ flex: 1, minWidth: 100 }}>
      <Text style={[styles.statLabel, { color: accent }]}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {detail ? <Text style={styles.muted}>{detail}</Text> : null}
    </Card>
  )
}

export function SectionTitle({ eyebrow, title, detail, action }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 4 }}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.cardTitle}>{title}</Text>
        {detail ? <Text style={styles.muted}>{detail}</Text> : null}
      </View>
      {action}
    </View>
  )
}

export function StatusChip({ status }) {
  const normalized = String(status || 'pending').toLowerCase()
  const color = normalized === 'completed' || normalized === 'approved' || normalized === 'active'
    ? colors.success
    : normalized === 'rejected' || normalized === 'cancelled'
      ? colors.danger
      : colors.orange
  return (
    <Pill
      style={{ borderColor: `${color}38`, backgroundColor: `${color}12` }}
      textStyle={{ color, letterSpacing: 0.4 }}
    >
      {normalized.replace('-', ' ')}
    </Pill>
  )
}

export function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return 'Date to be announced'
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? 'Date to be announced'
    : new Intl.DateTimeFormat('en-PH', options).format(date)
}

export function formatTime(value) {
  if (!value) return 'Time to be announced'
  const [hours, minutes] = String(value).split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)
  return Number.isNaN(date.getTime())
    ? 'Time to be announced'
    : new Intl.DateTimeFormat('en-PH', { hour: 'numeric', minute: '2-digit' }).format(date)
}
