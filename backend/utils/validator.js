
const validateCourseCreation = (data) => {
  const errors = [];

  if (!data.title || typeof data.title !== 'string' || data.title.trim().length === 0) {
    errors.push('Title is required and must be a non-empty string');
  }

  if (!Array.isArray(data.lessons)) {
    errors.push('Lessons must be an array');
  } else if (data.lessons.length === 0) {
    errors.push('At least one lesson is required');
  } else {
    data.lessons.forEach((lesson, index) => {
      if (!lesson.id || !lesson.title) {
        errors.push(`Lesson ${index + 1} must have id and title`);
      }
    });
  }

  if (!Array.isArray(data.quizzes)) {
    errors.push('Quizzes must be an array');
  } else if (data.quizzes.length === 0) {
    errors.push('At least one quiz is required');
  } else {
    data.quizzes.forEach((quiz, index) => {
      if (!Array.isArray(quiz.questions) || quiz.questions.length === 0) {
        errors.push(`Quiz ${index + 1} must have at least one question`);
      }
    });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateProgressUpdate = (data) => {
  const errors = [];

  if (!data.userId || typeof data.userId !== 'string') {
    errors.push('userId is required and must be a string');
  }

  if (!data.lessonId || typeof data.lessonId !== 'string') {
    errors.push('lessonId is required and must be a string');
  }

  if (typeof data.completed !== 'boolean') {
    errors.push('completed must be a boolean');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export { validateCourseCreation, validateProgressUpdate };