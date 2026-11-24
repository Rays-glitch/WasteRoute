import { useCallback, useEffect, useState } from 'react'
import { Linking, Text, TouchableOpacity, View } from 'react-native'
import { Button, Card, EmptyState, HeroCard, Notice, Page, SectionTitle, StatCard, formatDate, formatTime } from '../components'
import { colors, styles } from '../theme'

const missions = [
  {
    key: 'game',
    icon: '✦',
    type: 'DAILY QUEST',
    title: 'Sort your waste',
    detail: 'Play a sorting challenge and earn XP for your household.',
    reward: '+ XP',
    accent: colors.green,
  },
  {
    key: 'schedule',
    icon: '▦',
    type: 'COMMUNITY QUEST',
    title: 'Check collection day',
    detail: 'Stay ready for the next pickup in your barangay.',
    reward: 'Get ready',
    accent: colors.mint,
  },
  {
    key: 'mrf',
    icon: '◎',
    type: 'EXPLORATION',
    title: 'Find an MRF nearby',
    detail: 'Discover a responsible place to drop off recyclables.',
    reward: 'Explore',
    accent: colors.blue,
  },
]

const levelName = (level) => (
  level <= 1 ? 'Seedling' : level <= 3 ? 'Sprout' : level <= 5 ? 'Sapling' : 'Eco Guardian'
)

export default function HomeScreen({ user, request, onNavigate }) {
  const [household, setHousehold] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [nextSchedule, setNextSchedule] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    try {
      const [householdResponse, schedulesResponse] = await Promise.all([
        request('/household'),
        request('/household/collection-schedules', { cache: false }),
      ])
      const data = householdResponse?.data || {}
      setHousehold(data.household || householdResponse?.household || null)
      setDashboard(data.dashboard || householdResponse?.dashboard || null)
      const schedules = Array.isArray(schedulesResponse?.data) ? schedulesResponse.data : []
      const upcoming = schedules
        .filter((schedule) => schedule.status === 'scheduled')
        .sort((left, right) => String(left.collection_date || '').localeCompare(String(right.collection_date || '')))
      setNextSchedule(upcoming[0] || null)
    } catch (loadError) {
      setError(loadError.message || 'Could not load your eco dashboard.')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    const initialLoad = setTimeout(() => load(), 0)
    return () => clearTimeout(initialLoad)
  }, [load, refreshKey])

  const name = household?.name || household?.household_name || user?.name || 'Household'
  const xp = Number(dashboard?.xp ?? household?.xp ?? 0)
  const points = Number(dashboard?.eco_points ?? household?.eco_points ?? 0)
  const level = Math.max(1, Number(dashboard?.level ?? household?.level ?? 1))
  const xpProgress = Math.min(100, Math.max(0, xp % 100))
  const recentGames = dashboard?.recent_games || []

  async function openLocation() {
    const location = nextSchedule?.collector_location
    if (!location) return
    const url = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`
    try {
      await Linking.openURL(url)
    } catch (openError) {
      setError(openError.message || 'Could not open the map.')
    }
  }

  return (
    <Page
      eyebrow="YOUR ECO ADVENTURE"
      title={`Hey, ${name.split(' ')[0]}!`}
      subtitle="Small habits today. A greener Roxas tomorrow."
      refreshing={loading}
      onRefresh={() => {
        setError('')
        setLoading(true)
        setRefreshKey((key) => key + 1)
      }}
    >
      <Notice message={error} />

      <HeroCard
        eyebrow="✦  YOUR JOURNEY STARTS HERE"
        title="Ready to make"
        accent="an impact?"
        subtitle="Complete eco-missions, build greener habits, and help make Roxas a cleaner place to live."
      >
        <View style={styles.row}>
          <Text style={[styles.muted, { color: '#b0cbb9', flex: 1 }]}>
            ⌖  {household?.barangay || 'Roxas'}, Oriental Mindoro
          </Text>
          <Text style={[styles.pillText, { color: colors.green, fontSize: 8 }]}>LET&apos;S GROW</Text>
        </View>
      </HeroCard>

      <Card style={{ padding: 15 }}>
        <View style={styles.row}>
          <View style={{
            width: 58,
            height: 58,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#63c9ff12',
            borderWidth: 1,
            borderColor: '#63c9ff30',
          }}>
            <Text style={{ color: colors.green, fontSize: 12, fontWeight: '800' }}>LVL</Text>
            <Text style={{ color: colors.green, fontSize: 17, fontWeight: '800' }}>{String(level).padStart(2, '0')}</Text>
          </View>
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={styles.eyebrow}>YOUR ECO RANK</Text>
            <Text style={styles.cardTitle}>{levelName(level)} <Text style={{ color: colors.muted, fontSize: 12 }}>· Level {level}</Text></Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${xpProgress}%` }]} />
            </View>
            <Text style={[styles.muted, { fontSize: 10 }]}>{xpProgress}/100 XP · {100 - xpProgress} XP to your next level</Text>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={styles.row}>
          <Text style={styles.muted}>⚡  Total XP</Text>
          <Text style={{ color: colors.green, fontSize: 14, fontWeight: '800' }}>{xp.toLocaleString()} XP</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.muted}>♻  Eco points</Text>
          <Text style={{ color: colors.green, fontSize: 14, fontWeight: '800' }}>{points.toLocaleString()}</Text>
        </View>
      </Card>

      <View style={styles.wrapRow}>
        <StatCard label="Challenges" value={dashboard?.completed_games ?? 0} detail="Games completed" accent={colors.blue} />
        <StatCard label="Right answers" value={dashboard?.total_correct_answers ?? 0} detail="Great sorting!" accent={colors.mint} />
      </View>

      <SectionTitle
        eyebrow="MAKE A DIFFERENCE"
        title="Today's missions"
        detail="Pick a quest and keep your eco-streak alive."
      />
      {missions.map((mission) => (
        <TouchableOpacity
          accessibilityRole="button"
          key={mission.key}
          onPress={() => onNavigate(mission.key)}
          style={[styles.card, { flexDirection: 'row', alignItems: 'flex-start', padding: 14 }]}
        >
          <View style={{
            width: 42,
            height: 42,
            borderRadius: 13,
            backgroundColor: `${mission.accent}18`,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Text style={{ color: mission.accent, fontSize: 21 }}>{mission.icon}</Text>
          </View>
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={[styles.eyebrow, { color: mission.accent, fontSize: 8 }]}>{mission.type}</Text>
            <Text style={styles.cardTitle}>{mission.title}</Text>
            <Text style={styles.muted}>{mission.detail}</Text>
          </View>
          <Text style={{ color: mission.accent, fontSize: 10, fontWeight: '800' }}>{mission.reward}  ›</Text>
        </TouchableOpacity>
      ))}

      <Card>
        <SectionTitle
          eyebrow="DON'T MISS IT"
          title={nextSchedule ? 'Next collection' : 'Stay collection-ready'}
          action={<Text style={{ color: colors.green, fontSize: 19 }}>▦</Text>}
        />
        {nextSchedule ? (
          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.green, fontSize: 11, fontWeight: '800' }}>
              {formatDate(nextSchedule.collection_date)} · {formatTime(nextSchedule.collection_time)}
            </Text>
            <Text style={styles.cardTitle}>{nextSchedule.title}</Text>
            <Text style={styles.muted}>
              {nextSchedule.address || nextSchedule.barangay || household?.barangay || ''}
            </Text>
            {nextSchedule.collector?.name ? (
              <Text style={styles.muted}>🚛  {nextSchedule.collector.name}</Text>
            ) : null}
            {nextSchedule.collector_location ? (
              <Button label="Open collector's live location" onPress={openLocation} secondary />
            ) : null}
            <Button label="View all updates" onPress={() => onNavigate('schedule')} secondary />
          </View>
        ) : (
          <EmptyState
            title={loading ? 'Checking your barangay calendar…' : 'No upcoming collections posted'}
            message="When your collection team publishes a schedule for your barangay, it will appear here."
          />
        )}
      </Card>

      {recentGames.length > 0 ? (
        <Card>
          <SectionTitle eyebrow="KEEP GROWING" title="Recent challenges" />
          {recentGames.map((game) => (
            <View key={game.id} style={[styles.row, { paddingVertical: 8, borderTopWidth: 1, borderColor: colors.border }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.cardTitle}>{game.game_mode || 'Sorting challenge'}</Text>
                <Text style={styles.muted}>{formatDate(game.completed_at || game.started_at)}</Text>
              </View>
              <Text style={{ color: colors.green, fontWeight: '800' }}>+{game.total_points || 0} XP</Text>
            </View>
          ))}
        </Card>
      ) : null}
    </Page>
  )
}
