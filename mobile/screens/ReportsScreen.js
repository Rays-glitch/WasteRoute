import { useCallback, useEffect, useMemo, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { Button, Card, EmptyState, Field, HeroCard, Notice, Page, SectionTitle, StatusChip } from '../components'
import { colors, styles } from '../theme'

const wasteTypes = ['biodegradable', 'recyclable', 'residual', 'hazardous']
const filters = ['all', 'pending', 'approved', 'rejected']

export default function ReportsScreen({ request }) {
  const [reports, setReports] = useState([])
  const [wasteType, setWasteType] = useState(wasteTypes[0])
  const [quantity, setQuantity] = useState('')
  const [description, setDescription] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    try {
      const response = await request('/my-waste-reports')
      setReports(Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : [])
    } catch (loadError) {
      setError(loadError.message || 'Could not load your waste reports.')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    const initialLoad = setTimeout(() => load(), 0)
    return () => clearTimeout(initialLoad)
  }, [load, refreshKey])

  const visibleReports = useMemo(
    () => filter === 'all'
      ? reports
      : reports.filter((report) => (report.status || 'pending') === filter),
    [filter, reports],
  )
  const totalQuantity = reports.reduce((sum, report) => sum + Number(report.quantity_kg || 0), 0)
  const pendingCount = reports.filter((report) => (report.status || 'pending') === 'pending').length

  async function submitReport() {
    const weight = Number(quantity)
    if (!Number.isFinite(weight) || weight <= 0 || weight > 999999) {
      setError('Enter a quantity greater than 0 kg and no more than 999,999 kg.')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      const response = await request('/waste-reports', {
        method: 'POST',
        body: JSON.stringify({
          waste_type: wasteType,
          quantity_kg: weight,
          description: description.trim() || null,
        }),
      })
      setSuccess(response?.message || 'Your report was submitted for review.')
      setQuantity('')
      setDescription('')
      setRefreshKey((key) => key + 1)
    } catch (submitError) {
      setError(submitError.message || 'Could not submit your report.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Page
      eyebrow="MAKE YOUR COMMUNITY VISIBLE"
      title="Waste reports"
      subtitle="Share a local waste concern and follow the status of your household reports."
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
        eyebrow="♻  HOUSEHOLD IMPACT LOG"
        title="Small reports can make"
        accent="a cleaner community."
        subtitle="Send waste details to the local team and keep a record of what your household has reported."
      />

      <View style={styles.wrapRow}>
        <Card style={{ flex: 1, minWidth: 100 }}>
          <Text style={styles.statLabel}>REPORTS SUBMITTED</Text>
          <Text style={styles.statValue}>{reports.length}</Text>
          <Text style={styles.muted}>Household reports</Text>
        </Card>
        <Card style={{ flex: 1, minWidth: 100 }}>
          <Text style={[styles.statLabel, { color: colors.blue }]}>WASTE REPORTED</Text>
          <Text style={styles.statValue}>{totalQuantity.toLocaleString('en-PH', { maximumFractionDigits: 2 })}<Text style={{ fontSize: 12 }}> kg</Text></Text>
          <Text style={styles.muted}>Across all reports</Text>
        </Card>
      </View>
      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ gap: 4 }}>
          <Text style={[styles.statLabel, { color: colors.orange }]}>AWAITING REVIEW</Text>
          <Text style={styles.muted}>Pending reports</Text>
        </View>
        <Text style={styles.statValue}>{pendingCount}</Text>
      </Card>

      <Card>
        <SectionTitle
          eyebrow="SEND TO THE LOCAL TEAM"
          title="Submit a waste report"
          detail="Reports are sent to MENRO for review."
        />
        <Text style={styles.label}>Waste category</Text>
        <View style={styles.wrapRow}>
          {wasteTypes.map((type) => {
            const selected = type === wasteType
            return (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={type}
                onPress={() => setWasteType(type)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderRadius: 18,
                  backgroundColor: selected ? colors.green : colors.raised,
                  borderWidth: 1,
                  borderColor: selected ? colors.green : colors.border,
                }}
              >
                <Text style={{
                  color: selected ? colors.greenDark : colors.muted,
                  fontSize: 11,
                  fontWeight: '700',
                  textTransform: 'capitalize',
                }}>
                  {type}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
        <Field
          keyboardType="decimal-pad"
          label="Approximate quantity (kg)"
          onChangeText={setQuantity}
          placeholder="e.g. 2.5"
          value={quantity}
        />
        <Field
          label="Additional details · optional"
          maxLength={2000}
          multiline
          onChangeText={setDescription}
          placeholder="Add helpful context for the MENRO team"
          value={description}
        />
        <Button
          label="Submit report  →"
          loading={submitting}
          onPress={submitReport}
          disabled={!quantity}
        />
      </Card>

      <Card>
        <SectionTitle
          eyebrow="YOUR HOUSEHOLD"
          title={`Report history · ${reports.length}`}
        />
        <View style={styles.wrapRow}>
          {filters.map((item) => {
            const selected = item === filter
            return (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={item}
                onPress={() => setFilter(item)}
                style={{
                  paddingHorizontal: 11,
                  paddingVertical: 8,
                  borderRadius: 18,
                  backgroundColor: selected ? '#63c9ff12' : colors.raised,
                  borderWidth: 1,
                  borderColor: selected ? '#63c9ff40' : colors.border,
                }}
              >
                <Text style={{
                  color: selected ? colors.green : colors.muted,
                  fontSize: 10,
                  fontWeight: '700',
                  textTransform: 'capitalize',
                }}>
                  {item}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
        {visibleReports.length === 0 ? (
          <EmptyState
            title={reports.length ? 'No reports with this status' : 'Your report history starts here'}
            message={reports.length ? 'Choose another status to see more reports.' : 'Submit your first report to help your community.'}
          />
        ) : visibleReports.map((report) => (
          <View key={report.id} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, gap: 7 }}>
            <View style={styles.row}>
              <Text style={[styles.cardTitle, { textTransform: 'capitalize', flex: 1 }]}>
                {report.waste_type}
              </Text>
              <StatusChip status={report.status} />
            </View>
            <Text style={styles.muted}>{report.description || 'No additional details provided.'}</Text>
            <Text style={styles.muted}>
              {Number(report.quantity_kg || 0).toLocaleString('en-PH', { maximumFractionDigits: 2 })} kg
              {report.created_at ? ` · ${new Date(report.created_at).toLocaleDateString('en-PH')}` : ''}
            </Text>
            {report.menro_remarks ? (
              <Text style={{ color: colors.orange, fontSize: 12, lineHeight: 18 }}>
                Team note: {report.menro_remarks}
              </Text>
            ) : null}
          </View>
        ))}
      </Card>
    </Page>
  )
}
