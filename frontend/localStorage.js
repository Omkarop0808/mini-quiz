const STORAGE_KEYS = {
  CURRENT_INDEX: 'quiz_current_index',
  USER_ANSWERS: 'quiz_user_answers',
  QUIZ_COMPLETED: 'quiz_completed',
  QUIZ_START_TIME: 'quiz_start_time',
  HIGH_SCORES: 'quiz_high_scores'
};

class QuizStorage {
  /**
   * Initialize storage with default values
   * Called once when quiz first loads
   */
  static initializeStorage(totalQuestions) {
    if (!this.hasStorage()) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_INDEX, '0');
      localStorage.setItem(
        STORAGE_KEYS.USER_ANSWERS,
        JSON.stringify(new Array(totalQuestions).fill(null))
      );
      localStorage.setItem(STORAGE_KEYS.QUIZ_COMPLETED, 'false');
      localStorage.setItem(STORAGE_KEYS.QUIZ_START_TIME, new Date().toISOString());
    }
  }


 // Checking if quiz data exists in localStorage

  static hasStorage() {
    return localStorage.getItem(STORAGE_KEYS.CURRENT_INDEX) !== null;
  }


// Get the current question index
 
  static getCurrentIndex() {
    const index = localStorage.getItem(STORAGE_KEYS.CURRENT_INDEX);
    return index !== null ? parseInt(index, 10) : 0;
  }


//    Set the current question index
 
  static setCurrentIndex(index) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_INDEX, index.toString());
  }

  /**
   * Save user's answer for a specific question
   * @param {number} questionIndex - Index of question (0-4)
   * @param {number} optionIndex - Index of selected option
   */
  static saveAnswer(questionIndex, optionIndex) {
    const answers = this.getAnswers();
    answers[questionIndex] = optionIndex;
    localStorage.setItem(STORAGE_KEYS.USER_ANSWERS, JSON.stringify(answers));
  }


//    Get all user answers
  
  static getAnswers() {
    const answers = localStorage.getItem(STORAGE_KEYS.USER_ANSWERS);
    return answers ? JSON.parse(answers) : [];
  }


   //Get the user's answer for a specific question
 
  static getAnswerForQuestion(questionIndex) {
    const answers = this.getAnswers();
    return answers[questionIndex] ?? null;
  }


    // Mark quiz as completed
  
  static markQuizCompleted() {
    localStorage.setItem(STORAGE_KEYS.QUIZ_COMPLETED, 'true');
  }


    // Check if quiz is completed
   
  static isQuizCompleted() {
    return localStorage.getItem(STORAGE_KEYS.QUIZ_COMPLETED) === 'true';
  }


    // Clear all quiz data from localStorage
   
  static clearQuizData() {
    Object.values(STORAGE_KEYS).forEach(key => {
      if (key !== STORAGE_KEYS.HIGH_SCORES) {
        localStorage.removeItem(key);
      }
    });
  }

  // Save high score
  static saveHighScore(score) {
    const scores = this.getHighScores();
    scores.push({
      score: score.correct,
      total: score.total,
      percentage: score.percentage,
      date: new Date().toISOString()
    });
    // Sort by percentage descending, keep top 10
    scores.sort((a, b) => b.percentage - a.percentage);
    const topScores = scores.slice(0, 10);
    localStorage.setItem(STORAGE_KEYS.HIGH_SCORES, JSON.stringify(topScores));
  }

  // Get high scores
  static getHighScores() {
    const scores = localStorage.getItem(STORAGE_KEYS.HIGH_SCORES);
    return scores ? JSON.parse(scores) : [];
  }


    // Getting quiz session start time
   
  static getStartTime() {
    return localStorage.getItem(STORAGE_KEYS.QUIZ_START_TIME);
  }

  /**
   * Calculate quiz duration in seconds
   */
  static getQuizDuration() {
    const startTime = this.getStartTime();
    if (!startTime) return 0;
    const duration = Math.floor(
      (new Date() - new Date(startTime)) / 1000
    );
    return duration;
  }

  /**
   * Get score based on saved answers
   * @param {array} questions - Array of question objects
   */
  static calculateScore(questions) {
    const answers = this.getAnswers();
    let correctCount = 0;

    answers.forEach((answerIndex, questionIndex) => {
      if (answerIndex !== null) {
        const isCorrect =
          questions[questionIndex].options[answerIndex].isCorrect;
        if (isCorrect) correctCount++;
      }
    });

    return {
      correct: correctCount,
      total: questions.length,
      percentage: Math.round((correctCount / questions.length) * 100)
    };
  }
}

// Export for use in app.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = QuizStorage;
}