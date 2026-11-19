import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import * as SecureStore from 'expo-secure-store'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { apiRequest } from './api'
import LoginScreen from './screens/LoginScreen'
import RegisterScreen from './screens/RegisterScreen'
import HomeScreen from './screens/HomeScreen'
import GameScreen from './screens/GameScreen'
import ScheduleScreen from './screens/ScheduleScreen'
import MRFScreen from './screens/MRFScreen'
import ReportsScreen from './screens/ReportsScreen'
import ProfileScreen from './screens/ProfileScreen'
import MenroScreen from './screens/MenroScreen'
import CollectorScreen from './screens/CollectorScreen'
import { colors, styles } from './theme'

const SESSION_KEY = 'wasteroute_session'
const allowedRoles = ['household', 'menro', 'collector']
const navigation = {
  household: [
    { key: 'home', label: 'Home', icon: '⌂' },
    { key: 'game', label: 'Play', icon: '✦' },
    { key: 'schedule', label: 'Schedule', icon: '▦' },
    { key: 'mrf', label: 'MRF', icon: '◎' },
    { key: 'reports', label: 'Reports', icon: '☷' },
    { key: 'profile', label: 'Profile', icon: '○' },
  ],
  menro: [
    { key: 'overview', label: 'Overview', icon: '⌂' },
    { key: 'schedules', label: 'Schedules', icon: '▦' },
    { key: 'mrfs', label: 'MRFs', icon: '◎' },
    { key: 'reports', label: 'Reports', icon: '☷' },
  ],
  collector: [
    { key: 'overview', label: 'Overview', icon: '⌂' },
    { key: 'routes', label: 'My routes', icon: '➤' },
  ],
}

function firstTab(role) {
  return navigation[role]?.[0]?.key || 'home'
}

function roleTitle(role) {
  return {
    household: 'HOUSEHOLD ECO-PORTAL',
    menro: 'MENRO CONTROL CENTER',
    collector: 'COLLECTOR FIELD PORTAL',
  }[role] || 'WASTE MANAGEMENT'
}

export default function App() {
  const [session, setSession] = useState(null)
  const [activeTab, setActiveTab] = useState('home')
  const [authScreen, setAuthScreen] = useState('login')
  const [authNotice, setAuthNotice] = useState('')
  const [sharedScheduleId, setSharedScheduleId] = useState(null)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    let active = true

    async function restoreSession() {
      try {
        const savedSession = await SecureStore.getItemAsync(SESSION_KEY)
        if (!savedSession) return

        const parsed = JSON.parse(savedSession)
        if (!parsed.token || !parsed.user || !allowedRoles.includes(parsed.user.role)) {
          await SecureStore.deleteItemAsync(SESSION_KEY)
          return
        }

        try {
          const user = await apiRequest('/user', { token: parsed.token })
          const restoredUser = user?.user || user?.data?.user || user
          if (active) {
            setSession({ token: parsed.token, user: restoredUser })
            setActiveTab(firstTab(restoredUser.role))
          }
        } catch (error) {
          if (error.status === 401) {
            await SecureStore.deleteItemAsync(SESSION_KEY)
          } else if (active) {
            setSession(parsed)
            setActiveTab(firstTab(parsed.user.role))
          }
        }
      } catch (error) {
        await SecureStore.deleteItemAsync(SESSION_KEY)
        console.warn('Could not restore the saved WasteRoute session.', error)
      } finally {
        if (active) setBooting(false)
      }
    }

    restoreSession()
    return () => {
      active = false
    }
  }, [])

  const logout = useCallback(async () => {
    if (session?.token) {
      if (session.user.role === 'collector' && sharedScheduleId) {
        try {
          await apiRequest(`/collector/collection-schedules/${sharedScheduleId}/location/stop`, {
            method: 'POST',
            token: session.token,
          })
        } catch (error) {
          console.warn('Could not stop live location before signing out.', error)
        }
      }
      try {
        await apiRequest('/logout', { method: 'POST', token: session.token })
      } catch (error) {
        console.warn('Logout request failed; clearing this device session.', error)
      }
    }

    await SecureStore.deleteItemAsync(SESSION_KEY)
    setSharedScheduleId(null)
    setSession(null)
    setActiveTab('home')
    setAuthScreen('login')
  }, [session, sharedScheduleId])

  const request = useCallback(async (endpoint, options = {}) => {
    try {
      return await apiRequest(endpoint, { ...options, token: session?.token })
    } catch (error) {
      if (error.status === 401) await logout()
      throw error
    }
  }, [logout, session])

  async function login(credentials) {
    const response = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    })
    const result = response?.data || response
    if (!result.token || !result.user) {
      throw new Error('The login response is missing account information.')
    }
    if (!allowedRoles.includes(result.user.role)) {
      throw new Error('This account role is not supported by the mobile app.')
    }

    const nextSession = { token: result.token, user: result.user }
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(nextSession))
    setSession(nextSession)
    setActiveTab(firstTab(result.user.role))
    setAuthNotice('')
  }

  function registered(email) {
    setAuthScreen('login')
    setAuthNotice(`Account created for ${email}. Sign in to continue.`)
  }

  const tabs = session ? navigation[session.user.role] || [] : []
  const tabBar = (
    <View style={styles.tabBar}>
      {tabs.map((tab) => {
        const selected = activeTab === tab.key
        return (
          <TouchableOpacity
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={styles.tab}
          >
            <Text style={[styles.tabIcon, { color: selected ? colors.green : colors.muted }]}>
              {tab.icon}
            </Text>
            <Text style={[styles.tabLabel, selected && { color: colors.green }]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )

  let screen = null
  if (session?.user.role === 'household') {
    if (activeTab === 'game') screen = <GameScreen request={request} />
    else if (activeTab === 'schedule') screen = <ScheduleScreen request={request} />
    else if (activeTab === 'mrf') screen = <MRFScreen request={request} />
    else if (activeTab === 'reports') screen = <ReportsScreen request={request} />
    else if (activeTab === 'profile') screen = <ProfileScreen user={session.user} request={request} />
    else screen = <HomeScreen user={session.user} request={request} onNavigate={setActiveTab} />
  } else if (session?.user.role === 'menro') {
    screen = <MenroScreen section={activeTab} request={request} onNavigate={setActiveTab} />
  } else if (session?.user.role === 'collector') {
    screen = (
      <CollectorScreen
        page={activeTab}
        request={request}
        onSharingChange={setSharedScheduleId}
      />
    )
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style="light" />
        {booting ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={colors.green} size="large" />
          </View>
        ) : session ? (
          <>
            <View style={[styles.row, { paddingHorizontal: 18, paddingVertical: 11, borderBottomWidth: 1, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.brand}>♻ Waste<Text style={styles.brandAccent}>Route</Text></Text>
                <Text style={[styles.eyebrow, { fontSize: 8, marginTop: 2 }]}>{roleTitle(session.user.role)}</Text>
              </View>
              <TouchableOpacity accessibilityRole="button" onPress={logout} style={{ padding: 8 }}>
                <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>Sign out</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>{screen}</View>
            {tabBar}
          </>
        ) : authScreen === 'register' ? (
          <RegisterScreen
            onBack={() => setAuthScreen('login')}
            onRegistered={registered}
          />
        ) : (
          <LoginScreen
            notice={authNotice}
            onLogin={login}
            onRegisterPress={() => {
              setAuthNotice('')
              setAuthScreen('register')
            }}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  )
}
