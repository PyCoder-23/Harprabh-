import mongoose from 'mongoose';
import Test from './server/models/Test.js';
import Question from './server/models/Question.js';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGODB_URI;

mongoose.connect(uri)
  .then(async () => {
    console.log('Connected to MongoDB');
    const tests = await Test.find().lean();
    console.log(`Found ${tests.length} tests`);
    for (const test of tests) {
      const questions = await Question.find({ testId: test._id }).lean();
      console.log(`Test: ${test.title}, Questions: ${questions.length}`);
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('Connection error:', err);
    process.exit(1);
  });
