/**
 * Question Extraction Engine
 * Multi-strategy parser that detects MCQ questions from raw text.
 * Handles diverse formatting styles from real educational PDFs.
 */

/**
 * Main entry: extract questions from raw text using multiple strategies.
 * @param {string} rawText - Raw text extracted from a PDF
 * @returns {{ questions: Array, rawText: string, strategy: string }}
 */
export function extractQuestionsFromText(rawText) {
  if (!rawText || rawText.trim().length < 10) {
    return { questions: [], rawText: rawText || '', strategy: 'none' };
  }

  // Normalize the text
  const normalized = normalizeText(rawText);

  // Try strategies in order of specificity
  let result;

  // Strategy 1: Full MCQ blocks (question + A/B/C/D options + optional answer)
  result = extractFullMCQs(normalized);
  if (result.length > 0) {
    return { questions: result, rawText: normalized, strategy: 'full_mcq' };
  }

  // Strategy 2: Questions with inline options (all on one or two lines)
  result = extractInlineMCQs(normalized);
  if (result.length > 0) {
    return { questions: result, rawText: normalized, strategy: 'inline_mcq' };
  }

  // Strategy 3: Numbered questions without explicit options
  // (educator can fill in options manually in the quiz builder)
  result = extractNumberedQuestions(normalized);
  if (result.length > 0) {
    return { questions: result, rawText: normalized, strategy: 'numbered_questions' };
  }

  return { questions: [], rawText: normalized, strategy: 'none' };
}


/**
 * Normalize text: fix encoding artifacts, collapse whitespace, etc.
 */
function normalizeText(text) {
  return text
    // Normalize various dash types
    .replace(/[\u2013\u2014]/g, '-')
    // Normalize quotes
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    // Remove excessive blank lines (keep max 2)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}


/**
 * Generate a unique ID for each extracted question.
 */
function makeId() {
  return 'ocr-' + Math.random().toString(36).substr(2, 8);
}


/**
 * Strategy 1: Extract full MCQ blocks.
 * Detects patterns like:
 *   1. What is X?           OR    Q1. What is X?
 *   A) Option 1             OR    (A) Option 1    OR   a. Option 1
 *   B) Option 2
 *   C) Option 3
 *   D) Option 4
 *   Answer: B               (optional)
 */
function extractFullMCQs(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const questions = [];
  let currentQ = null;

  // Patterns
  const questionStartRe = /^(?:Q?\s*(\d+)\s*[.)\]:]\s*|Question\s+(\d+)\s*[.:]\s*)(.*)/i;
  const answerRe = /^(?:Answer|Ans|Correct(?:\s+Answer)?)\s*[.:]\s*\(?([A-Da-d])\)?/i;

  // Regex to split inline options: (A) text (B) text (C) text (D) text
  // Also handles: A) text B) text, a. text b. text, (a) text (b) text
  const inlineOptionsRe = /(?:^|[\s])[\(]?([A-Da-d])[\)]?[.):\]]\s*/g;

  // Single option at start of line
  // Matches: A) text, (A) text, A. text, a) text
  const singleOptionStartRe = /^[\(]?([A-Da-d])[\)]?\s*[.):\]]\s*(.*)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for answer line first
    const ansMatch = line.match(answerRe);
    if (ansMatch && currentQ) {
      currentQ.correct_option = ansMatch[1].toUpperCase();
      continue;
    }

    // Check for question start
    const qMatch = line.match(questionStartRe);
    if (qMatch) {
      // Save previous question if complete
      if (currentQ && currentQ.question_text) {
        questions.push(currentQ);
      }

      const questionText = (qMatch[3] || '').trim();
      currentQ = {
        id: makeId(),
        question_text: questionText,
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_option: 'A',
        marks: 1
      };

      // Check if options are inline with the question text itself
      if (currentQ.question_text) {
        tryParseInlineOptions(currentQ);
      }
      continue;
    }

    // If we have a current question, try to parse this line as options
    if (currentQ) {
      // First: try inline split (multiple options on one line)
      const inlineParsed = parseInlineOptionsFromLine(line);
      if (inlineParsed) {
        if (inlineParsed.a !== undefined) currentQ.option_a = inlineParsed.a;
        if (inlineParsed.b !== undefined) currentQ.option_b = inlineParsed.b;
        if (inlineParsed.c !== undefined) currentQ.option_c = inlineParsed.c;
        if (inlineParsed.d !== undefined) currentQ.option_d = inlineParsed.d;
        continue;
      }

      // Second: try single option match
      const optMatch = line.match(singleOptionStartRe);
      if (optMatch) {
        const letter = optMatch[1].toUpperCase();
        const optionText = optMatch[2].trim();
        
        switch (letter) {
          case 'A': currentQ.option_a = optionText; break;
          case 'B': currentQ.option_b = optionText; break;
          case 'C': currentQ.option_c = optionText; break;
          case 'D': currentQ.option_d = optionText; break;
        }
        continue;
      }

      // If no options matched yet, this might be continuation of question text
      if (!currentQ.option_a && !line.match(/^[\(]?[A-Da-d][\)]?\s*[.):\]]/)) {
        currentQ.question_text += ' ' + line;
      }
    }
  }

  // Don't forget the last question
  if (currentQ && currentQ.question_text) {
    questions.push(currentQ);
  }

  // Only return if we found questions with at least some options filled
  const withOptions = questions.filter(q => q.option_a || q.option_b);
  if (withOptions.length > 0) {
    return withOptions;
  }

  return questions.length > 0 ? questions : [];
}


/**
 * Try to extract inline options from a line containing multiple options.
 * Handles: (A) 18 (B) 21 (C) 24 (D) 27
 *           A) opt1 B) opt2 C) opt3 D) opt4
 *           a. opt1 b. opt2 c. opt3 d. opt4
 * Returns null if < 2 options found, otherwise { a, b, c, d }
 */
function parseInlineOptionsFromLine(line) {
  // Find all option markers and their positions
  const markers = [];
  // Match patterns: (A) or A) or A. or (a) etc — but must have text after
  const markerRe = /(?:^|[\s,;])[\(]?([A-Da-d])[\)]?\s*[.):\]]\s*/g;
  let m;
  while ((m = markerRe.exec(line)) !== null) {
    markers.push({ letter: m[1].toUpperCase(), index: m.index, end: m.index + m[0].length });
  }

  // Also try format: (A) text — where paren IS the delimiter
  if (markers.length < 2) {
    markers.length = 0;
    const parenRe = /(?:^|[\s,;])\(([A-Da-d])\)\s*/g;
    while ((m = parenRe.exec(line)) !== null) {
      markers.push({ letter: m[1].toUpperCase(), index: m.index, end: m.index + m[0].length });
    }
  }

  if (markers.length < 2) return null;

  const result = {};
  for (let i = 0; i < markers.length; i++) {
    const start = markers[i].end;
    const end = i + 1 < markers.length ? markers[i + 1].index : line.length;
    const text = line.slice(start, end).trim().replace(/[,;]\s*$/, '');
    result[markers[i].letter.toLowerCase()] = text;
  }

  return result;
}


/**
 * Check if a question's text itself contains inline options at the end,
 * and if so, split them out.
 * e.g. "What is X? (A) opt1 (B) opt2 (C) opt3 (D) opt4"
 */
function tryParseInlineOptions(q) {
  const inlineParsed = parseInlineOptionsFromLine(q.question_text);
  if (inlineParsed && Object.keys(inlineParsed).length >= 2) {
    // Find where the first option marker starts to split question text
    const firstMarkerRe = /[\s][\(]?[A-Da-d][\)]?\s*[.):\]]\s*/;
    const match = q.question_text.match(firstMarkerRe);
    if (match) {
      q.question_text = q.question_text.slice(0, match.index).trim();
    }
    if (inlineParsed.a !== undefined) q.option_a = inlineParsed.a;
    if (inlineParsed.b !== undefined) q.option_b = inlineParsed.b;
    if (inlineParsed.c !== undefined) q.option_c = inlineParsed.c;
    if (inlineParsed.d !== undefined) q.option_d = inlineParsed.d;
  }
}


/**
 * Strategy 2: Extract MCQs where options are inline or on the same line.
 * Detects patterns like:
 *   1. What is X?  A) opt1  B) opt2  C) opt3  D) opt4
 * Or:
 *   1. What is X?
 *   (a) opt1 (b) opt2 (c) opt3 (d) opt4
 */
function extractInlineMCQs(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const questions = [];

  // Regex to find lines with inline options
  const inlineRe = /^(?:Q?\s*\d+\s*[.):\]]\s*)?(.+?)\s+(?:\(?[Aa]\)?[.):\]]\s*)(.+?)\s+(?:\(?[Bb]\)?[.):\]]\s*)(.+?)\s+(?:\(?[Cc]\)?[.):\]]\s*)(.+?)\s+(?:\(?[Dd]\)?[.):\]]\s*)(.+?)$/;

  for (const line of lines) {
    const match = line.match(inlineRe);
    if (match) {
      questions.push({
        id: makeId(),
        question_text: match[1].trim(),
        option_a: match[2].trim(),
        option_b: match[3].trim(),
        option_c: match[4].trim(),
        option_d: match[5].trim(),
        correct_option: 'A',
        marks: 1
      });
    }
  }

  return questions;
}


/**
 * Strategy 3: Extract numbered questions (no explicit options).
 * These are questions that follow a numbered pattern but don't have
 * A/B/C/D options. The educator will fill in options manually.
 * 
 * Detects: 1. Question text   /   Q1: Question text   /   (1) Question text
 */
function extractNumberedQuestions(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const questions = [];
  
  const questionRe = /^(?:\(?Q?\s*(\d+)\)?[.):\]]\s*)(.*)/i;
  let currentQ = null;
  
  for (const line of lines) {
    const match = line.match(questionRe);
    if (match) {
      if (currentQ && currentQ.question_text.trim()) {
        questions.push(currentQ);
      }
      
      currentQ = {
        id: makeId(),
        question_text: match[2].trim(),
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_option: 'A',
        marks: 1
      };
    } else if (currentQ) {
      // Continuation of current question
      currentQ.question_text += ' ' + line;
    }
  }

  if (currentQ && currentQ.question_text.trim()) {
    questions.push(currentQ);
  }

  // Filter out items that are clearly not questions (too short, or just numbers)
  return questions.filter(q => q.question_text.trim().length > 5);
}
