// Quiz Application - Main Logic
// Handles quiz rendering, navigation, scoring, and API integration

const API_CONFIG = {
  BASE_URL: 'http://localhost:5000',
  API_KEY: 'sk-test-12345',
  COURSE_ID: 'course-001'
};

// Quiz state management
let quizState = {
  questions: [],
  currentIndex: 0,
  selectedAnswer: null,
  showFeedback: false,
  isSubmitted: false  // Track if quiz is submitted
};

// Screen navigation
function showScreen(screenId) {
  document.getElementById('welcomeScreen').classList.add('hidden');
  document.getElementById('highScoresScreen').classList.add('hidden');
  document.getElementById('quizScreen').classList.add('hidden');
  document.getElementById(screenId).classList.remove('hidden');
}

// Show high scores
function showHighScores() {
  const scores = QuizStorage.getHighScores();
  const container = document.getElementById('highScoresList');

  if (scores.length === 0) {
    container.innerHTML = '<div class="no-scores">No scores yet. Play to set a record!</div>';
  } else {
    container.innerHTML = scores.map((item, index) => {
      const date = new Date(item.date);
      const dateStr = date.toLocaleDateString('en-US', { 
        month: 'short', day: 'numeric', year: 'numeric' 
      });
      return `
        <div class="score-item" style="animation-delay: ${index * 0.1}s">
          <span class="score-rank">#${index + 1}</span>
          <div class="score-info">
            <div class="score-value-display">${item.percentage}% (${item.score}/${item.total})</div>
            <div class="score-date">${dateStr}</div>
          </div>
        </div>
      `;
    }).join('');
  }
  showScreen('highScoresScreen');
}

// Start quiz from welcome screen
function startQuiz() {
  // Clear any previous quiz data
  QuizStorage.clearQuizData();
  
  // Reset state
  quizState.currentIndex = 0;
  quizState.selectedAnswer = null;
  quizState.showFeedback = false;
  quizState.isSubmitted = false;  // Reset submitted flag
  
  // Make sure quiz container is visible and results hidden
  document.querySelector('.quiz-container').classList.remove('hidden');
  document.getElementById('resultsContainer').classList.add('hidden');
  
  showScreen('quizScreen');
  initializeQuiz();
}

// Fallback questions if API unavailable
const FALLBACK_QUESTIONS = [
  {
    id: 'q1',
    text: 'What is the correct way to declare a variable in modern JavaScript?',
    options: [
      { text: 'var x = 5;', isCorrect: false },
      { text: 'const x = 5;', isCorrect: true },
      { text: 'variable x = 5;', isCorrect: false },
      { text: 'x := 5;', isCorrect: false }
    ]
  },
  {
    id: 'q2',
    text: 'Which of these is a primitive data type?',
    options: [
      { text: 'Object', isCorrect: false },
      { text: 'Array', isCorrect: false },
      { text: 'String', isCorrect: true },
      { text: 'Function', isCorrect: false }
    ]
  },
  {
    id: 'q3',
    text: "What does 'let' provide that 'var' does not?",
    options: [
      { text: 'Block scope', isCorrect: true },
      { text: 'Function scope', isCorrect: false },
      { text: 'Global scope', isCorrect: false },
      { text: 'Module scope', isCorrect: false }
    ]
  },
  {
    id: 'q4',
    text: 'How do you properly use async/await?',
    options: [
      { text: 'await fetchData();', isCorrect: false },
      { text: 'async function fn() { await fetchData(); }', isCorrect: true },
      { text: 'async await fetchData();', isCorrect: false },
      { text: 'await async fetchData();', isCorrect: false }
    ]
  },
  {
    id: 'q5',
    text: 'What is the output of typeof []?',
    options: [
      { text: 'array', isCorrect: false },
      { text: 'object', isCorrect: true },
      { text: 'list', isCorrect: false },
      { text: 'undefined', isCorrect: false }
    ]
  }
];

// Initialize quiz on page load
async function initializeQuiz() {
  try {
    await fetchCourseData();

    if (quizState.questions.length > 0) {
      // Check if quiz was completed - if so, start fresh
      if (QuizStorage.isQuizCompleted()) {
        QuizStorage.clearQuizData();
      }
      
      QuizStorage.initializeStorage(quizState.questions.length);
      quizState.currentIndex = QuizStorage.getCurrentIndex();

      // Restore feedback state if question was answered
      const savedAnswer = QuizStorage.getAnswerForQuestion(quizState.currentIndex);
      if (savedAnswer !== null) {
        quizState.showFeedback = true;
      }

      renderQuestion();
      updateProgressBar();
      setupEventListeners();
    }
  } catch (error) {
    console.error('Quiz init failed:', error);
    showError('Failed to load quiz');
  }
}

// Fetch course data from backend API
async function fetchCourseData() {
  try {
    const response = await fetch(
      `${API_CONFIG.BASE_URL}/courses/${API_CONFIG.COURSE_ID}`,
      {
        headers: {
          'x-api-key': API_CONFIG.API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const quiz = data.course?.quizzes?.[0];

    if (quiz?.questions) {
      quizState.questions = quiz.questions;
    } else {
      throw new Error('No quiz data');
    }
  } catch (error) {
    console.warn('API unavailable, using fallback:', error.message);
    quizState.questions = FALLBACK_QUESTIONS;
  }
}

// Render current question with options
function renderQuestion() {
  const question = quizState.questions[quizState.currentIndex];
  const container = document.getElementById('quizContent');
  const savedAnswer = QuizStorage.getAnswerForQuestion(quizState.currentIndex);
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

  let html = `
    <div class="question">
      <h2 class="question-text">${question.text}</h2>
      <div class="options-group" role="radiogroup" aria-label="Answer options">
  `;

  question.options.forEach((option, index) => {
    const isSelected = savedAnswer === index;
    const isCorrect = option.isCorrect;

    // Determine option styling
    let optionClass = 'option';
    if (quizState.showFeedback) {
      if (isCorrect) optionClass += ' correct';
      else if (isSelected) optionClass += ' incorrect';
    } else if (isSelected) {
      optionClass += ' selected';
    }

    html += `
      <label class="${optionClass}" tabindex="0" data-index="${index}">
        <span class="option-letter">${letters[index]}</span>
        <input 
          type="radio" 
          name="quizOption" 
          value="${index}"
          ${isSelected ? 'checked' : ''}
          ${quizState.showFeedback ? 'disabled' : ''}
          aria-label="${option.text}"
        >
        <span class="option-text">${option.text}</span>
        ${quizState.showFeedback && isCorrect ? '<span class="feedback-icon">✓</span>' : ''}
        ${quizState.showFeedback && isSelected && !isCorrect ? '<span class="feedback-icon">✗</span>' : ''}
      </label>
    `;
  });

  html += '</div></div>';
  container.innerHTML = html;

  // Add click handlers to options
  container.querySelectorAll('.option').forEach(opt => {
    opt.addEventListener('click', () => selectOption(parseInt(opt.dataset.index)));
    opt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectOption(parseInt(opt.dataset.index));
      }
    });
  });

  updateButtonStates();
  QuizStorage.setCurrentIndex(quizState.currentIndex);
}

// Update progress bar and score display
function updateProgressBar() {
  const total = quizState.questions.length;
  const answered = QuizStorage.getAnswers().filter(a => a !== null).length;
  const percent = Math.round((answered / total) * 100);

  // Update progress bar
  document.getElementById('progressBar').style.width = `${percent}%`;
  document.getElementById('progressPercentage').textContent = `${percent}%`;
  document.getElementById('questionCounter').textContent = `Question ${quizState.currentIndex + 1}/${total}`;

  // Update live score
  const score = QuizStorage.calculateScore(quizState.questions);
  document.getElementById('scoreValue').textContent = score.correct;
}

// Update navigation button states
function updateButtonStates() {
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const isLast = quizState.currentIndex === quizState.questions.length - 1;
  const savedAnswer = QuizStorage.getAnswerForQuestion(quizState.currentIndex);
  const hasAnswer = savedAnswer !== null;

  // Disable back on first question
  prevBtn.disabled = quizState.currentIndex === 0;

  // Disable next until answer selected
  nextBtn.disabled = !hasAnswer;

  // Update button text
  if (isLast && hasAnswer) {
    nextBtn.textContent = 'Submit';
  } else {
    nextBtn.textContent = 'Next →';
  }
}

// Handle option selection
function selectOption(index) {
  if (quizState.showFeedback) return;

  quizState.selectedAnswer = index;
  QuizStorage.saveAnswer(quizState.currentIndex, index);

  // Show immediate feedback
  quizState.showFeedback = true;
  renderQuestion();
  updateProgressBar();
}

// Navigate to previous question
function handlePrevious() {
  if (quizState.currentIndex === 0) return;

  quizState.currentIndex--;
  const savedAnswer = QuizStorage.getAnswerForQuestion(quizState.currentIndex);
  quizState.showFeedback = savedAnswer !== null;
  quizState.selectedAnswer = savedAnswer;

  renderQuestion();
  updateProgressBar();
}

// Navigate to next question or submit
function handleNext() {
  // Don't do anything if quiz already submitted
  if (quizState.isSubmitted) return;
  
  const isLast = quizState.currentIndex === quizState.questions.length - 1;
  const savedAnswer = QuizStorage.getAnswerForQuestion(quizState.currentIndex);

  // Can't proceed without answer
  if (savedAnswer === null) return;

  // Submit on last question
  if (isLast) {
    submitQuiz();
    return;
  }

  // Move to next question
  quizState.currentIndex++;
  const nextAnswer = QuizStorage.getAnswerForQuestion(quizState.currentIndex);
  quizState.showFeedback = nextAnswer !== null;
  quizState.selectedAnswer = nextAnswer;

  renderQuestion();
  updateProgressBar();
}

// Submit quiz and display results
function submitQuiz() {
  console.log('submitQuiz called');
  
  // Prevent double submission
  if (quizState.isSubmitted) {
    console.log('Already submitted, returning');
    return;
  }
  quizState.isSubmitted = true;
  console.log('Submitting quiz...');
  
  QuizStorage.markQuizCompleted();
  const score = QuizStorage.calculateScore(quizState.questions);

  // Save to high scores
  QuizStorage.saveHighScore(score);

  // Hide quiz, show results
  document.querySelector('.quiz-container').classList.add('hidden');
  document.getElementById('resultsContainer').classList.remove('hidden');

  // Update score display
  document.getElementById('scoreText').textContent = `${score.percentage}%`;

  // Set result message based on score
  let message = '📚 Keep practicing!';
  if (score.percentage >= 80) message = '🎉 Excellent work!';
  else if (score.percentage >= 60) message = '👍 Good job!';
  document.getElementById('resultsMessage').textContent = message;

  // Display detailed results
  document.getElementById('resultsDetails').innerHTML = `
    <div class="detail-item">
      <span>Correct:</span>
      <span>${score.correct}/${score.total}</span>
    </div>
    <div class="detail-item">
      <span>Time:</span>
      <span>${formatDuration(QuizStorage.getQuizDuration())}</span>
    </div>
  `;

  console.log('Results displayed, staying on results page');
  
  // Send progress to backend (don't await - fire and forget)
  saveProgressToBackend(score);
}

// Save progress to backend API
async function saveProgressToBackend(score) {
  try {
    await fetch(`${API_CONFIG.BASE_URL}/courses/${API_CONFIG.COURSE_ID}/progress`, {
      method: 'POST',
      headers: {
        'x-api-key': API_CONFIG.API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userId: `user-${Date.now()}`,
        lessonId: 'lesson-1',
        completed: score.percentage >= 60
      })
    });
  } catch (error) {
    console.warn('Failed to save progress:', error);
  }
}

// Restart quiz - go back to welcome
function restartQuiz() {
  QuizStorage.clearQuizData();

  quizState = {
    questions: quizState.questions,
    currentIndex: 0,
    selectedAnswer: null,
    showFeedback: false,
    isSubmitted: false  // Reset submitted flag
  };

  document.getElementById('resultsContainer').classList.add('hidden');
  document.querySelector('.quiz-container').classList.remove('hidden');

  QuizStorage.initializeStorage(quizState.questions.length);
  renderQuestion();
  updateProgressBar();
}

// Go to home screen
function goHome() {
  QuizStorage.clearQuizData();
  quizState.currentIndex = 0;
  quizState.selectedAnswer = null;
  quizState.showFeedback = false;

  document.getElementById('resultsContainer').classList.add('hidden');
  document.querySelector('.quiz-container').classList.remove('hidden');

  showScreen('welcomeScreen');
}

// Format seconds to mm:ss
function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

// Show error message
function showError(message) {
  document.getElementById('quizContent').innerHTML = `
    <div class="error-state">
      <h2>⚠️ Error</h2>
      <p>${message}</p>
      <button class="btn btn-primary" onclick="location.reload()">Reload</button>
    </div>
  `;
}

// Track if event listeners are set up
let listenersInitialized = false;

// Setup event listeners
function setupEventListeners() {
  if (listenersInitialized) return; // Prevent duplicate listeners
  listenersInitialized = true;
  
  document.getElementById('prevBtn').addEventListener('click', (e) => {
    e.preventDefault();
    handlePrevious();
  });
  document.getElementById('nextBtn').addEventListener('click', (e) => {
    e.preventDefault();
    handleNext();
  });
  document.getElementById('restartBtn').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    restartQuiz();
  });
  document.getElementById('homeBtn').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    goHome();
  });

  // Keyboard navigation - only when quiz is active (not on results)
  document.addEventListener('keydown', (e) => {
    // Block ALL keyboard actions if quiz is submitted
    if (quizState.isSubmitted) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        console.log('Blocked key:', e.key, '- quiz is submitted');
        return;
      }
    }
    
    const quizScreen = document.getElementById('quizScreen');
    const resultsContainer = document.getElementById('resultsContainer');
    
    // Don't navigate if quiz screen hidden or results are showing
    if (quizScreen.classList.contains('hidden')) return;
    if (!resultsContainer.classList.contains('hidden')) {
      e.preventDefault();
      return;
    }
    
    if (e.key === 'ArrowLeft') handlePrevious();
    if (e.key === 'ArrowRight') handleNext();
  });
}

// Setup welcome screen listeners
function setupWelcomeListeners() {
  document.getElementById('playBtn').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    startQuiz();
  });
  document.getElementById('highScoreBtn').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showHighScores();
  });
  document.getElementById('backToWelcomeBtn').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showScreen('welcomeScreen');
  });
}

// Start app when DOM ready
document.addEventListener('DOMContentLoaded', () => {
  console.log('App initialized - showing welcome screen');
  setupWelcomeListeners();
  // Preload questions
  fetchCourseData();
});

// Prevent any form submissions (safety measure)
document.addEventListener('submit', (e) => {
  e.preventDefault();
  console.log('Form submit blocked');
});