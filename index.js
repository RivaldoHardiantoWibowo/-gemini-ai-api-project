import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import { GoogleGenerativeAI } from '@google/generative-ai';

const app = express();
const upload = multer({ dest: 'uploads/' });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const GEMINI_MODEL = 'gemini-2.5-flash';
app.use(express.json());

function extractText(resp) {
  try {
    return resp.response?.candidates?.[0]?.content?.parts
      ?.map(p => p.text)
      .join(' ') || 'No text found';
  } catch {
    return 'Error extracting text';
  }
}

app.post('/generate-text', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
    const result = await model.generateContent(prompt);
    res.json({ result: extractText(result) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate-image-text', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Image file is required' });

    const imageData = await fs.readFile(req.file.path);
    const imageBase64 = imageData.toString('base64');

    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
    const result = await model.generateContent([
      { text: 'Describe this image in detail' },
      { inlineData: { mimeType: req.file.mimetype, data: imageBase64 } }
    ]);

    res.json({ result: extractText(result) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await fs.unlink(req.file.path);
  }
});

app.post('/generate-doc-text', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Document file is required' });

    const docData = await fs.readFile(req.file.path, 'utf-8');

    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
    const result = await model.generateContent([
      { text: 'Summarize this document:' },
      { text: docData }
    ]);

    res.json({ result: extractText(result) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await fs.unlink(req.file.path);
  }
});

app.post('/generate-audio-text', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Audio file is required' });

    const audioData = await fs.readFile(req.file.path);
    const audioBase64 = audioData.toString('base64');

    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
    const result = await model.generateContent([
      { text: 'Transcribe this audio:' },
      { inlineData: { mimeType: req.file.mimetype, data: audioBase64 } }
    ]);

    res.json({ result: extractText(result) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await fs.unlink(req.file.path);
  }
});

app.listen(3000, () => console.log('Server running on port 3000'));
