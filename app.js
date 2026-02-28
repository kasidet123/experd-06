// ==============================
// QUIZ APP — ข้อสอบปกครองชุด6 พิเศษ
// Audio: Manual play only (no autoplay)
// Modes: 'normal' (sequential 1→10) | 'spaced' (Spaced Repetition ×2)
// Choices: 5 options (ก ข ค ง จ)
// ==============================

let questions = [];
let currentQuestion = null;
let masteryCount = {};
let remainingIds = [];
let totalAttempts = 0;
let wrongAttempts = 0;
let attemptNumber = 1;
let audioSpeed = 1;
let audioPlaying = false;
let audioReady = false;
let quizMode = 'normal';
let normalIndex = 0;

const LABELS = ['ก', 'ข', 'ค', 'ง', 'จ'];

// ==============================
// INIT
// ==============================
function startQuiz(mode) {
    quizMode = mode || 'normal';
    questions = [...quizData];
    remainingIds = questions.map(q => q.id);
    masteryCount = {};
    questions.forEach(q => masteryCount[q.id] = 0);
    totalAttempts = 0;
    wrongAttempts = 0;
    attemptNumber = 1;
    normalIndex = 0;

    const badge = document.getElementById('mode-badge');
    if (badge) {
        badge.textContent = quizMode === 'normal' ? '📋 โหมดปกติ' : '🎯 Spaced Rep';
    }

    showScreen('quiz-screen');
    updateHeader();
    loadNextQuestion();
}

function restartQuiz() {
    showScreen('start-screen');
}

// ==============================
// SCREEN MANAGEMENT
// ==============================
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    window.scrollTo(0, 0);
}

// ==============================
// QUESTION LOADING
// ==============================
function loadNextQuestion() {
    if (quizMode === 'normal') {
        if (normalIndex >= questions.length) {
            showResults();
            return;
        }
        currentQuestion = questions[normalIndex];
    } else {
        if (remainingIds.length === 0) {
            showResults();
            return;
        }
        const shuffled = [...remainingIds].sort(() => Math.random() - 0.5);
        currentQuestion = questions.find(q => q.id === shuffled[0]);
    }

    resetAudio();
    renderQuestion(currentQuestion);
    updateHeader();
    updateProgress();
}

function renderQuestion(q) {
    if (quizMode === 'normal') {
        document.getElementById('question-number').textContent = `ข้อที่ ${normalIndex + 1} / ${questions.length}`;
    } else {
        document.getElementById('question-number').textContent = `ข้อที่ ${q.id + 1}`;
    }

    const dotsEl = document.getElementById('mastery-dots');
    if (quizMode === 'spaced') {
        dotsEl.style.display = 'flex';
        const mastery = masteryCount[q.id] || 0;
        document.getElementById('dot-1').className = 'dot' + (mastery >= 1 ? ' filled' : '');
        document.getElementById('dot-2').className = 'dot' + (mastery >= 2 ? ' filled' : '');
    } else {
        dotsEl.style.display = 'none';
    }

    document.getElementById('question-text').textContent = q.question;

    const container = document.getElementById('choices-container');
    container.innerHTML = '';

    q.choices.forEach((choiceText, idx) => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.id = `choice-${idx}`;
        btn.dataset.origIdx = idx;

        btn.innerHTML = `
            <span class="choice-label">${LABELS[idx]}</span>
            <span class="choice-text">${choiceText}</span>
        `;

        btn.addEventListener('click', () => handleAnswer(idx, btn));
        container.appendChild(btn);
    });

    document.getElementById('explanation-card').style.display = 'none';

    const card = document.getElementById('question-card');
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = 'fadeInUp 0.4s ease';
}

// ==============================
// ANSWER HANDLING
// ==============================
function handleAnswer(selectedIdx, selectedBtn) {
    const q = currentQuestion;
    const correct = q.correctAnswer;
    const isCorrect = (selectedIdx === correct);

    totalAttempts++;

    document.querySelectorAll('.choice-btn').forEach(btn => {
        btn.disabled = true;
        const origIdx = parseInt(btn.dataset.origIdx);
        if (origIdx === correct) {
            btn.classList.add('correct');
        }
    });

    if (!isCorrect) {
        selectedBtn.classList.add('wrong');
        selectedBtn.classList.add('shake');
        wrongAttempts++;
        if (quizMode === 'spaced') masteryCount[q.id] = 0;
    } else {
        if (quizMode === 'spaced') {
            masteryCount[q.id] = (masteryCount[q.id] || 0) + 1;
            if (masteryCount[q.id] >= 2) {
                remainingIds = remainingIds.filter(id => id !== q.id);
            }
        }
    }

    if (quizMode === 'spaced') {
        const mastery = masteryCount[q.id];
        document.getElementById('dot-1').className = 'dot' + (mastery >= 1 ? ' filled' : '');
        document.getElementById('dot-2').className = 'dot' + (mastery >= 2 ? ' filled' : '');
    }

    showExplanation(q, isCorrect);
    updateProgress();
}

// ==============================
// EXPLANATION
// ==============================
function showExplanation(q, isCorrect) {
    const card = document.getElementById('explanation-card');

    document.getElementById('explanation-icon').textContent = isCorrect ? '✅' : '❌';

    let titleText = '';
    if (quizMode === 'normal') {
        if (!isCorrect) {
            titleText = '❌ ตอบผิด — ดูเฉลยด้านล่างได้เลย';
            card.style.borderColor = 'rgba(220, 100, 80, 0.3)';
        } else {
            titleText = '✅ ตอบถูก!';
            card.style.borderColor = 'rgba(82, 160, 110, 0.35)';
        }
    } else {
        const masteryNow = masteryCount[q.id];
        if (!isCorrect) {
            titleText = '❌ ตอบผิด — จะวนกลับมาใหม่';
            card.style.borderColor = 'rgba(220, 100, 80, 0.3)';
        } else if (masteryNow >= 2) {
            titleText = '🎉 ผ่านแล้ว! ตอบถูก 2/2 ครั้ง';
            card.style.borderColor = 'rgba(82, 160, 110, 0.35)';
        } else {
            titleText = `✅ ตอบถูก ${masteryNow}/2 ครั้ง — ต้องถูกอีกครั้ง!`;
            card.style.borderColor = 'rgba(82, 160, 110, 0.2)';
        }
    }
    document.getElementById('explanation-title').textContent = titleText;
    document.getElementById('explanation-text').textContent = q.explanation;

    setupAudio(q.audioFile);

    let isLast = false;
    if (quizMode === 'normal') {
        isLast = normalIndex >= questions.length - 1;
    } else {
        isLast = remainingIds.length === 0;
    }
    document.getElementById('btn-next-text').textContent = isLast ? 'ดูผลสรุป' : 'ข้อถัดไป';

    card.style.display = 'block';

    setTimeout(() => {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
}

// ==============================
// AUDIO — MANUAL PLAY ONLY
// ==============================
function setupAudio(filename) {
    const audio = document.getElementById('audio-player');
    audio.src = filename;
    audio.playbackRate = audioSpeed;
    audioPlaying = false;
    audioReady = true;

    document.getElementById('audio-btn-icon').textContent = '▶';
    document.getElementById('audio-btn-text').textContent = 'กดฟังเสียงอธิบาย';
    document.getElementById('btn-play-audio').classList.remove('playing');
    document.getElementById('audio-progress-wrap').style.display = 'none';
    document.getElementById('audio-progress-fill').style.width = '0%';
    document.getElementById('audio-time').textContent = '0:00 / 0:00';

    audio.ontimeupdate = updateAudioProgress;
    audio.onended = () => {
        audioPlaying = false;
        document.getElementById('audio-btn-icon').textContent = '▶';
        document.getElementById('audio-btn-text').textContent = 'เล่นอีกครั้ง';
        document.getElementById('btn-play-audio').classList.remove('playing');
    };
    audio.onloadedmetadata = () => { updateAudioProgress(); };
}

function resetAudio() {
    const audio = document.getElementById('audio-player');
    audio.pause();
    audio.src = '';
    audioPlaying = false;
    audioReady = false;
    document.getElementById('audio-progress-wrap').style.display = 'none';
    document.getElementById('btn-play-audio').classList.remove('playing');
    document.getElementById('audio-btn-icon').textContent = '▶';
    document.getElementById('audio-btn-text').textContent = 'กดฟังเสียงอธิบาย';
}

function toggleAudio() {
    if (!audioReady) return;
    const audio = document.getElementById('audio-player');

    if (audioPlaying) {
        audio.pause();
        audioPlaying = false;
        document.getElementById('audio-btn-icon').textContent = '▶';
        document.getElementById('audio-btn-text').textContent = 'กดฟังต่อ';
        document.getElementById('btn-play-audio').classList.remove('playing');
    } else {
        audio.play().then(() => {
            audioPlaying = true;
            document.getElementById('audio-btn-icon').textContent = '⏸';
            document.getElementById('audio-btn-text').textContent = 'กำลังเล่น... (กดเพื่อหยุด)';
            document.getElementById('btn-play-audio').classList.add('playing');
            document.getElementById('audio-progress-wrap').style.display = 'block';
        }).catch(e => {
            console.warn('Audio play failed:', e);
        });
    }
}

function setSpeed(speed) {
    audioSpeed = speed;
    const audio = document.getElementById('audio-player');
    if (audio) audio.playbackRate = speed;

    document.querySelectorAll('.speed-btn').forEach(btn => {
        btn.classList.toggle('active', parseFloat(btn.dataset.speed) === speed);
    });

    localStorage.setItem('quizAudioSpeed_set6', speed);
}

function updateAudioProgress() {
    const audio = document.getElementById('audio-player');
    if (!audio.duration) return;

    const pct = (audio.currentTime / audio.duration) * 100;
    document.getElementById('audio-progress-fill').style.width = pct + '%';
    document.getElementById('audio-time').textContent =
        `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
}

function seekAudio(e) {
    const audio = document.getElementById('audio-player');
    const bar = e.currentTarget;
    const rect = bar.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    audio.currentTime = ratio * audio.duration;
}

function formatTime(secs) {
    if (isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// ==============================
// NAVIGATION
// ==============================
function nextQuestion() {
    attemptNumber++;
    if (quizMode === 'normal') {
        normalIndex++;
    }
    updateHeader();
    loadNextQuestion();
}

// ==============================
// PROGRESS & HEADER
// ==============================
function updateHeader() {
    if (quizMode === 'normal') {
        document.getElementById('mastered-count').textContent = normalIndex + 1;
    } else {
        const mastered = questions.length - remainingIds.length;
        document.getElementById('mastered-count').textContent = mastered;
    }
    document.getElementById('total-count').textContent = questions.length;
    document.getElementById('attempt-count').textContent = attemptNumber;
}

function updateProgress() {
    let pct = 0;
    if (quizMode === 'normal') {
        pct = (normalIndex / questions.length) * 100;
    } else {
        const mastered = questions.length - remainingIds.length;
        pct = (mastered / questions.length) * 100;
    }
    document.getElementById('progress-bar').style.width = pct + '%';
}

// ==============================
// RESULTS
// ==============================
function showResults() {
    const accuracy = totalAttempts > 0
        ? Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100)
        : 100;

    document.getElementById('result-total-attempts').textContent = totalAttempts;
    document.getElementById('result-wrong').textContent = wrongAttempts;
    document.getElementById('result-accuracy').textContent = accuracy + '%';

    showScreen('result-screen');
}

// ==============================
// RESTORE SPEED SETTING
// ==============================
window.addEventListener('DOMContentLoaded', () => {
    const saved = parseFloat(localStorage.getItem('quizAudioSpeed_set6'));
    if (saved) {
        setSpeed(saved);
    }
});
