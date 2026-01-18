import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateCourseCreation, validateProgressUpdate } from '../utils/validator.js';

// ES module fix for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_FILE = path.join(__dirname, '../data.json');

//To Load data from file
const loadData = () => {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading data file:', error);
    return { courses: [], userProgress: [] };
  }
};

// To Save data to file
const saveData = (data) => {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error writing data file:', error);
  }
};

// To Generate unique ID
const generateId = () => `id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

/**
 * POST /courses
 * Create a new course
 */
const createCourse = (req, res) => {
  const validation = validateCourseCreation(req.body);

  if (!validation.isValid) {
    return res.status(400).json({
      error: 'Validation failed',
      details: validation.errors
    });
  }

  const data = loadData();
  const newCourse = {
    id: generateId(),
    title: req.body.title,
    lessons: req.body.lessons,
    quizzes: req.body.quizzes,
    createdAt: new Date().toISOString()
  };

  data.courses.push(newCourse);
  saveData(data);

  res.status(201).json({
    message: 'Course created successfully',
    course: newCourse
  });
};

/**
 * GET /courses/:id
 * Fetch course details
 */
const getCourse = (req, res) => {
  const { id } = req.params;
  const data = loadData();
  const course = data.courses.find(c => c.id === id);

  if (!course) {
    return res.status(404).json({
      error: 'Not found',
      message: `Course with id '${id}' does not exist`
    });
  }

  res.status(200).json({
    message: 'Course fetched successfully',
    course
  });
};

/**
 * POST /courses/:id/progress
 * Update user progress for a lesson
 */
const updateProgress = (req, res) => {
  const { id } = req.params;
  const validation = validateProgressUpdate(req.body);

  if (!validation.isValid) {
    return res.status(400).json({
      error: 'Validation failed',
      details: validation.errors
    });
  }

  const data = loadData();
  const course = data.courses.find(c => c.id === id);

  if (!course) {
    return res.status(404).json({
      error: 'Not found',
      message: `Course with id '${id}' does not exist`
    });
  }

  // Verify lesson exists in course
  const lessonExists = course.lessons.some(l => l.id === req.body.lessonId);
  if (!lessonExists) {
    return res.status(400).json({
      error: 'Invalid lesson',
      message: `Lesson '${req.body.lessonId}' not found in course`
    });
  }

  // Find or create user progress record
  let userProgress = data.userProgress.find(
    p => p.userId === req.body.userId && p.courseId === id
  );

  if (!userProgress) {
    userProgress = {
      id: generateId(),
      userId: req.body.userId,
      courseId: id,
      completedLessons: [],
      createdAt: new Date().toISOString()
    };
    data.userProgress.push(userProgress);
  }

  // Update completed lessons
  if (req.body.completed) {
    if (!userProgress.completedLessons.includes(req.body.lessonId)) {
      userProgress.completedLessons.push(req.body.lessonId);
    }
  } else {
    userProgress.completedLessons = userProgress.completedLessons.filter(
      l => l !== req.body.lessonId
    );
  }

  userProgress.updatedAt = new Date().toISOString();
  saveData(data);

  res.status(200).json({
    message: 'Progress updated successfully',
    progress: userProgress
  });
};

/**
 * GET /courses/:id/progress/:userId
 * Get progress report for a user
 * All details Returns: { progressPercentage, completedCount, totalCount, completedLessons }
 */
const getProgressReport = (req, res) => {
  const { id, userId } = req.params;
  const data = loadData();
  const course = data.courses.find(c => c.id === id);

  if (!course) {
    return res.status(404).json({
      error: 'Not found',
      message: `Course with id '${id}' does not exist`
    });
  }

  const userProgress = data.userProgress.find(
    p => p.userId === userId && p.courseId === id
  );

  const totalLessons = course.lessons.length;
  const completedCount = userProgress ? userProgress.completedLessons.length : 0;
  const progressPercentage = (completedCount / totalLessons) * 100;

  res.status(200).json({
    message: 'Progress report fetched successfully',
    report: {
      userId,
      courseId: id,
      courseName: course.title,
      totalLessons,
      completedCount,
      progressPercentage: Math.round(progressPercentage * 100) / 100,
      completedLessons: userProgress ? userProgress.completedLessons : [],
      pendingLessons: course.lessons.filter(l => 
        !userProgress || !userProgress.completedLessons.includes(l.id)
      ).map(l => ({ id: l.id, title: l.title }))
    }
  });
};

export { createCourse, getCourse, updateProgress, getProgressReport };