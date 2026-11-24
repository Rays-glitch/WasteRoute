import { useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import Constants from 'expo-constants'
import * as Location from 'expo-location'
import * as Speech from 'expo-speech'
import { WebView } from 'react-native-webview'
import NativeApp from './NativeApp'

function getWebsiteUrl() {
  const configuredUrl = process.env.EXPO_PUBLIC_WEB_URL?.trim()
  if (configuredUrl) return configuredUrl.replace(/\/+$/, '')

  const expoHost = Constants.expoConfig?.hostUri
  if (expoHost) {
    const hostname = new URL(`http://${expoHost}`).hostname
    return `http://${hostname}:5173`
  }

  return null
}

export default function App() {
  const websiteUrl = useMemo(getWebsiteUrl, [])
  const [showNativeApp, setShowNativeApp] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const webViewRef = useRef(null)

  if (showNativeApp) return <NativeApp />

  if (!websiteUrl) {
    return (
      <SafeAreaView style={styles.page}>
        <StatusBar barStyle="light-content" />
        <Message
          title="Hindi makuha ang address ng laptop"
          body="I-set ang EXPO_PUBLIC_WEB_URL sa mobile/.env, halimbawa http://192.168.0.186:5173, pagkatapos i-restart ang Expo."
          action="Buksan ang native app"
          onPress={() => setShowNativeApp(true)}
        />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="dark-content" />
      {failed && (
        <View style={styles.errorOverlay}>
          <Message
            title="Hindi ma-load ang WasteRoute website"
            body={`Tiyaking nakaandar ang Vite sa laptop sa ${websiteUrl} at magka-connect ang phone at laptop sa network. Para gumana ang data, patakbuhin din ang Laravel API sa port 8000.`}
            action="Subukan ulit"
            onPress={() => {
              setFailed(false)
              setReloadKey((key) => key + 1)
            }}
            secondaryAction="Buksan ang native app"
            onSecondaryPress={() => setShowNativeApp(true)}
          />
        </View>
      )}
      <WebView
        ref={webViewRef}
        key={reloadKey}
        source={{ uri: websiteUrl }}
        style={styles.webView}
        javaScriptEnabled
        domStorageEnabled
        geolocationEnabled
        onMessage={(event) => {
          try {
            const message = JSON.parse(event.nativeEvent.data)
            if (['wasteroute_points_reward', 'wasteroute_test_reward'].includes(message?.type) && Number(message.points) > 0) {
              Speech.stop()
              Speech.speak(`Plus ${Number(message.points)} points!`, {
                language: 'en-US',
                rate: 0.92,
                pitch: 1.2,
                volume: 1,
              })
            }
            if (message?.type === 'wasteroute_request_report_location') {
              const sendLocation = async () => {
                const permission = await Location.requestForegroundPermissionsAsync()
                if (permission.status !== 'granted') throw new Error('Location permission was not granted.')
                const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
                const payload = JSON.stringify({
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                  accuracy: location.coords.accuracy,
                })
                webViewRef.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent('wasteroute-report-location', { detail: ${payload} })); true;`)
              }
              sendLocation().catch((error) => {
                const payload = JSON.stringify({ error: error.message || 'Could not get your current location.' })
                webViewRef.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent('wasteroute-report-location', { detail: ${payload} })); true;`)
              })
            }
            if (message?.type === 'wasteroute_request_mrf_location') {
              const sendMrfLocation = async () => {
                const permission = await Location.requestForegroundPermissionsAsync()
                if (permission.status !== 'granted') throw new Error('Location permission was not granted.')
                const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
                const payload = JSON.stringify({ latitude: location.coords.latitude, longitude: location.coords.longitude })
                webViewRef.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent('wasteroute-mrf-location', { detail: ${payload} })); true;`)
              }
              sendMrfLocation().catch((error) => {
                const payload = JSON.stringify({ error: error.message || 'Could not get your current location.' })
                webViewRef.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent('wasteroute-mrf-location', { detail: ${payload} })); true;`)
              })
            }
          } catch {
            // Ignore unrelated or malformed WebView messages.
          }
        }}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#20c5e8" />
            <Text style={styles.loadingText}>Binubuksan ang WasteRoute...</Text>
          </View>
        )}
        onError={() => setFailed(true)}
        onHttpError={(event) => {
          if (event.nativeEvent.statusCode >= 500) setFailed(true)
        }}
      />
    </SafeAreaView>
  )
}

function Message({ title, body, action, onPress, secondaryAction, onSecondaryPress }) {
  return (
    <View style={styles.message}>
      <Text style={styles.brand}>Waste<Text style={styles.brandAccent}>Route</Text></Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      <Pressable accessibilityRole="button" style={styles.button} onPress={onPress}>
        <Text style={styles.buttonText}>{action}</Text>
      </Pressable>
      {secondaryAction && (
        <Pressable accessibilityRole="button" onPress={onSecondaryPress} style={styles.secondaryButton}>
          <Text style={styles.secondaryText}>{secondaryAction}</Text>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#07141c' },
  webView: { flex: 1, backgroundColor: '#07141c' },
  loading: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#07141c',
  },
  loadingText: { color: '#d7e6ed', fontSize: 15 },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#07141c',
  },
  message: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  brand: { color: '#f4fbff', fontSize: 26, fontWeight: '800', marginBottom: 28 },
  brandAccent: { color: '#20c5e8' },
  title: { color: '#f4fbff', fontSize: 22, fontWeight: '700', marginBottom: 10 },
  body: { color: '#b6c8d1', fontSize: 15, lineHeight: 23, marginBottom: 22 },
  button: {
    alignItems: 'center',
    backgroundColor: '#20c5e8',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  buttonText: { color: '#05212b', fontWeight: '800', fontSize: 15 },
  secondaryButton: { alignItems: 'center', padding: 14, marginTop: 6 },
  secondaryText: { color: '#87def0', fontWeight: '700' },
})
