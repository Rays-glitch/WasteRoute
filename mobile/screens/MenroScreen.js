import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Linking, Text, View } from 'react-native'
import { Button, Card, EmptyState, Field, Notice, Page, SelectField, SectionTitle, StatCard, StatusChip, formatDate } from '../components'
import { colors, styles } from '../theme'

const emptySchedule = {
  title: '',
  description: '',
  barangay: '',
  address: '',
  collection_date: '',
  collection_time: '',
  collector_id: '',
  status: 'scheduled',
}
const emptyMrf = {
  name: '',
  barangay: '',
  address: '',
  latitude: '',
  longitude: '',
  contact_person: '',
  contact_number: '',
  description: '',
  status: 'active',
}

function listFrom(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.data)) return response.data
  return []
}

export default function MenroScreen({ section, request, onNavigate }) {
  const [schedules, setSchedules] = useState([])
  const [collectors, setCollectors] = useState([])
  const [mrfs, setMrfs] = useState([])
  const [reports, setReports] = useState([])
  const [barangays, setBarangays] = useState([])
  const [scheduleForm, setScheduleForm] = useState(emptySchedule)
  const [mrfForm, setMrfForm] = useState(emptyMrf)
  const [editingSchedule, setEditingSchedule] = useState(null)
  const [editingMrf, setEditingMrf] = useState(null)
  const [remarks, setRemarks] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    try {
      const tasks = {
        overview: [
          request('/collection-schedules'),
          request('/mrfs'),
          request('/waste-reports'),
        ],
        schedules: [
          request('/collection-schedules'),
          request('/menro/collectors'),
          request('/locations/barangays'),
        ],
        mrfs: [
          request('/mrfs'),
          request('/locations/barangays'),
        ],
        reports: [request('/waste-reports')],
      }
      const responses = await Promise.all(tasks[section] || tasks.overview)

      if (section === 'overview') {
        setSchedules(listFrom(responses[0]))
        setMrfs(listFrom(responses[1]))
        setReports(listFrom(responses[2]))
      } else if (section === 'schedules') {
        setSchedules(listFrom(responses[0]))
        setCollectors(listFrom(responses[1]))
        setBarangays(Array.isArray(responses[2]?.data) ? responses[2].data : [])
      } else if (section === 'mrfs') {
        setMrfs(listFrom(responses[0]))
        setBarangays(Array.isArray(responses[1]?.data) ? responses[1].data : [])
      } else if (section === 'reports') {
        setReports(listFrom(responses[0]))
      }
    } catch (loadError) {
      setError(loadError.message || 'Could not load operations data.')
    } finally {
      setLoading(false)
    }
  }, [request, section])

  useEffect(() => {
    const initialLoad = setTimeout(() => load(), 0)
    return () => clearTimeout(initialLoad)
  }, [load, refreshKey])

  useEffect(() => {
    if (!['overview', 'schedules'].includes(section)) return undefined
    const timer = setInterval(async () => {
      try {
        const response = await request('/collection-schedules', { cache: false })
        setSchedules(listFrom(response))
      } catch (loadError) {
        setError(loadError.message || 'Could not refresh collector locations.')
      }
    }, 15000)
    return () => clearInterval(timer)
  }, [request, section])

  const pageInfo = {
    overview: ['MENRO OPERATIONS', 'Operations overview', 'Coordinate collection schedules, recovery facilities, and household reports.'],
    schedules: ['COLLECTION OPERATIONS', 'Collection schedules', 'Publish pickup schedules and assign collectors to local routes.'],
    mrfs: ['RECOVERY NETWORK', 'MRF locations', 'Manage the recovery facilities households can discover.'],
    reports: ['COMMUNITY INBOX', 'Waste reports', 'Review household submissions and share follow-up notes.'],
  }[section] || ['MENRO OPERATIONS', 'Operations overview', 'Coordinate local waste services.']

  const pendingReports = useMemo(
    () => reports.filter((report) => (report.status || 'pending') === 'pending').length,
    [reports],
  )

  function updateSchedule(key, value) {
    setScheduleForm((current) => ({ ...current, [key]: value }))
  }

  function beginScheduleEdit(schedule) {
    setEditingSchedule(schedule)
    setScheduleForm({
      title: schedule.title || '',
      description: schedule.description || '',
      barangay: schedule.barangay || '',
      address: schedule.address || '',
      collection_date: String(schedule.collection_date || '').slice(0, 10),
      collection_time: String(schedule.collection_time || '').slice(0, 5),
      collector_id: String(schedule.collector_id || ''),
      status: schedule.status || 'scheduled',
    })
  }

  function resetScheduleForm() {
    setEditingSchedule(null)
    setScheduleForm(emptySchedule)
  }

  async function saveSchedule() {
    if (
      !scheduleForm.title.trim()
      || !barangays.includes(scheduleForm.barangay)
      || !scheduleForm.collection_date
      || !scheduleForm.collector_id
    ) {
      setError('Enter a title, current barangay, collection date, and assigned collector.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    const payload = {
      title: scheduleForm.title.trim(),
      description: scheduleForm.description.trim() || null,
      barangay: scheduleForm.barangay,
      address: scheduleForm.address.trim() || null,
      collection_date: scheduleForm.collection_date,
      collection_time: scheduleForm.collection_time || null,
      collector_id: Number(scheduleForm.collector_id),
      ...(editingSchedule ? { status: scheduleForm.status } : {}),
    }
    try {
      await request(
        editingSchedule
          ? `/collection-schedules/${editingSchedule.id}`
          : '/collection-schedules',
        {
          method: editingSchedule ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      const message = editingSchedule ? 'Collection schedule updated.' : 'Collection schedule published.'
      resetScheduleForm()
      await load()
      setNotice(message)
    } catch (saveError) {
      setError(saveError.message || 'Could not save this collection schedule.')
    } finally {
      setSaving(false)
    }
  }

  function confirmDeleteSchedule(schedule) {
    Alert.alert('Delete collection schedule?', `“${schedule.title}” will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true)
          setError('')
          try {
            await request(`/collection-schedules/${schedule.id}`, { method: 'DELETE' })
            await load()
            setNotice('Collection schedule deleted.')
          } catch (deleteError) {
            setError(deleteError.message || 'Could not delete this schedule.')
          } finally {
            setSaving(false)
          }
        },
      },
    ])
  }

  function updateMrf(key, value) {
    setMrfForm((current) => ({ ...current, [key]: value }))
  }

  function beginMrfEdit(mrf) {
    setEditingMrf(mrf)
    setMrfForm({
      name: mrf.name || '',
      barangay: mrf.barangay || '',
      address: mrf.address || '',
      latitude: String(mrf.latitude ?? ''),
      longitude: String(mrf.longitude ?? ''),
      contact_person: mrf.contact_person || '',
      contact_number: mrf.contact_number || '',
      description: mrf.description || '',
      status: mrf.status || 'active',
    })
  }

  function resetMrfForm() {
    setEditingMrf(null)
    setMrfForm(emptyMrf)
  }

  async function saveMrf() {
    const latitude = Number(mrfForm.latitude)
    const longitude = Number(mrfForm.longitude)
    if (
      !mrfForm.name.trim()
      || !barangays.includes(mrfForm.barangay)
      || !mrfForm.address.trim()
      || !Number.isFinite(latitude)
      || latitude < -90
      || latitude > 90
      || !Number.isFinite(longitude)
      || longitude < -180
      || longitude > 180
    ) {
      setError('Enter the facility name, current barangay, address, and valid coordinates.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    const payload = {
      name: mrfForm.name.trim(),
      barangay: mrfForm.barangay,
      address: mrfForm.address.trim(),
      latitude,
      longitude,
      contact_person: mrfForm.contact_person.trim() || null,
      contact_number: mrfForm.contact_number.trim() || null,
      description: mrfForm.description.trim() || null,
      status: mrfForm.status,
    }
    try {
      await request(editingMrf ? `/mrfs/${editingMrf.id}` : '/mrfs', {
        method: editingMrf ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      const message = editingMrf ? 'Recovery facility updated.' : 'Recovery facility added.'
      resetMrfForm()
      await load()
      setNotice(message)
    } catch (saveError) {
      setError(saveError.message || 'Could not save this MRF location.')
    } finally {
      setSaving(false)
    }
  }

  function confirmDeleteMrf(mrf) {
    Alert.alert('Delete recovery facility?', `“${mrf.name}” will be removed from the directory.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true)
          setError('')
          try {
            await request(`/mrfs/${mrf.id}`, { method: 'DELETE' })
            await load()
            setNotice('Recovery facility deleted.')
          } catch (deleteError) {
            setError(deleteError.message || 'Could not delete this MRF.')
          } finally {
            setSaving(false)
          }
        },
      },
    ])
  }

  async function reviewReport(report, status) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await request(`/waste-reports/${report.id}/review`, {
        method: 'PUT',
        body: JSON.stringify({
          status,
          menro_remarks: remarks[report.id] ?? report.menro_remarks ?? '',
        }),
      })
      await load()
      setNotice(`Report #${report.id} ${status}.`)
    } catch (reviewError) {
      setError(reviewError.message || 'Could not review this report.')
    } finally {
      setSaving(false)
    }
  }

  async function openLocation(latitude, longitude) {
    try {
      await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`)
    } catch (openError) {
      setError(openError.message || 'Could not open the map.')
    }
  }

  return (
    <Page
      eyebrow={pageInfo[0]}
      title={pageInfo[1]}
      subtitle={pageInfo[2]}
      refreshing={loading}
      onRefresh={() => {
        setError('')
        setNotice('')
        setLoading(true)
        setRefreshKey((key) => key + 1)
      }}
    >
      <Notice message={error} />
      <Notice message={notice} success />

      {section === 'overview' ? (
        <>
          <Card style={{ backgroundColor: colors.raised }}>
            <Text style={styles.eyebrow}>ROXAS WASTE OPERATIONS</Text>
            <Text style={styles.heroTitle}>Better coordination.{'\n'}<Text style={styles.heroAccent}>Cleaner communities.</Text></Text>
            <Text style={styles.muted}>Keep collections moving and turn community feedback into action.</Text>
            <Button label="Manage collection plans  →" onPress={() => onNavigate('schedules')} />
          </Card>
          <View style={styles.wrapRow}>
            <StatCard label="Schedules" value={schedules.length} detail="Collection plans" accent={colors.blue} />
            <StatCard label="MRF locations" value={mrfs.length} detail="Recovery facilities" accent={colors.mint} />
          </View>
          <View style={styles.wrapRow}>
            <StatCard label="Pending reports" value={pendingReports} detail="Needs your review" accent={colors.orange} />
            <StatCard label="Total reports" value={reports.length} detail="Household submissions" accent={colors.purple} />
          </View>
          <SectionTitle
            eyebrow="WHAT NEEDS ATTENTION"
            title="Next collection plans"
            detail="Upcoming schedules managed by your team."
            action={<Button label="All" onPress={() => onNavigate('schedules')} secondary />}
          />
          {schedules.slice(0, 4).map((schedule) => (
            <ScheduleSummary
              key={schedule.id}
              onOpenLocation={openLocation}
              schedule={schedule}
            />
          ))}
          {!schedules.length ? (
            <EmptyState title="No collection schedules yet" message="Create a schedule to coordinate your first pickup route." />
          ) : null}
        </>
      ) : null}

      {section === 'schedules' ? (
        <>
          <Card>
            <SectionTitle
              eyebrow={editingSchedule ? 'UPDATE ROUTE DETAILS' : 'PUBLISH A PICKUP'}
              title={editingSchedule ? 'Edit schedule' : 'New schedule'}
              detail="Schedules are assigned to a collector and shared with households in that barangay."
            />
            <Field label="Schedule title" maxLength={255} onChangeText={(value) => updateSchedule('title', value)} value={scheduleForm.title} />
            <SelectField
              label="Barangay"
              onChange={(value) => updateSchedule('barangay', value)}
              options={barangays.map((value) => ({ label: value, value }))}
              placeholder="Select a barangay"
              value={scheduleForm.barangay}
            />
            <Field label="Collection address · optional" maxLength={255} onChangeText={(value) => updateSchedule('address', value)} value={scheduleForm.address} />
            <Field label="Date · YYYY-MM-DD" autoCapitalize="none" onChangeText={(value) => updateSchedule('collection_date', value)} placeholder="2026-12-01" value={scheduleForm.collection_date} />
            <Field label="Pickup time · 24-hour HH:MM" autoCapitalize="none" onChangeText={(value) => updateSchedule('collection_time', value)} placeholder="08:30" value={scheduleForm.collection_time} />
            <SelectField
              label="Assigned collector"
              onChange={(value) => updateSchedule('collector_id', String(value))}
              options={collectors.map((collector) => ({ label: `${collector.name} · ${collector.email}`, value: String(collector.id) }))}
              placeholder="Select a collector"
              value={scheduleForm.collector_id}
            />
            {editingSchedule ? (
              <SelectField
                label="Status"
                onChange={(value) => updateSchedule('status', value)}
                options={[
                  { label: 'Scheduled', value: 'scheduled' },
                  { label: 'Completed', value: 'completed' },
                  { label: 'Cancelled', value: 'cancelled' },
                ]}
                value={scheduleForm.status}
              />
            ) : null}
            <Field label="Route notes · optional" multiline onChangeText={(value) => updateSchedule('description', value)} value={scheduleForm.description} />
            <Button label={editingSchedule ? 'Save changes  ✓' : 'Publish schedule  →'} loading={saving} onPress={saveSchedule} />
            {editingSchedule ? <Button label="Cancel edit" onPress={resetScheduleForm} secondary /> : null}
          </Card>
          <SectionTitle
            eyebrow="YOUR TEAM'S CALENDAR"
            title={`Published schedules · ${schedules.length}`}
          />
          {schedules.map((schedule) => (
            <Card key={schedule.id}>
              <View style={styles.row}>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={styles.cardTitle}>{schedule.title}</Text>
                  <Text style={styles.muted}>{formatDate(schedule.collection_date)} · {schedule.barangay}</Text>
                  <Text style={styles.muted}>🚛  {schedule.collector?.name || 'Unassigned'}</Text>
                </View>
                <StatusChip status={schedule.status} />
              </View>
              {schedule.collector_location ? (
                <Button label="View live collector location" onPress={() => openLocation(schedule.collector_location.latitude, schedule.collector_location.longitude)} secondary />
              ) : null}
              <View style={styles.row}>
                <Button label="Edit" onPress={() => beginScheduleEdit(schedule)} secondary style={{ flex: 1 }} />
                <Button label="Delete" onPress={() => confirmDeleteSchedule(schedule)} danger style={{ flex: 1 }} disabled={saving} />
              </View>
            </Card>
          ))}
          {!schedules.length && !loading ? (
            <EmptyState title="No schedules have been created yet" message="Create a schedule to coordinate a pickup route." />
          ) : null}
        </>
      ) : null}

      {section === 'mrfs' ? (
        <>
          <Card>
            <SectionTitle
              eyebrow={editingMrf ? 'UPDATE THE DIRECTORY' : 'ADD A DROP-OFF POINT'}
              title={editingMrf ? 'Edit MRF' : 'New MRF location'}
              detail="Only active facilities appear in the household explorer."
            />
            <Field label="Facility name" maxLength={255} onChangeText={(value) => updateMrf('name', value)} value={mrfForm.name} />
            <SelectField
              label="Barangay"
              onChange={(value) => updateMrf('barangay', value)}
              options={barangays.map((value) => ({ label: value, value }))}
              placeholder="Select a barangay"
              value={mrfForm.barangay}
            />
            <Field label="Street address" multiline onChangeText={(value) => updateMrf('address', value)} value={mrfForm.address} />
            <Field keyboardType="decimal-pad" label="Latitude" onChangeText={(value) => updateMrf('latitude', value)} placeholder="13.123456" value={mrfForm.latitude} />
            <Field keyboardType="decimal-pad" label="Longitude" onChangeText={(value) => updateMrf('longitude', value)} placeholder="121.123456" value={mrfForm.longitude} />
            <Field label="Contact person · optional" onChangeText={(value) => updateMrf('contact_person', value)} value={mrfForm.contact_person} />
            <Field keyboardType="phone-pad" label="Contact number · optional" onChangeText={(value) => updateMrf('contact_number', value)} value={mrfForm.contact_number} />
            <Field label="Description · optional" multiline onChangeText={(value) => updateMrf('description', value)} value={mrfForm.description} />
            <SelectField
              label="Directory status"
              onChange={(value) => updateMrf('status', value)}
              options={[
                { label: 'Active', value: 'active' },
                { label: 'Inactive', value: 'inactive' },
              ]}
              value={mrfForm.status}
            />
            <Button label={editingMrf ? 'Save MRF  ✓' : 'Add MRF  →'} loading={saving} onPress={saveMrf} />
            {editingMrf ? <Button label="Cancel edit" onPress={resetMrfForm} secondary /> : null}
          </Card>
          <SectionTitle eyebrow="ROXAS RECOVERY NETWORK" title={`All facilities · ${mrfs.length}`} />
          {mrfs.map((mrf) => (
            <Card key={mrf.id}>
              <View style={styles.row}>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={styles.eyebrow}>{mrf.barangay}</Text>
                  <Text style={styles.cardTitle}>{mrf.name}</Text>
                  <Text style={styles.muted}>{mrf.address}</Text>
                </View>
                <StatusChip status={mrf.status} />
              </View>
              <View style={styles.row}>
                <Button label="Edit" onPress={() => beginMrfEdit(mrf)} secondary style={{ flex: 1 }} />
                <Button label="Delete" onPress={() => confirmDeleteMrf(mrf)} danger style={{ flex: 1 }} disabled={saving} />
              </View>
            </Card>
          ))}
          {!mrfs.length && !loading ? (
            <EmptyState title="No MRF locations yet" message="Add a facility to make it available in the household explorer." />
          ) : null}
        </>
      ) : null}

      {section === 'reports' ? (
        <>
          <View style={styles.wrapRow}>
            <StatCard label="Total reports" value={reports.length} detail="Community submissions" accent={colors.blue} />
            <StatCard label="Pending" value={pendingReports} detail="Waiting for review" accent={colors.orange} />
            <StatCard label="Approved" value={reports.filter((report) => report.status === 'approved').length} detail="Confirmed reports" accent={colors.mint} />
          </View>
          {reports.map((report) => (
            <Card key={report.id}>
              <View style={styles.row}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.cardTitle, { textTransform: 'capitalize' }]}>{report.waste_type}</Text>
                  <Text style={styles.muted}>
                    {report.household_name || `Household #${report.household_id || '—'}`}
                    {' · '}{report.barangay || 'Barangay not set'}
                    {' · '}{formatDate(report.created_at)}
                  </Text>
                </View>
                <StatusChip status={report.status} />
              </View>
              <Text style={{ color: colors.green, fontWeight: '800' }}>
                {Number(report.quantity_kg || 0).toLocaleString('en-PH')} kg
              </Text>
              <Text style={styles.muted}>{report.description || 'No details provided.'}</Text>
              {report.status === 'pending' ? (
                <>
                  <Field
                    label="Follow-up note"
                    maxLength={2000}
                    multiline
                    onChangeText={(value) => setRemarks((current) => ({ ...current, [report.id]: value }))}
                    placeholder="Add a note for the household"
                    value={remarks[report.id] ?? report.menro_remarks ?? ''}
                  />
                  <View style={styles.row}>
                    <Button label="Reject" danger onPress={() => reviewReport(report, 'rejected')} disabled={saving} style={{ flex: 1 }} />
                    <Button label="Approve  ✓" onPress={() => reviewReport(report, 'approved')} disabled={saving} style={{ flex: 1 }} />
                  </View>
                </>
              ) : report.menro_remarks ? (
                <Text style={{ color: colors.orange, fontSize: 12 }}>Team note: {report.menro_remarks}</Text>
              ) : null}
            </Card>
          ))}
          {!reports.length && !loading ? (
            <EmptyState title="No household reports yet" message="Community submissions will appear here for review." />
          ) : null}
        </>
      ) : null}
    </Page>
  )
}

function ScheduleSummary({ schedule, onOpenLocation }) {
  return (
    <Card>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={styles.cardTitle}>{schedule.title}</Text>
          <Text style={styles.muted}>{formatDate(schedule.collection_date)} · {schedule.barangay}</Text>
          <Text style={styles.muted}>🚛  {schedule.collector?.name || 'Unassigned'}</Text>
          {schedule.collector_location ? (
            <Text style={{ color: colors.mint, fontSize: 11, fontWeight: '700' }}>
              Live location shared · {new Date(schedule.collector_location.last_updated_at).toLocaleTimeString()}
            </Text>
          ) : null}
        </View>
        <StatusChip status={schedule.status} />
      </View>
      {schedule.collector_location ? (
        <Button
          label="View live location"
          onPress={() => onOpenLocation(schedule.collector_location.latitude, schedule.collector_location.longitude)}
          secondary
        />
      ) : null}
    </Card>
  )
}
