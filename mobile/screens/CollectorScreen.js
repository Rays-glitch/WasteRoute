import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Linking, Text, View } from 'react-native'
import * as Location from 'expo-location'
import { Button, Card, EmptyState, HeroCard, Notice, Page, SectionTitle, StatCard, StatusChip, formatDate, formatTime } from '../components'
import { colors, styles } from '../theme'

export default function CollectorScreen({ page, request, onSharingChange }) {
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [sharingScheduleId, setSharingScheduleId] = useState(null)
  const [currentLocation, setCurrentLocation] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [locationError, setLocationError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const subscriptionRef = useRef(null)
  const lastSentAtRef = useRef(0)
  const requestInFlightRef = useRef(false)
  const routesPage = page === 'routes'

  const load = useCallback(async () => {
    try {
      const response = await request('/collector/collection-schedules', { cache: false })
      setSchedules(Array.isArray(response?.data) ? response.data : [])
    } catch (loadError) {
      setError(loadError.message || 'Could not load your assigned collections.')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    const initialLoad = setTimeout(() => load(), 0)
    const timer = setInterval(async () => {
      try {
        const response = await request('/collector/collection-schedules', { cache: false })
        setSchedules(Array.isArray(response?.data) ? response.data : [])
      } catch (loadError) {
        setError(loadError.message || 'Could not refresh your route.')
      }
    }, 20000)
    return () => {
      clearTimeout(initialLoad)
      clearInterval(timer)
    }
  }, [load, refreshKey, request])

  useEffect(() => () => {
    subscriptionRef.current?.remove()
    subscriptionRef.current = null
  }, [])

  const upcomingSchedules = useMemo(
    () => {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      return schedules
        .filter((schedule) => schedule.status === 'scheduled')
        .filter((schedule) => new Date(`${String(schedule.collection_date || '').slice(0, 10)}T00:00:00`) >= today)
        .sort((left, right) => String(left.collection_date).localeCompare(String(right.collection_date)))
    },
    [schedules],
  )
  const visibleSchedules = useMemo(
    () => [...schedules].sort((left, right) => String(left.collection_date).localeCompare(String(right.collection_date))),
    [schedules],
  )

  function stopLocalWatch(scheduleId) {
    subscriptionRef.current?.remove()
    subscriptionRef.current = null
    if (!scheduleId || sharingScheduleId === scheduleId) {
      setSharingScheduleId(null)
      setCurrentLocation(null)
      onSharingChange(null)
    }
  }

  async function shareLocation(schedule) {
    setLocationError('')
    setError('')
    if (subscriptionRef.current) {
      setLocationError('Stop the current location share before starting another route.')
      return
    }
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      if (permission.status !== 'granted') {
        setLocationError('Location permission was not granted. Allow location access to share your route.')
        return
      }

      lastSentAtRef.current = 0
      requestInFlightRef.current = false
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 15000,
          distanceInterval: 10,
        },
        async ({ coords }) => {
          const point = {
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: Number.isFinite(coords.accuracy) ? Math.round(coords.accuracy) : null,
            last_updated_at: new Date().toISOString(),
          }
          setCurrentLocation(point)
          if (requestInFlightRef.current || Date.now() - lastSentAtRef.current < 15000) return
          requestInFlightRef.current = true
          lastSentAtRef.current = Date.now()
          try {
            await request(`/collector/collection-schedules/${schedule.id}/location`, {
              method: 'POST',
              body: JSON.stringify(point),
            })
            setLocationError('')
          } catch (locationUpdateError) {
            setLocationError(locationUpdateError.message || 'Could not update your shared location.')
          } finally {
            requestInFlightRef.current = false
          }
        },
        (watchError) => {
          setLocationError(watchError.message || 'Could not access your location.')
          stopLocalWatch(schedule.id)
        },
      )
      subscriptionRef.current = subscription
      setSharingScheduleId(schedule.id)
      onSharingChange(schedule.id)
    } catch (permissionError) {
      setLocationError(permissionError.message || 'Could not start location sharing.')
    }
  }

  async function stopLocationSharing(schedule) {
    setLocationError('')
    stopLocalWatch(schedule.id)
    try {
      await request(`/collector/collection-schedules/${schedule.id}/location/stop`, { method: 'POST' })
      setNotice('Live location sharing stopped.')
    } catch (stopError) {
      setLocationError(stopError.message || 'Could not stop location sharing.')
    }
  }

  async function completeRoute(schedule) {
    setSavingId(schedule.id)
    setError('')
    setNotice('')
    try {
      await request(`/collector/collection-schedules/${schedule.id}/complete`, { method: 'POST' })
      if (sharingScheduleId === schedule.id) stopLocalWatch(schedule.id)
      setSchedules((current) => current.map((item) => item.id === schedule.id
        ? { ...item, status: 'completed', collector_location: null }
        : item))
      setNotice(`“${schedule.title}” marked complete.`)
    } catch (completeError) {
      setError(completeError.message || 'Could not update this collection.')
    } finally {
      setSavingId(null)
    }
  }

  function confirmComplete(schedule) {
    Alert.alert('Mark collection complete?', `Confirm that “${schedule.title}” has been completed.`, [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Mark complete', onPress: () => completeRoute(schedule) },
    ])
  }

  async function openLocation(location) {
    try {
      await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`)
    } catch (openError) {
      setError(openError.message || 'Could not open the map.')
    }
  }

  return (
    <Page
      eyebrow="FIELD COLLECTION PORTAL"
      title={routesPage ? 'Assigned collections' : 'My route overview'}
      subtitle="See your assigned collection stops and keep completion status up to date."
      refreshing={loading}
      onRefresh={() => {
        setError('')
        setLoading(true)
        setRefreshKey((key) => key + 1)
      }}
    >
      <Notice message={error} />
      <Notice message={notice} success />
      <Notice message={locationError} />

      {!routesPage ? (
        <>
          <HeroCard
            eyebrow="🚛  YOUR COMMUNITY ROUTE"
            title="Every pickup moves"
            accent="Roxas forward."
            subtitle="Stay on top of your assigned collection days and report completed stops."
          />
          <View style={styles.wrapRow}>
            <StatCard label="Assigned stops" value={schedules.length} detail="Across your routes" accent={colors.blue} />
            <StatCard label="Upcoming" value={upcomingSchedules.length} detail="Scheduled stops" accent={colors.orange} />
          </View>
          <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ gap: 4 }}>
              <Text style={[styles.statLabel, { color: colors.mint }]}>COMPLETED</Text>
              <Text style={styles.muted}>Collection stops finished</Text>
            </View>
            <Text style={styles.statValue}>{schedules.filter((schedule) => schedule.status === 'completed').length}</Text>
          </Card>
        </>
      ) : (
        <Card style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Text style={{ color: colors.green, fontSize: 20 }}>⛨</Text>
          <Text style={[styles.muted, { flex: 1 }]}>
            Live location sharing is optional. While active, households in the scheduled barangay and MENRO can see your recent position. Sharing stops when you stop it or complete the collection.
          </Text>
        </Card>
      )}

      <SectionTitle
        eyebrow={routesPage ? 'YOUR FULL ASSIGNMENT' : 'COMING UP'}
        title={`${routesPage ? 'Collection stops' : 'Next collection stops'} · ${routesPage ? schedules.length : upcomingSchedules.length}`}
        detail="Route assignments are provided by the MENRO team."
      />
      {loading && !schedules.length ? (
        <Card><Text style={styles.muted}>Loading your route…</Text></Card>
      ) : (routesPage ? visibleSchedules : upcomingSchedules).length ? (
        (routesPage ? visibleSchedules : upcomingSchedules).map((schedule) => {
          const isSharing = sharingScheduleId === schedule.id
          return (
            <Card key={schedule.id} style={schedule.status === 'completed' ? { borderColor: '#45d98240' } : undefined}>
              <View style={styles.row}>
                <View style={{
                  width: 40,
                  height: 40,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 13,
                  backgroundColor: schedule.status === 'completed' ? '#45d98218' : '#a8ff6012',
                }}>
                  <Text style={{ color: schedule.status === 'completed' ? colors.mint : colors.green, fontSize: 18 }}>
                    {schedule.status === 'completed' ? '✓' : '🚛'}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={styles.cardTitle}>{schedule.title}</Text>
                  <Text style={styles.muted}>{schedule.barangay || 'Roxas'}</Text>
                </View>
                <StatusChip status={schedule.status} />
              </View>
              <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 10, gap: 7 }}>
                <Text style={styles.muted}>▦  {formatDate(schedule.collection_date)}</Text>
                <Text style={styles.muted}>◷  {formatTime(schedule.collection_time)}</Text>
                <Text style={styles.muted}>⌖  {schedule.address || schedule.barangay || 'Address to be announced'}</Text>
                {schedule.description ? <Text style={styles.muted}>{schedule.description}</Text> : null}
              </View>
              {isSharing && currentLocation ? (
                <View style={{ gap: 7 }}>
                  <Text style={{ color: colors.mint, fontSize: 11, fontWeight: '700' }}>
                    ●  Sharing your live location
                  </Text>
                  <Text style={styles.muted}>
                    {currentLocation.latitude.toFixed(5)}, {currentLocation.longitude.toFixed(5)}
                  </Text>
                  <Button label="Open my location in Maps" onPress={() => openLocation(currentLocation)} secondary />
                </View>
              ) : schedule.collector_location ? (
                <Button label="View last shared location" onPress={() => openLocation(schedule.collector_location)} secondary />
              ) : null}
              {schedule.status === 'scheduled' ? (
                <View style={{ gap: 8 }}>
                  <Button
                    label={isSharing || schedule.collector_location ? 'Stop sharing location' : 'Share live location'}
                    onPress={() => (isSharing || schedule.collector_location
                      ? stopLocationSharing(schedule)
                      : shareLocation(schedule))}
                    secondary
                    disabled={Boolean(sharingScheduleId && !isSharing)}
                  />
                  <Button
                    label="Mark complete  ✓"
                    loading={savingId === schedule.id}
                    onPress={() => confirmComplete(schedule)}
                  />
                </View>
              ) : null}
            </Card>
          )
        })
      ) : (
        <EmptyState
          title={routesPage ? 'No collection routes assigned' : 'No upcoming stops'}
          message="The MENRO team will assign a collection schedule to your account when a route is ready."
        />
      )}
    </Page>
  )
}
