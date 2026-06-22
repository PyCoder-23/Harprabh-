import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Group from './models/Group.js';
import Subject from './models/Subject.js';
import Test from './models/Test.js';
import Question from './models/Question.js';
import Submission from './models/Submission.js';
import Announcement from './models/Announcement.js';
import Resource from './models/Resource.js';
import ActivityLog from './models/ActivityLog.js';
import connectDB from './config/db.js';

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();

    console.log('🧹 Clearing existing database...');
    await User.deleteMany({});
    await Group.deleteMany({});
    await Subject.deleteMany({});
    await Test.deleteMany({});
    await Question.deleteMany({});
    await Submission.deleteMany({});
    await Announcement.deleteMany({});
    await Resource.deleteMany({});
    await ActivityLog.deleteMany({});

    console.log('🌱 Seeding groups...');
    const g1 = await Group.create({ name: 'G1' });
    const g2 = await Group.create({ name: 'G2' });
    const g3 = await Group.create({ name: 'G3' });

    console.log('🌱 Seeding subjects...');
    const math = await Subject.create({ name: 'Mathematics' });
    const science = await Subject.create({ name: 'Science' });
    const english = await Subject.create({ name: 'English' });

    console.log('🌱 Seeding users...');
    const adminUser = process.env.ADMIN_USERNAME || 'admin';
    const adminPass = process.env.ADMIN_PASSWORD || 'AdminPassword@123';
    
    const adminHash = await bcrypt.hash(adminPass, 10);
    const passHash = await bcrypt.hash('password123', 10);

    const admin = await User.create({
      username: adminUser,
      passwordHash: adminHash,
      role: 'admin',
    });

    const teacher = await User.create({
      username: 'teacher1',
      passwordHash: passHash,
      role: 'educator',
      groupIds: [g1._id, g2._id],
      subjectIds: [science._id, math._id],
    });

    const student1 = await User.create({
      username: 'student1',
      passwordHash: passHash,
      role: 'student',
      groupId: g1._id,
    });

    const student2 = await User.create({
      username: 'student2',
      passwordHash: passHash,
      role: 'student',
      groupId: g2._id,
    });

    console.log('🌱 Seeding announcements...');
    await Announcement.create([
      {
        title: 'Welcome to the New Harprabh Learning Platform',
        content: 'We are thrilled to launch Phase 1 of our high-performance academic management dashboard.',
        creatorId: admin._id,
        targetGroupId: 'ALL',
      },
      {
        title: 'Science Assessment Announcement',
        content: 'Students of G1, prepare for an introductory science quiz covering fundamental physics and chemistry next week.',
        creatorId: teacher._id,
        targetGroupId: g1._id.toString(),
      }
    ]);

    console.log('🌱 Seeding resources...');
    await Resource.create([
      {
        title: 'Introduction to Periodic Table',
        description: 'Complete PDF guide detailing the atomic groups, periodic properties, and shell structures.',
        fileName: 'periodic_table_guide.pdf',
        fileSize: '2.4 MB',
        subjectId: science._id,
        groupId: g1._id,
        uploaderId: teacher._id,
      },
      {
        title: 'Quadratic Equations Practice Set',
        description: 'Mock worksheet for algebraic expressions and quadratic equations solving methods.',
        fileName: 'quadratics_practice.pdf',
        fileSize: '1.8 MB',
        subjectId: math._id,
        groupId: g1._id,
        uploaderId: teacher._id,
      }
    ]);

    console.log('🌱 Seeding test and questions...');
    const test = await Test.create({
      title: 'Science Quiz: General Physics',
      description: "Initial term testing covering kinetics, Newton's laws of motion, and electromagnetic forces.",
      creatorId: teacher._id,
      subjectId: science._id,
      durationMinutes: 30,
      deadline: new Date(Date.now() + 3600000 * 48), // 48 hours later
      status: 'published',
      instructions: 'Attempt all multiple-choice questions. 1 mark per question. No negative marking.',
      groupIds: [g1._id],
    });

    const questions = await Question.insertMany([
      {
        testId: test._id,
        questionText: 'What is the SI unit of Force?',
        optionA: 'Joule',
        optionB: 'Newton',
        optionC: 'Watt',
        optionD: 'Pascal',
        correctOption: 'B',
        marks: 1,
      },
      {
        testId: test._id,
        questionText: 'Which of the following is a scalar quantity?',
        optionA: 'Velocity',
        optionB: 'Acceleration',
        optionC: 'Speed',
        optionD: 'Displacement',
        correctOption: 'C',
        marks: 1,
      },
      {
        testId: test._id,
        questionText: 'What is the acceleration due to gravity on Earth?',
        optionA: '9.8 m/s²',
        optionB: '8.9 m/s²',
        optionC: '10.8 m/s²',
        optionD: '7.8 m/s²',
        correctOption: 'A',
        marks: 2,
      },
      {
        testId: test._id,
        questionText: 'Newton\'s First Law of Motion is also known as:',
        optionA: 'Law of Action and Reaction',
        optionB: 'Law of Inertia',
        optionC: 'Law of Conservation of Momentum',
        optionD: 'Law of Acceleration',
        correctOption: 'B',
        marks: 1,
      }
    ]);

    console.log('🌱 Seeding submissions...');
    await Submission.create({
      testId: test._id,
      studentId: student1._id,
      startedAt: new Date(Date.now() - 3600000 * 2),
      submittedAt: new Date(Date.now() - 3600000 * 1.8),
      isAutoSubmitted: false,
      score: 4,
      percentage: 80.0,
      answersJson: JSON.stringify({
        [questions[0]._id.toString()]: 'B',
        [questions[1]._id.toString()]: 'C',
        [questions[2]._id.toString()]: 'A',
        [questions[3]._id.toString()]: 'A', // Incorrect (correct is B)
      }),
    });

    console.log('🌱 Seeding activity logs...');
    await ActivityLog.create([
      { userId: admin._id, action: 'SYSTEM_INIT', details: 'System databases successfully initialized under Harprabh Group.' },
      { userId: admin._id, action: 'USER_CREATED', details: 'Educator user "teacher1" created by administrator.' },
      { userId: admin._id, action: 'USER_CREATED', details: 'Student user "student1" created by administrator and assigned to G1.' }
    ]);

    console.log('✅ Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error(`❌ Seeding Error: ${error.message}`);
    process.exit(1);
  }
};

seedData();
