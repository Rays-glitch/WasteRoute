import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import HouseholdShell from "./HouseholdShell";
import useHouseholdProfile from "./useHouseholdProfile";
import BinCatcher from "./BinCatcher";
import "./HouseholdSegregation.css";
import LoadingSkeleton from "./LoadingSkeleton";

const gameModes = [
  { difficulty: "easy", name: "Sort Sprint", level: 1, points: 10, icon: "fa-seedling", detail: "Warm up with everyday household waste." },
  { difficulty: "medium", name: "Recycle Streak", level: 2, points: 15, icon: "fa-recycle", detail: "Tackle tricky materials and keep your streak." },
  { difficulty: "hard", name: "Eco Expert", level: 3, points: 30, icon: "fa-trophy", detail: "Master special waste and tough sorting calls." },
];

function playPointsRewardSound() {
  try {
    const savedSettings = JSON.parse(localStorage.getItem("wasteroute_accessibility") || "{}");
    if (savedSettings.gameSounds === false) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const context = new AudioContextClass();
    const now = context.currentTime;
    // Bright arcade-style three-note reward arpeggio.
    [1046.5, 1318.51, 1567.98].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const overtone = context.createOscillator();
      const gain = context.createGain();
      const overtoneGain = context.createGain();
      const start = now + index * 0.09;
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(frequency, start);
      overtone.type = "sine";
      overtone.frequency.setValueAtTime(frequency * 2, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.24, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.exponentialRampToValueAtTime(0.055, start + 0.01);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.17);
      oscillator.connect(gain);
      overtone.connect(overtoneGain);
      gain.connect(context.destination);
      overtoneGain.connect(context.destination);
      oscillator.start(start);
      overtone.start(start);
      oscillator.stop(start + 0.25);
      overtone.stop(start + 0.18);
    });
    window.setTimeout(() => context.close().catch(() => {}), 700);
  } catch {
    // Reward audio is optional; game scoring must still work if audio is unavailable.
  }
}

function speakPointsReward(points) {
  const savedSettings = JSON.parse(localStorage.getItem("wasteroute_accessibility") || "{}");
  if (savedSettings.gameSounds === false) return false;

  if (window.ReactNativeWebView?.postMessage) {
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: "wasteroute_points_reward",
      points: Number(points),
    }));
    return true;
  }

  if (!("speechSynthesis" in window)) return false;

  try {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const englishVoice = voices.find((voice) => /^en(-|_)/i.test(voice.lang));
    synth.cancel();
    const announcement = new SpeechSynthesisUtterance(`Plus ${points} points!`);
    announcement.lang = englishVoice?.lang || "en-US";
    if (englishVoice) announcement.voice = englishVoice;
    announcement.rate = 1;
    announcement.pitch = 1.2;
    announcement.volume = 1;
    synth.speak(announcement);
    return true;
  } catch {
    return false;
  }
}

export default function HouseholdSegregation() {
  const { user, household, loading: pageLoading, error: profileError } = useHouseholdProfile();
  const [sessionId, setSessionId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedMode, setSelectedMode] = useState("easy");
  const [gameStyle, setGameStyle] = useState("classic");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const answerSubmitting = useRef(false);
  const level = Math.max(1, Number(household?.level ?? 1));

  async function startGame(mode = selectedMode) {
    setLoading(true);
    setError("");
    setResult(null);
    setFeedback(null);
    setScore(0);
    setQuestionIndex(0);
    setSelectedCategoryId("");
    try {
      const response = await apiRequest("/game/start", {
        method: "POST",
        body: JSON.stringify({ mode }),
      });
      const game = response?.data;
      if (!game?.id || !Array.isArray(game.questions) || !game.questions.length) {
        throw new Error("No active questions were returned. Please try again later.");
      }
      setSessionId(game.id);
      setSelectedMode(game.mode || mode);
      setQuestions(game.questions);
    } catch (err) {
      setError(err.message || "Unable to start the game.");
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswer(categoryId = selectedCategoryId, selectedBin = null) {
    if (!currentQuestion || (!categoryId && !selectedBin) || loading || feedback || answerSubmitting.current) return;
    answerSubmitting.current = true;
    setLoading(true);
    setError("");
    try {
      const response = await apiRequest("/game/answer", {
        method: "POST",
        body: JSON.stringify({
          game_session_id: sessionId,
          game_question_id: currentQuestion.id,
          ...(categoryId ? { selected_category_id: Number(categoryId) } : {}),
          ...(selectedBin ? { selected_bin: selectedBin } : {}),
        }),
      });
      const answer = response?.data;
      const pointsEarned = Number(answer?.points_earned ?? 0);
      setScore((previous) => previous + pointsEarned);
      if (Boolean(answer?.is_correct) && pointsEarned > 0) {
        playPointsRewardSound();
        window.setTimeout(() => speakPointsReward(pointsEarned), 450);
      }
      setFeedback({
        correct: Boolean(answer?.is_correct),
        missed: selectedBin === "missed",
        points: pointsEarned,
        explanation: answer?.explanation || "",
      });
    } catch (err) {
      setError(err.message || "Could not submit answer.");
    } finally {
      answerSubmitting.current = false;
      setLoading(false);
    }
  }

  const currentQuestion = questions[questionIndex];
  const selectedModeDetails = gameModes.find((mode) => mode.difficulty === selectedMode) || gameModes[0];

  async function nextOrFinish() {
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((index) => index + 1);
      setSelectedCategoryId("");
      setFeedback(null);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await apiRequest("/game/finish", {
        method: "POST",
        body: JSON.stringify({ game_session_id: sessionId }),
      });
      setResult(response?.data ?? {});
    } catch (err) {
      setError(err.message || "Could not finish game.");
    } finally {
      setLoading(false);
    }
  }

  function resetGame() {
    setSessionId(null);
    setQuestions([]);
    setQuestionIndex(0);
    setSelectedCategoryId("");
    setFeedback(null);
    setScore(0);
    setResult(null);
    setError("");
  }

  if (pageLoading) { return <LoadingSkeleton label="Loading the waste sorting challenge" />; }

  return (
    <HouseholdShell
      activePage="segregation"
      user={user}
      household={household}
      eyebrow="YOUR DAILY ECO QUEST"
      title="Waste segregation"
      description="Learn to sort waste properly and earn points for your household."
    >
        {(error || profileError) && <div className="wr-alert" role="alert"><i className="fa-solid fa-circle-exclamation" />{error || profileError}</div>}

        <section className="wr-hero wr-game-hero">
          <div className="wr-hero-copy">
            <span className="wr-pill"><i className="fa-solid fa-recycle" /> WASTE WISE CHALLENGE</span>
            <h2>Sort it right.<br /><em>Grow a greener Roxas.</em></h2>
            <p>Play a quick sorting challenge or catch falling waste in the right bin. Every correct sort earns points for your eco journey.</p>
            {sessionId && !result && <span className="wr-pill"><i className="fa-solid fa-bolt" /> CHALLENGE IN PROGRESS</span>}
          </div>
          <div className="wr-hero-art" aria-hidden="true">
            <div className="wr-orbit orbit-one" /><div className="wr-orbit orbit-two" />
            <div className="wr-planet"><i className="fa-solid fa-recycle" /></div>
            <span className="wr-art-leaf leaf-one">âœ¦</span><span className="wr-art-leaf leaf-two">âœ§</span>
            <div className="wr-art-tag"><i className="fa-solid fa-seedling" /> SORT â€¢ LEARN â€¢ EARN</div>
          </div>
          <div className="wr-hero-foot"><span><i className="fa-solid fa-location-dot" /> {household?.barangay || user?.barangay || "Roxas"}, Roxas</span><span>ONE ITEM AT A TIME <i className="fa-solid fa-leaf" /></span></div>
        </section>

        {!sessionId && !result && (
          <section className="wr-mode-section">
            <div className="wr-section-title wr-game-section-title">
              <div><span className="wr-kicker">GROW YOUR SKILLS</span><h2>Choose your challenge</h2><p>Unlock tougher sorting games as your household levels up.</p></div>
              <span className="wr-level-chip"><i className="fa-solid fa-seedling" /> LEVEL {level}</span>
            </div>
            <div className="wr-mode-grid">
              {gameModes.map((mode) => {
                const locked = level < mode.level;
                return (
                  <button
                    type="button"
                    key={mode.difficulty}
                    className={`wr-mode-card${selectedMode === mode.difficulty ? " is-selected" : ""}${locked ? " is-locked" : ""}`}
                    onClick={() => !locked && setSelectedMode(mode.difficulty)}
                    disabled={locked}
                    aria-pressed={selectedMode === mode.difficulty}
                  >
                    <span className="wr-mode-icon"><i className={`fa-solid ${mode.icon}`} /></span>
                    <span className="wr-mode-copy"><b>{mode.name}</b><small>{mode.detail}</small><em>+{mode.points} XP per correct answer</em></span>
                    <span className="wr-mode-gate">{locked ? <><i className="fa-solid fa-lock" /> LVL {mode.level}</> : selectedMode === mode.difficulty ? <i className="fa-solid fa-circle-check" /> : <i className="fa-solid fa-arrow-right" />}</span>
                  </button>
                );
              })}
            </div>
            <div className="wr-game-style-grid" role="group" aria-label="Choose how to play">
              <button
                type="button"
                className={`wr-game-style-card${gameStyle === "classic" ? " is-selected" : ""}`}
                onClick={() => setGameStyle("classic")}
                aria-pressed={gameStyle === "classic"}
              >
                <i className="fa-solid fa-list-check" />
                <span><b>Sort & Learn</b><small>Pick a category and learn why it fits.</small></span>
              </button>
              <button
                type="button"
                className={`wr-game-style-card${gameStyle === "catcher" ? " is-selected" : ""}`}
                onClick={() => setGameStyle("catcher")}
                aria-pressed={gameStyle === "catcher"}
              >
                <i className="fa-solid fa-basket-shopping" />
                <span><b>Bin Catcher</b><small>Catch each falling item in the right bin.</small></span>
                <em>NEW</em>
              </button>
            </div>
            <button type="button" className="wr-primary wr-mode-start" onClick={() => startGame(selectedMode)} disabled={loading}>
              {loading ? "Starting challengeâ€¦" : gameStyle === "catcher" ? `Play Bin Catcher Â· ${selectedModeDetails.name}` : `Play ${selectedModeDetails.name}`} <i className="fa-solid fa-arrow-right" />
            </button>
          </section>
        )}

        <div className="wr-section-title wr-game-section-title">
          <div><span className="wr-kicker">PLAY & MAKE AN IMPACT</span><h2>{result ? "Challenge complete" : sessionId ? (gameStyle === "catcher" ? "Bin Catcher" : "Your challenge") : "Ready when you are"}</h2><p>{result ? "Your answers have been recorded." : gameStyle === "catcher" ? "Catch each falling item with the right bin. You have seven seconds!" : "Take your time and choose the category that fits each item."}</p></div>
          {sessionId && !result && <div className="wr-game-score"><span className="wr-kicker">CURRENT SCORE</span><b><i className="fa-solid fa-bolt" /> {score} XP</b></div>}
        </div>

        <section className="wr-panel wr-game-panel">
          {!sessionId && !result && (
            <div className="wr-game-intro">
              <div className="wr-game-intro-icon"><i className="fa-solid fa-trash-can-arrow-up" /></div>
              <div><h3>Choose how you want to play</h3><p>Pick a sorting challenge or try Bin Catcher. Your correct answers earn points that are added when you finish.</p></div>
            </div>
          )}

          {currentQuestion && !result && (
            <div className="wr-game-content">
              <div className="wr-game-progress-head"><span>QUESTION {questionIndex + 1} <small>OF {questions.length}</small></span><span className="wr-game-difficulty">{currentQuestion.difficulty || "Challenge"}</span></div>
              <div className="wr-xp-track wr-game-progress"><span style={{ width: `${((questionIndex + 1) / questions.length) * 100}%` }} /></div>
              {gameStyle === "catcher" ? (
                <BinCatcher
                  question={currentQuestion}
                  disabled={loading || Boolean(feedback)}
                  onCatch={(bin) => submitAnswer("", bin)}
                  onMiss={() => submitAnswer("", "missed")}
                />
              ) : (
                <>
                  <div className="wr-question-card">
                    <div className="wr-question-copy"><span className="wr-kicker">WHICH BIN DOES IT BELONG IN?</span><h3>{currentQuestion.waste_item || currentQuestion.question}</h3>
                      {currentQuestion.waste_item && currentQuestion.question && <p>{currentQuestion.question}</p>}
                    </div>
                    {currentQuestion.image && <img className="wr-question-image" src={currentQuestion.image} alt={currentQuestion.waste_item || "Waste item"} />}
                  </div>
                  {!feedback && (
                    <>
                      <div className="wr-category-grid">
                        {(currentQuestion.categories || []).map((category) => (
                          <button type="button" key={category.id} onClick={() => setSelectedCategoryId(String(category.id))}
                            className={`wr-category-option ${selectedCategoryId === String(category.id) ? "is-selected" : ""}`}>
                            <span className="wr-category-symbol" style={category.bin_color ? { backgroundColor: category.bin_color } : undefined}>
                              {category.icon || <i className="fa-solid fa-recycle" />}
                            </span>
                            <span className="wr-category-label"><b>{category.name}</b>{category.bin_color && <small>{category.bin_color} bin</small>}</span>
                            <span className="wr-category-radio">{selectedCategoryId === String(category.id) && <i className="fa-solid fa-check" />}</span>
                          </button>
                        ))}
                      </div>
                      <div className="wr-game-actions">
                        <span>Choose one category to continue.</span>
                        <button type="button" className="wr-primary" onClick={submitAnswer} disabled={!selectedCategoryId || loading}>
                          {loading ? "Checking answerâ€¦" : "Submit answer"} <i className="fa-solid fa-arrow-right" />
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
              {feedback && (
                <div className={`wr-game-feedback ${feedback.correct ? "is-correct" : "is-incorrect"}`}>
                  <div className="wr-feedback-icon"><i className={`fa-solid ${feedback.correct ? "fa-check" : "fa-lightbulb"}`} /></div>
                  <div className="wr-feedback-copy"><h3>{feedback.correct ? "Correct! Nice sorting." : feedback.missed ? "Missed it! Get ready for the next one." : "Not quite â€” keep learning!"}</h3>{feedback.explanation && <p>{feedback.explanation}</p>}</div>
                  {feedback.correct && <span key={`${questionIndex}-${feedback.points}`} className="wr-points-pop" aria-label={`Plus ${feedback.points} points`}>+{feedback.points}<small>XP</small></span>}
                  <button type="button" className="wr-primary" onClick={nextOrFinish} disabled={loading}>
                    {loading ? "Finishingâ€¦" : questionIndex === questions.length - 1 ? "Finish challenge" : "Next item"} <i className="fa-solid fa-arrow-right" />
                  </button>
                </div>
              )}
            </div>
          )}

          {result && (
            <div className="wr-game-result">
              <div className="wr-result-emblem"><i className="fa-solid fa-trophy" /></div>
              <span className="wr-kicker">CHALLENGE FINISHED</span>
              <h2>Look at you, Eco Hero!</h2>
              <p>Your game results have been saved. Keep making greener choices every day.</p>
              <div className="wr-result-stats">
                <div><span>POINTS EARNED</span><b>{result.total_points ?? score}</b></div>
                <div><span>TOTAL XP</span><b>{result.household_xp ?? "â€”"}</b></div>
                <div><span>ECO POINTS</span><b>{result.household_eco_points ?? "â€”"}</b></div>
                <div><span>YOUR LEVEL</span><b>{result.household_level ?? "â€”"}</b></div>
              </div>
              <div className="wr-game-result-actions">
                <button type="button" className="wr-primary" onClick={resetGame}>Play again <i className="fa-solid fa-rotate-right" /></button>
                <Link to="/household-dashboard" className="wr-secondary">Back to dashboard <i className="fa-solid fa-arrow-right" /></Link>
              </div>
            </div>
          )}
        </section>

    </HouseholdShell>
  );
}
