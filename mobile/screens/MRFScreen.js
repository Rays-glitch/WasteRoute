import { useCallback, useEffect, useMemo, useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { Button, Card, EmptyState, Field, HeroCard, Notice, Page, SelectField, SectionTitle } from '../components'
import { colors, styles } from '../theme'

export default function MRFScreen({ request }) {
  const [locations, setLocations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [barangayFilter, setBarangayFilter] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    try {
      const response = await request('/active-mrfs')
      setLocations(Array.isArray(response?.data) ? response.data : [])
    } catch (loadError) {
      setError(loadError.message || 'Could not load recovery facilities.')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    const initialLoad = setTimeout(() => load(), 0)
    return () => clearTimeout(initialLoad)
  }, [load, refreshKey])

  const barangays = useMemo(
    () => [...new Set(locations.map((location) => location.barangay).filter(Boolean))].sort(),
    [locations],
  )
  const visibleLocations = useMemo(() => locations.filter((location) => {
    const matchesBarangay = !barangayFilter || location.barangay === barangayFilter
    const text = `${location.name || ''} ${location.barangay || ''} ${location.address || ''} ${location.description || ''}`.toLowerCase()
    return matchesBarangay && text.includes(search.trim().toLowerCase())
  }), [barangayFilter, locations, search])

  async function openDirections(location) {
    const destination = location.latitude && location.longitude
      ? `${location.latitude},${location.longitude}`
      : location.address
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
    try {
      await Linking.openURL(url)
    } catch (openError) {
      setError(openError.message || 'Could not open directions.')
    }
  }

  async function callFacility(number) {
    try {
      await Linking.openURL(`tel:${number}`)
    } catch (openError) {
      setError(openError.message || 'Could not start the phone call.')
    }
  }

  return (
    <Page
      eyebrow="EXPLORE LOCAL DROP-OFFS"
      title="MRF explorer"
      subtitle="Find active Materials Recovery Facilities and choose a responsible place to drop off recyclables."
      refreshing={loading}
      onRefresh={() => {
        setError('')
        setLoading(true)
        setRefreshKey((key) => key + 1)
      }}
    >
      <Notice message={error} />
      <HeroCard
        eyebrow="⌖  ROXAS RECOVERY NETWORK"
        title="Give useful materials"
        accent="a second life."
        subtitle="Explore active MRFs around Roxas, check what’s close by, and open directions before you go."
      />

      <Card>
        <SectionTitle
          eyebrow="ACTIVE FACILITIES"
          title={`${visibleLocations.length} recovery point${visibleLocations.length === 1 ? '' : 's'}`}
          detail="Search by facility, address, or barangay."
        />
        <Field
          autoCapitalize="none"
          label="Search facilities"
          onChangeText={setSearch}
          placeholder="Name, address, or barangay"
          value={search}
        />
        <SelectField
          label="Filter by barangay"
          onChange={setBarangayFilter}
          options={[
            { label: 'All barangays', value: '' },
            ...barangays.map((barangay) => ({ label: barangay, value: barangay })),
          ]}
          value={barangayFilter}
        />
      </Card>

      {visibleLocations.length ? visibleLocations.map((location) => (
        <Card key={location.id}>
          <View style={styles.row}>
            <Text style={{ color: colors.green, fontSize: 24 }}>♻</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.eyebrow}>{location.barangay || 'ROXAS'}</Text>
              <Text style={styles.cardTitle}>{location.name}</Text>
            </View>
            <Text style={[styles.pillText, { color: colors.mint, letterSpacing: 0 }]}>ACTIVE</Text>
          </View>
          <Text style={styles.muted}>⌖  {location.address}</Text>
          {location.description ? <Text style={styles.muted}>{location.description}</Text> : null}
          {location.contact_person ? <Text style={styles.muted}>Contact: {location.contact_person}</Text> : null}
          {location.contact_number ? (
            <Button label={`Call ${location.contact_number}`} onPress={() => callFacility(location.contact_number)} secondary />
          ) : null}
          <Button label="Get directions  →" onPress={() => openDirections(location)} />
        </Card>
      )) : !loading ? (
        <EmptyState
          title={locations.length ? 'No facilities match those filters' : 'No active MRFs available yet'}
          message={locations.length
            ? 'Try another search or barangay.'
            : 'Active recovery facilities will show here when they are added by your local team.'}
        />
      ) : null}
    </Page>
  )
}
