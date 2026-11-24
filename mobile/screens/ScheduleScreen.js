import { useCallback, useEffect, useMemo, useState } from 'react'
import { Linking, Text, TouchableOpacity, View } from 'react-native'
import { Button, Card, EmptyState, Notice, Page, StatusChip, formatDate, formatTime } from '../components'
import { colors, styles } from '../theme'

export default function ScheduleScreen({ request }) {
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('scheduled')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    try {
      const response = await request('/household/collection-schedules', { cache: false })
      setSchedules(Array.isArray(response?.data) ? response.data : [])
    } catch (loadError) {
      setError(loadError.message || 'Could not load collection schedules.')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    const initialLoad = setTimeout(() => load(), 0)
    return () => clearTimeout(initialLoad)
  }, [load, refreshKey])

  const visibleSchedules = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return schedules
      .filter((schedule) => filter === 'all' || schedule.status === 'scheduled')
      .sort((left, right) => {
        const liveOrder = Number(Boolean(right.collector_location)) - Number(Boolean(left.collector_location))
        if (liveOrder) return liveOrder
        const leftDate = new Date(`${String(left.collection_date || '').slice(0, 10)}T00:00:00`)
        const rightDate = new Date(`${String(right.collection_date || '').slice(0, 10)}T00:00:00`)
        const leftPast = !Number.isNaN(leftDate.getTime()) && leftDate < today
        const rightPast = !Number.isNaN(rightDate.getTime()) && rightDate < today
        if (leftPast !== rightPast) return leftPast ? 1 : -1
        return leftPast
          ? String(right.collection_date).localeCompare(String(left.collection_date))
          : String(left.collection_date).localeCompare(String(right.collection_date))
      })
  }, [filter, schedules])

  async function openLocation(location) {
    const url = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`
    try {
      await Linking.openURL(url)
    } catch (openError) {
      setError(openError.message || 'Could not open the map.')
    }
  }

  return (
    <Page
      eyebrow="STAY COLLECTION-READY"
      title="Collection schedule"
      subtitle="Pickup updates shared by your local collection team."
      refreshing={loading}
      onRefresh={() => {
        setError('')
        setLoading(true)
        setRefreshKey((key) => key + 1)
      }}
    >
      <Notice message={error} />

      <Card style={{ backgroundColor: colors.raised }}>
        <Text style={styles.eyebrow}>COMMUNITY PICKUP CALENDAR</Text>
        <Text style={styles.cardTitle}>Good habits start before collection day.</Text>
        <Text style={styles.muted}>
          Keep recyclables sorted and your household ready for the next pickup.
        </Text>
        <View style={styles.wrapRow}>
          <Text style={[styles.pillText, { letterSpacing: 0 }]}>♻  Sort waste</Text>
          <Text style={[styles.pillText, { letterSpacing: 0 }]}>⌖  Roxas, Oriental Mindoro</Text>
        </View>
      </Card>

      <View style={styles.row}>
        {['scheduled', 'all'].map((value) => {
          const selected = filter === value
          return (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={value}
              onPress={() => setFilter(value)}
              style={[
                styles.button,
                { flex: 1, minHeight: 40 },
                !selected && styles.secondaryButton,
              ]}
            >
              <Text style={selected ? styles.buttonText : styles.secondaryButtonText}>
                {value === 'all' ? 'All updates' : 'Scheduled'}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>

      <Text style={styles.eyebrow}>PICKUP CALENDAR · {visibleSchedules.length}</Text>
      {visibleSchedules.length ? visibleSchedules.map((schedule) => {
        const date = formatDate(schedule.collection_date, { day: '2-digit' })
        const month = formatDate(schedule.collection_date, { month: 'short' }).toUpperCase()
        return (
          <Card key={schedule.id}>
            <View style={styles.row}>
              <View style={{
                width: 52,
                height: 58,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#63c9ff12',
                borderWidth: 1,
                borderColor: '#63c9ff30',
              }}>
                <Text style={{ color: colors.green, fontSize: 20, fontWeight: '800' }}>{date}</Text>
                <Text style={{ color: colors.muted, fontSize: 9, fontWeight: '800' }}>{month}</Text>
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={styles.cardTitle}>{schedule.title}</Text>
                <Text style={styles.muted}>{schedule.barangay || 'Roxas'}</Text>
              </View>
              <StatusChip status={schedule.status} />
            </View>
            <Text style={styles.muted}>
              {schedule.description || 'Collection service is scheduled for your area.'}
            </Text>
            <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 10, gap: 8 }}>
              <Text style={styles.muted}>◷  {formatDate(schedule.collection_date)} · {formatTime(schedule.collection_time)}</Text>
              <Text style={styles.muted}>⌖  {schedule.address || schedule.barangay || 'Address to be announced'}</Text>
              {schedule.collector?.name ? <Text style={styles.muted}>🚛  {schedule.collector.name}</Text> : null}
            </View>
            {schedule.collector ? (
              <View style={[styles.row, { justifyContent: 'flex-start' }]}>
                <View style={{ width: 7, height: 7, borderRadius: 5, backgroundColor: schedule.collector_location ? colors.mint : colors.muted }} />
                <Text style={[styles.muted, { flex: 1 }]}>
                  {schedule.collector_location
                    ? `Collector is live · updated ${new Date(schedule.collector_location.last_updated_at).toLocaleTimeString()}`
                    : "The collector's live location isn't being shared right now."}
                </Text>
              </View>
            ) : null}
            {schedule.collector_location ? (
              <Button
                label="Open live location in Maps"
                onPress={() => openLocation(schedule.collector_location)}
                secondary
              />
            ) : null}
          </Card>
        )
      }) : !loading ? (
        <EmptyState
          title={schedules.length ? 'No schedules with this filter' : 'No collection updates yet'}
          message="When your collection team publishes a schedule for your barangay, it will appear here."
        />
      ) : null}
    </Page>
  )
}
