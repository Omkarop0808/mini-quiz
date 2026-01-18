import express from 'express';
import {
  createCourse,
  getCourse,
  updateProgress,
  getProgressReport
} from '../controllers/course.js';

const router = express.Router();

router.post('/', createCourse);

router.get('/:id', getCourse);

router.post('/:id/progress', updateProgress);

router.get('/:id/progress/:userId', getProgressReport);

export default router;