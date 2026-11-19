import { useCallback, useEffect, useRef, useState } from 'react'
import { Image, Text, TouchableOpacity, View } from 'react-native'
import { Button, Card, HeroCard, Notice, Page, Pill, SectionTitle } from '../components'
import { colors, styles } from '../theme'

const gameModes = [
  { difficulty: 'easy', name: 'Sort Sprint', level: 1, reward: 10, detail: 'Everyday household waste.' },
  { difficulty: 'medium', name: 'Recycle Streak', level: 2, reward: 15, detail: 'Trickier materials and sorting calls.' },
  { difficulty: 'hard', name: 'Eco Expert', level: 3, reward: 30, detail: 'Master special waste and tough choices.' },
]
const bins = [
  { slug: 'biodegradable', label: 'Biodegradable', icon: '❋', color: '#45d982' },
  { slug: 'recyclable', label: 'Recyclable', icon: '♻', color: '#7abfff' },
  { slug: 'residual', label: 'Residual', icon: '▣', color: '#b0b9b3' },
  { slug: 'special-waste', label: 'Special waste', icon: '⚠', color: '#ff8181' },
]

function binForCategory(slug) {
  if (['plastic', 'metal', 'paper'].includes(slug)) return 'recyclable'
  return slug
}

export default function GameScreen({ request }) {
  const [household, setHousehold] = useState(null)
  const [selectedMode, setSelectedMode] = useState('easy')
  const [gameStyle, setGameStyle] = useState('classic')
  const [sessionId, setSessionId] = useState(null)
  const [questions, setQuestions] = useState([])
  const [questionIndex, setQuestionIndex] = useState(0)
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [score, setScore] = useState(0)
  const [result, setResult] = useState(null)
  const [secondsLeft, setSecondsLeft] = useState(7)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const answerSubmitting = useRef(false)
  const level = Math.max(1, Number(household?.level || 1))
  const currentQuestion = questions[questionIndex]
  const modeDetails = gameModes.find((mode) => mode.difficulty === selectedMode) || gameModes[0]

  useEffect(() => {
    let active = true
    request('/household')
      .then((response) => {
        const data = response?.data || {}
        if (active) setHousehold(data.household || response?.household || null)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Could not load your eco rank.')
      })
    return () => {
      active = false
    }
  }, [request])

  const submitAnswer = useCallback(async (categoryId = selectedCategoryId, selectedBin = null) => {
    if (!currentQuestion || (!categoryId && !selectedBin) || feedback || answerSubmitting.current) return
    answerSubmitting.current = true
    setLoading(true)
    setError('')
    try {
      const response = await request('/game/answer', {
        method: 'POST',
        body: JSON.stringify({
          game_session_id: sessionId,
          game_question_id: currentQuestion.id,
          ...(categoryId ? { selected_category_id: Number(categoryId) } : {}),
          ...(selectedBin ? { selected_bin: selectedBin } : {}),
        }),
      })
      const answer = response?.data || {}
      setScore((previous) => previous + Number(answer.points_earned || 0))
      setFeedback({
        correct: Boolean(answer.is_correct),
        missed: selectedBin === 'missed',
        points: Number(answer.points_earned || 0),
        explanation: answer.explanation || '',
      })
    } catch (submitError) {
      setError(submitError.message || 'Could not submit that answer.')
    } finally {
      answerSubmitting.current = false
      setLoading(false)
    }
  }, [currentQuestion, feedback, request, selectedCategoryId, sessionId])

  useEffect(() => {
    if (gameStyle !== 'catcher' || !currentQuestion || feedback || loading) return undefined
    const startedAt = Date.now()
    const timer = setInterval(() => {
      const remaining = Math.max(0, 7 - Math.floor((Date.now() - startedAt) / 1000))
      setSecondsLeft(remaining)
      if (remaining === 0) submitAnswer('', 'missed')
    }, 200)
    return () => clearInterval(timer)
  }, [currentQuestion, feedback, gameStyle, loading, submitAnswer])

  async function startGame() {
    setLoading(true)
    setError('')
    setResult(null)
    setFeedback(null)
    setScore(0)
    setQuestionIndex(0)
    setSelectedCategoryId('')
    try {
      const response = await request('/game/start', {
        method: 'POST',
        body: JSON.stringify({ mode: selectedMode }),
      })
      const game = response?.data
      if (!game?.id || !Array.isArray(game.questions) || !game.questions.length) {
        throw new Error('No active questions were returned. Please try again later.')
      }
      setSessionId(game.id)
      setQuestions(game.questions)
    } catch (startError) {
      setError(startError.message || 'Unable to start the challenge.')
    } finally {
      setLoading(false)
    }
  }

  async function nextOrFinish() {
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((index) => index + 1)
      setSelectedCategoryId('')
      setFeedback(null)
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await request('/game/finish', {
        method: 'POST',
        body: JSON.stringify({ game_session_id: sessionId }),
      })
      setResult(response?.data || {})
    } catch (finishError) {
      setError(finishError.message || 'Could not finish the challenge.')
    } finally {
      setLoading(false)
    }
  }

  function resetGame() {
    setSessionId(null)
    setQuestions([])
    setQuestionIndex(0)
    setSelectedCategoryId('')
    setFeedback(null)
    setScore(0)
    setResult(null)
    setError('')
  }

  const availableBins = bins.filter((bin) => (
    (currentQuestion?.categories || []).some((category) => binForCategory(category.slug) === bin.slug)
  ))

  return (
    <Page
      eyebrow="YOUR DAILY ECO QUEST"
      title="Waste segregation"
      subtitle="Sort it right, learn as you go, and earn points for your household."
    >
      <Notice message={error} />
      <HeroCard
        eyebrow="♻  WASTE WISE CHALLENGE"
        title="Sort it right."
        accent="Grow a greener Roxas."
        subtitle="Play a quick sorting challenge or catch the right bin before time runs out."
        badge={sessionId && !result ? 'Challenge in progress' : null}
      />

      {!sessionId && !result ? (
        <>
          <Card>
            <SectionTitle
              eyebrow="GROW YOUR SKILLS"
              title="Choose your challenge"
              detail={`Your household is level ${level}. Tougher rounds unlock as you grow.`}
            />
            {gameModes.map((mode) => {
              const locked = level < mode.level
              const selected = mode.difficulty === selectedMode
              return (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled: locked }}
                  disabled={locked}
                  key={mode.difficulty}
                  onPress={() => setSelectedMode(mode.difficulty)}
                  style={[
                    styles.card,
                    {
                      padding: 13,
                      opacity: locked ? 0.48 : 1,
                      borderColor: selected ? '#a8ff6060' : colors.border,
                      backgroundColor: selected ? '#142b1d' : colors.surface,
                    },
                  ]}
                >
                  <View style={styles.row}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.cardTitle}>{mode.name}</Text>
                      <Text style={styles.muted}>{mode.detail}</Text>
                      <Text style={{ color: colors.green, fontSize: 10, fontWeight: '700' }}>
                        +{mode.reward} XP per correct answer
                      </Text>
                    </View>
                    <Pill>{locked ? `🔒 LVL ${mode.level}` : selected ? 'SELECTED' : `LVL ${mode.level}`}</Pill>
                  </View>
                </TouchableOpacity>
              )
            })}
          </Card>

          <Card>
            <SectionTitle eyebrow="CHOOSE HOW TO PLAY" title="Game style" />
            {[
              { key: 'classic', title: 'Sort & Learn', detail: 'Pick a category and learn why it fits.' },
              { key: 'catcher', title: 'Bin Catcher', detail: 'Tap the right bin before the timer runs out.' },
            ].map((style) => {
              const selected = gameStyle === style.key
              return (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  key={style.key}
                  onPress={() => setGameStyle(style.key)}
                  style={[
                    styles.row,
                    {
                      justifyContent: 'flex-start',
                      padding: 12,
                      borderWidth: 1,
                      borderColor: selected ? '#a8ff6060' : colors.border,
                      borderRadius: 13,
                      backgroundColor: selected ? '#a8ff6010' : colors.raised,
                    },
                  ]}
                >
                  <Text style={{ color: colors.green, fontSize: 22 }}>{style.key === 'catcher' ? '◉' : '☷'}</Text>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.cardTitle}>{style.title}</Text>
                    <Text style={styles.muted}>{style.detail}</Text>
                  </View>
                  <Text style={{ color: colors.green, fontWeight: '800' }}>{selected ? '✓' : '○'}</Text>
                </TouchableOpacity>
              )
            })}
            <Button
              label={`Play ${modeDetails.name}  →`}
              loading={loading}
              onPress={startGame}
            />
          </Card>
        </>
      ) : null}

      {currentQuestion && !result ? (
        <Card>
          <View style={styles.row}>
            <View>
              <Text style={styles.eyebrow}>QUESTION {questionIndex + 1} OF {questions.length}</Text>
              <Text style={styles.cardTitle}>{gameStyle === 'catcher' ? 'Catch the right bin' : 'Which bin does it belong in?'}</Text>
            </View>
            <Pill>{currentQuestion.difficulty || selectedMode}</Pill>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${((questionIndex + 1) / questions.length) * 100}%` }]} />
          </View>
          <View style={[styles.card, { alignItems: 'center', backgroundColor: colors.raised }]}>
            {currentQuestion.image ? (
              <Image
                resizeMode="contain"
                source={{ uri: currentQuestion.image }}
                style={{ width: 120, height: 100, borderRadius: 12 }}
              />
            ) : (
              <Text style={{ fontSize: 42, color: colors.green }}>♻</Text>
            )}
            <Text style={[styles.eyebrow, { textAlign: 'center' }]}>WASTE ITEM</Text>
            <Text style={[styles.cardTitle, { fontSize: 20, textAlign: 'center' }]}>
              {currentQuestion.waste_item || currentQuestion.question}
            </Text>
            {currentQuestion.waste_item && currentQuestion.question ? (
              <Text style={[styles.muted, { textAlign: 'center' }]}>{currentQuestion.question}</Text>
            ) : null}
          </View>

          {gameStyle === 'catcher' && !feedback ? (
            <View style={{ gap: 10 }}>
              <View style={styles.row}>
                <Text style={styles.muted}>Tap a bin before time runs out</Text>
                <Text style={{ color: secondsLeft <= 2 ? colors.danger : colors.green, fontSize: 16, fontWeight: '800' }}>
                  {secondsLeft}s
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${(secondsLeft / 7) * 100}%`, backgroundColor: secondsLeft <= 2 ? colors.danger : colors.green }]} />
              </View>
              <View style={styles.wrapRow}>
                {availableBins.map((bin) => (
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={loading}
                    key={bin.slug}
                    onPress={() => submitAnswer('', bin.slug)}
                    style={{
                      flexGrow: 1,
                      flexBasis: '45%',
                      minHeight: 78,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      borderWidth: 1,
                      borderColor: `${bin.color}55`,
                      borderRadius: 14,
                      backgroundColor: `${bin.color}12`,
                    }}
                  >
                    <Text style={{ color: bin.color, fontSize: 24 }}>{bin.icon}</Text>
                    <Text style={{ color: colors.text, fontSize: 10, fontWeight: '700' }}>{bin.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : !feedback ? (
            <View style={{ gap: 9 }}>
              <Text style={styles.eyebrow}>CHOOSE A CATEGORY</Text>
              {(currentQuestion.categories || []).map((category) => {
                const selected = selectedCategoryId === String(category.id)
                return (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={category.id}
                    onPress={() => setSelectedCategoryId(String(category.id))}
                    style={[
                      styles.row,
                      {
                        padding: 12,
                        borderWidth: 1,
                        borderRadius: 12,
                        borderColor: selected ? colors.green : colors.border,
                        backgroundColor: selected ? '#a8ff6010' : colors.raised,
                      },
                    ]}
                  >
                    <View style={{ width: 9, height: 30, borderRadius: 5, backgroundColor: category.bin_color || colors.green }} />
                    <Text style={[styles.cardTitle, { flex: 1, textTransform: 'capitalize' }]}>{category.name}</Text>
                    <Text style={{ color: colors.green, fontWeight: '800' }}>{selected ? '✓' : '○'}</Text>
                  </TouchableOpacity>
                )
              })}
              <Button
                disabled={!selectedCategoryId}
                label="Submit answer  →"
                loading={loading}
                onPress={() => submitAnswer()}
              />
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <View style={[styles.card, {
                borderColor: feedback.correct ? '#45d9824a' : '#ff81814a',
                backgroundColor: feedback.correct ? '#45d9820d' : '#ff57570d',
              }]}>
                <Text style={[styles.cardTitle, { color: feedback.correct ? colors.success : colors.orange }]}>
                  {feedback.correct ? 'Correct! Nice sorting.' : feedback.missed ? 'Time’s up! Get ready for the next one.' : 'Not quite — keep learning!'}
                </Text>
                {feedback.explanation ? <Text style={styles.muted}>{feedback.explanation}</Text> : null}
                {feedback.correct ? <Text style={{ color: colors.green, fontWeight: '800' }}>+{feedback.points} XP</Text> : null}
              </View>
              <Button
                label={questionIndex === questions.length - 1 ? 'Finish challenge  ✓' : 'Next item  →'}
                loading={loading}
                onPress={nextOrFinish}
              />
            </View>
          )}
          <Text style={[styles.muted, { textAlign: 'right' }]}>Current score · {score} XP</Text>
        </Card>
      ) : null}

      {result ? (
        <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
          <Text style={{ color: colors.green, fontSize: 42 }}>🏆</Text>
          <Text style={styles.eyebrow}>CHALLENGE FINISHED</Text>
          <Text style={[styles.title, { textAlign: 'center' }]}>Look at you, Eco Hero!</Text>
          <Text style={[styles.muted, { textAlign: 'center' }]}>
            Your results have been saved. Keep making greener choices every day.
          </Text>
          <View style={styles.wrapRow}>
            {[
              ['Points earned', result.total_points ?? score],
              ['Total XP', result.household_xp ?? '—'],
              ['Eco points', result.household_eco_points ?? '—'],
              ['Your level', result.household_level ?? '—'],
            ].map(([label, value]) => (
              <View key={label} style={[styles.card, { flex: 1, minWidth: '43%', alignItems: 'center' }]}>
                <Text style={styles.statLabel}>{label}</Text>
                <Text style={styles.statValue}>{value}</Text>
              </View>
            ))}
          </View>
          <Button label="Play again  ↻" onPress={resetGame} />
        </Card>
      ) : null}
    </Page>
  )
}
