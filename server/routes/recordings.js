import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import { existsSync, mkdirSync, createWriteStream } from 'fs';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import { protect } from '../middleware/auth.js';
import Recording from '../models/Recording.js';
import Submission from '../models/Submission.js';

ffmpeg.setFfmpegPath(ffmpegStatic);

// Derive __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directories always exist on startup
const TEMP_DIR = path.join(__dirname, '..', 'uploads', 'temp');
const RECORDINGS_DIR = path.join(__dirname, '..', 'uploads', 'recordings');
if (!existsSync(TEMP_DIR)) mkdirSync(TEMP_DIR, { recursive: true });
if (!existsSync(RECORDINGS_DIR)) mkdirSync(RECORDINGS_DIR, { recursive: true });

console.log('[RECORDING] Temp dir:', TEMP_DIR);
console.log('[RECORDING] Recordings dir:', RECORDINGS_DIR);

const router = express.Router();

const tempStorage = multer.diskStorage({
  destination: TEMP_DIR,
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    // Use 'seg-' prefix — 'video-' prefix confuses ffmpeg concat demuxer (treated as URL scheme)
    cb(null, 'seg-' + uniqueSuffix + '.webm');
  }
});
const upload = multer({ storage: tempStorage });

// POST /api/recordings/segment
// Receives a chunk of webm and tracks it
router.post('/segment', protect, upload.single('video'), async (req, res) => {
  try {
    console.log(`[RECORDING] Received segment upload. Body:`, req.body);
    const { testId, type, sequence } = req.body;
    if (!req.file) {
      console.log(`[RECORDING] Error: No video chunk provided.`);
      return res.status(400).json({ error: 'No video chunk provided.' });
    }

    const field = type === 'webcam' ? 'webcamSegments' : 'screenSegments';

    let recording;
    try {
      // Atomic upsert: create doc if it doesn't exist, always $push the segment
      recording = await Recording.findOneAndUpdate(
        { studentId: req.user._id, testId },
        {
          $push: { [field]: req.file.filename },
          $setOnInsert: {
            testId,
            studentId: req.user._id,
            status: 'UPLOADING',
          }
        },
        { upsert: true, new: true }
      );
    } catch (upsertErr) {
      // E11000 duplicate key error: the unique index caught a race — the doc
      // was just created by another concurrent request. Simply retry the $push.
      if (upsertErr.code === 11000) {
        console.log(`[RECORDING] Upsert race caught — retrying $push`);
        recording = await Recording.findOneAndUpdate(
          { studentId: req.user._id, testId },
          { $push: { [field]: req.file.filename } },
          { new: true }
        );
      } else {
        throw upsertErr;
      }
    }

    console.log(`[RECORDING] Saved segment ${req.file.filename} (seq:${sequence}) → doc has ${recording[field].length} ${type} segments total`);
    res.json({ success: true, file: req.file.filename });
  } catch (err) {
    console.error(`[RECORDING] Upload error:`, err);
    res.status(500).json({ error: err.message });
  }
});

// Helper function to process video segments
const processVideoSegments = async (segments, outputFilename) => {
  if (segments.length === 0) return null;

  // Step 1: Binary-concatenate all .webm chunks into a single .webm file.
  // MediaRecorder with timeslice produces chunks where ONLY the first chunk
  // has a valid WebM/EBML header. The rest are raw continuation data.
  // Binary concatenation recreates the original valid WebM stream.
  const mergedWebm = path.join(TEMP_DIR, `merged_${outputFilename}.webm`);
  const writeStream = createWriteStream(mergedWebm);

  for (const seg of segments) {
    const absPath = path.join(TEMP_DIR, seg);
    try {
      const data = await fs.readFile(absPath);
      writeStream.write(data);
    } catch (e) {
      console.warn(`[RECORDING] Skipping missing segment: ${seg}`);
    }
  }

  await new Promise((resolve, reject) => {
    writeStream.on('finish', resolve);
    writeStream.on('error', reject);
    writeStream.end();
  });

  const stat = await fs.stat(mergedWebm);
  console.log(`[RECORDING] Merged ${segments.length} chunks → ${mergedWebm} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);

  if (stat.size < 1024) {
    console.warn('[RECORDING] Merged file too small, skipping:', mergedWebm);
    return null;
  }

  // Step 2: Run FFmpeg on the single merged file — speed up, scale, encode.
  const outputPath = path.join(RECORDINGS_DIR, outputFilename);
  console.log('[RECORDING] Output path:', outputPath);

  return new Promise((resolve, reject) => {
    ffmpeg()
      .input(mergedWebm)
      .videoFilters([
        'setpts=0.05*PTS',
        'scale=-2:480'
      ])
      .outputOptions([
        '-r 120',
        '-an',
        '-c:v libx264',
        '-preset ultrafast',
        '-crf 28'
      ])
      .output(outputPath)
      .on('start', (cmd) => console.log('[RECORDING] FFmpeg started:', cmd))
      .on('end', () => {
        console.log('[RECORDING] FFmpeg finished:', outputFilename);
        // Clean up merged temp file
        fs.unlink(mergedWebm).catch(() => null);
        resolve(`/uploads/recordings/${outputFilename}`);
      })
      .on('error', (err, stdout, stderr) => {
        console.error('[RECORDING] FFmpeg error:', err.message);
        console.error('[RECORDING] FFmpeg stderr:', stderr);
        reject(err);
      })
      .run();
  });
};

// POST /api/recordings/process
// Triggers the final ffmpeg encoding
router.post('/process', protect, async (req, res) => {
  console.log(`[RECORDING] Process endpoint hit. Body:`, req.body);
  try {
    const { testId, submissionId } = req.body;
    const recording = await Recording.findOne({ studentId: req.user._id, testId });
    if (!recording) {
      console.log(`[RECORDING] Error: Recording data not found for test: ${testId}, student: ${req.user._id}`);
      return res.status(404).json({ error: 'Recording data not found.' });
    }

    console.log(`[RECORDING] Found recording doc. Updating submissionId to ${submissionId} and starting ffmpeg...`);
    recording.submissionId = submissionId;
    recording.status = 'PROCESSING';
    await recording.save();

    res.json({ success: true, message: 'Processing started in background.' });

    // Background processing
    (async () => {
      try {
        const webcamOut = `webcam_${submissionId}.mp4`;
        const screenOut = `screen_${submissionId}.mp4`;

        let webcamUrl = null;
        let screenUrl = null;

        if (recording.webcamSegments.length > 0) {
          webcamUrl = await processVideoSegments(recording.webcamSegments, webcamOut);
        }
        if (recording.screenSegments.length > 0) {
          screenUrl = await processVideoSegments(recording.screenSegments, screenOut);
        }

        recording.status = 'COMPLETED';
        recording.webcamUrl = webcamUrl;
        recording.screenUrl = screenUrl;
        await recording.save();

        // Optionally clean up temp segments
        // for (const seg of [...recording.webcamSegments, ...recording.screenSegments]) {
        //   await fs.unlink(path.join('server/uploads/temp', seg)).catch(()=>null);
        // }

      } catch (procErr) {
        console.error('Video Processing Error:', procErr);
        recording.status = 'FAILED';
        await recording.save();
      }
    })();

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/recordings/:submissionId
// Get the finalized recording URLs
router.get('/:submissionId', protect, async (req, res) => {
  try {
    const recording = await Recording.findOne({ submissionId: req.params.submissionId });
    if (!recording) return res.status(404).json({ error: 'No recordings found for this submission.' });
    res.json(recording);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
